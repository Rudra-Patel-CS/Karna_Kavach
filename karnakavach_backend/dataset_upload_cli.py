"""
KarnaKavach — Dataset Upload & Multi-CSV ZIP Preprocessor
Accepts a single .csv file or a .zip archive containing multiple .csv files.
Normalizes columns and labels, deduplicates rows, and writes a clean
unified training CSV (sender, subject, body, label) ready for retrain_cli.py.

Usage:
  python dataset_upload_cli.py <input_path> <output_csv_path> [original_filename]
"""

import json
import os
import sys
import zipfile
import pandas as pd

LABEL_MAP = {
    "phishing": 1,
    "phish": 1,
    "spam": 1,
    "suspicious": 1,
    "malicious": 1,
    "scam": 1,
    "fraud": 1,
    "1": 1,
    "1.0": 1,
    "true": 1,
    "yes": 1,
    "legitimate": 0,
    "legit": 0,
    "ham": 0,
    "safe": 0,
    "clean": 0,
    "normal": 0,
    "benign": 0,
    "0": 0,
    "0.0": 0,
    "false": 0,
    "no": 0,
}

SENDER_ALIASES = ("sender", "from", "from_email", "sender_email", "email_from")
SUBJECT_ALIASES = ("subject", "title", "email_subject")
BODY_ALIASES = ("body", "text", "content", "message", "email_text", "email_body", "payload",
                "email_content", "emailcontent", "raw_email", "raw_text", "email", "html")
LABEL_ALIASES = ("label", "class", "target", "correct_label", "correctlabel", "spam", "category", "type",
                 "phish_label", "phishlabel", "is_phishing", "is_phish", "phishing_label")
URL_ALIASES = ("url_raw", "url", "link", "urls", "uri")


def _find_col(col_map: dict, aliases: tuple[str, ...]) -> str | None:
    for alias in aliases:
        if alias in col_map:
            return col_map[alias]
    return None


def _expand_json_content(norm: pd.DataFrame) -> pd.DataFrame:
    """Expand rows whose content column is a JSON object.

    Some datasets (e.g. ``email_content``) store ``{"sender": ..., "subject":
    ..., "body": ...}``. When the flat columns are empty, pull values out of
    the JSON blob so those rows stay usable.
    """
    def parse(value):
        if value is None:
            return {}
        text = str(value).strip()
        if not text.startswith("{"):
            return {}
        try:
            parsed = json.loads(text)
        except (ValueError, TypeError):
            return {}
        return parsed if isinstance(parsed, dict) else {}

    def pick(mapping, aliases):
        if not isinstance(mapping, dict):
            return ""
        lookup = {str(k).lower().strip(): v for k, v in mapping.items()}
        for alias in aliases:
            value = lookup.get(alias)
            if value not in (None, ""):
                return str(value).strip()
        return ""

    def first_line(text: str) -> str:
        if not text:
            return ""
        line = text.splitlines()[0].strip()
        return line if 0 < len(line) <= 160 else ""

    parsed_values = norm["body"].map(parse) if len(norm) else []
    if not any(isinstance(p, dict) and p for p in parsed_values):
        return norm

    extracted_sender = [pick(p, SENDER_ALIASES) for p in parsed_values]
    extracted_subject = [pick(p, SUBJECT_ALIASES) for p in parsed_values]
    extracted_body = [pick(p, BODY_ALIASES) for p in parsed_values]

    norm["sender"] = norm["sender"].where(norm["sender"].str.strip() != "",
                                          pd.Series(extracted_sender, index=norm.index).astype(str))
    norm["subject"] = norm["subject"].where(norm["subject"].str.strip() != "",
                                            pd.Series(extracted_subject, index=norm.index).astype(str))
    norm["body"] = norm["body"].where(norm["body"].str.strip() != "",
                                      pd.Series(extracted_body, index=norm.index).astype(str))
    return norm


def _normalize_dataframe(df: pd.DataFrame, source_name: str) -> tuple[pd.DataFrame, str | None]:
    if df.empty:
        return pd.DataFrame(), f"{source_name}: empty CSV"

    col_map = {str(c).lower().strip(): c for c in df.columns}
    sender_col = _find_col(col_map, SENDER_ALIASES)
    subject_col = _find_col(col_map, SUBJECT_ALIASES)
    body_col = _find_col(col_map, BODY_ALIASES)
    label_col = _find_col(col_map, LABEL_ALIASES)
    url_col = _find_col(col_map, URL_ALIASES)

    if not label_col:
        return pd.DataFrame(), (
            f"{source_name}: missing label column "
            "(expected one of: label, phish_label, is_phishing, class, target)"
        )
    if not body_col and not subject_col and not url_col:
        return pd.DataFrame(), (
            f"{source_name}: missing content column "
            "(expected one of: body, email_content, text, content, subject, url_raw)"
        )

    norm = pd.DataFrame()
    norm["sender"] = df[sender_col].fillna("").astype(str) if sender_col else ""
    norm["subject"] = df[subject_col].fillna("").astype(str) if subject_col else ""
    norm["body"] = df[body_col].fillna("").astype(str) if body_col else ""
    norm["label"] = (
        df[label_col]
        .astype(str)
        .str.strip()
        .str.lower()
        .map(LABEL_MAP)
    )

    # Drop rows with unmapped labels or empty text
    norm = norm.dropna(subset=["label"]).copy()
    norm["label"] = norm["label"].astype(int)

    norm = _expand_json_content(norm)

    if url_col:
        urls = df.loc[norm.index, url_col].fillna("").astype(str).str.strip()
        needs_url = urls.str.len() > 0
        missing_body = norm["body"].str.strip() == ""
        norm.loc[missing_body & needs_url, "body"] = urls[missing_body & needs_url]
        missing_subject = norm["subject"].str.strip() == ""
        norm.loc[missing_subject & needs_url, "subject"] = urls[missing_subject & needs_url]

    no_subject = norm["subject"].str.strip() == ""
    derived = norm["body"].map(lambda text: text.splitlines()[0].strip() if text else "")
    short = derived.str.len().between(1, 160)
    norm.loc[no_subject & short, "subject"] = derived[no_subject & short]

    has_text = (norm["subject"].str.strip().str.len() > 0) | (norm["body"].str.strip().str.len() > 0)
    norm = norm[has_text].copy()

    if norm.empty:
        return pd.DataFrame(), f"{source_name}: no valid labeled rows"

    return norm[["sender", "subject", "body", "label"]], None


def process_upload(input_path: str, output_csv_path: str, original_filename: str = "",
                   max_rows: int = 0) -> dict:
    if not os.path.exists(input_path):
        return {"success": False, "error": "Uploaded file not found."}

    display_name = original_filename or os.path.basename(input_path)
    is_zip = display_name.lower().endswith(".zip") or zipfile.is_zipfile(input_path)
    if max_rows <= 0:
        max_rows = int(os.environ.get("KARNA_MAX_UPLOAD_ROWS", "120000"))

    frames: list[pd.DataFrame] = []
    processed_files: list[str] = []
    skipped_files: list[str] = []
    rows_seen = 0
    capped = False

    def read_chunks(handle, name: str, limit: int, encoding: str = "utf-8"):
        """Yield normalized frames in bounded chunks to keep memory flat."""
        nonlocal rows_seen, capped
        file_rows = 0
        try:
            reader = pd.read_csv(handle, chunksize=5000, encoding=encoding,
                                 encoding_errors="replace")
        except TypeError:  # older pandas without encoding_errors
            reader = pd.read_csv(handle, chunksize=5000, encoding=encoding)
        for chunk in reader:
            norm_df, err = _normalize_dataframe(chunk, name)
            if err:
                skipped_files.append(err)
                continue
            if norm_df.empty:
                continue
            take = min(len(norm_df), limit - file_rows, max_rows - rows_seen)
            if take <= 0:
                capped = True
                return
            if take < len(norm_df):
                norm_df = norm_df.iloc[:take].copy()
                capped = True
            frames.append(norm_df)
            rows_seen += len(norm_df)
            file_rows += len(norm_df)
            if rows_seen >= max_rows or file_rows >= limit:
                capped = True
                return

    if is_zip:
        try:
            with zipfile.ZipFile(input_path, "r") as zf:
                csv_members = [
                    info for info in zf.infolist()
                    if not info.is_dir()
                    and info.filename.lower().endswith(".csv")
                    and "__macosx" not in info.filename.lower()
                    and not os.path.basename(info.filename).startswith("._")
                ]
                if not csv_members:
                    return {"success": False, "error": "ZIP archive does not contain any .csv files."}

                per_file = max(1, max_rows // max(1, len(csv_members)))
                for info in csv_members:
                    if rows_seen >= max_rows:
                        capped = True
                        break
                    name = os.path.basename(info.filename)
                    try:
                        with zf.open(info.filename) as raw:
                            read_chunks(raw, name, per_file)
                        processed_files.append(name)
                    except Exception as exc:
                        skipped_files.append(f"{name}: {exc}")
        except zipfile.BadZipFile:
            return {"success": False, "error": "Invalid or corrupted ZIP archive."}
    else:
        try:
            read_chunks(input_path, display_name, max_rows)
            processed_files.append(display_name)
        except Exception as exc:
            return {"success": False, "error": f"Failed to parse CSV: {exc}"}

    if not frames:
        details = "; ".join(skipped_files[:3])
        return {
            "success": False,
            "error": f"No valid CSV datasets found. {details}".strip(),
        }

    merged = pd.concat(frames, ignore_index=True)
    merged.fillna("", inplace=True)

    # Deduplicate across all uploaded CSVs
    before = len(merged)
    merged["_dedup_key"] = (
        merged["sender"].str.lower().str.strip() + "|" +
        merged["subject"].str.lower().str.strip() + "|" +
        merged["body"].str[:200].str.lower().str.strip()
    )
    merged = merged.drop_duplicates(subset=["_dedup_key"], keep="last").drop(columns=["_dedup_key"])
    dups_removed = before - len(merged)

    n_phishing = int((merged["label"] == 1).sum())
    n_legit = int((merged["label"] == 0).sum())

    os.makedirs(os.path.dirname(os.path.abspath(output_csv_path)), exist_ok=True)
    merged.to_csv(output_csv_path, index=False, encoding="utf-8")

    return {
        "success": True,
        "filename": display_name,
        "is_zip": is_zip,
        "csv_files_count": len(processed_files),
        "csv_files": processed_files,
        "skipped_files": skipped_files,
        "rows": len(merged),
        "n_phishing": n_phishing,
        "n_legitimate": n_legit,
        "dups_removed": dups_removed,
        "capped": capped,
        "max_rows": max_rows,
    }


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    if len(sys.argv) < 3:
        print(json.dumps({"success": False, "error": "Usage: dataset_upload_cli.py <input> <output_csv> [filename] [max_rows]"}))
        sys.exit(1)

    in_path = sys.argv[1]
    out_path = sys.argv[2]
    orig_name = sys.argv[3] if len(sys.argv) > 3 else ""
    max_rows = int(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4].isdigit() else 0

    result = process_upload(in_path, out_path, orig_name, max_rows)
    print(json.dumps(result))
    if not result.get("success"):
        sys.exit(1)
