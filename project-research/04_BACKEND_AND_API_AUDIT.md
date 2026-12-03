# 04 — BACKEND AND API AUDIT
## KarnaKavach — Complete Backend Implementation Analysis

---

## 1. Architecture Overview

The entire backend is a single **TypeScript Express server** defined in `server.ts` (949 lines).

**Framework:** Express 4.21.2  
**Runtime:** Node.js 20 (in production Docker), tsx in development  
**Entry:** `npm run dev` -> `tsx server.ts`  
**Port:** `process.env.PORT || 3000` (bound to `0.0.0.0`)  
**Body limit:** `express.json({ limit: "50mb" })`

The server serves DUAL roles:
1. **API server** — handles all detection, ML, feedback, and Firebase config routes
2. **Frontend server** — serves the React SPA (Vite dev server in development, static `dist/` in production)

There is NO separate backend microservice. Python code runs as **subprocess children** of the Node.js process via `child_process.spawn()`.

---

## 2. Python Subprocess Integration Pattern

**Mechanism:** `spawn(PYTHON_CMD, [scriptPath, ...args])` from Node `child_process`  
**Python command detection:** `PYTHON_CMD = process.platform === "win32" ? "python" : "python3"` (server.ts L24)  
**Encoding:** `process.env.PYTHONIOENCODING = "utf-8"` and `PYTHONUTF8 = "1"` set before any spawns (server.ts L14-L15)  
**Communication:** Most scripts read JSON via `stdin`, write JSON result to `stdout`, write errors to `stderr`  
**Pattern:**
```
pyProcess.stdin.write(JSON.stringify(payload));
pyProcess.stdin.end();
pyProcess.stdout.on("data", ...) // accumulate
pyProcess.on("close", (code) => { if (code === 0) parse JSON; else error })
```

---

## 3. Complete API Route Inventory

### Route 1: GET /api/status
**File:** `server.ts` L181-L184  
**Auth required:** No  
**Input:** None  
**Processing:** Checks `process.env.GEMINI_API_KEY` presence  
**Output:** `{ status: "ok", hasApiKey: boolean }`  
**Purpose:** Frontend checks this on startup to show AI capability indicator

---

### Route 2: POST /api/parse_email
**File:** `server.ts` L27-L68  
**Auth required:** No  
**Input (JSON body):** `{ rawText: string }`  
**Processing:** Spawns `parse_cli.py` -> reads stdin -> calls `parse_raw_email()` in `preprocessing/email_parser.py`  
**Output:** `{ from_name, from_email, to, reply_to, subject, date, cc, bcc, body, urls[], attachments[], parsed_successfully, confidence_scores{} }`  
**Error cases:**
- Missing rawText: 400 `{ error: "Missing raw text." }`
- Script not found: 500
- Python process exit code != 0: 500 with details
- JSON parse failure: 500

---

### Route 3: POST /api/analyze-url
**File:** `server.ts` L71-L109  
**Auth required:** No  
**Input (JSON body):** `{ url: string }`  
**Processing:** Spawns `url_cli.py url_string` (URL passed as CLI argument)  
**Output:** `{ url, classification, risk_score, reasons[], protocol, domain, subdomain, ip, port, redirects, parameters, https, risk_level }`  
**Error cases:** Missing url: 400; Script not found: 500

> **Security Note (SEC-005):** The URL is passed as a CLI argument: `spawn(PYTHON_CMD, [scriptPath, url])`. While Python's spawn() does not invoke a shell and is generally safe, extremely long or specially crafted URLs should still be validated/sanitized before being passed.

---

### Route 4: POST /api/analyze (AI-Only Email Analysis)
**File:** `server.ts` L187-L411  
**Auth required:** No  
**Input (JSON body):** `{ sender?, subject?, body?, image?, images?, model?, sensitivity?, autoUrlScan?, language? }`  
**Processing:**
1. Validates: at least one of sender/subject/body/image/images must be present
2. If `autoUrlScan !== false`: extract URLs from subject+body, spawn url_cli.py for each (max 5)
3. Get Gemini client (lazy init)
4. If no Gemini client: return simulated response
5. Build prompt with sensitivity instruction + URL analysis context + language instruction
6. Call `generateContentWithRetryAndFallback()` with JSON schema
7. Parse and return result
**Output:** `{ riskScore, riskLevel, summary, confidence, threatVectors[], isSimulated, urlAnalysis? }`  
**Error cases:** Empty input: 400; Gemini failure: 500

---

### Route 5: POST /api/ml-analyze (ML-Only Email Analysis)
**File:** `server.ts` L576-L640  
**Auth required:** No  
**Input (JSON body):** `{ sender?, subject?, body? }`  
**Processing:** Spawns `predict_cli.py` with JSON via stdin  
**Output (mapped):** `{ verdict, confidence, probability, reasons[] }`  
- `verdict`: "Phishing" or "Legitimate" (from `parsed.prediction`)
- `confidence`: `Math.round(parsed.confidence_score * 100)`
- `probability`: `Math.round(parsed.probability_phishing * 100)`
- `reasons`: from `parsed.reasons` or `parsed.explanation`
**Error cases:** Empty input: 400; Script not found: 500; Python error: 500

---

### Route 6: POST /api/hybrid-analyze (Hybrid Analysis)
**File:** `server.ts` L681-L839  
**Auth required:** No  
**Input (JSON body):** `{ sender?, subject?, body?, model?, sensitivity?, language?, images?, replyTo?, attachments? }`  
**Processing:** (detailed in Feature F-008)  
**Output:** Full hybrid analysis object — see Feature F-008 in 02_MASTER_FEATURE_CATALOG.md  
**Error cases:** Empty input: 400; Script not found: 500

---

### Route 7: POST /api/ml-feedback (Save ML Feedback to CSV)
**File:** `server.ts` L415-L470  
**Auth required:** No (no authentication check in route handler)  
**Input (JSON body):** `{ sender?, subject?, body?, urls?, predicted_label, correct_label?, confidence?, label_verified? }`  
**Validation:**
- subject OR body must be present
- predicted_label must be "Phishing" or "Legitimate"
- correct_label (if provided) must be "Phishing" or "Legitimate"
**Processing:** Spawns `feedback_cli.py` with JSON via stdin  
**Output:** `{ success: true, id: "sha256hex16" }` or `{ success: false, error: "...", duplicate?: true }`  
**Error cases:** 409 for duplicates; 500 for other errors

> **Security Note (SEC-003):** No authentication check. Any client can submit feedback to the CSV file that feeds ML training.

---

### Route 8: GET /api/ml-status
**File:** `server.ts` L472-L492  
**Auth required:** No  
**Processing:** Spawns `ml_status_cli.py`  
**Output:** `{ version, version_label, last_trained, dataset_size, feedback_size, feedback_stats{}, metrics{}, should_auto_retrain, auto_retrain_threshold }`

---

### Route 9: POST /api/ml-retrain (SSE Streaming)
**File:** `server.ts` L494-L543  
**Auth required:** No  
**Input:** None  
**Processing:** SSE stream; spawns `retrain_cli.py`  
**Output:** Stream of `data: {type: "log"|"complete"|"error", ...}` events  
**Final event:** `{ type: "complete", success: true, metrics: {...} }`

---

### Route 10: POST /api/ml-settings
**File:** `server.ts` L545-L560  
**Auth required:** No  
**Input (JSON body):** `{ autoRetrainThreshold: number | null }`  
**Processing:** Reads/writes `karnakavach_ml_settings.json` in project root  
**Output:** `{ success: true }`

---

### Route 11: GET /api/ml-feedback-download
**File:** `server.ts` L562-L571  
**Auth required:** No  
**Processing:** Streams `feedback_dataset.csv` as file download  
**Output:** CSV file with Content-Disposition: attachment header  
**Error cases:** 404 if CSV doesn't exist

> **Security Note (SEC-003):** No authentication. Any client can download the feedback training data CSV.

---

### Route 12: GET /api/dataset-stats
**File:** `server.ts` L843-L869  
**Auth required:** No  
**Processing:** Spawns `dataset_builder.py`; reads last JSON line of output  
**Output:** `{ total_raw, valid, invalid, dups_removed, n_phishing, n_legitimate, quality_score, imbalance_warn, built_at }`

---

### Route 13: POST /api/retrain-pipeline (SSE Streaming)
**File:** `server.ts` L871-L913  
**Auth required:** No  
**Processing:** SSE stream; spawns `retrain.py` (full pipeline with dataset_builder)  
**Output:** Stream of events ending with metrics JSON

---

### Route 14: GET /api/training-metrics
**File:** `server.ts` L915-L933  
**Auth required:** No  
**Processing:** Spawns `metrics.py`; returns output JSON  
**Output:** Contents of models/metrics.json

---

### Route 15: GET /api/metrics-download
**File:** `server.ts` L935-L944  
**Auth required:** No  
**Processing:** Streams `models/metrics.json` as file download

---

### Route 16: GET /firebase-config.js
**File:** `server.ts` L642-L656  
**Auth required:** No  
**Processing:** Reads Firebase config from environment variables; serves as JavaScript  
**Output:** `window.FIREBASE_CONFIG = {...}` (JavaScript, not JSON)  
**Purpose:** Allows Firebase config to be injected at runtime without embedding in the build artifacts

---

## 4. Middleware

| Middleware | Configuration | Purpose |
|---|---|---|
| express.json | limit: "50mb" | JSON body parsing |
| Vite dev middleware | `middlewareMode: true, appType: "spa"` | Dev server HMR |
| express.static | `dist/` folder | Production static file serving |
| Catch-all GET | Serves `dist/index.html` | SPA client-side routing support |

**CORS:** No explicit CORS configuration found. Express default allows all origins for API routes. This means any domain can make API calls to this server if publicly deployed.

---

## 5. Environment Configuration

**Variables read by server.ts:**

| Variable | Source | Purpose |
|---|---|---|
| PORT | env | Listen port (default: 3000) |
| GEMINI_API_KEY | .env.local / env | Google Gemini AI API key |
| NODE_ENV | env | production vs development |
| VITE_FIREBASE_API_KEY | .env.local / env | Firebase API key |
| VITE_FIREBASE_AUTH_DOMAIN | .env.local / env | Firebase auth domain |
| VITE_FIREBASE_PROJECT_ID | .env.local / env | Firebase project ID |
| VITE_FIREBASE_STORAGE_BUCKET | .env.local / env | Firebase storage |
| VITE_FIREBASE_MESSAGING_SENDER_ID | .env.local / env | Firebase messaging |
| VITE_FIREBASE_APP_ID | .env.local / env | Firebase app ID |
| VITE_FIREBASE_DATABASE_ID | .env.local / env | Firestore database ID |
| VITE_FIREBASE_MEASUREMENT_ID | .env.local / env | Firebase Analytics |
| PYTHONIOENCODING | Set by server | Force UTF-8 for subprocesses |
| PYTHONUTF8 | Set by server | Force UTF-8 for subprocesses |

---

## 6. Error Handling

| Error Type | Handling |
|---|---|
| Missing required fields | 400 with descriptive message |
| Script not found | 500 with "script not found" message |
| Python process error | 500 with Python stderr output |
| JSON parse failure | 500 with "Invalid output" message |
| Gemini API failure | 500 with error.message; model fallback attempted first |
| Firestore config | Graceful degradation (isDummy mode) |

---

## 7. Startup Sequence

```javascript
// server.ts L659-L677 (startServer function)
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development: Vite middleware for HMR
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    // Production: serve built dist/
    app.use(express.static(distPath));
    app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }
  app.listen(PORT, "0.0.0.0", () => { console.log(`Running on port ${PORT}`); });
}
startServer();
```

---

## 8. Unused Backend: main.py

`karnakavach_backend/main.py` (3.3KB) defines a FastAPI application with endpoints. This file is NOT called by `server.ts` and is NOT part of the active system. It appears to be a legacy or prototype from before the subprocess architecture was adopted.

---

## 9. Rate Limiting

**Status:** NOT IMPLEMENTED  
**Evidence:** No `express-rate-limit` or similar middleware found in server.ts or package.json.  
**Risk:** All API endpoints (including computationally expensive ML analysis and Gemini API calls) are unprotected from denial-of-service or API quota abuse.

---

## 10. Logging

**Current implementation:** `console.log()`, `console.warn()`, `console.error()` statements throughout server.ts.  
**No structured logging library** (e.g., Winston, Pino) is used.  
**Log content:** Process outcomes, scan saves, error details.  
**Risk:** No log retention, no log levels, no log aggregation.
