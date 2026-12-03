# KarnaKavach — System Architecture & Flow Diagram Notes

**Project Title:** KarnaKavach — AI-Powered Phishing Email Detection System  
**Document Purpose:** Academic Project Report, Viva Examination, and Architecture Reference  
**Generated Files Location:** `docs/diagrams/`

---

## 1. Executive Summary & Technical Verification

These diagrams and notes represent an exhaustive, verified analysis of the **KarnaKavach** repository. Every component, routing path, mathematical weight, threshold, and database interaction presented here corresponds to working source code in the repository.

### Summary of Generated Deliverables

| Deliverable File | Type | Resolution / Format | Description |
| :--- | :--- | :--- | :--- |
| **`KarnaKavach_System_Architecture.png`** | High-Res Raster Image | **3840 × 2400 (4K Retina)** | Complete 6-layer enterprise architecture diagram. Presentation-ready for reports & slides. |
| **`KarnaKavach_System_Flow.png`** | High-Res Raster Image | **3840 × 2560 (4K Retina)** | End-to-end execution flowchart with standard notation and retraining loop. |
| **`KarnaKavach_System_Architecture.svg`** | Scalable Vector Graphic | Scalable Vector (XML) | Native editable vector graphic with crisp typography, card drop-shadows, and clean connectors. |
| **`KarnaKavach_System_Flow.svg`** | Scalable Vector Graphic | Scalable Vector (XML) | Native editable vector flowchart conforming to standard software engineering notation. |
| **`KarnaKavach_System_Architecture.mmd`** | Source Code (Mermaid) | Mermaid DSL | Text-based diagram source code editable in Mermaid Live Editor, GitHub, and Notion. |
| **`KarnaKavach_System_Flow.mmd`** | Source Code (Mermaid) | Mermaid DSL | Text-based flowchart source code editable in Mermaid Live Editor, GitHub, and Notion. |
| **`DIAGRAM_NOTES.md`** | Technical Documentation | Markdown | Comprehensive component-by-component architectural documentation. |

---

## 2. Diagram 1 — Complete System Architecture Breakdown

The architecture diagram adheres to a **6-layer enterprise software pattern**, mapping every component from client presentation to backend inference, storage, and deployment.

### Layer 1: User Interface / Presentation Layer (Frontend)
- **Framework & Tooling:** React 19 (`react: ^19.0.1`), TypeScript 5.8 (`typescript: ~5.8.2`), Vite 6 (`vite: ^6.2.3`), Tailwind CSS 4 (`@tailwindcss/vite`), Framer Motion (`motion: ^12.23.24`), Lucide React icons, jsPDF (`jspdf: ^4.2.1`), and Recharts (`recharts: ^3.8.1`).
- **Verified Views & Components:**
  - `AuthView.tsx`: User registration and authentication supporting Firebase Email/Password, Google OAuth, GitHub OAuth, and local offline guest simulation sessions.
  - `DashboardView.tsx`: System dashboard providing live threat gauges, risk metric counters, recent scans feed, and quick-scan triggers.
  - `AnalyzerView.tsx`: Core security analyst workspace supporting two input modes:
    1. **Structured Form Input:** Individual fields for Sender, Subject, Message Body, Reply-To, Attachments, and Screenshot uploads.
    2. **Raw EML Input:** Paste raw email text and trigger server-side RFC822 parsing via `POST /api/parse_email`.
    - Mode selector allows selecting between **Machine Learning (`ml`)**, **Artificial Intelligence (`ai`)**, and **Hybrid Analysis (`hybrid`)**.
  - `IntelligenceView.tsx`: Deep forensic audit drilldown rendering a 5-axis Radar chart (Urgency Pressure, Sender Spoofing, URL Validity, Layout Suspicion, Keyword Triggers), interactive URL breakdowns, threat vectors list, and formatted PDF threat report generation via jsPDF.
  - `HistoryView.tsx`: Searchable and filterable scan audit trail with risk level filtering (High, Medium, Low), re-analysis triggers, individual scan deletion, and real-time Firestore synchronization.
  - `SettingsView.tsx`: Analyst preferences (theme, model selection, sensitivity, language localization, auto URL scan toggle, OCR toggle). Also embeds:
    - `MLCenter.tsx`: Live model telemetry, active model version information, accuracy/precision/recall metrics, and manual retraining triggers with real-time logs.
    - `DatasetManager.tsx`: Live dataset distribution statistics, duplicate removal logs, and CSV download options.
  - `FeedbackPanel.tsx` & `MLFeedbackPanel.tsx`: Thumbs-up / thumbs-down user feedback panels to collect ground truth verdicts from analysts.

---

### Layer 2: Application Backend / API Layer (Node.js & Express)
- **Server:** Node.js 20 LTS running an Express 4.21 server (`server.ts`) listening on port 3000 (`0.0.0.0`).
- **Subprocess Coordination:** Spawns Python processes using Node’s `child_process.spawn()` with explicit UTF-8 encoding configuration (`PYTHONIOENCODING=utf-8`, `PYTHONUTF8=1`).
- **Verified Endpoints:**
  1. `POST /api/parse_email`: Receives raw text via body; pipes to `karnakavach_backend/parse_cli.py` via `stdin`; extracts headers, body, attachments, URLs; returns JSON.
  2. `POST /api/analyze-url`: Accepts `{ url }`; spawns `karnakavach_backend/url_cli.py [url]`; returns 8-point heuristic link evaluation.
  3. `GET /api/status`: Checks if `GEMINI_API_KEY` is present and active.
  4. `POST /api/analyze`: Primary AI scanning route. Optionally triggers heuristic URL scans on up to 5 embedded links; invokes Google Gemini Flash via `@google/genai`; falls back to simulated cognitive scanner if API key is absent.
  5. `POST /api/ml-analyze`: Dispatches email fields to `karnakavach_backend/predict_cli.py`; returns verdict, confidence, probability, and influential feature reasons.
  6. `POST /api/hybrid-analyze`: Tri-engine orchestrator. Spawns `hybrid_predict_cli.py` for local rule and ML scoring; invokes Gemini AI for contextual assessment; performs weighted score fusion and discrepancy comparison.
  7. `POST /api/ml-feedback`: Receives analyst ground truth verdicts; pipes to `feedback_cli.py`; deduplicates via SHA-256 and appends to `feedback_dataset.csv`.
  8. `GET /api/ml-status`: Calls `ml_status_cli.py` to fetch active model version, dataset sample counts, and evaluation metrics.
  9. `POST /api/ml-retrain` & `POST /api/retrain-pipeline`: Triggers model retraining via `retrain_cli.py` or `retrain.py`, streaming real-time logs to the UI using **Server-Sent Events (SSE)** (`Content-Type: text/event-stream`).
  10. `POST /api/ml-settings`: Updates `karnakavach_ml_settings.json` (`autoRetrainThreshold`).
  11. `GET /api/dataset-stats`: Executes `dataset_builder.py` to calculate merged dataset statistics.
  12. `GET /api/training-metrics`: Spawns `metrics.py` to read `metrics.json`.
  13. `GET /api/ml-feedback-download` & `GET /api/metrics-download`: Streams file downloads for `feedback_dataset.csv` and `metrics.json`.
  14. `GET /firebase-config.js`: Dynamically delivers runtime Firebase credentials to the browser client.
- **Resilient Gemini Client:**
  - Implements exponential backoff retry across 3 attempts (`1000ms * 2^(attempt-1)`).
  - Multi-tier model cascade: `gemini-2.5-flash` $\rightarrow$ `gemini-2.0-flash` $\rightarrow$ `gemini-1.5-flash`.
  - Structured output enforcement using `@google/genai` schema definition.

---

### Layer 3: Phishing Detection & Analysis Layer

#### Subsystem A: Machine Learning Analysis Pipeline (`inference/predict.py`)
1. **Preprocessing & Signal Injection (`preprocessing/text_cleaner.py`, `feature_engineering/extractor.py`):**
   - Normalizes text: lowercasing, punctuation removal, whitespace collapse.
   - Extracts sender domain and checks against a verified list of 60+ `TRUSTED_DOMAINS` (Google, Microsoft, PayPal, Indian Academic domains `.ac.in`, etc.).
   - Injects **Synthetic Signal Tokens** into the text representation to allow the linear classifier to learn structural signals:
     - `TRUSTED_DOMAIN` (weighted 4×)
     - `SUSPICIOUS_TLD` (weighted 4× for `.xyz`, `.top`, `.tk`, etc.)
     - `BRAND_IMPERSONATION` (weighted 5× if brand name is in display name but domain differs)
     - `HIGH_URGENCY` (weighted 4× if $\ge 3$ urgency signals detected)
     - `LOW_URGENCY` (weighted 2×)
     - `NUMERIC_HYPHEN_DOMAIN` (weighted 3×)
     - `INSTITUTIONAL_DOMAIN` (weighted 3× for `.edu`, `.gov`, `.ac.in`)
     - `GOOGLE_FORMS_LINK` (weighted 3× for legitimate registrations)
   - Subject text is repeated twice to give header linguistics extra weight over body content.
2. **TF-IDF Vectorizer Artifact (`models/tfidf_vectorizer.pkl`):**
   - `max_features = 8000`, `ngram_range = (1, 3)` (unigrams, bigrams, trigrams), `sublinear_tf = True`, `stop_words = 'english'`.
3. **Logistic Regression Classifier (`models/phishing_model.pkl`):**
   - Scikit-Learn `LogisticRegression(class_weight='balanced', C=0.8, solver='lbfgs', max_iter=2000)`.
   - Produces raw probability via `predict_proba()`.
4. **Calibrated Decision Logic & Thresholds:**
   - Base classification threshold: `PHISHING_THRESHOLD = 0.60` (calibrated to minimize false positives on clean corporate communication).
   - Domain Trust Override: If sender domain is trusted and no brand mismatch is detected, phishing probability is capped at $\le 0.30$.
   - Suspicious TLD Override: Boosts phishing probability to at least $0.65$.
   - Brand Mismatch Override: Boosts phishing probability to at least $0.75$.
   - Dangerous URL Override: Boosts phishing probability to at least $0.85$ if any embedded URL risk score $\ge 80$.
5. **Explainability Extraction:**
   - Inspects nonzero model coefficients (`model.coef_[0]`) for active TF-IDF features to return the top 5 influential words driving the verdict.

#### Subsystem B: Cloud AI Engine (`@google/genai`)
- Evaluates email linguistics, social engineering, zero-day links, and visual spoofing.
- **Multimodal Support:** Accepts base64 encoded screenshots (`image` / `images[]`) to detect fake login forms and brand logo tampering.
- **Sensitivity Injections:** Dynamically prepends strict prompt constraints:
  - *Low:* Conservative, minimizes false positives.
  - *Medium:* Balanced semantic threat hunting.
  - *High:* Aggressive heuristic and zero-day blocking.
- **Language Localization:** Translates output summaries and vector descriptions to specified target language (English, Spanish, Hindi, French, German).
- **Strict Response Schema:** Enforces `riskScore` (0–100 integer), `riskLevel` ("HIGH", "MEDIUM", "LOW"), `summary`, `confidence` (50.0–100.0), and `threatVectors` (title, description, badge, type).
- **Simulation Fallback:** If `GEMINI_API_KEY` is not configured, provides an automated cognitive heuristic simulation with keyword pattern matching.

#### Subsystem C: Deterministic Rule Engine & Hybrid Fusion
- **Rule Engine (`feature_engineering/rule_engine.py`):** Runs 16 deterministic checks:
  1. `HTTP_LINKS`: Unencrypted HTTP URLs (+15 pts)
  2. `IP_ADDRESS_URL`: IP-based URLs (+35 pts)
  3. `SHORTENED_URLS`: Disguised URL shorteners (+20 pts)
  4. `UNICODE_DOMAIN`: Punycode/IDN homograph spoofing (+30 pts)
  5. `SUSPICIOUS_TLD`: Cheap/abused TLDs like `.xyz`, `.top`, `.tk` (+30 pts)
  6. `CREDENTIAL_HARVEST`: Direct requests for passwords, OTP, PIN (+40 pts) / Mention (+20 pts)
  7. `HIGH_URGENCY`: $\ge 3$ urgent phrases (+30 pts) / Urgency language (+15 pts)
  8. `LOTTERY_SCAM`: Prize, winner, sweepstakes keywords (+35 pts)
  9. `EXCESSIVE_CAPS`: $>25\%$ capital letters in text (+10 pts)
  10. `TOO_MANY_URLS`: $>5$ URLs embedded in body (+15 pts)
  11. `REPLY_TO_MISMATCH`: Reply-To domain differs from From domain (+30 pts)
  12. `HOMOGRAPH_DOMAIN`: Character substitution lookalikes (`paypa1`, `arnazon`, `netf1ix`) (+45 pts)
  13. `BRAND_IMPERSONATION`: Known brand in display name with unofficial domain (+35 pts)
  14. `FAKE_SYSTEM_SENDER`: System keywords (`security`, `support`) on free email providers (+30 pts)
  15. `FAKE_PAYMENT`: Multiple invoice/payment due phrases (+25 pts)
  16. `DANGEROUS_ATTACHMENT`: Executable/script files (`.exe`, `.scr`, `.vbs`, `.js`) (+45 pts); Archive files (`.zip`, `.rar`) (+25 pts); Suspicious billing docs (+30 pts)
- **Threat Categories:** Maps detected signals to 8 threat categories: *Credential Theft, Bank Scam, Invoice Scam, Business Email Compromise, Lottery Scam, Technical Support Scam, Delivery Scam, Crypto Scam, or General Phishing*.
- **Verified Score Combination Formula:**
  $$\text{Hybrid Score} = \text{round}(0.25 R + 0.35 M + 0.40 A)$$
  *Where $R$ = Rule Engine Score (0–100), $M$ = ML Model Probability (0–100), $A$ = Gemini AI Score (0–100).*
- **Verified Fallback Formula (Gemini API unavailable):**
  $$\text{Fallback Score} = \text{round}(0.40 R + 0.60 M)$$
- **Verified Risk Tier Classification:**
  - **HIGH Risk:** Score $\ge 70$
  - **MEDIUM Risk:** Score $35 - 69$
  - **LOW Risk:** Score $< 35$
- **Engine Comparison:** Flags whether ML and AI engines agree on verdict, generating explicit explanations if discrepancies occur.

#### Subsystem D: URL Forensic Analyzer (`feature_engineering/url_analyzer.py`)
- Independent 8-point link scanner:
  1. IP address in hostname (+50 pts)
  2. Length $>75$ characters (+15 pts)
  3. URL shortener domain (+40 pts)
  4. Suspicious keywords (+20 pts + 5 per keyword)
  5. Excessive subdomains $>3$ dots (+30 pts)
  6. Unencrypted HTTP scheme (+20 pts)
  7. Hex/percent obfuscation (+25 pts)
  8. High entropy Base64 payload (+20 pts)
- Classification: *High Risk* ($\ge 70$), *Suspicious* ($40–69$), *Safe* ($< 40$).
- Integrated standalone via `POST /api/analyze-url` and injected into ML and AI analysis pipelines.

---

### Layer 4: Data & Persistence Layer
- **Cloud Firestore Collections:**
  - `users/{uid}`: User profile, authentication provider, timestamp, total scan counter.
  - `scans/{scanId}`: Immutable audit records storing sender, subject, body, riskScore, riskLevel, confidence, summary, threatVectors, createdAt. Protected by `firestore.rules`.
  - `feedback/{feedbackId}`: Analyst feedback records storing predictedLabel, correctLabel, confidence, verified status, createdAt.
  - `ml_models/{docId}`: Model version registry storing version tags (`v2.0.0`), accuracy, precision, recall, F1, ROC-AUC, confusion matrix, and active flag.
  - `settings/{uid}`: Analyst custom preferences.
- **Firebase Authentication:** Supports Email/Password, Google OAuth (`GoogleAuthProvider`), and GitHub OAuth (`GithubAuthProvider`).
- **Server-Side File Persistence:**
  - `karnakavach_backend/feedback_dataset.csv`: Continuously appended ground-truth feedback dataset.
  - `karnakavach_backend/dataset.csv`: Seed training dataset.
  - `karnakavach_backend/models/metrics.json` & `version.json`: Machine-readable evaluation tracking.
  - `karnakavach_ml_settings.json`: Retraining preferences (`autoRetrainThreshold`).
- **Browser Local Storage Fallbacks:**
  - `karnakavach_offline_user`: Offline session cache.
  - `karnakavach_scans_${uid}`: Local scan history cache when Firestore is unreachable.
  - `karnakavach_settings`: Client settings persistence.
  - `karnakavach_registered_users`: Local offline credentials validation store.

---

### Layer 5: Model Development, Evaluation & Retraining Lifecycle
- **Seed Corpus & Merged Dataset:** Merges baseline `dataset.csv` with user feedback `feedback_dataset.csv` via `dataset_builder.py`.
- **Deduplication:** Computes deterministic SHA-256 hash IDs across `sender|subject|body` to remove exact duplicates.
- **Retraining Pipeline (`retrain.py`):**
  1. Merges and validates labels ($0 = \text{Legitimate}, 1 = \text{Phishing}$).
  2. Creates automatic backup of active artifacts: `phishing_model_backup.pkl` and `tfidf_vectorizer_backup.pkl`.
  3. Executes Stratified 80/20 Train-Test split.
  4. Fits new `TfidfVectorizer` and `LogisticRegression` model.
  5. Evaluates metrics: Accuracy, Precision, Recall, F1-Score, ROC-AUC, Confusion Matrix.
  6. Automatically rolls back to backup if training fails.
  7. Promotes new model artifacts to `phishing_model.pkl` and updates `metrics.json`.
  8. Streams real-time progress logs to frontend via Server-Sent Events (SSE).
- **Verified Verified Metrics (`models/metrics.json`):**
  - **Version 2.0 (Current):** Accuracy: 1.000 (100%), Precision: 1.000, Recall: 1.000, F1: 1.000, ROC-AUC: 1.000, Dataset Size: 138 samples (89 Legitimate, 49 Phishing).
  - **Version 1.0 (Baseline):** Accuracy: 0.9615 (96.15%), Precision: 1.000, Recall: 0.8889, F1: 0.9412, ROC-AUC: 0.9935, Dataset Size: 130 samples.

---

### Layer 6: Deployment & Cloud Infrastructure
- **Containerization (`Dockerfile`):**
  - Single container based on `node:20-bookworm-slim`.
  - Installs Python 3, pip, and sets up an isolated virtual environment at `/opt/venv` added to `PATH`.
  - Installs Node dependencies (`npm ci`) and Python dependencies (`pip install -r requirements.txt`).
  - Builds Vite client and bundles `server.ts` via esbuild to `dist/server.cjs`.
  - Exposes port 3000 and boots with `npm start`.
- **Cloud Hosting (`render.yaml`):**
  - Render Web Service configuration, Docker runtime environment, Oregon region, free plan.
  - Injects environment variables: `PORT=3000`, `NODE_ENV=production`, `GEMINI_API_KEY`, `VITE_FIREBASE_*`.
- **External Cloud Connections:**
  - Google Gemini API (HTTPS REST).
  - Google Cloud Firestore & Firebase Auth (HTTPS / gRPC).

---

## 3. Diagram 2 — End-to-End System Flow Breakdown

The system flow diagram visualizes the sequential processing lifecycle using standard flowchart symbols.

### Flowchart Step Breakdown

```
[Start]
   │
   ▼
[1. User Opens App] ──> {Authenticated?} ──No──> [Sign In / Register / Guest Session]
                               │ Yes                            │
                               ▼                                │
                 [2. Open Email Analyzer] <─────────────────────┘
                               │
                               ▼
                        {Input Format?}
                        ├── Raw EML ──> [POST /api/parse_email] ──> [Auto-Populate Form]
                        └── Form Fields ──────────────────────────> [Auto-Populate Form]
                                                                            │
                                                                            ▼
                                                                    {Is Input Valid?}
                                                                    ├── No ──> [Show Error Alert]
                                                                    └── Yes
                                                                            │
                                                                            ▼
                                                                {Selected Analysis Mode?}
                                  ┌─────────────────────────────────────────┼────────────────────────────────────────┐
                                  ▼                                         ▼                                        ▼
                       [Mode A: ML Analysis]                     [Mode B: AI Analysis]                    [Mode C: Hybrid Analysis]
                                  │                                         │                                        │
                       • Spawn predict_cli.py                    • Auto URL Scan (url_cli.py)             • Spawn hybrid_predict_cli.py
                       • Signal Token Injection                  • {Gemini Key Present?}                  • Rule Engine (16 rules) -> R
                       • TF-IDF Vectorizer                       ├── Yes: gemini-2.5-flash                • ML Model Inference -> M
                       • Logistic Regression                     └── No: Cognitive Simulation             • Call Gemini Flash -> A
                       • Domain & TLD Calibration                • Enforce JSON Schema                    • Fusion: 0.25R + 0.35M + 0.40A
                       • Output: Verdict & Reasons               • Output: Risk Score & Vectors           • Fallback: 0.40R + 0.60M
                                  │                                         │                                        │
                                  └─────────────────────────────────────────┼────────────────────────────────────────┘
                                                                            │
                                                                            ▼
                                                            [5. Display Unified Threat Report]
                                                                            │
                                                                            ▼
                                                                  {saveHistory Enabled?}
                                                                  ├── No ──> [Skip Save]
                                                                  └── Yes
                                                                       │
                                                                       ▼
                                                             {Firestore Connected?}
                                                             ├── Yes ──> [Write to Cloud Firestore scans/{id}]
                                                             └── No ───> [Write to localStorage karnakavach_scans]
                                                                       │
                                                                       ▼
                                                            {User Submits Feedback?}
                                                            ├── No ──> [End / Await Next Action]
                                                            └── Yes
                                                                 │
                                                                 ▼
                                                    [6. Ingest Ground-Truth Feedback]
                                                    • Write to Firestore feedback/{id}
                                                    • POST /api/ml-feedback -> feedback_dataset.csv
                                                                 │
                                                                 ▼
                                                 {Retrain Threshold Met / Admin Trigger?}
                                                 ├── No ──> [End / Stored in Dataset]
                                                 └── Yes
                                                      │
                                                      ▼
                                        [7. Real-Time Retraining Pipeline (retrain.py)]
                                        • Step 1: Merge dataset.csv + feedback_dataset.csv (SHA-256 Dedup)
                                        • Step 2: Backup Active Model Artifacts
                                        • Step 3: Fit TF-IDF & Logistic Regression (C=0.8)
                                        • Step 4: Evaluate Metrics (Accuracy, F1, Confusion Matrix)
                                        • Step 5: Overwrite active .pkl files & Stream Logs via SSE
                                                      │
                                                      ▼
                                       [Continuous Feedback Loop: Live Model Updated for Next Inference]
                                                      │
                                                      ▼
                                                    [End]
```

---

## 4. Technical Verification Audit

The following table summarizes verification across the repository:

| Feature / Component | Claimed in Specification | Codebase Verification Status | Specific File Evidence |
| :--- | :--- | :--- | :--- |
| **TF-IDF + Logistic Regression** | Model Architecture | **VERIFIED** | `karnakavach_backend/models/classifier.py` lines 12–29 |
| **Model Artifact Files** | `tfidf_vectorizer.pkl`, `phishing_model.pkl` | **VERIFIED** | Present in `karnakavach_backend/models/` |
| **Evaluation Metrics** | Accuracy, F1, ROC-AUC, CM | **VERIFIED** | Stored in `karnakavach_backend/models/metrics.json` |
| **Decision Threshold** | Calibrated threshold = 0.60 | **VERIFIED** | `karnakavach_backend/inference/predict.py` line 24 |
| **Synthetic Signal Tokens** | Structural domain & urgency tokens | **VERIFIED** | `karnakavach_backend/feature_engineering/extractor.py` lines 148–184 |
| **Rule Engine** | 16 Heuristic detection rules | **VERIFIED** | `karnakavach_backend/feature_engineering/rule_engine.py` lines 94–256 |
| **Hybrid Weights (Live)** | $0.25R + 0.35M + 0.40A$ | **VERIFIED** | `server.ts` line 763 |
| **Hybrid Fallback Weights** | $0.40R + 0.60M$ | **VERIFIED** | `server.ts` line 767 |
| **Risk Score Tiers** | High $\ge 70$, Med $35–69$, Low $< 35$ | **VERIFIED** | `server.ts` line 771 |
| **Gemini Integration** | `@google/genai` with model cascade | **VERIFIED** | `server.ts` lines 138, 351–391 |
| **Multimodal OCR** | Screenshot image analysis | **VERIFIED** | `server.ts` lines 336–349 |
| **URL Heuristic Analyzer** | 8 checks, score capped at 100 | **VERIFIED** | `karnakavach_backend/feature_engineering/url_analyzer.py` lines 23–149 |
| **Raw EML Parser** | RFC822 / MIME parser endpoint | **VERIFIED** | `server.ts` line 27 & `parse_cli.py` |
| **Feedback Collection** | SHA-256 deduplication to CSV | **VERIFIED** | `feedback_cli.py` lines 34–80 |
| **Retraining SSE Stream** | Real-time Server-Sent Events | **VERIFIED** | `server.ts` lines 501–542, 878–913 |
| **Firestore Security Rules** | Strict schema validation | **VERIFIED** | `firestore.rules` lines 37–78 |
| **Offline LocalStorage Fallback** | Unauthenticated & offline caching | **VERIFIED** | `src/firebase.ts` lines 159–180, 327–330 |
| **Single Docker Container** | Dual Node.js + Python runtime | **VERIFIED** | `Dockerfile` lines 2–43 |
| **Render Web Deployment** | Docker web service on port 3000 | **VERIFIED** | `render.yaml` lines 1–29 |

---

## 5. How to Use These Diagrams in Your Academic Report & Viva

1. **In Microsoft Word or LaTeX Report:**
   - Use the **PNG files** (`KarnaKavach_System_Architecture.png` and `KarnaKavach_System_Flow.png`). Because they were generated at 4K resolution (3840 pixels wide), they can be scaled to full-page width in Word or LaTeX without any pixelation or blurry text.
   - For LaTeX, insert via:
     ```latex
     \begin{figure}[htbp]
       \centering
       \includegraphics[width=\textwidth]{docs/diagrams/KarnaKavach_System_Architecture.png}
       \caption{KarnaKavach Complete System Architecture}
       \label{fig:architecture}
     \end{figure}
     ```
2. **In PowerPoint Presentation Slides:**
   - The 16:9 aspect ratio matches modern projector and presentation screens perfectly.
   - Insert either the PNG or drag-and-drop the `.svg` directly into PowerPoint (PowerPoint 2016+ supports native SVG rendering).
3. **During Viva / Defense:**
   - Refer to **Layer 3 (Hybrid Fusion)** to explain your mathematical score combination formula ($0.25R + 0.35M + 0.40A$).
   - Point to **Layer 5 (Continuous Retraining Pipeline)** to explain how user feedback actively addresses concept drift by generating new model versions (`v1.0.0` $\rightarrow$ `v2.0.0`).
   - Point to the **Decision Nodes** in the System Flow to explain how the application gracefully degrades when external cloud APIs or databases are unavailable.
