"""Dependency-free dataset upload processor (CSV or multi-CSV ZIP).

This is the serverless fallback used when pandas is unavailable. It mirrors
dataset_upload_cli.py: normalizes columns/labels, deduplicates, caps rows and
writes a clean CSV (sender, subject, body, label).

Usage:
  python dataset_upload_lite.py <input_path> <output_csv_path> [filename] [max_rows]
"""
import csv
import io
import json
import os
import sys
import zipfile

LABEL_MAP = {
    "phishing": 1, "phish": 1, "spam": 1, "suspicious": 1, "malicious": 1,
    "scam": 1, "fraud": 1, "1": 1, "1.0": 1, "true": 1, "yes": 1,
    "legitimate": 0, "legit": 0, "ham": 0, "safe": 0, "clean": 0,
    "normal": 0, "benign": 0, "0": 0, "0.0": 0, "false": 0, "no": 0,
}

SENDER_ALIASES = ("sender", "from", "from_email", "sender_email", "email_from")
SUBJECT_ALIASES = ("subject", "title", "email_subject")
BODY_ALIASES = ("body", "text", "content", "message", "email_text", "email_body", "payload",
                "email_content", "emailcontent", "raw_email", "raw_text", "email", "html")
LABEL_ALIASES = ("label", "class", "target", "correct_label", "correctlabel", "spam", "category", "type",
                 "phish_label", "phishlabel", "is_phishing", "is_phish", "phishing_label")
URL_ALIASES = ("url_raw", "url", "link", "urls", "uri")


def _parse_json_object(value):
    text = _normalize_text(value)
    if not text.startswith("{"):
        return {}
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else {}
    except (ValueError, TypeError):
        return {}


def _pick(mapping, aliases):
    if not isinstance(mapping, dict):
        return ""
    lookup = {str(k).lower().strip(): v for k, v in mapping.items()}
    for alias in aliases:
        if alias in lookup and lookup[alias] not in (None, ""):
            return lookup[alias]
    return ""


def _find_col(columns, aliases):
    lookup = {str(c).lower().strip(): c for c in columns}
    for alias in aliases:
        if alias in lookup:
            return lookup[alias]
    return None


def _normalize_text(value) -> str:
    return "" if value is None else str(value).strip()


def _iter_normalized(handle, source_name, limit):
    """Yield normalized rows from a text handle, capped at limit rows."""
    try:
        reader = csv.DictReader(handle)
        columns = reader.fieldnames or []
    except Exception as exc:
        raise ValueError(f"{source_name}: {exc}")

    sender_col = _find_col(columns, SENDER_ALIASES)
    subject_col = _find_col(columns, SUBJECT_ALIASES)
    body_col = _find_col(columns, BODY_ALIASES)
    label_col = _find_col(columns, LABEL_ALIASES)
    url_col = _find_col(columns, URL_ALIASES)

    if not label_col:
        raise ValueError(
            f"{source_name}: missing label column "
            "(expected one of: label, phish_label, is_phishing, class, target)"
        )
    if not body_col and not subject_col and not url_col:
        raise ValueError(
            f"{source_name}: missing content column "
            "(expected one of: body, email_content, text, content, subject, url_raw)"
        )

    count = 0
    for row in reader:
        raw_label = _normalize_text(row.get(label_col)).lower()
        label = LABEL_MAP.get(raw_label)
        if label is None:
            continue

        sender = _normalize_text(row.get(sender_col)) if sender_col else ""
        subject = _normalize_text(row.get(subject_col)) if subject_col else ""
        body = _normalize_text(row.get(body_col)) if body_col else ""
        url = _normalize_text(row.get(url_col)) if url_col else ""

        # Some datasets store a JSON blob (e.g. {"sender": ..., "subject": ...,
        # "body": ...}) in the content column. Expand it when possible.
        if body.startswith("{"):
            parsed = _parse_json_object(body)
            if parsed:
                sender = sender or _normalize_text(_pick(parsed, SENDER_ALIASES))
                subject = subject or _normalize_text(_pick(parsed, SUBJECT_ALIASES))
                extracted = _normalize_text(_pick(parsed, BODY_ALIASES))
                if extracted:
                    body = extracted
        elif body and not subject:
            # Plain-text content: use its first line as a lightweight subject.
            first_line = body.splitlines()[0].strip()
            if 0 < len(first_line) <= 160:
                subject = first_line

        if url and url not in body:
            body = f"{body}\nURL: {url}".strip() if body else url
        if not subject:
            subject = url

        if not subject and not body:
            continue
        yield {
            "sender": sender,
            "subject": subject,
            "body": body,
            "label": label,
        }
        count += 1
        if count >= limit:
            return


def process_upload(input_path, output_csv_path, original_filename="", max_rows=0):
    if not os.path.exists(input_path):
        return {"success": False, "error": "Uploaded file not found."}

    display_name = original_filename or os.path.basename(input_path)
    is_zip = display_name.lower().endswith(".zip") or zipfile.is_zipfile(input_path)
    if max_rows <= 0:
        max_rows = int(os.environ.get("KARNA_MAX_UPLOAD_ROWS", "120000"))

    processed_files = []
    skipped_files = []
    deduped = {}
    rows_seen = 0
    capped = False

    def consume(handle, name, limit):
        nonlocal rows_seen, capped
        try:
            for row in _iter_normalized(handle, name, limit):
                key = (
                    row["sender"].lower().strip() + "|" +
                    row["subject"].lower().strip() + "|" +
                    row["body"][:200].lower().strip()
                )
                deduped[key] = row
                rows_seen += 1
        except ValueError as exc:
            skipped_files.append(str(exc))
            return 0
        return 1

    if is_zip:
        try:
            with zipfile.ZipFile(input_path, "r") as archive:
                members = [
                    info for info in archive.infolist()
                    if not info.is_dir()
                    and info.filename.lower().endswith(".csv")
                    and "__macosx" not in info.filename.lower()
                    and not os.path.basename(info.filename).startswith("._")
                ]
                if not members:
                    return {"success": False, "error": "ZIP archive does not contain any .csv files."}

                per_file = max(1, max_rows // max(1, len(members)))
                for info in members:
                    if rows_seen >= max_rows:
                        capped = True
                        break
                    name = os.path.basename(info.filename)
                    before = rows_seen
                    try:
                        with archive.open(info.filename) as raw:
                            text = io.TextIOWrapper(raw, encoding="utf-8-sig", errors="replace", newline="")
                            ok = consume(text, name, per_file)
                        if ok:
                            processed_files.append(name)
                        if rows_seen - before >= per_file:
                            capped = True
                    except Exception as exc:
                        skipped_files.append(f"{name}: {exc}")
        except zipfile.BadZipFile:
            return {"success": False, "error": "Invalid or corrupted ZIP archive."}
    else:
        try:
            with open(input_path, "r", encoding="utf-8-sig", errors="replace", newline="") as handle:
                if not consume(handle, display_name, max_rows):
                    return {"success": False, "error": skipped_files[-1] if skipped_files else "Failed to parse CSV."}
            processed_files.append(display_name)
        except Exception as exc:
            return {"success": False, "error": f"Failed to parse CSV: {exc}"}

    if not deduped:
        details = "; ".join(skipped_files[:3])
        return {"success": False, "error": f"No valid CSV datasets found. {details}".strip()}

    rows = list(deduped.values())
    if len(rows) > max_rows:
        rows = rows[:max_rows]
        capped = True

    os.makedirs(os.path.dirname(os.path.abspath(output_csv_path)), exist_ok=True)
    with open(output_csv_path, "w", encoding="utf-8", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=["sender", "subject", "body", "label"])
        writer.writeheader()
        writer.writerows(rows)

    n_phishing = sum(1 for row in rows if row["label"] == 1)
    return {
        "success": True,
        "filename": display_name,
        "is_zip": is_zip,
        "csv_files_count": len(processed_files),
        "csv_files": processed_files,
        "skipped_files": skipped_files,
        "rows": len(rows),
        "n_phishing": n_phishing,
        "n_legitimate": len(rows) - n_phishing,
        "dups_removed": max(0, rows_seen - len(rows)),
        "capped": capped,
        "max_rows": max_rows,
        "engine": "lite",
    }


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if len(sys.argv) < 3:
        print(json.dumps({"success": False, "error": "Usage: dataset_upload_lite.py <input> <output_csv> [filename] [max_rows]"}))
        sys.exit(1)

    in_path = sys.argv[1]
    out_path = sys.argv[2]
    orig_name = sys.argv[3] if len(sys.argv) > 3 else ""
    max_rows = int(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4].isdigit() else 0
    result = process_upload(in_path, out_path, orig_name, max_rows)
    print(json.dumps(result))
    if not result.get("success"):
        sys.exit(1)
