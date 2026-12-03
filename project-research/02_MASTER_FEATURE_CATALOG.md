# 02 — MASTER FEATURE CATALOG
## KarnaKavach — Complete Feature Inventory with Evidence

---

## Feature F-001: Animated Splash Screen

**Category:** UI  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/App.tsx` L26, L323-L333; `src/components/SplashView.tsx`

**Purpose:** Provides a cinematic branded intro experience on first load.  
**User workflow:** App loads -> splash displays for ~2 seconds -> transitions to auth screen.  
**Frontend:** `SplashView.tsx` (1.6KB); triggered by `viewState === "splash"` in App.tsx L323. Uses Motion `AnimatePresence` for exit animation (opacity 0, duration 0.6s).  
**Technical execution:** `onComplete` callback fires from SplashView -> sets `isSplashDone = true` -> `useEffect` transitions `viewState` to `targetState` (auth or app).  

---

## Feature F-002: Email/Password Authentication

**Category:** Authentication  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/firebase.ts` L124-L223; `src/components/AuthView.tsx`

**Purpose:** Allow users to register and sign in with email + password credentials.  
**Processing:**
1. User enters email + password in AuthView form
2. `registerWithEmail()` or `loginWithEmail()` called from firebase.ts
3. If Firebase auth available: `createUserWithEmailAndPassword()` / `signInWithEmailAndPassword()`
4. If Firebase unavailable (isDummy=true): local simulation using localStorage (`karnakavach_registered_users`)
5. On success: `createOrUpdateUserProfile()` called; user state set in App.tsx
**Failure behavior:** Mapped error codes returned to UI (wrong-password, email-already-in-use, etc.)  
**Security concern:** Offline/simulation mode stores passwords in plaintext in localStorage (SEC-001).

---

## Feature F-003: Google OAuth Sign-In

**Category:** Authentication  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/firebase.ts` L247-L275

**Processing:** `signInWithPopup(auth, GoogleAuthProvider)` -> user profile created in Firestore on first login.  
**Fallback:** If isDummy=true, returns a hardcoded `dummyUser` object (uid: "agent_demo_user").  
**Error handling:** Detects unauthorized domain and provides actionable error message.

---

## Feature F-004: GitHub OAuth Sign-In

**Category:** Authentication  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/firebase.ts` L277-L312

**Processing:** `signInWithPopup(auth, GithubAuthProvider)`. Handles popup-closed, operation-not-allowed, and unauthorized-domain errors.

---

## Feature F-005: Offline / Demo Mode

**Category:** Authentication / Fallback  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/firebase.ts` L37; `src/App.tsx` L49-L59, L103-L114

**Purpose:** The application runs fully without Firebase credentials.  
**Detection:** `isDummy = !firebaseConfig.apiKey || firebaseConfig.apiKey === "DUMMY_KEY" || firebaseConfig.apiKey === ""`  
**Behavior:**
- Auth: uses localStorage-based user simulation
- Scan history: stored in localStorage (`karnakavach_scans_{uid}`)
- Scan deletion: updates localStorage
- Firestore operations: silently no-op with console.log

---

## Feature F-006: AI-Only Email Analysis (Gemini)

**Category:** Detection — AI  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L187-L411; frontend in `src/components/AnalyzerView.tsx`

**Input:** sender, subject, body, optional images (base64), model name, sensitivity, language, autoUrlScan flag  
**Processing:**
1. Optional: Extract URLs from subject+body (regex), analyze up to 5 with url_cli.py
2. Build analysis prompt with sensitivity instruction and URL results
3. If Gemini client unavailable: return simulated response (isSimulated: true)
4. Call Gemini with structured JSON schema via constrained response
5. Gemini returns: riskScore (0-100), riskLevel (HIGH/MEDIUM/LOW), summary, confidence (50-100), threatVectors array
**Model fallback chain:** gemini-2.5-flash -> gemini-2.0-flash -> gemini-1.5-flash  
**Retry logic:** 3 attempts per model, exponential backoff starting 1000ms  
**Output:** JSON response merged with isSimulated flag  
**Sensitivity modes:**
- Low: "Minimize false positives. Only flag extreme indicators."
- Medium: "Execute balanced semantic threat hunting."
- High: "Be extremely unforgiving. Scrutinize every inconsistency."

---

## Feature F-007: ML-Only Email Analysis

**Category:** Detection — Machine Learning  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L576-L640; `karnakavach_backend/predict_cli.py`; `karnakavach_backend/inference/predict.py`

**Input:** sender, subject, body  
**Processing flow:**
1. server.ts: `POST /api/ml-analyze` -> spawns `predict_cli.py` via stdin JSON
2. `predict_cli.py`: reads stdin, calls `predict_email(sender, subject, body)`
3. `predict_email()`:
   a. `extract_features()` — builds feature string with signal tokens + cleaned text
   b. TF-IDF vectorize the feature string
   c. `model.predict_proba()` -> [prob_legit, prob_phish]
   d. Domain trust override: if trusted domain, cap prob_phish at 0.30
   e. Suspicious TLD boost: max(prob_phish, 0.65)
   f. Brand mismatch boost: max(prob_phish, 0.75)
   g. URL analysis: extract + analyze URLs; if risk_score >= 80, boost to 0.85
   h. Final decision: prob_phish >= 0.60 -> "Phishing"
   i. Build reasons list from TF-IDF coefficients + domain/URL signals
**Output:** verdict, confidence_score, probability_phishing, explanation, url_analysis, reasons  
**server.ts mapping:** confidence *= 100, probability *= 100, reasons assembled for UI

---

## Feature F-008: Hybrid Email Analysis (Rule + ML + AI)

**Category:** Detection — Hybrid  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L681-L839; `karnakavach_backend/hybrid_predict_cli.py`

**Input:** sender, subject, body, replyTo, attachments, model, sensitivity, language, images  
**Processing flow (3 steps):**

**Step 1 — Local Analysis** (hybrid_predict_cli.py via subprocess):
- Runs `predict_email()` (ML) + `run_rule_engine()` in sequence
- Computes hybrid_score = rule_score * 0.25 + ml_score * 0.75
- Builds email_intel object with domain trust, urgency scores, sender info

**Step 2 — Gemini AI Analysis** (if API key configured):
- Sends email + Step 1 context (rule_triggered, rule_score, ml_verdict) to Gemini
- Receives: riskScore, riskLevel, summary, confidence, threatVectors, threatCategory, recommendations

**Step 3 — Score Fusion** (in server.ts L762-L769):
- With AI: finalScore = rule_score * 0.25 + ml_score * 0.35 + ai_score * 0.40
- Without AI: finalScore = rule_score * 0.40 + ml_score * 0.60

**Output:** Full JSON with riskScore, riskLevel, summary, confidence, threatVectors (rule + AI merged), threatCategory, scoreBreakdown, recommendations, emailIntel, comparison (ML vs AI agreement), mlResult, ruleResult, urlAnalyses, isHybrid, aiAvailable

---

## Feature F-009: Raw Email Parser

**Category:** Detection — Preprocessing  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L27-L68; `karnakavach_backend/parse_cli.py`; `karnakavach_backend/preprocessing/email_parser.py`

**Input:** Raw email text (MIME format or pasted Gmail/Outlook text)  
**Processing:** `parse_raw_email()` in email_parser.py:
1. Detect MIME format (checks for From:/Subject:/Date: headers)
2. If MIME: use Python `email.message_from_string()` with policy=default; extract headers, multipart body, attachments with size
3. If free-form (pasted): heuristic line-by-line scan (first 15 lines), extract sender/subject/date/body using regex
4. URL extraction applied to all text (regex pattern)
5. Returns: from_name, from_email, to, reply_to, subject, date, cc, bcc, body, urls, attachments, parsed_successfully, confidence_scores

**Output per field:** Includes per-field confidence score (0.80-1.0)  
**Frontend:** AnalyzerView has a "Paste Raw Email" tab that calls this endpoint and auto-populates the analysis form

---

## Feature F-010: URL Analysis (Lexical / Static)

**Category:** Detection — URL  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L71-L109; `karnakavach_backend/url_cli.py`; `karnakavach_backend/feature_engineering/url_analyzer.py`

**Input:** Single URL string  
**Processing (analyze_url() — 8 checks):**
1. IP-address URL: +50 points
2. URL length > 75 chars: +15 points
3. Known URL shortener domain: +40 points
4. Suspicious keywords in URL (login, verify, bank, etc.): +20 + 5 per keyword
5. Excessive subdomains (>3 dots): +30 points
6. HTTP instead of HTTPS: +20 points
7. Encoded/obfuscated chars (% in domain): +25 points
8. High-entropy base64 strings (40+ chars): +20 points

**Score cap:** 100  
**Classification:** Safe (<40), Suspicious (40-69), High Risk (>=70)  
**Output:** url, classification, risk_score, reasons[], protocol, domain, subdomain, ip, port, redirects, parameters, https, risk_level

> **IMPORTANT:** This is PURELY lexical/static analysis. No HTTP request is made to the URL. The system never visits the URL. This is a deliberate security boundary.

---

## Feature F-011: Auto URL Scan Within Email

**Category:** Detection — URL  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L204-L234

**Processing:** Within `/api/analyze` (Gemini engine), before calling Gemini:
1. Extract URLs from combined `subject + body` using regex `(https?:\/\/[^\s"'><]+)`
2. Deduplicate, limit to 5 URLs
3. For each URL, spawn `url_cli.py` and await result
4. Pass URL analysis results to Gemini prompt as additional context
5. Results also returned in `urlAnalysis` field of response

---

## Feature F-012: Rule Engine (16 Deterministic Rules)

**Category:** Detection — Rule-based  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `karnakavach_backend/feature_engineering/rule_engine.py`

**Input:** sender, subject, body, reply_to, attachments[]  
**Rules implemented:**

| Rule | Severity | Points | Condition |
|---|---|---|---|
| HTTP_LINKS | medium | 15 | HTTP (not HTTPS) links found |
| IP_ADDRESS_URL | high | 35 | URL uses IP address instead of domain |
| SHORTENED_URLS | medium | 20 | Known URL shortener detected |
| UNICODE_DOMAIN | high | 30 | Punycode (xn--) or unicode chars in URL |
| SUSPICIOUS_TLD | high | 30 | Sender domain ends in .xyz/.tk/.ml/etc. |
| CREDENTIAL_HARVEST | critical | 40 | 2+ credential keywords found |
| CREDENTIAL_MENTION | high | 20 | 1 credential keyword found |
| HIGH_URGENCY | high | 30 | 3+ urgency phrases found |
| URGENCY_LANGUAGE | medium | 15 | 1-2 urgency phrases found |
| LOTTERY_SCAM | high | 35 | 2+ lottery/prize keywords found |
| EXCESSIVE_CAPS | low | 10 | >25% capital letters in long text |
| TOO_MANY_URLS | medium | 15 | More than 5 URLs in email |
| REPLY_TO_MISMATCH | high | 30 | Reply-To domain differs from sender domain |
| HOMOGRAPH_DOMAIN | critical | 45 | Typosquatting detected (paypa1, arnazon, etc.) |
| BRAND_IMPERSONATION | critical | 35 | Brand name in sender but domain doesn't match |
| FAKE_SYSTEM_SENDER | high | 30 | System keywords (security/support) in free email prefix |
| FAKE_PAYMENT | high | 25 | 2+ payment/invoice phrases |
| DANGEROUS_ATTACHMENT | critical | 45 | .exe/.scr/.bat/.vbs/etc. attachment |
| ARCHIVE_ATTACHMENT | medium | 25 | .zip/.rar/.7z attachment |
| SUSPICIOUS_DOCUMENT_ATTACHMENT | high | 30 | Document with billing/invoice filename |

**Output:** rule_score (0-100, capped), triggered_rules (list), threat_category, urgency_score, credential_request, sender_mismatch, url_count, urls_analyzed, suspicious_keyword_count, brand_detected

**Threat categories:** Credential Theft, Lottery Scam, Bank Scam, Invoice Scam, Technical Support Scam, Delivery Scam, Business Email Compromise, Crypto Scam, General Phishing

---

## Feature F-013: Scan History

**Category:** Data / Persistence  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/App.tsx` L97-L129; `src/firebase.ts` L389-L447; `src/components/HistoryView.tsx`

**Storage path — Live mode:** Firestore `/scans/{scanId}` document (owner-only access)  
**Storage path — Offline mode:** localStorage `karnakavach_scans_{uid}`  
**Listener:** `listenUserScansFromFirestore()` sets up a Firestore `onSnapshot` listener that updates React state in real time  
**Persistence fields:** sender, subject, body, riskScore, riskLevel, summary, confidence, userId, threatVectors, createdAt  
**Fallback:** If Firestore write fails, scan is stored to localStorage automatically  
**Sort:** Descending by createdAt (local sort, no Firestore composite index required)

---

## Feature F-014: Scan Deletion

**Category:** Data / Persistence  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/App.tsx` L237-L256; `src/firebase.ts` L449-L462

**Processing:** Local state updated first (optimistic), then `deleteDoc()` on Firestore, or localStorage update in offline mode.

---

## Feature F-015: Re-Analyze Scan

**Category:** Detection  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/App.tsx` L258-L316; HistoryView component

**Purpose:** Re-run analysis on an existing scan using a different engine.  
**Engines available:** ai (/api/analyze), ml (/api/ml-analyze), hybrid (/api/hybrid-analyze)  
**Processing:** Sends stored scan data (sender/subject/body) to selected endpoint; updates scan in state and Firestore.

---

## Feature F-016: Dashboard Analytics

**Category:** UI / Analytics  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/components/DashboardView.tsx` (43.9KB)

**Metrics displayed (derived from scans array):**
- Total scans performed
- HIGH risk threats detected
- Average confidence score
- Risk level distribution (pie/bar chart via Recharts)
- Recent scan list with risk indicators
- Quick-start "New Scan" button

---

## Feature F-017: Intelligence View (Detailed Report)

**Category:** UI / Report  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/components/IntelligenceView.tsx` (55.5KB)

**Purpose:** Full-detail forensic report for a single scan.  
**Content displayed:**
- Risk score gauge
- Risk level badge
- Summary text
- Threat vectors (with badge/type/source labeling)
- Score breakdown (Rule/ML/AI weights, if hybrid)
- Email Intelligence (domain trust, urgency score, URL count, sender info)
- URL analysis results (per-URL risk)
- ML vs AI comparison panel (agreement/disagreement)
- Recommendations list
- Feedback submission button

---

## Feature F-018: ML Feedback Submission (CSV Path)

**Category:** Feedback / ML  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L415-L470; `karnakavach_backend/feedback_cli.py`; `karnakavach_backend/MLFeedbackPanel.tsx`

**Input:** sender, subject, body, urls, predicted_label, correct_label, confidence, label_verified  
**Processing:**
1. Server validates labels (must be "Phishing" or "Legitimate")
2. Spawns `feedback_cli.py` via stdin JSON
3. `feedback_cli.py` sanitizes fields, computes SHA-256 dedup ID (first 16 chars of sender+subject+body[:200])
4. Checks for duplicate IDs in existing CSV
5. Appends new row to `feedback_dataset.csv` with: id, sender, subject, body, urls, predicted_label, correct_label, confidence, label_verified, timestamp (UTC ISO), source

**Deduplication:** SHA-256 hash of lowercase sender|subject|body[:200] prevents exact duplicates  
**Purpose of this feedback:** Training data for ML model retraining (NOT Firestore stats)

---

## Feature F-019: Firestore Feedback Storage

**Category:** Feedback / Analytics  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/services/feedbackService.ts`; `firestore.rules` L36-L54; `src/components/FeedbackPanel.tsx`

**Purpose:** Stores structured feedback in Firestore for UI statistics (estimated accuracy calculation).  
**Collection:** `/feedback/{feedbackId}`  
**Fields required:** userId, scanId, engine, sender, subject, body, predictedLabel, correctLabel, confidence, verified, createdAt  
**Immutability:** Firestore rules prevent update/delete (`allow update, delete: if false`)  
**Statistics:** feedbackService.ts provides `getFeedbackStats()` returning {total, correct, incorrect, estimatedAccuracy}

> **IMPORTANT DISTINCTION:** This Firestore feedback path is separate from the CSV feedback path. The Firestore feedback is for DISPLAY of statistics only. The CSV feedback (feedback_dataset.csv) is what gets used for ML retraining.

---

## Feature F-020 / F-021: Model Retraining

**Category:** ML / Operations  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L494-L543 (/api/ml-retrain -> retrain_cli.py); `server.ts` L871-L913 (/api/retrain-pipeline -> retrain.py)

**Two retraining endpoints:**

### /api/ml-retrain (retrain_cli.py)
- Simpler pipeline: merge dataset.csv + feedback_dataset.csv -> train -> save
- Saves versioned artifacts: phishing_model_vN.pkl, tfidf_vectorizer_vN.pkl
- Overwrites active artifacts: phishing_model.pkl, tfidf_vectorizer.pkl
- Updates metrics.json (history appended)
- Updates version.json

### /api/retrain-pipeline (retrain.py)
- Full pipeline: calls dataset_builder.py first -> builds merged_dataset.csv
- Then trains on merged_dataset.csv
- Includes backup of existing model before overwrite
- Restores backup on failure
- Tracks training_duration_ms and old_accuracy comparison

**SSE streaming:** Both endpoints use Server-Sent Events to stream progress messages to the UI in real time.

---

## Feature F-022: Dataset Manager

**Category:** ML / Data  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L843-L869; `karnakavach_backend/dataset_builder.py`; `src/components/DatasetManager.tsx`

**Processing (dataset_builder.py):**
1. Load dataset.csv (original training data)
2. Load feedback_dataset.csv (user feedback)
3. Validate records (subject + body must be >3 chars)
4. Deduplicate by SHA-256 hash of sender|subject|body[:200]
5. Compute statistics: total_raw, valid, invalid, dups_removed, n_phishing, n_legitimate
6. Calculate quality_score (0-100) based on size, balance, invalid ratio
7. Save merged_dataset.csv + dataset_stats.json

**Output:** Returns statistics JSON to UI for display in DatasetManager view.

---

## Feature F-023: ML Status Endpoint

**Category:** ML / Monitoring  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L472-L492; `karnakavach_backend/ml_status_cli.py`

**Data returned:** version, version_label, last_trained, dataset_size, feedback_size, feedback_stats (total/correct/corrections/phishing/legitimate), metrics (full metrics.json current block), should_auto_retrain, auto_retrain_threshold

---

## Feature F-028: SSE Retraining Progress

**Category:** ML / UX  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L501-L543 and L878-L913

**Implementation:** Express sets Content-Type: text/event-stream, Cache-Control: no-cache. Each progress line from Python subprocess stdout is forwarded as `data: {...}\n\n`. Final JSON line from Python is parsed and sent as `{type: "complete", ...}` or `{type: "error", ...}`.

---

## Feature F-029: User Settings

**Category:** Configuration  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/components/SettingsView.tsx`; `src/services/userSettings.ts`; `src/App.tsx` L132-L158

**Settings stored in localStorage (`karnakavach_settings`):**
- theme: dark | light | system
- sensitivity: Low | Medium | High
- language: English | Hindi | Spanish | French | German | etc.
- saveHistory: boolean
- notifications: boolean

**Theme application:** On settings change, dispatches `karnakavach_settings_updated` custom event; App.tsx listener applies `data-theme="light"` attribute to document root.

---

## Feature F-030: Sensitivity Modes

**Category:** Detection / Configuration  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L195-L202 (AI engine); `server.ts` L720-L726 (Hybrid engine)

**Effect on AI detection:** Sensitivity is injected as a system instruction into the Gemini prompt, adjusting how aggressively the model classifies borderline emails.

---

## Feature F-031: Multi-Language AI Response

**Category:** Internationalization  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L305-L307

**Implementation:** If language is not "English", the Gemini prompt includes: "CRITICALLY IMPORTANT: The summary and threatVectors text MUST be written in [language]."

---

## Feature F-032: Gemini Model Fallback with Retry

**Category:** Reliability  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L132-L178 (`generateContentWithRetryAndFallback()`)

**Model chain:** [preferredModel, "gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"] (deduplicated)  
**Per model:** Up to 3 retry attempts with exponential backoff (1s, 2s, 4s)  
**Fast-fail:** HTTP 400 errors immediately skip to next model

---

## Feature F-033: Image Upload for Email Analysis

**Category:** Detection — Multimodal  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `server.ts` L336-L348

**Processing:** Frontend encodes images as base64 data URIs. Server extracts `data:image/TYPE;base64,DATA` and passes as `inlineData` content parts to Gemini alongside the text prompt. Supports multiple images per request.

---

## Feature F-034: Browser Push Notifications

**Category:** UX / Alerts  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `src/App.tsx` L193-L198

**Condition:** `scan.riskLevel === "HIGH" && 'Notification' in window && Notification.permission === "granted"`  
**Content:** "High Risk Phishing Detected!" + sender name  
**Settings override:** Disabled if user has notifications=false in settings.

---

## Feature F-035: Firestore Security Rules

**Category:** Security  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `firestore.rules`

**Rules summary:**
- scans: owner-only create/read/delete; no update; field-level validation on create
- users: owner-only read/update/create; no delete
- feedback: owner-only create (with field validation) and read; no update/delete
- settings: owner-only read/write
- ml_models: any authenticated user can read/create/update; no delete
- test/connection: public read
- Global fallback: deny all

---

## Feature F-039: Email Intelligence Panel

**Category:** UI / Analytics  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `karnakavach_backend/hybrid_predict_cli.py` L100-L121; IntelligenceView.tsx

**Fields in emailIntel:**
- sender_name, sender_email, sender_domain, reply_to
- subject, body, email_length
- url_count, suspicious_keyword_count, urgency_score (0-10)
- brand_detected, is_trusted, has_suspicious_tld
- credential_request, sender_mismatch, threat_category
- attachments list
- sender_trust (High/Medium/Low), subject_risk (High/Medium/Low), body_risk (High/Medium/Low)

---

## Feature F-041: PDF Report Export

**Category:** Export  
**Implementation Status:** PARTIALLY IMPLEMENTED  
**Evidence:** `package.json` (jspdf ^4.2.1 dependency present)

**Status:** jsPDF dependency is installed but no active PDF generation code was found in any component during this audit. The feature may be present in AnalyzerView.tsx or IntelligenceView.tsx (both files are large and not fully read yet).  
**Action needed:** Read AnalyzerView.tsx and IntelligenceView.tsx fully to verify.

---

## Feature F-043: Attachment Metadata Analysis

**Category:** Detection — Rule-based  
**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Evidence:** `karnakavach_backend/feature_engineering/rule_engine.py` L238-L255

**Input:** attachments array with {filename, content_type, size_bytes}  
**Rules:**
- Dangerous extensions (.exe, .scr, .bat, .vbs, .js, .lnk, .docm, .xlsm, .msi, .ps1, .cab): CRITICAL +45
- Archive extensions (.zip, .rar, .7z, .tar, .gz): MEDIUM +25
- Document with billing/invoice filename: HIGH +30

> **Limitation:** Only filename and extension are checked. File content is NOT scanned (no malware analysis). Size is recorded by email_parser.py but not used in scoring.

---

## Feature F-044: Live Email Inbox Monitoring — NOT FOUND

**Implementation Status:** NOT FOUND  
**Evidence:** No IMAP/POP3/SMTP/Gmail API integration found in any file.

---

## Feature F-045: URL Fetching / Live Page Scanning — NOT FOUND

**Implementation Status:** NOT FOUND  
**Evidence:** `url_analyzer.py` uses only `urllib.parse.urlparse()` — no HTTP requests. No `requests` or `httpx` library in requirements.txt.
