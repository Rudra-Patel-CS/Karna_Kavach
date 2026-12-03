# 01 — PROJECT INVENTORY
## KarnaKavach — Complete Repository Structure & File Classification

**Status:** IMPLEMENTED AND VERIFIED  
**Audit Date:** 2026-10-22

---

## 1. Repository Root Structure

```
Karna_Kavach/                          (repository root)
├── .dockerignore                      [Docker build exclusion list]
├── .env.example                       [Environment variable template — no secrets]
├── .env.local                         [LOCAL secrets — NOT committed to git (in .gitignore)]
├── .firebaserc                        [Firebase project alias config]
├── .git/                              [Git version history]
├── .gitignore                         [Git exclusion rules]
├── .vscode/                           [VS Code workspace settings]
├── Discription OF Karna-Kavach.txt    [Large text description file (112KB)]
├── Dockerfile                         [Docker container definition]
├── README.md                          [Project documentation]
├── assets/                            [Static assets directory]
├── dist/                              [Production build output (generated)]
├── firebase-applet-config.json        [Firebase app config snapshot]
├── firebase-blueprint.json            [Firebase project structure blueprint]
├── firebase.json                      [Firebase hosting config]
├── firestore.indexes.json             [Firestore index definitions]
├── firestore.rules                    [Firestore security rules]
├── index.html                         [Vite HTML entry point]
├── karnakavach_backend/               [Python ML backend]
├── karnakavach_ml_settings.json       [ML auto-retrain threshold config]
├── metadata.json                      [Project metadata]
├── node_modules/                      [npm dependencies (generated)]
├── package-lock.json                  [npm lock file]
├── package.json                       [Node.js manifest + scripts]
├── public/                            [Vite public assets]
├── render.yaml                        [Render.com deployment config]
├── security_spec.md                   [Security specification document]
├── server.ts                          [MAIN BACKEND — Express + Vite + API routes]
├── src/                               [Frontend source code]
├── tsconfig.json                      [TypeScript compiler config]
└── vite.config.ts                     [Vite bundler config]
```

---

## 2. Frontend Source Tree (src/)

```
src/
├── App.tsx                            [Root application component — routing, auth, state]
├── components/
│   ├── AnalyzerView.tsx               [Email analysis UI — all 3 engine modes (76KB)]
│   ├── AuthView.tsx                   [Login/Register UI (18.5KB)]
│   ├── DashboardView.tsx              [Statistics dashboard (43.9KB)]
│   ├── DatasetManager.tsx             [Dataset management UI (34.2KB)]
│   ├── FeedbackPanel.tsx              [Firestore feedback submission (10.5KB)]
│   ├── HistoryView.tsx                [Scan history list (37.1KB)]
│   ├── IntelligenceView.tsx           [Detailed scan intelligence report (55.5KB)]
│   ├── MLCenter.tsx                   [ML model management center (24.1KB)]
│   ├── MLFeedbackPanel.tsx            [ML-specific CSV feedback panel (10.6KB)]
│   ├── SettingsView.tsx               [User settings (24.3KB)]
│   ├── Sidebar.tsx                    [Navigation sidebar (3.7KB)]
│   └── SplashView.tsx                 [Animated splash screen (1.6KB)]
├── firebase.ts                        [Firebase initialization + Firestore operations (18.5KB)]
├── index.css                          [Global Tailwind + custom CSS (10.1KB)]
├── main.tsx                           [React 19 entry point]
├── services/
│   ├── datasetService.ts              [Dataset management Firestore service (22.4KB)]
│   ├── feedbackExportService.ts       [Feedback CSV export (3.1KB)]
│   ├── feedbackService.ts             [Firestore feedback CRUD (8.2KB)]
│   ├── mlService.ts                   [ML API calls (2.5KB)]
│   ├── modelVersionService.ts         [Model version Firestore service (5.6KB)]
│   ├── userProfile.ts                 [User profile Firestore service (4.9KB)]
│   └── userSettings.ts                [User settings localStorage service (5.1KB)]
└── types.ts                           [TypeScript type definitions]
```

---

## 3. Python Backend Tree (karnakavach_backend/)

```
karnakavach_backend/
├── README.md                          [Backend setup documentation]
├── dataset.csv                        [Primary training dataset (17.6KB, ~138 rows)]
├── feedback_dataset.csv               [User feedback CSV (12.8KB)]
├── dataset_builder.py                 [Dataset merge + validation + stats pipeline]
├── evaluate_model.py                  [Model evaluation with test cases + CSV eval]
├── feedback_cli.py                    [Feedback ingestion CLI (reads stdin JSON)]
├── hybrid_predict_cli.py              [Hybrid Rule+ML analysis CLI (reads stdin JSON)]
├── main.py                            [FastAPI stub (NOT used by active system)]
├── metrics.py                         [Metrics JSON reader]
├── ml_status_cli.py                   [ML status reporter CLI]
├── parse_cli.py                       [Raw email parser CLI]
├── predict_cli.py                     [ML-only prediction CLI]
├── requirements.txt                   [Python dependencies]
├── retrain.py                         [Full retrain pipeline (dataset_builder + train)]
├── retrain_cli.py                     [Simpler retrain CLI (merge + train only)]
├── url_cli.py                         [URL analysis CLI]
├── feature_engineering/
│   ├── __init__.py
│   ├── extractor.py                   [Feature extraction (extract_features function)]
│   ├── rule_engine.py                 [16-rule deterministic phishing detector]
│   └── url_analyzer.py               [URL lexical analysis (8 checks)]
├── inference/
│   ├── __init__.py
│   └── predict.py                     [Full ML inference pipeline with overrides]
├── models/
│   ├── __init__.py
│   ├── classifier.py                  [TF-IDF + LogReg factory + save/load]
│   ├── metrics.json                   [Current + historical training metrics]
│   ├── phishing_model.pkl             [Active model artifact (37.2KB)]
│   ├── phishing_model_v1.pkl          [Version 1 model artifact (24.7KB)]
│   ├── phishing_model_v2.pkl          [Version 2 model artifact (37.2KB)]
│   ├── tfidf_vectorizer.pkl           [Active vectorizer artifact (214KB)]
│   ├── tfidf_vectorizer_v1.pkl        [Version 1 vectorizer (142.5KB)]
│   ├── tfidf_vectorizer_v2.pkl        [Version 2 vectorizer (214KB)]
│   └── version.json                   [Current active version number + date]
├── preprocessing/
│   ├── __init__.py
│   ├── email_parser.py                [MIME + heuristic email parser]
│   └── text_cleaner.py                [Text normalization utility]
├── training/
│   ├── __init__.py
│   └── train.py                       [Training pipeline (standalone CLI)]
└── utils/
    ├── __init__.py
    └── helpers.py                     [Empty helpers file]
```

---

## 4. File Classification Table

| File | Category | Active? | Notes |
|---|---|---|---|
| server.ts | Backend entry point | YES | All API routes live here |
| src/App.tsx | Frontend entry + routing | YES | State management, auth |
| src/firebase.ts | Firebase SDK + Firestore ops | YES | Auth + database |
| src/types.ts | Type definitions | YES | Used throughout frontend |
| karnakavach_backend/hybrid_predict_cli.py | ML pipeline | YES | Called by /api/hybrid-analyze |
| karnakavach_backend/predict_cli.py | ML pipeline | YES | Called by /api/ml-analyze |
| karnakavach_backend/parse_cli.py | Email parsing | YES | Called by /api/parse_email |
| karnakavach_backend/url_cli.py | URL analysis | YES | Called by /api/analyze-url |
| karnakavach_backend/feedback_cli.py | Feedback | YES | Called by /api/ml-feedback |
| karnakavach_backend/retrain_cli.py | Retraining | YES | Called by /api/ml-retrain |
| karnakavach_backend/retrain.py | Retraining | YES | Called by /api/retrain-pipeline |
| karnakavach_backend/dataset_builder.py | Dataset | YES | Called by /api/dataset-stats |
| karnakavach_backend/ml_status_cli.py | Monitoring | YES | Called by /api/ml-status |
| karnakavach_backend/metrics.py | Monitoring | YES | Called by /api/training-metrics |
| karnakavach_backend/main.py | FastAPI server | NO | Stub; not called by server.ts |
| karnakavach_backend/evaluate_model.py | Evaluation | STANDALONE | Must be run manually |
| karnakavach_backend/training/train.py | Training | STANDALONE | Must be run manually |
| karnakavach_backend/utils/helpers.py | Utility | NO | Empty file |
| dist/ | Build output | YES (prod) | Generated by npm run build |
| node_modules/ | Dependencies | YES | npm installed |
| karnakavach_backend/__pycache__/ | Python cache | NO | Generated |

---

## 5. Application Entry Points

| Entry Point | Trigger | Description |
|---|---|---|
| `npm run dev` | Development | Runs `tsx server.ts` — starts Express + Vite dev server on port 3000 |
| `npm run build` | Build | Runs `vite build && esbuild server.ts --bundle ...` |
| `npm start` | Production | Runs `node dist/server.cjs` — serves built frontend + API |
| `src/main.tsx` | Browser | React 19 entry point, mounts `<App />` |
| `src/App.tsx` | App | State machine: splash -> auth -> app |
| `karnakavach_backend/hybrid_predict_cli.py` | Subprocess | Hybrid ML analysis |
| `karnakavach_backend/predict_cli.py` | Subprocess | ML-only analysis |
| `karnakavach_backend/url_cli.py` | Subprocess | URL analysis |
| `karnakavach_backend/parse_cli.py` | Subprocess | Email parsing |
| `karnakavach_backend/feedback_cli.py` | Subprocess | Feedback ingestion |
| `karnakavach_backend/retrain_cli.py` | Subprocess | Model retraining |
| `karnakavach_backend/retrain.py` | Subprocess | Full retrain pipeline |
| `karnakavach_backend/dataset_builder.py` | Subprocess | Dataset statistics |

---

## 6. Dependency Inventory

### Node.js Production Dependencies (package.json)

| Package | Version | Role |
|---|---|---|
| @google/genai | ^2.4.0 | Gemini AI SDK |
| @tailwindcss/vite | ^4.1.14 | Tailwind Vite plugin |
| @vitejs/plugin-react | ^5.0.4 | React Vite plugin |
| dotenv | ^17.2.3 | .env file loading |
| express | ^4.21.2 | HTTP server |
| firebase | ^12.14.0 | Auth + Firestore |
| jspdf | ^4.2.1 | PDF export |
| lucide-react | ^0.546.0 | Icon library |
| motion | ^12.23.24 | Framer Motion animations |
| react | ^19.0.1 | UI framework |
| react-dom | ^19.0.1 | React DOM renderer |
| recharts | ^3.8.1 | Chart components |
| vite | ^6.2.3 | Build tool + dev server |

### Node.js Dev Dependencies

| Package | Version | Role |
|---|---|---|
| @types/express | ^4.17.21 | TypeScript types for Express |
| @types/node | ^22.14.0 | TypeScript types for Node.js |
| autoprefixer | ^10.4.21 | CSS autoprefixer |
| esbuild | ^0.25.0 | Server bundle compiler |
| tailwindcss | ^4.1.14 | CSS framework |
| tsx | ^4.21.0 | TypeScript executor |
| typescript | ~5.8.2 | TypeScript compiler |

### Python Dependencies (requirements.txt)

| Package | Used? | Role |
|---|---|---|
| fastapi | NO | Listed but not used (main.py stub unused) |
| uvicorn | NO | Listed but not used |
| scikit-learn | YES | TF-IDF vectorizer + Logistic Regression |
| pandas | YES | Dataset loading and processing |
| numpy | YES | Array operations in predict.py |
| pydantic | UNCERTAIN | Not found in active imports |
| joblib | YES | Model artifact serialization |

> **NOTE:** fastapi and uvicorn are listed in requirements.txt but are NOT used by the active system. The backend runs as Python subprocesses called by Express, NOT as a FastAPI HTTP server. This is a legacy artifact or planned-but-not-implemented change.

---

## 7. Ignored and Non-Source Files

From .gitignore:
- `node_modules/` — npm dependencies
- `dist/` — build output
- `.env.local` — local secrets
- `*.pkl` — model artifacts (NOT ignored, they ARE tracked in git)
- `__pycache__/` — Python bytecode

**Important:** The `.pkl` model files ARE tracked in git (37KB and 214KB). This means model artifacts are part of version control, which is unusual but means the model is deployable without retraining.

---

## 8. Files with Potential Issues

| File | Issue |
|---|---|
| karnakavach_backend/main.py | Defines FastAPI endpoints that are never called; creates confusion |
| karnakavach_backend/utils/helpers.py | Empty — no content |
| karnakavach_backend/requirements.txt | Includes fastapi/uvicorn (unused) |
| karnakavach_backend/models/*.pkl | Tracked in git (model artifacts) — large binary files |
| .env.local | Contains real secrets — should never be committed (gitignored) |
