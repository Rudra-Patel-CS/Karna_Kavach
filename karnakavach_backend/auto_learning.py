"""
KarnaKavach — Continuous Learning Engine
========================================

The model no longer waits for feedback. Every prediction is captured as a
pseudo-labelled training sample, and the model retrains itself once enough
confident, self-consistent evidence has accumulated.

How it stays safe
-----------------
* Only high-confidence predictions are eligible for training.
* Rule-engine agreement is used as a sanity gate for hybrid predictions
  (a phishing prediction is ignored when the rule engine sees nothing wrong).
* Human (admin) feedback always wins: it is merged after automatic labels so
  deduplication keeps the human label, and auto samples are capped so they can
  never dominate the original dataset.
* Retraining runs in a detached process guarded by a lock file, so a burst of
  scans cannot start several trainers at once.

CLI
---
  python auto_learning.py status
  python auto_learning.py record     < prediction.json
  python auto_learning.py trigger    [--reason reason]
  python auto_learning.py complete
  python auto_learning.py reset
"""

from __future__ import annotations

import csv
import hashlib
import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BACKEND_DIR)
DATA_DIR = os.path.abspath(os.environ.get("KARNA_DATA_DIR") or BACKEND_DIR)

AUTO_PATH = os.path.join(DATA_DIR, "auto_labels.csv")
STATE_PATH = os.path.join(DATA_DIR, "auto_learning_state.json")
MODELS_DIR = os.path.join(DATA_DIR, "models")
LOCK_PATH = os.path.join(MODELS_DIR, ".retrain.lock")
LOG_PATH = os.path.join(DATA_DIR, "learning_engine.log")

AUTO_FIELDNAMES = [
    "id", "sender", "subject", "body", "urls",
    "predicted_label", "correct_label", "confidence",
    "label_verified", "timestamp", "source",
    "rule_score", "model_version", "agreement",
]

ENABLED = os.environ.get("KARNA_AUTO_LEARN", "1").strip() not in ("0", "false", "False", "off")


def _env_float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


MIN_CONFIDENCE = _env_float("KARNA_AUTO_MIN_CONFIDENCE", 0.82)
BATCH_SIZE = _env_int("KARNA_AUTO_BATCH_SIZE", 10)
FEEDBACK_BATCH = _env_int("KARNA_AUTO_FEEDBACK_BATCH", 1)
MAX_SAMPLES = _env_int("KARNA_AUTO_MAX_SAMPLES", 2000)
COOLDOWN_SECONDS = _env_int("KARNA_AUTO_COOLDOWN_SECONDS", 60)
LOCK_STALE_SECONDS = _env_int("KARNA_AUTO_LOCK_STALE_SECONDS", 900)


# ── Small utilities ───────────────────────────────────────────────────────────
def _now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _parse_time(value) -> float:
    if not value:
        return 0.0
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).timestamp()
    except (ValueError, TypeError):
        return 0.0


def _read_json(path: str, default):
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError):
        return default


def _write_json(path: str, payload) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = f"{path}.{os.getpid()}.tmp"
    with open(tmp, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2)
    os.replace(tmp, path)


def _default_state() -> dict:
    return {
        "predictions_seen": 0,
        "predictions_learned": 0,
        "feedback_since_retrain": 0,
        "retrain_count": 0,
        "last_retrain_started": None,
        "last_retrain_at": None,
        "last_reason": None,
        "last_error": None,
        "created_at": _now(),
    }


def _state() -> dict:
    data = _default_state()
    stored = _read_json(STATE_PATH, {})
    if isinstance(stored, dict):
        data.update(stored)
    return data


def _save_state(data: dict) -> None:
    _write_json(STATE_PATH, data)


def _make_id(sender: str, subject: str, body: str) -> str:
    raw = f"{sender.lower().strip()}|{subject.lower().strip()}|{body[:200].lower().strip()}"
    return hashlib.sha256(raw.encode("utf-8", "replace")).hexdigest()[:16]


def _clean(value, limit: int) -> str:
    if not isinstance(value, str):
        value = str(value or "")
    return " ".join(value.split())[:limit]


def _normalise_confidence(value) -> float:
    try:
        conf = float(value)
    except (TypeError, ValueError):
        return 0.0
    if conf > 1.0:
        conf = conf / 100.0
    return max(0.0, min(1.0, conf))


def _load_rows(path: str) -> list:
    if not os.path.exists(path):
        return []
    rows = []
    try:
        with open(path, "r", encoding="utf-8", newline="") as handle:
            for row in csv.DictReader(handle):
                if row.get("predicted_label") or row.get("correct_label"):
                    rows.append(row)
    except OSError:
        return []
    return rows


def _row_eligible(row: dict, min_confidence: float | None = None) -> bool:
    threshold = MIN_CONFIDENCE if min_confidence is None else min_confidence
    conf = _normalise_confidence(row.get("confidence"))
    if conf < threshold:
        return False
    if str(row.get("agreement", "")).strip().lower() == "false":
        return False
    label = (row.get("correct_label") or row.get("predicted_label") or "").strip()
    return label in ("Phishing", "Legitimate")


# ── Locking ───────────────────────────────────────────────────────────────────
def _lock_info() -> dict | None:
    data = _read_json(LOCK_PATH, None)
    return data if isinstance(data, dict) else None


def _lock_is_active() -> bool:
    info = _lock_info()
    if not info:
        return False
    age = time.time() - _parse_time(info.get("created_at"))
    return 0 <= age < LOCK_STALE_SECONDS


def release_lock() -> None:
    try:
        if os.path.exists(LOCK_PATH):
            os.remove(LOCK_PATH)
    except OSError:
        pass


def _acquire_lock(owner: str) -> bool:
    if _lock_is_active():
        return False
    os.makedirs(MODELS_DIR, exist_ok=True)
    try:
        fd = os.open(LOCK_PATH, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        # Stale lock from a crashed trainer — replace it.
        info = _lock_info()
        age = time.time() - _parse_time((info or {}).get("created_at"))
        if info and age >= LOCK_STALE_SECONDS:
            try:
                os.remove(LOCK_PATH)
            except OSError:
                return False
            return _acquire_lock(owner)
        return False
    except OSError:
        return False
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        json.dump({"owner": owner, "pid": os.getpid(), "created_at": _now()}, handle)
    return True


# ── Core API ──────────────────────────────────────────────────────────────────
def _pending_count(state: dict | None = None) -> int:
    state = state or _state()
    since = _parse_time(state.get("last_retrain_at"))
    pending = 0
    for row in _load_rows(AUTO_PATH):
        if _row_eligible(row) and _parse_time(row.get("timestamp")) > since:
            pending += 1
    return pending


def record_prediction(
    sender: str,
    subject: str,
    body: str,
    verdict: str,
    confidence,
    source: str = "ml_analyze",
    rule_score=None,
    model_version=None,
    urls=None,
) -> dict:
    """Store one self-labelled prediction and retrain when enough pile up."""
    if not ENABLED:
        return {"enabled": False, "logged": False, "retrain_started": False}

    label = (verdict or "").strip()
    if label not in ("Phishing", "Legitimate"):
        return {"enabled": True, "logged": False, "reason": "unsupported_verdict"}

    conf = _normalise_confidence(confidence)
    rule_value = None
    if rule_score is not None:
        try:
            rule_value = float(rule_score)
        except (TypeError, ValueError):
            rule_value = None

    # Self-consistency gate: the ML label must not contradict an obvious
    # rule-engine signal. This keeps self-training from amplifying mistakes.
    agreement = ""
    if rule_value is not None:
        agreement = "True" if (
            (label == "Phishing" and rule_value >= 25) or
            (label == "Legitimate" and rule_value < 60)
        ) else "False"

    sender = _clean(sender, 256)
    subject = _clean(subject, 512)
    body = (body or "")[:65536]
    entry_id = _make_id(sender, subject, body)

    rows = _load_rows(AUTO_PATH)
    known = {row.get("id") for row in rows}
    if entry_id in known:
        return {
            "enabled": True,
            "logged": False,
            "duplicate": True,
            "pending": _pending_count(),
            "retrain_started": False,
        }

    state = _state()
    state["predictions_seen"] = int(state.get("predictions_seen") or 0) + 1

    # Prune so a long-running deployment cannot grow the CSV without bound.
    if len(rows) >= MAX_SAMPLES:
        rows = rows[-MAX_SAMPLES:]
        try:
            with open(AUTO_PATH, "w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=AUTO_FIELDNAMES, extrasaction="ignore")
                writer.writeheader()
                writer.writerows(rows)
        except OSError:
            pass

    row = {
        "id": entry_id,
        "sender": sender,
        "subject": subject,
        "body": body,
        "urls": _clean(", ".join(urls) if isinstance(urls, list) else (urls or ""), 2048),
        "predicted_label": label,
        "correct_label": label,
        "confidence": round(conf, 4),
        "label_verified": "False",
        "timestamp": _now(),
        "source": _clean(source, 64),
        "rule_score": "" if rule_value is None else round(rule_value, 2),
        "model_version": "" if model_version is None else _clean(str(model_version), 32),
        "agreement": agreement,
    }

    try:
        file_exists = os.path.exists(AUTO_PATH)
        with open(AUTO_PATH, "a", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=AUTO_FIELDNAMES, extrasaction="ignore")
            if not file_exists:
                writer.writeheader()
            writer.writerow(row)
    except OSError as exc:
        state["last_error"] = f"auto-label write failed: {exc}"
        _save_state(state)
        return {"enabled": True, "logged": False, "error": str(exc)}

    eligible = _row_eligible(row)
    if eligible:
        state["predictions_learned"] = int(state.get("predictions_learned") or 0) + 1
    _save_state(state)

    pending = _pending_count(state)
    retrain = {"started": False}
    if pending >= BATCH_SIZE:
        retrain = trigger_retrain("auto_predictions")

    return {
        "enabled": True,
        "logged": True,
        "eligible": eligible,
        "pending": pending,
        "batch_size": BATCH_SIZE,
        "retrain_started": bool(retrain.get("started")),
    }


def maybe_retrain_on_feedback() -> dict:
    """Called after a human/admin feedback row is stored."""
    if not ENABLED:
        return {"started": False, "enabled": False}
    state = _state()
    state["feedback_since_retrain"] = int(state.get("feedback_since_retrain") or 0) + 1
    _save_state(state)
    if state["feedback_since_retrain"] >= FEEDBACK_BATCH:
        return trigger_retrain("admin_feedback")
    return {"started": False, "feedback_since_retrain": state["feedback_since_retrain"]}


def trigger_retrain(reason: str = "manual", force: bool = False) -> dict:
    """Launch the trainer in a detached process, once per cooldown window."""
    if not ENABLED and not force:
        return {"started": False, "enabled": False}

    state = _state()
    last_started = _parse_time(state.get("last_retrain_started"))
    if not force and last_started and (time.time() - last_started) < COOLDOWN_SECONDS:
        return {
            "started": False,
            "reason": "cooldown",
            "retry_in": int(COOLDOWN_SECONDS - (time.time() - last_started)),
        }

    if not _acquire_lock(f"auto_learning:{reason}"):
        return {"started": False, "reason": "locked", "retraining": True}

    script = os.path.join(BACKEND_DIR, "retrain_cli.py")
    if not os.path.exists(script):
        release_lock()
        return {"started": False, "error": "retrain_cli.py not found"}

    env = dict(os.environ)
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    env["KARNA_AUTO_TRIGGER"] = reason

    kwargs: dict = {"cwd": PROJECT_DIR, "env": env, "stdin": subprocess.DEVNULL}
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.DETACHED_PROCESS
    else:
        kwargs["start_new_session"] = True

    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(LOG_PATH, "a", encoding="utf-8") as log:
            log.write(f"\n===== auto retrain ({reason}) at {_now()} =====\n")
            log.flush()
            process = subprocess.Popen(
                [sys.executable, script], stdout=log, stderr=subprocess.STDOUT, **kwargs
            )
    except (OSError, ValueError) as exc:
        release_lock()
        state["last_error"] = str(exc)
        _save_state(state)
        return {"started": False, "error": str(exc)}

    state["last_retrain_started"] = _now()
    state["last_reason"] = reason
    state["last_error"] = None
    _save_state(state)
    _write_json(LOCK_PATH, {
        "owner": f"auto_learning:{reason}",
        "pid": process.pid,
        "created_at": _now(),
    })
    return {"started": True, "pid": process.pid, "reason": reason}


def on_retrain_complete(success: bool = True) -> None:
    """Reset the evidence window after a finished training run."""
    state = _state()
    state["last_retrain_at"] = _now()
    state["retrain_count"] = int(state.get("retrain_count") or 0) + (1 if success else 0)
    state["feedback_since_retrain"] = 0
    if success:
        state["last_error"] = None
    _save_state(state)
    release_lock()


def load_auto_rows(min_confidence: float | None = None, limit: int | None = None) -> list:
    """High-confidence pseudo-labelled rows, newest first, for training."""
    rows = []
    for row in _load_rows(AUTO_PATH):
        if not _row_eligible(row, min_confidence):
            continue
        label = (row.get("correct_label") or row.get("predicted_label") or "").strip()
        rows.append({
            "sender": row.get("sender", ""),
            "subject": row.get("subject", ""),
            "body": row.get("body", ""),
            "label": 1 if label == "Phishing" else 0,
            "timestamp": row.get("timestamp", ""),
            "source": "auto_learning",
        })
    rows.sort(key=lambda item: item.get("timestamp", ""), reverse=True)
    if limit is not None:
        rows = rows[:max(0, int(limit))]
    return rows


def status() -> dict:
    rows = _load_rows(AUTO_PATH)
    eligible = [row for row in rows if _row_eligible(row)]
    phishing = sum(1 for row in eligible if (row.get("correct_label") or "").strip() == "Phishing")
    state = _state()
    pending = _pending_count(state)
    last_retrain = state.get("last_retrain_at")
    lock = _lock_info()
    retraining = _lock_is_active()

    recent = []
    for row in list(reversed(rows))[:6]:
        recent.append({
            "verdict": row.get("correct_label") or row.get("predicted_label"),
            "confidence": round(_normalise_confidence(row.get("confidence")) * 100),
            "subject": (row.get("subject") or "")[:90],
            "source": row.get("source", ""),
            "at": row.get("timestamp", ""),
        })

    return {
        "enabled": ENABLED,
        "mode": "continuous",
        "min_confidence": round(MIN_CONFIDENCE * 100),
        "batch_size": BATCH_SIZE,
        "cooldown_seconds": COOLDOWN_SECONDS,
        "logged_samples": len(rows),
        "usable_samples": len(eligible),
        "pending_samples": pending,
        "phishing": phishing,
        "legitimate": len(eligible) - phishing,
        "predictions_seen": state.get("predictions_seen", 0),
        "retrain_count": state.get("retrain_count", 0),
        "last_retrain_at": last_retrain,
        "last_retrain_reason": state.get("last_reason"),
        "last_error": state.get("last_error"),
        "retraining": retraining,
        "retrain_pid": (lock or {}).get("pid") if retraining else None,
        "recent": recent,
    }


# ── CLI ───────────────────────────────────────────────────────────────────────
def _main(argv: list) -> int:
    command = argv[1] if len(argv) > 1 else "status"

    if command == "status":
        print(json.dumps(status()))
        return 0

    if command == "record":
        try:
            raw = sys.stdin.read().lstrip("\ufeff")
            data = json.loads(raw) if raw.strip() else {}
        except ValueError as exc:
            print(json.dumps({"error": f"Invalid JSON: {exc}"}))
            return 1
        result = record_prediction(
            data.get("sender", ""),
            data.get("subject", ""),
            data.get("body", ""),
            data.get("verdict", data.get("predicted_label", "")),
            data.get("confidence", 0),
            source=data.get("source", "cli"),
            rule_score=data.get("rule_score"),
            model_version=data.get("model_version"),
            urls=data.get("urls"),
        )
        print(json.dumps(result))
        return 0

    if command == "trigger":
        reason = "manual"
        if "--reason" in argv:
            index = argv.index("--reason")
            if index + 1 < len(argv):
                reason = argv[index + 1]
        print(json.dumps(trigger_retrain(reason, force="--force" in argv)))
        return 0

    if command == "complete":
        on_retrain_complete(success="--failed" not in argv)
        print(json.dumps(status()))
        return 0

    if command == "reset":
        on_retrain_complete(success=False)
        if os.path.exists(AUTO_PATH):
            os.remove(AUTO_PATH)
        _save_state(_default_state())
        print(json.dumps(status()))
        return 0

    print(json.dumps({"error": f"Unknown command: {command}"}))
    return 1


if __name__ == "__main__":
    if hasattr(sys.stdin, "reconfigure"):
        sys.stdin.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    sys.exit(_main(sys.argv))
