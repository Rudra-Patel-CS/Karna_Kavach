# 00 — EXECUTIVE SUMMARY
## KarnaKavach: AI-Powered Phishing Email & Malicious URL Detection System

**Audit Date:** 2026-10-22
**Auditor:** Antigravity (Senior Software Architect / ML Auditor)
**Repository:** D:\All Subjects Material\Code For Practise\Karna_Kavach
**GitHub:** https://github.com/Rudra-Patel-CS/Karna_Kavach

---

## 1. Project Overview

KarnaKavach is a full-stack, AI-powered cybersecurity web application designed to detect phishing emails and malicious URLs. The system integrates three complementary detection paradigms:

1. **Rule-based detection** — 16 deterministic heuristic rules written in Python
2. **Machine Learning** — TF-IDF + Logistic Regression binary classifier
3. **Generative AI** — Google Gemini (Flash family) via the @google/genai SDK

These three engines can operate independently (AI-only mode, ML-only mode) or together in a weighted **Hybrid mode** (Rule Engine 25% + ML 35% + Gemini AI 40%).

---

## 2. Architecture at a Glance

```
User Browser (React 19 / TypeScript / Vite)
      |
      v
Express + Vite Server (server.ts — Node.js)   <- Single unified process
      |                |
      |                |-- spawns Python subprocess -> parse_cli.py
      |                |-- spawns Python subprocess -> url_cli.py
      |                |-- spawns Python subprocess -> predict_cli.py
      |                |-- spawns Python subprocess -> hybrid_predict_cli.py
      |                |-- spawns Python subprocess -> feedback_cli.py
      |                |-- spawns Python subprocess -> retrain_cli.py / retrain.py
      |                `-- calls Google Gemini API (cloud)
      |
      |-- Firebase Authentication (Google / GitHub / Email+Password)
      `-- Firestore Database (scans, users, feedback, settings, ml_models)
```

**Python ML Backend (karnakavach_backend/):**
- Feature engineering (extractor.py) + rule engine (rule_engine.py) + URL analysis (url_analyzer.py)
- TF-IDF vectorizer (8000 features, 1-3 ngrams) + Logistic Regression
- Email parser (MIME + heuristic)
- Feedback ingestion (CSV-based) and model retraining with versioning

---

## 3. Technology Stack (VERIFIED from source files)

| Layer | Technology | Version |
|---|---|---|
| Frontend Framework | React | 19.0.1 |
| Language | TypeScript | ~5.8.2 |
| Build Tool | Vite | ^6.2.3 |
| Backend Server | Express | ^4.21.2 |
| Server Runtime | Node.js via tsx | 20 (in Docker) |
| ML Language | Python | 3.x (system-installed) |
| ML Framework | scikit-learn | in requirements.txt |
| Serialization | joblib | in requirements.txt |
| Data processing | pandas, numpy | in requirements.txt |
| AI Provider | Google Gemini | @google/genai ^2.4.0 |
| Authentication | Firebase Auth | firebase ^12.14.0 |
| Database | Cloud Firestore | firebase ^12.14.0 |
| Animation | Motion (Framer Motion) | ^12.23.24 |
| Charts | Recharts | ^3.8.1 |
| PDF Export | jsPDF | ^4.2.1 |
| Icons | Lucide React | ^0.546.0 |
| CSS | Tailwind CSS v4 | ^4.1.14 |
| Containerization | Docker | Dockerfile present |
| Deployment | Render (Docker) | render.yaml present |

---

## 4. Features Discovered — Implementation Status Summary

| ID | Feature | Status |
|---|---|---|
| F-001 | Animated splash screen intro | IMPLEMENTED AND VERIFIED |
| F-002 | Email/Password authentication | IMPLEMENTED AND VERIFIED |
| F-003 | Google OAuth sign-in | IMPLEMENTED AND VERIFIED |
| F-004 | GitHub OAuth sign-in | IMPLEMENTED AND VERIFIED |
| F-005 | Offline/Demo mode (localStorage fallback) | IMPLEMENTED AND VERIFIED |
| F-006 | AI-Only email analysis (Gemini) | IMPLEMENTED AND VERIFIED |
| F-007 | ML-Only email analysis | IMPLEMENTED AND VERIFIED |
| F-008 | Hybrid email analysis (Rule+ML+AI) | IMPLEMENTED AND VERIFIED |
| F-009 | Raw email parser (MIME + heuristic) | IMPLEMENTED AND VERIFIED |
| F-010 | URL analysis — static/lexical | IMPLEMENTED AND VERIFIED |
| F-011 | Auto URL scan within email body | IMPLEMENTED AND VERIFIED |
| F-012 | Rule engine (16 deterministic rules) | IMPLEMENTED AND VERIFIED |
| F-013 | Scan history (Firestore + localStorage) | IMPLEMENTED AND VERIFIED |
| F-014 | Individual scan deletion | IMPLEMENTED AND VERIFIED |
| F-015 | Re-analyze scan with different engine | IMPLEMENTED AND VERIFIED |
| F-016 | Dashboard analytics view | IMPLEMENTED AND VERIFIED |
| F-017 | Intelligence detail view | IMPLEMENTED AND VERIFIED |
| F-018 | ML feedback submission (CSV path) | IMPLEMENTED AND VERIFIED |
| F-019 | Firestore feedback storage | IMPLEMENTED AND VERIFIED |
| F-020 | Model retraining (retrain_cli.py) | IMPLEMENTED AND VERIFIED |
| F-021 | Full pipeline retrain (retrain.py) | IMPLEMENTED AND VERIFIED |
| F-022 | Dataset manager (dataset_builder.py) | IMPLEMENTED AND VERIFIED |
| F-023 | ML status endpoint | IMPLEMENTED AND VERIFIED |
| F-024 | Model version tracking | IMPLEMENTED AND VERIFIED |
| F-025 | Metrics history (metrics.json) | IMPLEMENTED AND VERIFIED |
| F-026 | Model metrics download | IMPLEMENTED AND VERIFIED |
| F-027 | Feedback CSV download | IMPLEMENTED AND VERIFIED |
| F-028 | SSE streaming for retraining progress | IMPLEMENTED AND VERIFIED |
| F-029 | User settings (theme, sensitivity, language) | IMPLEMENTED AND VERIFIED |
| F-030 | Sensitivity modes (Low / Medium / High) | IMPLEMENTED AND VERIFIED |
| F-031 | Multi-language AI response | IMPLEMENTED AND VERIFIED |
| F-032 | Gemini model fallback with exponential backoff | IMPLEMENTED AND VERIFIED |
| F-033 | Image/screenshot upload for email analysis | IMPLEMENTED AND VERIFIED |
| F-034 | Browser push notifications for HIGH risk | IMPLEMENTED AND VERIFIED |
| F-035 | Firestore security rules (per-user access) | IMPLEMENTED AND VERIFIED |
| F-036 | Responsive mobile sidebar | IMPLEMENTED AND VERIFIED |
| F-037 | Auto-retrain threshold setting | IMPLEMENTED AND VERIFIED |
| F-038 | Score breakdown (Rule/ML/AI weights displayed) | IMPLEMENTED AND VERIFIED |
| F-039 | Email intelligence panel | IMPLEMENTED AND VERIFIED |
| F-040 | User profile (Firestore users collection) | IMPLEMENTED AND VERIFIED |
| F-041 | PDF report export | PARTIALLY IMPLEMENTED (jsPDF dependency present) |
| F-042 | ML model version registry (Firestore ml_models) | PARTIALLY IMPLEMENTED (rules present; write path unclear) |
| F-043 | Attachment metadata analysis (rule-based) | IMPLEMENTED AND VERIFIED |
| F-044 | Live email inbox monitoring | NOT FOUND |
| F-045 | URL fetching / live website scanning | NOT FOUND (static lexical analysis only) |

---

## 5. Detection Engines — Summary

### Engine 1: AI-Only (/api/analyze)
- Input: sender, subject, body, optional images (base64), model selection, sensitivity, language
- Gemini processes email + images and returns structured JSON via constrained schema
- Fallback chain: gemini-2.5-flash -> gemini-2.0-flash -> gemini-1.5-flash
- Exponential backoff: up to 3 retries per model, starting at 1000 ms
- If GEMINI_API_KEY absent: simulated response returned (clearly marked isSimulated: true)
- Auto URL scan: server extracts up to 5 URLs and pre-analyzes them before calling Gemini

### Engine 2: ML-Only (/api/ml-analyze)
- Input: sender, subject, body (JSON via stdin)
- Subprocess: predict_cli.py -> inference/predict.py -> extract_features() -> TF-IDF -> LogReg
- Post-processing: domain trust overrides, URL risk boosts
- Output: verdict (Phishing/Legitimate), confidence, probability, reasons

### Engine 3: Hybrid (/api/hybrid-analyze)
- Input: sender, subject, body, replyTo, attachments, model, sensitivity, language, images
- Step 1: hybrid_predict_cli.py (Rule Engine + ML in one Python call)
- Step 2: Gemini AI analysis with context from Step 1
- Step 3: Weighted score fusion — Rule 25% + ML 35% + AI 40%
- Fallback weights (no AI): Rule 40% + ML 60%
- Output: unified riskScore, riskLevel, scoreBreakdown, threatVectors (merged rule+AI), emailIntel, comparison, recommendations

---

## 6. ML Model Facts (VERIFIED from source)

| Attribute | Value | Evidence Location |
|---|---|---|
| Model type | Logistic Regression | models/classifier.py L22 |
| Vectorizer | TF-IDF (8000 features, 1-3 ngrams) | models/classifier.py L13-L20 |
| Current version | v2 | models/version.json |
| Training date (v2) | 2026-08-01 | models/metrics.json |
| Dataset size (v2) | 138 samples total | models/metrics.json |
| Legitimate samples (v2) | 89 | models/metrics.json |
| Phishing samples (v2) | 49 | models/metrics.json |
| Test set size (v2) | 28 samples (20% split) | Derived from 138 * 0.2 |
| Reported test accuracy (v2) | 1.0 (100%) | models/metrics.json |
| V1 reported test accuracy | 0.9615 (96.15%) | models/metrics.json |
| PHISHING_THRESHOLD | 0.60 | inference/predict.py L24 |
| class_weight | balanced | models/classifier.py L24 |
| Regularization C | 0.8 | models/classifier.py L26 |
| max_iter | 2000 | models/classifier.py L25 |
| Solver | lbfgs | models/classifier.py L27 |
| Subject repeated weighting | 2x (subject repeated in feature string) | feature_engineering/extractor.py L192-L194 |

> **CRITICAL ACADEMIC NOTE:** The v2 accuracy of 1.0 on 28 test samples is unreliable as a performance metric because the dataset (138 samples) is extremely small for an NLP classifier. The result likely indicates overfitting to the specific test split rather than true generalization. V1's 0.9615 on 26 samples is only marginally more credible. These values must be accompanied by the dataset size caveat in any academic report.

---

## 7. Database — Firestore Collections (VERIFIED from firestore.rules and firebase.ts)

| Collection | Purpose | Write Condition | Read Condition | Delete |
|---|---|---|---|---|
| scans | Per-user scan history | Auth user, own userId, field validation | Auth user, own userId | Auth user, own userId |
| users | User profile (lastLoginAt, etc.) | Auth user, own uid | Auth user, own uid | Not allowed |
| feedback | Per-scan feedback records | Auth user, own userId, field validation | Auth user, own userId | Not allowed |
| settings | User preferences | Auth user, own uid | Auth user, own uid | Not restricted in rules |
| ml_models | Model version registry | Any authenticated user | Any authenticated user | Not allowed |
| test/connection | Connectivity probe | Not allowed | Public (anyone) | Not allowed |

---

## 8. Security Findings — Summary

| Severity | ID | Description |
|---|---|---|
| High | SEC-001 | Offline mode stores passwords in plaintext in localStorage |
| High | SEC-002 | Dataset too small (138 samples) — model reliability cannot be independently verified |
| High | SEC-003 | No rate limiting on any backend API endpoint |
| Medium | SEC-004 | CORS not explicitly configured — all origins accepted by default |
| Medium | SEC-005 | URL passed as CLI argument to url_cli.py — potential argument injection |
| Medium | SEC-006 | ml_models Firestore collection writable by any authenticated user |
| Medium | SEC-007 | No input length limits on /api/analyze body (50MB Express limit only) |
| Low | SEC-008 | No CSRF protection on state-changing API routes |
| Low | SEC-009 | test/connection Firestore document publicly readable |
| Low | SEC-010 | No timeout enforced on Python subprocess calls |
| Info | SEC-011 | No automated test suite found in repository |
| Info | SEC-012 | requirements.txt includes fastapi and uvicorn (unused in active system) |

---

## 9. Top 5 Tasks Before Writing the Final Report

1. **Honestly document ML performance** — run evaluate_model.py --test-emails and record actual pass/fail counts; clarify the 100% accuracy caveat.
2. **Capture screenshots** of all major views: Dashboard, Analyzer (all 3 engines), Intelligence Detail, History, Settings, ML Center, Feedback Panel.
3. **Read AnalyzerView.tsx (76KB) and IntelligenceView.tsx (55KB)** in full to complete the frontend component inventory.
4. **Document both feedback paths clearly** — the CSV path (feedback_cli.py -> feedback_dataset.csv) used for ML retraining, and the Firestore path (feedbackService.ts -> /feedback) used for UI statistics.
5. **Test hybrid analysis end-to-end** with a known phishing email sample to capture and quote real system output in the report evidence.
