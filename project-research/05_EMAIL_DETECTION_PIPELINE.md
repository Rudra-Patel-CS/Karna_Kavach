# 05 — EMAIL DETECTION PIPELINE
## KarnaKavach — Complete Email Phishing Detection Analysis

---

## 1. Supported Input Formats

| Format | Support | Method |
|---|---|---|
| Manual form entry (sender, subject, body) | VERIFIED | AnalyzerView form fields |
| Raw MIME email (pasted) | VERIFIED | /api/parse_email -> email_parser.py |
| Free-form pasted text (Gmail/Outlook copy) | VERIFIED | Heuristic parser in email_parser.py |
| Screenshot/image of email | VERIFIED | Base64 sent to Gemini multimodal |
| Live inbox / IMAP access | NOT FOUND | Not implemented |
| Email file upload (.eml, .msg) | NOT VERIFIED | Not confirmed in code |

---

## 2. Email Parsing Pipeline

### Entry Point
`POST /api/parse_email` -> `karnakavach_backend/parse_cli.py` -> `preprocessing/email_parser.py`

### parse_raw_email() Function

**File:** `karnakavach_backend/preprocessing/email_parser.py` L6-L223

**Step 1 — URL Extraction (always):**
```python
url_pattern = re.compile(r'http[s]?://...')
parsed_data["urls"] = list(set(re.findall(url_pattern, raw_text)))
```

**Step 2 — Format Detection:**
```python
if re.search(r"^(From:|Subject:|Date:|To:)\s", raw_text, re.IGNORECASE | re.MULTILINE):
    # MIME format
else:
    # Heuristic free-form
```

**Step 3a — MIME Parsing (Standard Email):**
- Uses Python's built-in `email.message_from_string(raw_text, policy=default)`
- Extracts: From, To, Subject, Date, Reply-To, Cc, Bcc headers
- Parses `Name <email>` format using regex `(.*?)\s*<([^>]+)>`
- Handles multipart MIME: walks parts for text/plain bodies and attachment metadata
- Attachment data: filename, content_type, size_bytes (actual bytes decoded)

**Step 3b — Heuristic Parsing (Pasted Text):**
- Processes first 15 lines of cleaned text
- Filters out UI noise: inbox, starred, promotions, reply, forward, etc.
- Detects explicit headers: `From:`, `Subject:`, `Date:`, `To:`, `Reply-To:`
- Falls back to email regex for detecting sender without header
- First short line (< 25 words) assumed to be subject if no explicit header
- Everything after header block becomes body text

**Output fields with confidence scores:**
```python
{
    "from_name": "",        # confidence 0.80-0.99
    "from_email": "",       # confidence 0.90-0.99
    "to": "",
    "reply_to": "",
    "subject": "",          # confidence 0.85-1.0
    "date": "",             # confidence 0.85-1.0
    "cc": "",
    "bcc": "",
    "body": "",             # confidence 0.50-1.0
    "urls": [],
    "attachments": [],      # [{filename, content_type, size_bytes}]
    "parsed_successfully": False,
    "confidence_scores": {...}
}
```

---

## 3. Feature Extraction Pipeline

### Entry Point
`feature_engineering/extractor.py` -> `extract_features(sender, subject, body)`

### Purpose
Combines raw email fields into a single structured string that the TF-IDF vectorizer can process. Crucially, it also **injects synthetic tokens** that encode structural metadata as pseudo-words.

### extract_features() — Step by Step

**Input:** `sender: str, subject: str, body: str`

**Step 1 — Extract sender domain:**
```python
domain = _extract_sender_domain(sender)  # regex @[\w.\-]+
```

**Step 2 — Compute structural signals:**

| Signal | Condition | Token Injected | Count |
|---|---|---|---|
| Trusted domain | domain in TRUSTED_DOMAINS (53 entries) and no mismatch | "TRUSTED_DOMAIN" | 4x |
| Suspicious TLD | domain ends in .xyz/.tk/.ml/.ga/.cf/.gq/.info/.click/.top/.loan/etc. | "SUSPICIOUS_TLD" | 4x |
| Brand impersonation | brand keyword in sender but domain != official domain | "BRAND_IMPERSONATION" | 5x |
| High urgency | 3+ urgency patterns match | "HIGH_URGENCY" | 4x |
| Low urgency | 1-2 urgency patterns match | "LOW_URGENCY" | 2x |
| Numeric/hyphen domain | digits in domain OR 2+ hyphens | "NUMERIC_HYPHEN_DOMAIN" | 3x |
| Institutional domain | .edu/.gov/.ac.in/.edu.in/.gov.in/.org | "INSTITUTIONAL_DOMAIN" | 3x |
| Google Forms link | forms.gle or forms.google.com in body | "GOOGLE_FORMS_LINK" | 3x |

**Step 3 — Clean text:**
```python
cleaned_subject = clean_text(subject)  # lowercase, strip punctuation
cleaned_body = clean_text(body)
```

**Step 4 — Build combined feature string:**
```python
combined_text = (
    " ".join(signal_tokens) + " " +
    cleaned_subject + " " + cleaned_subject +   # subject repeated 2x
    cleaned_body
)
```

### Design rationale for synthetic tokens
- Allows TF-IDF (a word-frequency model) to capture structural metadata (domain trust, urgency)
- Tokens are ALL_CAPS to separate them from natural language tokens
- Repetition increases token weight in TF-IDF scoring
- Subject repeated 2x to give it more weight than body

---

## 4. ML Email Classification Pipeline

### Entry Point
`karnakavach_backend/inference/predict.py` -> `predict_email(sender, subject, body)`

### Full Pipeline

**Step 1 — Extract features:**
```python
processed_text = extract_features(sender, subject, body)
```

**Step 2 — Vectorize:**
```python
features = vectorizer.transform([processed_text])  # TF-IDF sparse matrix
```

**Step 3 — Get raw probabilities:**
```python
probabilities = model.predict_proba(features)[0]
prob_legit, prob_phish = float(probabilities[0]), float(probabilities[1])
```

**Step 4 — Domain trust overrides:**
```python
if is_trusted and not has_mismatch:
    prob_phish = min(prob_phish, 0.30)  # Cap at 30%

if is_suspicious_tld:
    prob_phish = max(prob_phish, 0.65)  # Boost to at least 65%

if has_mismatch:  # brand impersonation
    prob_phish = max(prob_phish, 0.75)  # Boost to at least 75%
```

**Step 5 — URL analysis boosts:**
```python
urls = extract_urls(combined_text)
url_analyses = [analyze_url(url) for url in urls]
url_max_risk = max([u['risk_score'] for u in url_analyses]) if url_analyses else 0

# Don't penalize safe links (forms.gle, google.com, classroom.google.com)
if not has_safe_link:
    if url_max_risk >= 80:
        prob_phish = max(prob_phish, 0.85)
    elif url_max_risk >= 60:
        prob_phish = max(prob_phish, 0.65)
```

**Step 6 — Final decision:**
```python
is_phishing = prob_phish >= PHISHING_THRESHOLD  # 0.60
```

**Step 7 — Explanation from TF-IDF coefficients:**
```python
feature_names = vectorizer.get_feature_names_out()
active_features = features.nonzero()[1]
coef = model.coef_[0]

# Top 5 features by positive coefficient (if phishing)
# Top 5 features by negative coefficient (if legitimate)
influential_words = [...]  # skips ALL_CAPS synthetic tokens
```

**Step 8 — Build reasons:**
- Trusted domain statement
- Brand impersonation detection
- Suspicious TLD
- High-risk URL list
- Key text signals (from TF-IDF coefficients)

**Output:**
```python
{
    "prediction": "Phishing" | "Legitimate",
    "confidence_score": max(prob_phish, prob_legit),  # 0.0-1.0
    "probability_phishing": prob_phish,  # 0.0-1.0
    "probability_legitimate": prob_legit,  # 0.0-1.0
    "explanation": "...",
    "url_analysis": [...],
    "reasons": [...]
}
```

---

## 5. Rule Engine Pipeline

### Entry Point
`karnakavach_backend/feature_engineering/rule_engine.py` -> `run_rule_engine(sender, subject, body, reply_to, attachments)`

### Processing
(See complete 16-rule list in 02_MASTER_FEATURE_CATALOG.md Feature F-012)

### Score Capping
```python
score = min(100, score)  # Maximum score is 100
```

### Threat Category Determination
Iterates CATEGORY_PATTERNS dictionary (8 categories), finds the category with the most keyword hits in subject+body text.

### Output
```python
{
    "rule_score": int (0-100),
    "triggered_rules": [{"rule": str, "severity": str, "description": str}],
    "threat_category": str,
    "urgency_score": int (0-10),
    "credential_request": bool,
    "sender_mismatch": bool,
    "url_count": int,
    "urls_analyzed": [analyze_url(u) for u in urls[:5]],
    "suspicious_keyword_count": int,
    "brand_detected": str
}
```

---

## 6. AI-Based Email Analysis Pipeline

### Prompt Structure (from server.ts L309-L332)

```
You are KarnaKavach, a cutting-edge cognitive cyber threat and phishing email analyst.
[SENSITIVITY_INSTRUCTION]
[LANGUAGE_INSTRUCTION]

SENDER: {sender}
SUBJECT: {subject}
BODY/PAYLOAD:
{body}
[URL_ANALYSIS_CONTEXT]

Produce a rigorous threat report. Include:
1. "riskScore": integer from 0 to 100
2. "riskLevel": "HIGH" | "MEDIUM" | "LOW"
3. "summary": technical analysis
4. "confidence": float 50.0-100.0
5. "threatVectors": [{title, description, badge, type}]
```

### Structured Output Schema (Gemini controlled generation)
Uses `responseSchema` with `responseMimeType: "application/json"` to guarantee valid JSON output from Gemini.

### Multimodal Support
Images are included as `{ inlineData: { mimeType, data } }` content parts alongside the text prompt.

---

## 7. Email Analysis Flow Diagrams

### AI-Only Flow
```
User Input -> POST /api/analyze
-> Extract URLs from body (server.ts)
-> Spawn url_cli.py for each URL (max 5)
-> Build Gemini prompt with URL context
-> Call Gemini API (generateContentWithRetryAndFallback)
    -> Retry 3x per model, fallback to next model
    -> gemini-2.5-flash -> gemini-2.0-flash -> gemini-1.5-flash
-> Parse JSON response
-> Return { riskScore, riskLevel, summary, confidence, threatVectors, urlAnalysis }
```

### ML-Only Flow
```
User Input -> POST /api/ml-analyze
-> JSON via stdin to predict_cli.py
   -> predict_email(sender, subject, body)
      -> extract_features() [structural tokens + cleaned text]
      -> TF-IDF vectorize [8000-feature sparse matrix]
      -> LogisticRegression.predict_proba()
      -> Domain trust override (trusted: cap 30%, suspicious: boost 65-85%)
      -> URL analysis boost (high-risk URLs)
      -> PHISHING_THRESHOLD = 0.60
      -> Build reasons from coefficients
-> Return { verdict, confidence, probability, reasons }
```

### Hybrid Flow
```
User Input -> POST /api/hybrid-analyze
-> JSON via stdin to hybrid_predict_cli.py
   -> predict_email() [ML analysis]
   -> run_rule_engine() [16 rules]
   -> hybrid_score = rule*0.25 + ml*0.75
   -> Build email_intel object
-> Gemini API call with rule/ML context in prompt
   -> Returns riskScore, riskLevel, summary, threatVectors, threatCategory, recommendations
-> Fuse scores:
   -> WITH AI: final = rule*0.25 + ml*0.35 + ai*0.40
   -> WITHOUT AI: final = rule*0.40 + ml*0.60
-> Merge rule triggers + AI threat vectors
-> Build comparison object (ML vs AI agreement)
-> Return comprehensive analysis object
```

---

## 8. Sender Analysis Techniques

| Technique | Implementation | File |
|---|---|---|
| Domain extraction | `_extract_sender_domain()` regex @[\w.\-]+ | extractor.py L75-L80 |
| Trusted domain check | exact match or subdomain match against 53 trusted domains | extractor.py L83-L89 |
| Suspicious TLD check | ends with one of 22 suspicious TLDs | extractor.py L92-L97 |
| Brand impersonation | brand keyword in sender but domain != brand's official domain | extractor.py L110-L136 |
| Reply-To mismatch | Reply-To domain differs from sender domain | rule_engine.py L166-L183 |
| Typosquatting (basic) | regex: paypa[l1], arnazon, rnicros0ft, etc. | rule_engine.py L186 |
| Free email + system keywords | gmail/yahoo sender with "security/support" prefix | rule_engine.py L216-L229 |

---

## 9. Limitations of Email Detection

1. **No DKIM/SPF/DMARC verification** — email authentication headers are not checked
2. **No live DNS lookups** — domain age, MX records, blacklists not queried
3. **No attachment content scanning** — only filename/extension rules, no antivirus
4. **Manual input only** — no inbox integration, no email client plugins
5. **Dataset size (138 samples)** — ML model is limited by extremely small training set
6. **English-biased training data** — multi-language phishing emails may not be detected by ML
7. **URL analysis is static only** — no HTTP request made, no redirect following
8. **Homograph detection is regex-based** — covers common substitutions only, not all Unicode attacks
9. **Rule weights are fixed** — no adaptive learning from domain-specific patterns
10. **Image analysis relies entirely on Gemini** — no local OCR or image analysis
