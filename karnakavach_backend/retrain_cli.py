"""
KarnaKavach Retrain CLI
Merges original dataset + feedback dataset, retrains model with versioning, saves metrics.json
Streams progress lines to stdout for real-time UI updates.
"""
import sys
import os
import json
import re
import hashlib
import shutil
import argparse
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix
)
from models.classifier import get_vectorizer, get_model
from feature_engineering.extractor import extract_features
from auto_learning import load_auto_rows, on_retrain_complete, release_lock, MIN_CONFIDENCE
import joblib

BACKEND_DIR   = (os.environ.get("KARNA_DATA_DIR") or os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR    = os.path.join(BACKEND_DIR, "models")
DATASET_PATH  = os.path.join(BACKEND_DIR, "dataset.csv")
FEEDBACK_PATH = os.path.join(BACKEND_DIR, "feedback_dataset.csv")
METRICS_PATH  = os.path.join(MODELS_DIR, "metrics.json")
VERSION_PATH  = os.path.join(MODELS_DIR, "version.json")

# Automatic (self-labelled) samples are capped relative to supervised data so
# the model keeps learning without drifting away from verified examples.
AUTO_SAMPLE_RATIO = float(os.environ.get("KARNA_AUTO_SAMPLE_RATIO", "0.30"))


def log(msg: str):
    """Stream a progress line to stdout immediately."""
    print(msg, flush=True)


def _atomic_dump(obj, path: str):
    """Write a pickle to a temp file, then swap it in atomically.

    Inference may run while we retrain; this prevents a half-written model
    from ever being loaded.
    """
    tmp = f"{path}.{os.getpid()}.tmp"
    joblib.dump(obj, tmp)
    os.replace(tmp, path)


def get_next_version() -> int:
    if os.path.exists(VERSION_PATH):
        try:
            with open(VERSION_PATH) as f:
                data = json.load(f)
            return int(data.get("current_version", 1)) + 1
        except Exception:
            pass
    return 1


UPLOADED_LABEL_MAP = {
    "phishing": 1, "spam": 1, "suspicious": 1, "malicious": 1, "1": 1, "true": 1, "yes": 1,
    "legitimate": 0, "legit": 0, "ham": 0, "safe": 0, "clean": 0, "0": 0, "false": 0, "no": 0,
}


def _load_uploaded_csv(uploaded_path: str) -> pd.DataFrame:
    """Load and normalize a user-uploaded CSV dataset."""
    if not os.path.exists(uploaded_path):
        raise RuntimeError(f"Uploaded dataset not found at {uploaded_path}")

    df_up = pd.read_csv(uploaded_path)
    if df_up.empty:
        raise RuntimeError("Uploaded CSV dataset is empty.")

    # Normalize column names case-insensitively
    col_map = {c.lower().strip(): c for c in df_up.columns}

    sender_col = col_map.get("sender") or col_map.get("from") or col_map.get("email")
    subject_col = col_map.get("subject") or col_map.get("title")
    body_col = col_map.get("body") or col_map.get("text") or col_map.get("content") or col_map.get("message")
    label_col = col_map.get("label") or col_map.get("class") or col_map.get("target") or col_map.get("correct_label") or col_map.get("correctlabel")

    if not label_col:
        raise RuntimeError("Uploaded CSV must contain a 'label' column (0/1 or Legitimate/Phishing).")
    if not body_col and not subject_col:
        raise RuntimeError("Uploaded CSV must contain a 'body' or 'subject' column.")

    norm = pd.DataFrame()
    norm["sender"] = df_up[sender_col].fillna("").astype(str) if sender_col else ""
    norm["subject"] = df_up[subject_col].fillna("").astype(str) if subject_col else ""
    norm["body"] = df_up[body_col].fillna("").astype(str) if body_col else ""
    norm["label"] = (
        df_up[label_col]
        .astype(str)
        .str.strip()
        .str.lower()
        .map(UPLOADED_LABEL_MAP)
    )
    norm = norm.dropna(subset=["label"]).copy()
    norm["label"] = norm["label"].astype(int)
    norm["source"] = "uploaded"
    log(f"[DATA] Uploaded dataset: {len(norm)} valid labeled rows")
    return norm


def load_and_merge(uploaded_path: str = None, mode: str = "merge") -> pd.DataFrame:
    """Merge original dataset, self-labelled predictions, human feedback, and/or uploaded dataset.

    Order matters: deduplication keeps the *last* copy of an email, so uploaded
    datasets / human feedback override earlier copies.
    """
    frames = []
    supervised_rows = 0

    if uploaded_path and mode == "replace":
        df_up = _load_uploaded_csv(uploaded_path)
        frames.append(df_up)
    else:
        # 1. Original dataset
        if os.path.exists(DATASET_PATH):
            df_orig = pd.read_csv(DATASET_PATH)
            log(f"[DATA] Original dataset: {len(df_orig)} rows")
            df_orig["source"] = "original"
            frames.append(df_orig)
            supervised_rows += len(df_orig)
        else:
            log("[WARN] Original dataset not found — training only on feedback/uploaded data.")

        # 2. Human feedback (counted for the auto-sample cap)
        df_fb = pd.DataFrame()
        if os.path.exists(FEEDBACK_PATH):
            df_fb = pd.read_csv(FEEDBACK_PATH)
            log(f"[DATA] Feedback dataset: {len(df_fb)} rows")
            supervised_rows += len(df_fb)

        # 3. Automatic self-labelled predictions (high confidence only)
        auto_cap = int(max(10, supervised_rows * AUTO_SAMPLE_RATIO))
        auto_rows = load_auto_rows(MIN_CONFIDENCE, limit=auto_cap)
        if auto_rows:
            log(f"[DATA] Auto-learning samples: {len(auto_rows)} "
                f"(confidence >= {round(MIN_CONFIDENCE * 100)}%, capped at {auto_cap})")
            frames.append(pd.DataFrame(auto_rows))

        # 4. Human feedback goes after auto-learning so it wins during deduplication
        if not df_fb.empty:
            df_fb = df_fb.copy()
            for column in ("sender", "subject", "body"):
                if column not in df_fb.columns:
                    df_fb[column] = ""
            df_fb["label"] = df_fb["correct_label"].map({"Phishing": 1, "Legitimate": 0})
            df_fb["source"] = "human_feedback"
            df_fb = df_fb[["sender", "subject", "body", "label", "source"]].copy()
            frames.append(df_fb)

        # 5. User-uploaded dataset (merged last so its labels take precedence)
        if uploaded_path:
            df_up = _load_uploaded_csv(uploaded_path)
            frames.append(df_up)

    if not frames:
        raise RuntimeError("No data found. Cannot retrain.")

    merged = pd.concat(frames, ignore_index=True)

    # Fill missing columns
    if "sender" not in merged.columns:
        merged["sender"] = ""
    merged.fillna("", inplace=True)

    # Deduplicate on (sender, subject, body); last copy wins (human feedback).
    before = len(merged)
    merged["_dedup_key"] = (
        merged["sender"].str.lower().str.strip() + "|" +
        merged["subject"].str.lower().str.strip() + "|" +
        merged["body"].str[:200].str.lower().str.strip()
    )
    merged = merged.drop_duplicates(subset=["_dedup_key"], keep="last").drop(columns=["_dedup_key"])
    after = len(merged)
    if before != after:
        log(f"[DATA] Removed {before - after} duplicate rows → {after} unique samples")

    # Validate labels
    merged["label"] = pd.to_numeric(merged["label"], errors="coerce")
    merged = merged[merged["label"].isin([0, 1])].copy()
    merged["label"] = merged["label"].astype(int)

    return merged


def balance_classes(df: pd.DataFrame) -> pd.DataFrame:
    """Upsample minority class to maintain balance (max 3:1 ratio)."""
    counts = df["label"].value_counts()
    if len(counts) < 2:
        return df
    majority_count = counts.max()
    minority_count = counts.min()
    ratio = majority_count / minority_count
    if ratio <= 3.0:
        return df  # Already balanced enough
    # Upsample minority
    minority_label = counts.idxmin()
    minority_df = df[df["label"] == minority_label]
    target_count = min(majority_count, minority_count * 3)
    upsampled = minority_df.sample(n=int(target_count), replace=True, random_state=42)
    majority_df = df[df["label"] != minority_label]
    balanced = pd.concat([majority_df, upsampled], ignore_index=True).sample(frac=1, random_state=42)
    log(f"[DATA] Class balancing: {counts.to_dict()} → balanced to avoid >{ratio:.1f}:1 ratio")
    return balanced


def retrain(uploaded_path: str = None, mode: str = "merge"):
    version = get_next_version()
    log(f"[START] KarnaKavach model retraining — version v{version}")

    # Load & merge data
    df = load_and_merge(uploaded_path=uploaded_path, mode=mode)
    df = balance_classes(df)

    n_legit = int((df["label"] == 0).sum())
    n_phish = int((df["label"] == 1).sum())
    log(f"[DATA] Final training set: {len(df)} samples ({n_legit} legitimate, {n_phish} phishing)")

    if len(df) < 10:
        raise RuntimeError("Insufficient data for retraining. Need at least 10 samples.")
    if n_legit == 0 or n_phish == 0:
        raise RuntimeError("Training set must include both Legitimate (0) and Phishing (1) samples.")

    # Feature extraction
    log("[FEATURES] Extracting features...")
    df["combined_text"] = df.apply(
        lambda row: extract_features(row["sender"], row["subject"], row["body"]), axis=1
    )

    X = df["combined_text"]
    y = df["label"]

    # Split
    test_size = 0.2 if len(df) >= 20 else 0.1
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=42, stratify=y
    )
    log(f"[SPLIT] Train: {len(X_train)}, Test: {len(X_test)}")

    # Vectorize
    log("[VECTORIZE] Fitting TF-IDF vectorizer...")
    vectorizer = get_vectorizer()
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec  = vectorizer.transform(X_test)

    # Train
    log("[TRAIN] Training Logistic Regression...")
    model = get_model()
    model.fit(X_train_vec, y_train)

    # Evaluate
    log("[EVAL] Evaluating model...")
    y_pred = model.predict(X_test_vec)
    y_prob = model.predict_proba(X_test_vec)[:, 1]

    acc  = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec  = float(recall_score(y_test, y_pred, zero_division=0))
    f1   = float(f1_score(y_test, y_pred, zero_division=0))
    auc  = float(roc_auc_score(y_test, y_prob)) if len(set(y_test)) > 1 else 0.0
    cm   = confusion_matrix(y_test, y_pred).tolist()

    log(f"[METRICS] Accuracy={acc:.4f} Precision={prec:.4f} Recall={rec:.4f} F1={f1:.4f} AUC={auc:.4f}")

    # Save versioned artifacts
    vec_path   = os.path.join(MODELS_DIR, f"tfidf_vectorizer_v{version}.pkl")
    model_path = os.path.join(MODELS_DIR, f"phishing_model_v{version}.pkl")
    _atomic_dump(vectorizer, vec_path)
    _atomic_dump(model, model_path)
    log(f"[SAVE] Versioned artifacts: phishing_model_v{version}.pkl, tfidf_vectorizer_v{version}.pkl")

    # Overwrite active artifacts (used by predict.py)
    _atomic_dump(vectorizer, os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl"))
    _atomic_dump(model, os.path.join(MODELS_DIR, "phishing_model.pkl"))
    log("[SAVE] Active model artifacts updated.")

    # Save metrics.json
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    source_counts = df["source"].value_counts().to_dict() if "source" in df.columns else {}
    metrics = {
        "version": version,
        "training_date": now,
        "dataset_size": len(df),
        "n_legitimate": n_legit,
        "n_phishing": n_phish,
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "roc_auc": round(auc, 4),
        "confusion_matrix": cm,
        "sources": {
            "original": int(source_counts.get("original", 0)),
            "human_feedback": int(source_counts.get("human_feedback", 0)),
            "auto_learning": int(source_counts.get("auto_learning", 0)),
        },
        "auto_learning_samples": int(source_counts.get("auto_learning", 0)),
        "trigger": os.environ.get("KARNA_AUTO_TRIGGER", "manual"),
    }

    # Load history and append
    history = []
    if os.path.exists(METRICS_PATH):
        try:
            with open(METRICS_PATH) as f:
                existing = json.load(f)
            history = existing.get("history", [existing] if "version" in existing else [])
        except Exception:
            pass
    history.append(metrics)

    full_metrics = {"current": metrics, "history": history}
    with open(METRICS_PATH, "w") as f:
        json.dump(full_metrics, f, indent=2)
    log(f"[SAVE] metrics.json updated.")

    # Update version.json
    with open(VERSION_PATH, "w") as f:
        json.dump({"current_version": version, "updated_at": now}, f, indent=2)

    log(f"[DONE] Retraining complete! Active model is now v{version}.")
    print(json.dumps({"success": True, "metrics": metrics}), flush=True)
    try:
        on_retrain_complete(success=True)
    except Exception as exc:  # never fail a successful training run over bookkeeping
        log(f"[WARN] Could not update learning state: {exc}")
    return metrics


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Retrain KarnaKavach phishing model")
    parser.add_argument("--uploaded", type=str, default=None, help="Path to user-uploaded CSV dataset")
    parser.add_argument("--mode", type=str, default="merge", choices=["merge", "replace"], help="Merge with base dataset or replace")
    args = parser.parse_args()

    try:
        retrain(uploaded_path=args.uploaded, mode=args.mode)
    except Exception as e:
        log(f"[ERROR] {e}")
        try:
            on_retrain_complete(success=False)
        except Exception:
            release_lock()
        print(json.dumps({"success": False, "error": str(e)}), flush=True)
        sys.exit(1)
    finally:
        release_lock()
