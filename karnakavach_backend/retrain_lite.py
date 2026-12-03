"""Pandas-free retraining pipeline for the serverless backend.

Mirrors retrain_cli.py closely enough for the UI, metrics files and prediction
artifacts, but only depends on scikit-learn/joblib plus the standard library.

Usage:
  python retrain_lite.py [--uploaded PATH] [--mode merge|replace]
"""
import argparse
import csv
import json
import os
import random
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import joblib
from sklearn.metrics import (
    accuracy_score, confusion_matrix, f1_score, precision_score,
    recall_score, roc_auc_score,
)
from sklearn.model_selection import train_test_split

from feature_engineering.extractor import extract_features
from models.classifier import get_model, get_vectorizer
from auto_learning import load_auto_rows, release_lock

DATA_DIR = os.path.abspath(os.environ.get("KARNA_DATA_DIR") or os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(DATA_DIR, "models")
DATASET_PATH = os.path.join(DATA_DIR, "dataset.csv")
FEEDBACK_PATH = os.path.join(DATA_DIR, "feedback_dataset.csv")
UPLOADED_PATH = os.path.join(DATA_DIR, "uploaded_dataset.csv")
METRICS_PATH = os.path.join(MODELS_DIR, "metrics.json")
VERSION_PATH = os.path.join(MODELS_DIR, "version.json")

MAX_ROWS = int(os.environ.get("KARNA_MAX_TRAIN_ROWS", "200000"))
AUTO_SAMPLE_RATIO = float(os.environ.get("KARNA_AUTO_SAMPLE_RATIO", "0.30"))
MIN_CONFIDENCE = float(os.environ.get("KARNA_AUTO_MIN_CONFIDENCE", "0.82"))

LABEL_MAP = {
    "phishing": 1, "phish": 1, "spam": 1, "suspicious": 1, "malicious": 1,
    "scam": 1, "fraud": 1, "1": 1, "1.0": 1, "true": 1, "yes": 1,
    "legitimate": 0, "legit": 0, "ham": 0, "safe": 0, "clean": 0,
    "normal": 0, "benign": 0, "0": 0, "0.0": 0, "false": 0, "no": 0,
}


def log(message):
    print(message, flush=True)


def _row_key(row):
    return (
        str(row.get("sender", "")).lower().strip() + "|" +
        str(row.get("subject", "")).lower().strip() + "|" +
        str(row.get("body", ""))[:200].lower().strip()
    )


def _label(value):
    return LABEL_MAP.get(str(value or "").strip().lower())


def _read_rows(path, source, label_field="label"):
    if not os.path.exists(path):
        return []
    rows = []
    try:
        with open(path, "r", encoding="utf-8-sig", errors="replace", newline="") as handle:
            for raw in csv.DictReader(handle):
                label = _label(raw.get(label_field))
                if label is None:
                    continue
                subject = str(raw.get("subject", "") or "")
                body = str(raw.get("body", "") or "")
                if not subject and not body:
                    continue
                rows.append({
                    "sender": str(raw.get("sender", "") or ""),
                    "subject": subject,
                    "body": body,
                    "label": label,
                    "source": source,
                })
    except Exception as exc:
        log(f"[WARN] Could not read {os.path.basename(path)}: {exc}")
    return rows


def _next_version():
    try:
        with open(VERSION_PATH, encoding="utf-8") as handle:
            current = int(json.load(handle).get("current_version", 0))
    except (OSError, ValueError, TypeError):
        current = 0
    if os.path.isdir(MODELS_DIR):
        for name in os.listdir(MODELS_DIR):
            if name.startswith("phishing_model_v") and name.endswith(".pkl"):
                try:
                    current = max(current, int(name[len("phishing_model_v"):-4]))
                except ValueError:
                    pass
    return current + 1


def _atomic_dump(value, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    temp = f"{path}.tmp"
    joblib.dump(value, temp)
    os.replace(temp, path)


def _balance(rows):
    by_label = {0: [], 1: []}
    for row in rows:
        by_label[row["label"]].append(row)
    if not by_label[0] or not by_label[1]:
        return rows

    majority = max(len(by_label[0]), len(by_label[1]))
    minority_label = 0 if len(by_label[0]) < len(by_label[1]) else 1
    minority = by_label[minority_label]
    target = min(majority, len(minority) * 3)
    if target > len(minority):
        rng = random.Random(42)
        extra = [dict(rng.choice(minority)) for _ in range(target - len(minority))]
        by_label[minority_label].extend(extra)
        log(f"[DATA] Class balancing: {len(by_label[0])} legit / {len(by_label[1])} phishing")
    balanced = by_label[0] + by_label[1]
    random.Random(42).shuffle(balanced)
    return balanced


def load_and_merge(uploaded_path=None, mode="merge"):
    merged = {}

    if uploaded_path and mode == "replace":
        for row in _read_rows(uploaded_path, "uploaded"):
            merged[_row_key(row)] = row
    else:
        original = _read_rows(DATASET_PATH, "original")
        if original:
            log(f"[DATA] Original dataset: {len(original)} rows")
        for row in original:
            merged[_row_key(row)] = row

        supervised = len(original)
        if os.path.exists(FEEDBACK_PATH):
            feedback = _read_rows(FEEDBACK_PATH, "human_feedback", label_field="correct_label")
            supervised += len(feedback)
            log(f"[DATA] Feedback dataset: {len(feedback)} rows")
        else:
            feedback = []

        auto_cap = int(max(10, supervised * AUTO_SAMPLE_RATIO))
        try:
            auto_rows = load_auto_rows(MIN_CONFIDENCE, limit=auto_cap)
        except Exception as exc:
            log(f"[WARN] Auto-learning rows unavailable: {exc}")
            auto_rows = []
        if auto_rows:
            log(f"[DATA] Auto-learning samples: {len(auto_rows)}")
        for row in auto_rows:
            merged[_row_key(row)] = {
                "sender": row.get("sender", ""), "subject": row.get("subject", ""),
                "body": row.get("body", ""), "label": int(row["label"]),
                "source": "auto_learning",
            }

        for row in feedback:
            merged[_row_key(row)] = row

        if uploaded_path:
            uploaded = _read_rows(uploaded_path, "uploaded")
            log(f"[DATA] Uploaded dataset: {len(uploaded)} rows")
            for row in uploaded:
                merged[_row_key(row)] = row

    rows = list(merged.values())
    if len(rows) > MAX_ROWS:
        random.Random(42).shuffle(rows)
        rows = rows[:MAX_ROWS]
        log(f"[DATA] Capped training set to {MAX_ROWS} rows")
    return rows


def retrain(uploaded_path=None, mode="merge"):
    version = _next_version()
    log(f"[START] KarnaKavach model retraining — version v{version}")

    rows = load_and_merge(uploaded_path=uploaded_path, mode=mode)
    rows = _balance(rows)
    if len(rows) < 10:
        raise RuntimeError("Insufficient data for retraining. Need at least 10 samples.")

    n_legit = sum(1 for row in rows if row["label"] == 0)
    n_phish = sum(1 for row in rows if row["label"] == 1)
    if not n_legit or not n_phish:
        raise RuntimeError("Training set must include both Legitimate (0) and Phishing (1) samples.")
    log(f"[DATA] Final training set: {len(rows)} samples ({n_legit} legitimate, {n_phish} phishing)")

    log("[FEATURES] Extracting features...")
    texts = [extract_features(row["sender"], row["subject"], row["body"]) for row in rows]
    labels = [row["label"] for row in rows]

    test_size = 0.2 if len(rows) >= 20 else 0.1
    try:
        x_train, x_test, y_train, y_test = train_test_split(
            texts, labels, test_size=test_size, random_state=42, stratify=labels)
    except ValueError:
        x_train, x_test, y_train, y_test = train_test_split(
            texts, labels, test_size=test_size, random_state=42)
    log(f"[SPLIT] Train: {len(x_train)}, Test: {len(x_test)}")

    log("[VECTORIZE] Fitting TF-IDF vectorizer...")
    vectorizer = get_vectorizer()
    x_train_vec = vectorizer.fit_transform(x_train)
    x_test_vec = vectorizer.transform(x_test)

    log("[TRAIN] Training Logistic Regression...")
    model = get_model()
    model.fit(x_train_vec, y_train)

    log("[EVAL] Evaluating model...")
    y_pred = model.predict(x_test_vec)
    y_prob = model.predict_proba(x_test_vec)[:, 1]
    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    auc = float(roc_auc_score(y_test, y_prob)) if len(set(y_test)) > 1 else 0.0
    cm = confusion_matrix(y_test, y_pred).tolist()
    log(f"[METRICS] Accuracy={acc:.4f} Precision={prec:.4f} Recall={rec:.4f} F1={f1:.4f} AUC={auc:.4f}")

    os.makedirs(MODELS_DIR, exist_ok=True)
    _atomic_dump(vectorizer, os.path.join(MODELS_DIR, f"tfidf_vectorizer_v{version}.pkl"))
    _atomic_dump(model, os.path.join(MODELS_DIR, f"phishing_model_v{version}.pkl"))
    _atomic_dump(vectorizer, os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl"))
    _atomic_dump(model, os.path.join(MODELS_DIR, "phishing_model.pkl"))
    log("[SAVE] Active model artifacts updated.")

    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    sources = {"original": 0, "human_feedback": 0, "auto_learning": 0}
    for row in rows:
        source = row.get("source", "")
        if source in sources:
            sources[source] += 1
    metrics = {
        "version": version,
        "training_date": now,
        "dataset_size": len(rows),
        "n_legitimate": n_legit,
        "n_phishing": n_phish,
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "roc_auc": round(auc, 4),
        "confusion_matrix": cm,
        "sources": sources,
        "auto_learning_samples": sources["auto_learning"],
        "trigger": os.environ.get("KARNA_AUTO_TRIGGER", "manual"),
    }

    history = []
    if os.path.exists(METRICS_PATH):
        try:
            with open(METRICS_PATH, encoding="utf-8") as handle:
                existing = json.load(handle)
            history = existing.get("history", [existing] if "version" in existing else [])
        except (OSError, ValueError):
            history = []
    history.append(metrics)
    with open(METRICS_PATH, "w", encoding="utf-8") as handle:
        json.dump({"current": metrics, "history": history}, handle, indent=2)
    log("[SAVE] metrics.json updated.")

    with open(VERSION_PATH, "w", encoding="utf-8") as handle:
        json.dump({"current_version": version, "updated_at": now}, handle, indent=2)

    log(f"[DONE] Retraining complete! Active model is now v{version}.")
    print(json.dumps({"success": True, "metrics": metrics}), flush=True)
    return metrics


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Retrain KarnaKavach model without pandas")
    parser.add_argument("--uploaded", type=str, default=None)
    parser.add_argument("--mode", type=str, default="merge", choices=["merge", "replace"])
    args = parser.parse_args()
    try:
        retrain(uploaded_path=args.uploaded, mode=args.mode)
    except Exception as exc:
        log(f"[ERROR] {exc}")
        print(json.dumps({"success": False, "error": str(exc)}), flush=True)
        sys.exit(1)
    finally:
        try:
            release_lock()
        except Exception:
            pass
