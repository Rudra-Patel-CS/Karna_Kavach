# 07 — MACHINE LEARNING SYSTEM
## KarnaKavach — Complete ML Implementation Analysis

---

## 1. Model Overview

| Attribute | Value | Evidence |
|---|---|---|
| Algorithm | Logistic Regression | `karnakavach_backend/models/classifier.py` L22 |
| Vectorizer | TF-IDF | `karnakavach_backend/models/classifier.py` L12 |
| Problem type | Binary classification | label 0 (Legitimate), label 1 (Phishing) |
| Training framework | scikit-learn | `requirements.txt` |
| Serialization | joblib (.pkl) | `models/classifier.py` L31-L32 |
| Current version | v2 | `models/version.json` |
| Classification threshold | 0.60 | `inference/predict.py` L24 |

---

## 2. TF-IDF Vectorizer Configuration

**File:** `models/classifier.py` L12-L20

```python
TfidfVectorizer(
    max_features=8000,      # Maximum vocabulary size
    ngram_range=(1, 3),     # Unigrams, bigrams, and trigrams
    stop_words='english',   # Remove common English words
    sublinear_tf=True,      # TF = 1 + log(tf) — dampens high-frequency dominance
    min_df=1,               # Include all tokens (no minimum document frequency)
    analyzer='word',        # Word-level tokenization (not character)
)
```

### Key Design Decisions

**max_features=8000:** Limits vocabulary to 8000 most frequent terms. For 138 training samples, this vocabulary is almost certainly much larger than needed, potentially contributing to overfitting.

**ngram_range=(1,3):** Captures trigrams like "click here immediately" or "verify your account". Critical for phrase-level phishing pattern detection.

**sublinear_tf=True:** Applies logarithmic scaling to term frequency, preventing very common words from dominating the feature space.

**min_df=1:** Includes even hapax legomena (words appearing once). With 138 training samples, this means many one-off words are in the vocabulary, another overfitting risk.

---

## 3. Logistic Regression Configuration

**File:** `models/classifier.py` L22-L28

```python
LogisticRegression(
    class_weight='balanced',  # Compensates for class imbalance (89 legit vs 49 phishing)
    max_iter=2000,            # Maximum optimization iterations
    C=0.8,                    # Inverse regularization strength (lower = more regularization)
    solver='lbfgs',           # Limited-memory BFGS optimizer
)
```

### Key Design Decisions

**class_weight='balanced':** Automatically adjusts sample weights inversely proportional to class frequencies. With 89 legitimate and 49 phishing samples, phishing samples are weighted ~1.82x higher (89/49).

**C=0.8:** Comment in code says "slightly stronger regularisation to reduce overfitting" (vs default C=1.0). This is a necessary but insufficient measure given the tiny dataset.

**lbfgs:** Suitable for small-to-medium datasets. Works well with L2 regularization (the default for scikit-learn LogisticRegression).

---

## 4. Training Dataset

**File:** `karnakavach_backend/dataset.csv` (17.6KB)  
**Format:** CSV with columns: sender, subject, body, label (0=Legitimate, 1=Phishing)

### Dataset Statistics (from metrics.json v2)

| Metric | Value |
|---|---|
| Total samples | 138 |
| Legitimate samples | 89 (64.5%) |
| Phishing samples | 49 (35.5%) |
| Train/test split | 80/20 (stratified) |
| Train samples | 110 |
| Test samples | 28 |

### Dataset Characteristics (inferred)

Based on file size (17.6KB for 138 samples) and the presence of real email examples in evaluate_model.py:
- Samples likely include institution-specific emails (CHARUSAT university, NPTEL, Google Classroom)
- Phishing samples likely include standard phishing templates (PayPal, Apple ID, lottery, scholarship)
- The dataset is manually curated, not sourced from a public benchmark dataset

### Known Dataset Quality Issues

1. **Size:** 138 samples is extremely small for NLP classification
2. **Domain specificity:** Likely contains India-specific institutional emails (CHARUSAT, NPTEL, charotar.ac.in)
3. **Test set too small:** 28 test samples means each percentage point of accuracy represents only 0.28 samples
4. **No external validation set:** Only one train/test split; no k-fold cross-validation
5. **Imbalance:** 64.5% legitimate vs 35.5% phishing (mitigated by class_weight='balanced')

---

## 5. Training Pipeline

### Training via retrain.py (Full Pipeline)

**File:** `karnakavach_backend/retrain.py`

**Step 1 — Build merged dataset (dataset_builder.py):**
- Load original `dataset.csv`
- Load `feedback_dataset.csv` (user feedback)
- Validate records (subject+body length > 3)
- Deduplicate by SHA-256 hash of `sender|subject|body[:200]`
- Save `merged_dataset.csv`

**Step 2 — Load merged dataset:**
- Read `merged_dataset.csv` with pandas
- Fill NaN values with ""

**Step 3 — Feature extraction:**
```python
df["combined_text"] = df.apply(
    lambda r: extract_features(r["sender"], r["subject"], r["body"]), axis=1
)
```

**Step 4 — Train/test split:**
```python
test_size = 0.2 if len(df) >= 20 else 0.1
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=test_size, random_state=42, stratify=y
)
```

**Step 5 — Vectorize:**
```python
vectorizer = get_vectorizer()
X_train_vec = vectorizer.fit_transform(X_train)  # Fit on train only
X_test_vec  = vectorizer.transform(X_test)        # Transform test
```

**Step 6 — Train:**
```python
model = get_model()
model.fit(X_train_vec, y_train)
```

**Step 7 — Evaluate:**
```python
y_pred = model.predict(X_test_vec)
y_prob = model.predict_proba(X_test_vec)[:, 1]
# Computes: accuracy, precision, recall, f1, roc_auc, confusion_matrix
```

**Step 8 — Save:**
- Backup existing `.pkl` to `phishing_model_backup.pkl` / `tfidf_vectorizer_backup.pkl`
- Save new models as active: `phishing_model.pkl`, `tfidf_vectorizer.pkl`
- Update `metrics.json` with new metrics + append old metrics to history
- Note: retrain_cli.py also saves versioned artifacts (phishing_model_vN.pkl)

**Step 9 — SSE progress:** Each log() call sends a progress line to the UI in real time.

---

## 6. Class Balancing in retrain_cli.py

**File:** `karnakavach_backend/retrain_cli.py` L101-L119

```python
def balance_classes(df):
    """Upsample minority class to maintain balance (max 3:1 ratio)."""
    ratio = majority_count / minority_count
    if ratio <= 3.0:
        return df  # Already balanced enough
    # Upsample minority via sampling with replacement
    upsampled = minority_df.sample(n=int(target_count), replace=True, random_state=42)
    ...
```

This upsample-based balancing is applied in `retrain_cli.py` but NOT in `retrain.py`. The two retraining scripts have slightly different implementations.

---

## 7. Model Versioning

### Artifact Files

| File | Description |
|---|---|
| `models/phishing_model.pkl` | Active model (used by predict.py) |
| `models/tfidf_vectorizer.pkl` | Active vectorizer (used by predict.py) |
| `models/phishing_model_v1.pkl` | V1 archive |
| `models/phishing_model_v2.pkl` | V2 archive |
| `models/tfidf_vectorizer_v1.pkl` | V1 vectorizer archive |
| `models/tfidf_vectorizer_v2.pkl` | V2 vectorizer archive |
| `models/phishing_model_backup.pkl` | Pre-retrain backup |
| `models/tfidf_vectorizer_backup.pkl` | Pre-retrain vectorizer backup |
| `models/version.json` | Current active version + date |
| `models/metrics.json` | Current metrics + history |

### version.json
```json
{
  "current_version": 2,
  "updated_at": "2026-08-01T19:02:24.982247Z"
}
```

### metrics.json Structure
```json
{
    "current": { version, training_date, dataset_size, n_legitimate, n_phishing,
                 accuracy, precision, recall, f1_score, roc_auc, confusion_matrix },
    "history": [{ ...version1_metrics }, { ...version2_metrics }]
}
```

---

## 8. Reported Model Performance

### Version 2 (Current)

| Metric | Value | Notes |
|---|---|---|
| Accuracy | 1.0000 (100%) | On 28-sample test set |
| Precision | 1.0000 (100%) | |
| Recall | 1.0000 (100%) | |
| F1 Score | 1.0000 (100%) | |
| ROC-AUC | 1.0000 (100%) | |
| Confusion Matrix | [[18,0],[0,10]] | 18 true legit, 10 true phish, 0 errors |
| Test set size | 28 | |

### Version 1 (Historical)

| Metric | Value |
|---|---|
| Accuracy | 0.9615 (96.15%) |
| Precision | 1.0000 (100%) |
| Recall | 0.8889 (88.89%) |
| F1 Score | 0.9412 (94.12%) |
| ROC-AUC | 0.9935 (99.35%) |
| Confusion Matrix | [[17,0],[1,8]] |
| Test set size | 26 |

### CRITICAL ACADEMIC ANALYSIS

The progression from V1 (96.15% accuracy) to V2 (100% accuracy) on a 28-sample test set is **NOT evidence of genuine improvement**. It more likely reflects:

1. **Statistical noise** — adding 8 samples changed the test set composition
2. **Overfitting** — the model has essentially memorized the training data
3. **Test set contamination** — if feedback samples were collected after initial testing, they may contain distribution characteristics that match training data
4. **Tiny test set invalidity** — with only 28 samples, a single misclassification changes accuracy by 3.57%

**For an academic report, the honest statement is:** "The model achieved 100% accuracy on an internal hold-out set of 28 samples. However, given the dataset size of 138 total samples, these metrics cannot be used to draw conclusions about generalization performance. Real-world evaluation on a larger, independently collected test set is necessary."

---

## 9. Model Loading and Inference (predict.py)

**File:** `karnakavach_backend/inference/predict.py`

```python
PHISHING_THRESHOLD = 0.60
MODEL_LOADED = False
vectorizer = None
model = None

def _load_models():
    global vectorizer, model, MODEL_LOADED
    if not MODEL_LOADED:
        vectorizer, model = load_artifacts()  # joblib.load
        MODEL_LOADED = True
```

**Lazy loading:** Models are loaded on first call, not at import time. For subprocess execution (each call is a separate process), this means the model is loaded fresh for every API call.

> **Performance Note:** Loading 214KB vectorizer + 37KB model from disk on every API call adds latency. For a production system, a persistent Python server (FastAPI) would be significantly faster. The subprocess architecture prioritizes simplicity over performance.

---

## 10. Feedback Collection and Retraining Loop

```
User analyzes email -> Gets prediction -> Disagrees with result
    -> Submits feedback (correct_label)
    -> POST /api/ml-feedback -> feedback_cli.py
    -> Appends to feedback_dataset.csv

[Later]
User/Admin triggers retrain:
    POST /api/ml-retrain (SSE stream)
    -> retrain_cli.py:
        1. Load dataset.csv + feedback_dataset.csv
        2. Merge + deduplicate
        3. Extract features
        4. TF-IDF fit + LogReg train
        5. Evaluate on 20% hold-out
        6. Save new model artifacts
        7. Update metrics.json + version.json
    -> Stream progress to UI
    -> Model is now updated
```

### Auto-Retrain Threshold
- Configured via `POST /api/ml-settings { autoRetrainThreshold: N }`
- Stored in `karnakavach_ml_settings.json`
- `ml_status_cli.py` checks: if `feedback_stats.total >= autoRetrainThreshold`, sets `should_auto_retrain: true`
- The actual auto-retrain trigger must be checked by the frontend (MLCenter.tsx); server does NOT automatically retrain

---

## 11. Built-In Test Cases (evaluate_model.py)

**File:** `karnakavach_backend/evaluate_model.py` L24-L100

10 built-in test cases covering:

| ID | Expected | Sender | Subject |
|---|---|---|---|
| 01 | Legitimate | no-reply@classroom.google.com | New announcement |
| 02 | Legitimate | classroom.google.com | CHARUSAT course offer |
| 03 | Phishing | paypal-secure-update.com | Urgent: Verify account NOW |
| 04 | Phishing | lottery-winner-2025.com | You have won $1,000,000! |
| 05 | Legitimate | hr@charusat.ac.in | Holiday list for 2025 |
| 06 | Phishing | apple-id-locked.com | Apple ID suspended |
| 07 | Legitimate | no-reply@github.com | Your repository was starred |
| 08 | Phishing | free-grant-claim.net | Scholarship grant |
| 09 | Legitimate | alerts@nptel.ac.in | NPTEL course enrollment |
| 10 | Phishing | account-confirm-secure.net | Confirm your account now |

These test cases represent clear-cut phishing vs. legitimate emails and do not test edge cases or adversarial inputs.

---

## 12. Dataset Quality Analysis (dataset_builder.py)

**Quality Score Formula:**
```python
q = 100
if total_clean < 50:   q -= 30   # Very small dataset
elif total_clean < 100: q -= 10  # Small dataset
if imbalance_warn:     q -= 20   # >80% one class
if invalid_count > total_raw * 0.2: q -= 10  # >20% invalid records
quality_score = max(0, q)
```

For 138 samples (>=100), not severely imbalanced (64.5/35.5), 0 invalid:
- **Expected quality score: 100** (100 - 0 = 100, since 138 >= 100 and balance < 80%)

This quality score does NOT account for dataset representativeness, geographic bias, language diversity, or sample quality.

---

## 13. Trusted Domains List

The `extractor.py` contains a hardcoded list of trusted domains. Key examples:

```python
TRUSTED_DOMAINS = {
    "gmail.com", "googlemail.com", "google.com", "youtube.com", "maps.google.com",
    "classroom.google.com", "docs.google.com", "drive.google.com",
    "outlook.com", "hotmail.com", "live.com", "microsoft.com", "office.com",
    "yahoo.com", "icloud.com", "apple.com", "github.com", "linkedin.com",
    "amazon.com", "paypal.com", "facebook.com", "instagram.com", "twitter.com",
    "nptel.ac.in", "charusat.ac.in", "iitbombay.ac.in",
    "sbi.co.in", "hdfcbank.com", "icicibank.com",
    # ... (53 total)
}
```

**Limitation:** Any email claiming to be from gmail.com (a trusted domain) but using a different Reply-To or containing phishing content gets capped at 30% phishing probability. Sophisticated spear-phishing attacks mimicking trusted senders could bypass this cap if the rule engine doesn't detect sufficient other signals.

---

## 14. Suspicious TLDs

The `extractor.py` contains a hardcoded suspicious TLD list:

```python
SUSPICIOUS_TLDS = {".xyz", ".tk", ".ml", ".ga", ".cf", ".gq", ".info",
                   ".click", ".top", ".loan", ".win", ".stream", ".download",
                   ".accountant", ".bid", ".date", ".faith", ".men", ".review",
                   ".science", ".trade", ".webcam"}
```

**Coverage:** 21 suspicious TLDs. This does not cover all free/abused TLDs.
