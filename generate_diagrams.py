"""
KarnaKavach Diagram Generator
Generates:
1. docs/diagrams/KarnaKavach_System_Architecture.svg
2. docs/diagrams/KarnaKavach_System_Flow.svg
3. docs/diagrams/KarnaKavach_System_Architecture.mmd
4. docs/diagrams/KarnaKavach_System_Flow.mmd
5. docs/diagrams/KarnaKavach_System_Architecture.png (via Headless Chrome)
6. docs/diagrams/KarnaKavach_System_Flow.png (via Headless Chrome)
7. docs/diagrams/DIAGRAM_NOTES.md
"""

import os
import subprocess
import time

DIAGRAM_DIR = os.path.join(os.getcwd(), "docs", "diagrams")
os.makedirs(DIAGRAM_DIR, exist_ok=True)

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
if not os.path.exists(CHROME_PATH):
    CHROME_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

print(f"Using browser for rasterization: {CHROME_PATH}")

# ─────────────────────────────────────────────────────────────────────────────
# 1. GENERATE ARCHITECTURE SVG
# ─────────────────────────────────────────────────────────────────────────────
def generate_architecture_svg():
    svg_content = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200" style="background:#F8FAFC; font-family:'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;">
  <defs>
    <!-- Drop Shadow Filter -->
    <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#0F172A" flood-opacity="0.06"/>
    </filter>
    <filter id="heavyShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#0F172A" flood-opacity="0.12"/>
    </filter>

    <!-- Marker Arrowheads -->
    <marker id="arrowBlue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB"/>
    </marker>
    <marker id="arrowPurple" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#7C3AED"/>
    </marker>
    <marker id="arrowGreen" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669"/>
    </marker>
    <marker id="arrowOrange" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA580C"/>
    </marker>
    <marker id="arrowTeal" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0D9488"/>
    </marker>
    <marker id="arrowDark" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/>
    </marker>
  </defs>

  <!-- ==================== HEADER BLOCK ==================== -->
  <rect x="0" y="0" width="1920" height="85" fill="#0F172A"/>
  <rect x="0" y="85" width="1920" height="4" fill="#0284C7"/>
  
  <text x="40" y="38" fill="#F8FAFC" font-size="24" font-weight="800" letter-spacing="0.5">KarnaKavach — Complete System Architecture</text>
  <text x="40" y="64" fill="#94A3B8" font-size="14" font-weight="500">Layered Enterprise Architecture of the AI-Powered Hybrid Phishing Email Detection System</text>
  
  <rect x="1440" y="24" width="440" height="40" rx="6" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <circle cx="1460" cy="44" r="6" fill="#10B981"/>
  <text x="1476" y="49" fill="#E2E8F0" font-size="12" font-family="'Consolas', monospace" font-weight="600">LIVE SYSTEM • VERIFIED IMPLEMENTATION</text>

  <!-- ==================== LAYER 1: PRESENTATION LAYER ==================== -->
  <g id="layer-frontend">
    <!-- Layer Container -->
    <rect x="35" y="105" width="1850" height="150" rx="10" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="35" y="105" width="230" height="28" rx="6" fill="#2563EB"/>
    <text x="45" y="124" fill="#FFFFFF" font-size="12" font-weight="700" letter-spacing="0.5">LAYER 1: PRESENTATION LAYER</text>
    <text x="280" y="124" fill="#1E40AF" font-size="12" font-weight="600">Client-Side SPA • React 19 + TypeScript • Vite • Tailwind CSS • Framer Motion • Lucide Icons</text>

    <!-- User / Analyst Actor Card -->
    <rect x="55" y="145" width="150" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <circle cx="130" cy="175" r="16" fill="#DBEAFE"/>
    <path d="M 122 173 A 8 8 0 0 1 138 173 A 8 8 0 0 1 122 173 Z M 118 190 A 12 10 0 0 1 142 190 Z" fill="#2563EB"/>
    <text x="130" y="210" fill="#1E3A8A" font-size="12" font-weight="700" text-anchor="middle">Security Analyst</text>
    <text x="130" y="226" fill="#64748B" font-size="10" text-anchor="middle">End User / Operator</text>

    <!-- UI Component Cards -->
    <rect x="230" y="145" width="200" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="230" y="145" width="200" height="22" rx="6" fill="#DBEAFE"/>
    <text x="330" y="160" fill="#1E40AF" font-size="11" font-weight="700" text-anchor="middle">DashboardView.tsx</text>
    <text x="240" y="180" fill="#334155" font-size="10">• Threat Metrics &amp; Gauge</text>
    <text x="240" y="196" fill="#334155" font-size="10">• Recent Scans Feed</text>
    <text x="240" y="212" fill="#334155" font-size="10">• Scan Initiation Trigger</text>
    <text x="240" y="228" fill="#334155" font-size="10">• Category Breakdown</text>

    <rect x="445" y="145" width="270" height="95" rx="8" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="445" y="145" width="270" height="22" rx="6" fill="#2563EB"/>
    <text x="580" y="160" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">AnalyzerView.tsx (Core Workspace)</text>
    <text x="455" y="180" fill="#334155" font-size="10">• Mode: ML | AI | Hybrid</text>
    <text x="455" y="196" fill="#334155" font-size="10">• Raw EML Parser Button (/api/parse_email)</text>
    <text x="455" y="212" fill="#334155" font-size="10">• Form: Sender, Subject, Body, Atts, Img</text>
    <text x="455" y="228" fill="#334155" font-size="10">• Threat Report &amp; Risk Meter (0-100)</text>

    <rect x="730" y="145" width="200" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="730" y="145" width="200" height="22" rx="6" fill="#DBEAFE"/>
    <text x="830" y="160" fill="#1E40AF" font-size="11" font-weight="700" text-anchor="middle">IntelligenceView.tsx</text>
    <text x="740" y="180" fill="#334155" font-size="10">• Deep Forensic Audit Drilldown</text>
    <text x="740" y="196" fill="#334155" font-size="10">• 5-Vector Radar Chart</text>
    <text x="740" y="212" fill="#334155" font-size="10">• URL Breakdown Cards</text>
    <text x="740" y="228" fill="#334155" font-size="10">• PDF Threat Report Export</text>

    <rect x="945" y="145" width="200" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="945" y="145" width="200" height="22" rx="6" fill="#DBEAFE"/>
    <text x="1045" y="160" fill="#1E40AF" font-size="11" font-weight="700" text-anchor="middle">HistoryView.tsx</text>
    <text x="955" y="180" fill="#334155" font-size="10">• Filter by Risk Level / Query</text>
    <text x="955" y="196" fill="#334155" font-size="10">• Re-Analyze Email Flow</text>
    <text x="955" y="212" fill="#334155" font-size="10">• Delete / Export Audit Trail</text>
    <text x="955" y="228" fill="#334155" font-size="10">• Real-Time Firestore Sync</text>

    <rect x="1160" y="145" width="215" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1160" y="145" width="215" height="22" rx="6" fill="#DBEAFE"/>
    <text x="1267" y="160" fill="#1E40AF" font-size="11" font-weight="700" text-anchor="middle">Settings &amp; MLCenter Tabs</text>
    <text x="1170" y="180" fill="#334155" font-size="10">• Sensitivity: Low/Med/High</text>
    <text x="1170" y="196" fill="#334155" font-size="10">• Model Selection &amp; Language</text>
    <text x="1170" y="212" fill="#334155" font-size="10">• MLCenter: Model Telemetry</text>
    <text x="1170" y="228" fill="#334155" font-size="10">• DatasetManager: Metrics/Retrain</text>

    <rect x="1390" y="145" width="235" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1390" y="145" width="235" height="22" rx="6" fill="#DBEAFE"/>
    <text x="1507" y="160" fill="#1E40AF" font-size="11" font-weight="700" text-anchor="middle">Feedback Panels</text>
    <text x="1400" y="180" fill="#334155" font-size="10">• FeedbackPanel.tsx (Firestore feedback)</text>
    <text x="1400" y="196" fill="#334155" font-size="10">• MLFeedbackPanel.tsx (/api/ml-feedback)</text>
    <text x="1400" y="212" fill="#334155" font-size="10">• Ground-Truth Verdict Capture</text>
    <text x="1400" y="228" fill="#334155" font-size="10">• Thumbs-Up / Corrected Label</text>

    <rect x="1640" y="145" width="230" height="95" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1640" y="145" width="230" height="22" rx="6" fill="#DBEAFE"/>
    <text x="1755" y="160" fill="#1E40AF" font-size="11" font-weight="700" text-anchor="middle">AuthView.tsx &amp; Local Fallback</text>
    <text x="1650" y="180" fill="#334155" font-size="10">• Email / Password Auth</text>
    <text x="1650" y="196" fill="#334155" font-size="10">• Google OAuth &amp; GitHub OAuth</text>
    <text x="1650" y="212" fill="#334155" font-size="10">• Offline Guest Session Simulation</text>
    <text x="1650" y="228" fill="#334155" font-size="10">• localStorage Session Cache</text>
  </g>

  <!-- Flow Arrow: Layer 1 to Layer 2 -->
  <line x1="580" y1="240" x2="580" y2="280" stroke="#2563EB" stroke-width="2.5" marker-end="url(#arrowBlue)"/>
  <rect x="600" y="250" width="260" height="20" rx="4" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1"/>
  <text x="730" y="264" fill="#1E40AF" font-size="10" font-family="'Consolas', monospace" font-weight="700" text-anchor="middle">HTTP REST Requests / JSON Payloads</text>

  <!-- ==================== LAYER 2: BACKEND / API LAYER ==================== -->
  <g id="layer-backend">
    <rect x="35" y="280" width="1850" height="170" rx="10" fill="#FAF5FF" stroke="#DDD6FE" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="35" y="280" width="220" height="28" rx="6" fill="#7C3AED"/>
    <text x="45" y="299" fill="#FFFFFF" font-size="12" font-weight="700" letter-spacing="0.5">LAYER 2: BACKEND / API LAYER</text>
    <text x="270" y="299" fill="#6D28D9" font-size="12" font-weight="600">Node.js 20 • Express 4.21 Server (server.ts) • Port 3000 • Subprocess Orchestration (child_process.spawn)</text>

    <!-- Endpoint Card 1: Parser & URL Analyzer -->
    <rect x="55" y="320" width="270" height="115" rx="8" fill="#FFFFFF" stroke="#C4B5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="55" y="320" width="270" height="22" rx="6" fill="#EDE9FE"/>
    <text x="190" y="335" fill="#5B21B6" font-size="11" font-weight="700" text-anchor="middle">Email &amp; URL Pre-Processors</text>
    <text x="65" y="356" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/parse_email</text>
    <text x="75" y="370" fill="#64748B" font-size="9.5">→ Spawns parse_cli.py (RFC822/MIME)</text>
    <text x="65" y="390" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/analyze-url</text>
    <text x="75" y="404" fill="#64748B" font-size="9.5">→ Spawns url_cli.py (8-point link check)</text>
    <text x="65" y="424" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">GET /api/status</text>
    <text x="175" y="424" fill="#64748B" font-size="9.5">→ Gemini API key probe</text>

    <!-- Endpoint Card 2: 3 Analysis Routes -->
    <rect x="340" y="320" width="460" height="115" rx="8" fill="#FFFFFF" stroke="#7C3AED" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="340" y="320" width="460" height="22" rx="6" fill="#7C3AED"/>
    <text x="570" y="335" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">Primary Phishing Analysis Controllers</text>
    <text x="350" y="356" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/ml-analyze</text>
    <text x="515" y="356" fill="#475569" font-size="9.5">→ Spawns predict_cli.py (TF-IDF + Logistic Regression)</text>
    <text x="350" y="378" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/analyze</text>
    <text x="490" y="378" fill="#475569" font-size="9.5">→ Gemini AI Flash + Heuristic URL pre-scan + Cognitive Fallback</text>
    <text x="350" y="400" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/hybrid-analyze</text>
    <text x="535" y="400" fill="#475569" font-size="9.5">→ Spawns hybrid_predict_cli.py (Rule 25% + ML 35%)</text>
    <text x="365" y="415" fill="#6D28D9" font-size="9.5" font-weight="600">→ Calls Gemini AI (40%) → Tri-Engine Fusion: Final = 0.25R + 0.35M + 0.40A</text>
    <text x="365" y="428" fill="#B45309" font-size="9" font-weight="600">→ Fallback without AI: Final = 0.40R + 0.60M • Risk: High ≥ 70 | Med 35-69 | Low &lt; 35</text>

    <!-- Endpoint Card 3: Feedback, Dataset & Retrain -->
    <rect x="815" y="320" width="415" height="115" rx="8" fill="#FFFFFF" stroke="#C4B5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="815" y="320" width="415" height="22" rx="6" fill="#EDE9FE"/>
    <text x="1022" y="335" fill="#5B21B6" font-size="11" font-weight="700" text-anchor="middle">ML Feedback, Dataset &amp; Retraining Pipeline</text>
    <text x="825" y="356" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/ml-feedback</text>
    <text x="980" y="356" fill="#475569" font-size="9.5">→ Spawns feedback_cli.py (SHA-256 deduplication)</text>
    <text x="825" y="374" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/ml-retrain</text>
    <text x="975" y="374" fill="#475569" font-size="9.5">→ Spawns retrain_cli.py (SSE streaming)</text>
    <text x="825" y="392" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">POST /api/retrain-pipeline</text>
    <text x="1005" y="392" fill="#475569" font-size="9.5">→ Spawns retrain.py (SSE streaming logs)</text>
    <text x="825" y="410" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">GET  /api/ml-status, /api/dataset-stats, /api/training-metrics</text>
    <text x="825" y="427" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">GET  /api/ml-feedback-download, /api/metrics-download</text>

    <!-- Resilient Gemini Client Module Card -->
    <rect x="1245" y="320" width="310" height="115" rx="8" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1245" y="320" width="310" height="22" rx="6" fill="#FFEDD5"/>
    <text x="1400" y="335" fill="#9A3412" font-size="11" font-weight="700" text-anchor="middle">Resilient Gemini Client Module</text>
    <text x="1255" y="356" fill="#334155" font-size="10">• SDK: @google/genai (v2.4.0)</text>
    <text x="1255" y="374" fill="#334155" font-size="10">• Model Cascade Fallback Strategy:</text>
    <text x="1265" y="392" fill="#C2410C" font-size="9.5" font-family="'Consolas', monospace" font-weight="700">gemini-2.5-flash → 2.0-flash → 1.5-flash</text>
    <text x="1255" y="410" fill="#334155" font-size="10">• Exponential Backoff: 3 retries (1s, 2s, 4s)</text>
    <text x="1255" y="426" fill="#334155" font-size="10">• Strict JSON Schema Enforcement</text>

    <!-- Runtime & Firebase Endpoint Card -->
    <rect x="1570" y="320" width="300" height="115" rx="8" fill="#FFFFFF" stroke="#C4B5FD" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1570" y="320" width="300" height="22" rx="6" fill="#EDE9FE"/>
    <text x="1720" y="335" fill="#5B21B6" font-size="11" font-weight="700" text-anchor="middle">Static Server &amp; Config Injector</text>
    <text x="1580" y="356" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">GET /firebase-config.js</text>
    <text x="1590" y="372" fill="#64748B" font-size="9.5">→ Dynamic injection of env keys into client</text>
    <text x="1580" y="392" fill="#1E293B" font-size="10" font-family="'Consolas', monospace" font-weight="700">SPA Static Hosting</text>
    <text x="1590" y="408" fill="#64748B" font-size="9.5">• Serves /dist in Production</text>
    <text x="1590" y="424" fill="#64748B" font-size="9.5">• Vite Middleware in Development</text>
  </g>

  <!-- Connectors: Layer 2 to Layer 3 -->
  <line x1="450" y1="435" x2="250" y2="475" stroke="#059669" stroke-width="2" marker-end="url(#arrowGreen)"/>
  <line x1="570" y1="435" x2="680" y2="475" stroke="#7C3AED" stroke-width="2" marker-end="url(#arrowPurple)"/>
  <line x1="1400" y1="435" x2="1140" y2="475" stroke="#EA580C" stroke-width="2" marker-end="url(#arrowOrange)"/>
  <line x1="180" y1="435" x2="1600" y2="475" stroke="#0D9488" stroke-width="2" marker-end="url(#arrowTeal)"/>

  <!-- ==================== LAYER 3: DETECTION & ANALYSIS LAYER ==================== -->
  <g id="layer-detection">
    <rect x="35" y="475" width="1850" height="280" rx="10" fill="#F0FDF4" stroke="#BBF7D0" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="35" y="475" width="280" height="28" rx="6" fill="#059669"/>
    <text x="45" y="494" fill="#FFFFFF" font-size="12" font-weight="700" letter-spacing="0.5">LAYER 3: PHISHING DETECTION &amp; ANALYSIS</text>
    <text x="330" y="494" fill="#065F46" font-size="12" font-weight="600">Three Independent Modes • Rule-Engine • TF-IDF + Logistic Regression • Google Gemini Flash • URL Analyzer</text>

    <!-- Subsystem A: Machine Learning Analysis Pipeline -->
    <rect x="55" y="515" width="430" height="225" rx="8" fill="#FFFFFF" stroke="#059669" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="55" y="515" width="430" height="24" rx="6" fill="#059669"/>
    <text x="270" y="531" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">MODE A: MACHINE LEARNING PIPELINE (predict.py)</text>

    <rect x="70" y="548" width="400" height="34" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
    <text x="80" y="563" fill="#065F46" font-size="10" font-weight="700">1. Text Preprocessing &amp; Synthetic Signal Token Injection</text>
    <text x="80" y="576" fill="#047857" font-size="9">• text_cleaner.py + extractor.py: TRUSTED_DOMAIN, BRAND_IMPERSONATION, etc.</text>

    <rect x="70" y="588" width="400" height="34" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
    <text x="80" y="603" fill="#065F46" font-size="10" font-weight="700">2. TF-IDF Vectorizer Artifact (tfidf_vectorizer.pkl)</text>
    <text x="80" y="616" fill="#047857" font-size="9">• max_features=8000, n-grams=(1,3), sublinear_tf=True, stop_words='english'</text>

    <rect x="70" y="628" width="400" height="34" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
    <text x="80" y="643" fill="#065F46" font-size="10" font-weight="700">3. Logistic Regression Classifier (phishing_model.pkl)</text>
    <text x="80" y="656" fill="#047857" font-size="9">• class_weight='balanced', C=0.8, lbfgs, max_iter=2000 → Raw Probability</text>

    <rect x="70" y="668" width="400" height="34" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
    <text x="80" y="683" fill="#065F46" font-size="10" font-weight="700">4. Domain Calibration &amp; Calibrated Decision Threshold</text>
    <text x="80" y="696" fill="#047857" font-size="9">• Trusted cap ≤ 0.30 | Suspicious TLD ≥ 0.65 | Brand mismatch ≥ 0.75 | Threshold=0.60</text>

    <rect x="70" y="708" width="400" height="26" rx="5" fill="#F0FDF4" stroke="#86EFAC" stroke-width="1"/>
    <text x="270" y="724" fill="#14532D" font-size="9.5" font-family="'Consolas', monospace" font-weight="700" text-anchor="middle">Output: {verdict: Phishing|Legitimate, confidence, probability, reasons}</text>

    <!-- Subsystem B: Hybrid Fusion & Rule Engine -->
    <rect x="500" y="515" width="470" height="225" rx="8" fill="#FFFFFF" stroke="#7C3AED" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="500" y="515" width="470" height="24" rx="6" fill="#7C3AED"/>
    <text x="735" y="531" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">MODE C: HYBRID ENGINE &amp; RULE ENGINE (hybrid_predict_cli.py)</text>

    <rect x="515" y="548" width="440" height="42" rx="5" fill="#FAF5FF" stroke="#DDD6FE" stroke-width="1"/>
    <text x="525" y="563" fill="#5B21B6" font-size="10" font-weight="700">1. Deterministic Security Rule Engine (rule_engine.py)</text>
    <text x="525" y="575" fill="#6D28D9" font-size="9">• 16 Heuristic Rules: IP URLs, Shorteners, Punycode, Urgency, Brand Spoofing, etc.</text>
    <text x="525" y="586" fill="#6D28D9" font-size="9">• Outputs Rule Score R (0-100) + Triggered Rules List + Threat Category</text>

    <rect x="515" y="596" width="440" height="38" rx="5" fill="#FAF5FF" stroke="#DDD6FE" stroke-width="1"/>
    <text x="525" y="611" fill="#5B21B6" font-size="10" font-weight="700">2. Local Score Generation (ML Probability + Rule Score)</text>
    <text x="525" y="623" fill="#6D28D9" font-size="9">• ML Model probability M (0-100) from predict_email()</text>
    <text x="525" y="632" fill="#6D28D9" font-size="9">• Rule Engine score R (0-100) from run_rule_engine()</text>

    <rect x="515" y="640" width="440" height="52" rx="5" fill="#FEF3C7" stroke="#FDE68A" stroke-width="1"/>
    <text x="525" y="654" fill="#92400E" font-size="10" font-weight="700">3. Tri-Engine Score Fusion in Node.js (Implementation Weights):</text>
    <text x="535" y="668" fill="#B45309" font-size="10.5" font-family="'Consolas', monospace" font-weight="700">With AI:     Hybrid Score   = 0.25R + 0.35M + 0.40A</text>
    <text x="535" y="682" fill="#B45309" font-size="10.5" font-family="'Consolas', monospace" font-weight="700">No AI Fallback: Fallback Score = 0.40R + 0.60M</text>

    <rect x="515" y="698" width="440" height="36" rx="5" fill="#FAF5FF" stroke="#DDD6FE" stroke-width="1"/>
    <text x="735" y="712" fill="#4C1D95" font-size="9.5" font-weight="700" text-anchor="middle">Risk Tiers: HIGH Risk ≥ 70 | MEDIUM Risk 35–69 | LOW Risk &lt; 35</text>
    <text x="735" y="726" fill="#6D28D9" font-size="9" text-anchor="middle">Engine Comparison: ML vs AI verdict match detection &amp; discrepancy explanation</text>

    <!-- Subsystem C: Cloud AI Analysis (Gemini Flash) -->
    <rect x="985" y="515" width="440" height="225" rx="8" fill="#FFFFFF" stroke="#EA580C" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="985" y="515" width="440" height="24" rx="6" fill="#EA580C"/>
    <text x="1205" y="531" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">MODE B: CLOUD AI ANALYSIS (Google Gemini 2.5 Flash)</text>

    <rect x="1000" y="548" width="410" height="42" rx="5" fill="#FFF7ED" stroke="#FFEDD5" stroke-width="1"/>
    <text x="1010" y="563" fill="#9A3412" font-size="10" font-weight="700">1. Context Injection &amp; Sensitivity Tuning</text>
    <text x="1010" y="575" fill="#C2410C" font-size="9">• Sensitivity: Low (strict fp control) | Med (balanced) | High (aggressive zero-day)</text>
    <text x="1010" y="586" fill="#C2410C" font-size="9">• Target Language: English, Spanish, Hindi, French, German (native output)</text>

    <rect x="1000" y="596" width="410" height="38" rx="5" fill="#FFF7ED" stroke="#FFEDD5" stroke-width="1"/>
    <text x="1010" y="611" fill="#9A3412" font-size="10" font-weight="700">2. Multimodal Screenshot &amp; URL Context</text>
    <text x="1010" y="623" fill="#C2410C" font-size="9">• Vision API: Base64 screenshots for brand logo &amp; visual phishing detection</text>
    <text x="1010" y="632" fill="#C2410C" font-size="9">• URL Analysis: Injects up to 5 local URL scan results directly into prompt</text>

    <rect x="1000" y="640" width="410" height="42" rx="5" fill="#FFF7ED" stroke="#FFEDD5" stroke-width="1"/>
    <text x="1010" y="655" fill="#9A3412" font-size="10" font-weight="700">3. Structured Schema Validation (responseSchema)</text>
    <text x="1010" y="667" fill="#C2410C" font-size="9">• riskScore (0-100), riskLevel (HIGH/MED/LOW), summary, confidence</text>
    <text x="1010" y="677" fill="#C2410C" font-size="9">• threatVectors[]: title, description, badge, type (critical/warning/info/success)</text>

    <rect x="1000" y="688" width="410" height="46" rx="5" fill="#FEF2F2" stroke="#FECACA" stroke-width="1"/>
    <text x="1010" y="702" fill="#991B1B" font-size="10" font-weight="700">4. Resilient Fallbacks</text>
    <text x="1010" y="715" fill="#B91C1C" font-size="9">• API Missing: Local Cognitive Simulation (Linguistic Urgency &amp; Brand Heuristic)</text>
    <text x="1010" y="727" fill="#B91C1C" font-size="9">• API Timeout: Automatic Model Downgrade (2.5-flash → 2.0-flash → 1.5-flash)</text>

    <!-- Subsystem D: URL Analyzer Component -->
    <rect x="1440" y="515" width="430" height="225" rx="8" fill="#FFFFFF" stroke="#0D9488" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="1440" y="515" width="430" height="24" rx="6" fill="#0D9488"/>
    <text x="1655" y="531" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">SUBSYSTEM D: URL FORENSIC ANALYZER (url_analyzer.py)</text>

    <rect x="1455" y="548" width="400" height="134" rx="5" fill="#F0FDFA" stroke="#CCFBF1" stroke-width="1"/>
    <text x="1465" y="563" fill="#115E59" font-size="10" font-weight="700">8 Deterministic URL Threat Heuristics:</text>
    <text x="1465" y="578" fill="#0F766E" font-size="9">1. IP-address Hostname (+50 pts)  • e.g. http://192.168.1.5/login</text>
    <text x="1465" y="592" fill="#0F766E" font-size="9">2. URL Length &gt; 75 characters (+15 pts)</text>
    <text x="1465" y="606" fill="#0F766E" font-size="9">3. URL Shortener Service (+40 pts) • bit.ly, tinyurl, cutt.ly, etc.</text>
    <text x="1465" y="620" fill="#0F766E" font-size="9">4. Phishing Keywords in URL (+20 pts + 5*count) • login, verify, etc.</text>
    <text x="1465" y="634" fill="#0F766E" font-size="9">5. Excessive Subdomains (&gt;3 dots) (+30 pts)</text>
    <text x="1465" y="648" fill="#0F766E" font-size="9">6. Plain Unencrypted HTTP (+20 pts) • No SSL certificate</text>
    <text x="1465" y="662" fill="#0F766E" font-size="9">7. Encoded/Hex Obfuscation (+25 pts) | 8. High Entropy Strings (+20 pts)</text>
    <text x="1465" y="676" fill="#047857" font-size="9" font-weight="700">Score Capped at 100 • High Risk (≥70) | Suspicious (40-69) | Safe (&lt;40)</text>

    <rect x="1455" y="688" width="400" height="46" rx="5" fill="#CCFBF1" stroke="#99F6E4" stroke-width="1"/>
    <text x="1465" y="702" fill="#134E4A" font-size="9.5" font-weight="700">Integration with Analysis Modes:</text>
    <text x="1465" y="715" fill="#115E59" font-size="9">• Standalone check via POST /api/analyze-url</text>
    <text x="1465" y="726" fill="#115E59" font-size="9">• Integrated into AI prompt &amp; boosts ML phish probability (≥60 risk → 0.65+)</text>
  </g>

  <!-- Connectors: Layer 3 & Layer 2 to Layer 4 (Storage) -->
  <line x1="1650" y1="240" x2="1650" y2="795" stroke="#0D9488" stroke-width="2" stroke-dasharray="6,4" marker-end="url(#arrowTeal)"/>
  <text x="1655" y="775" fill="#0F766E" font-size="9.5" font-weight="600">Client Direct Auth &amp; Scans</text>

  <!-- ==================== LAYER 4: DATA & PERSISTENCE LAYER ==================== -->
  <g id="layer-storage">
    <rect x="35" y="795" width="1850" height="150" rx="10" fill="#F0FDFA" stroke="#99F6E4" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="35" y="795" width="260" height="28" rx="6" fill="#0D9488"/>
    <text x="45" y="814" fill="#FFFFFF" font-size="12" font-weight="700" letter-spacing="0.5">LAYER 4: DATA &amp; PERSISTENCE LAYER</text>
    <text x="310" y="814" fill="#115E59" font-size="12" font-weight="600">Cloud Firestore • Firebase Authentication • Server Local Datasets • Browser Local Storage Fallback</text>

    <!-- Cloud Firestore Box -->
    <rect x="55" y="835" width="670" height="95" rx="8" fill="#FFFFFF" stroke="#0D9488" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="55" y="835" width="670" height="22" rx="6" fill="#CCFBF1"/>
    <text x="390" y="850" fill="#115E59" font-size="11" font-weight="700" text-anchor="middle">Google Cloud Firestore Collections (firestore.rules protected)</text>
    
    <rect x="65" y="862" width="120" height="60" rx="4" fill="#F0FDFA" stroke="#99F6E4" stroke-width="1"/>
    <text x="125" y="877" fill="#134E4A" font-size="10" font-weight="700" text-anchor="middle">users/{uid}</text>
    <text x="70" y="892" fill="#475569" font-size="8.5">• User Profile Info</text>
    <text x="70" y="904" fill="#475569" font-size="8.5">• lastLoginAt</text>
    <text x="70" y="916" fill="#475569" font-size="8.5">• Total Scan Counts</text>

    <rect x="195" y="862" width="155" height="60" rx="4" fill="#F0FDFA" stroke="#99F6E4" stroke-width="1"/>
    <text x="272" y="877" fill="#134E4A" font-size="10" font-weight="700" text-anchor="middle">scans/{scanId}</text>
    <text x="200" y="892" fill="#475569" font-size="8.5">• Immutable Audit Logs</text>
    <text x="200" y="904" fill="#475569" font-size="8.5">• riskScore, riskLevel, vectors</text>
    <text x="200" y="916" fill="#475569" font-size="8.5">• sender, subject, summary</text>

    <rect x="360" y="862" width="155" height="60" rx="4" fill="#F0FDFA" stroke="#99F6E4" stroke-width="1"/>
    <text x="437" y="877" fill="#134E4A" font-size="10" font-weight="700" text-anchor="middle">feedback/{id}</text>
    <text x="365" y="892" fill="#475569" font-size="8.5">• Ground Truth Verdicts</text>
    <text x="365" y="904" fill="#475569" font-size="8.5">• predicted vs correctLabel</text>
    <text x="365" y="916" fill="#475569" font-size="8.5">• verified flag &amp; confidence</text>

    <rect x="525" y="862" width="95" height="60" rx="4" fill="#F0FDFA" stroke="#99F6E4" stroke-width="1"/>
    <text x="572" y="877" fill="#134E4A" font-size="10" font-weight="700" text-anchor="middle">ml_models</text>
    <text x="530" y="892" fill="#475569" font-size="8.5">• Model Registry</text>
    <text x="530" y="904" fill="#475569" font-size="8.5">• Accuracy, F1</text>
    <text x="530" y="916" fill="#475569" font-size="8.5">• active boolean</text>

    <rect x="630" y="862" width="85" height="60" rx="4" fill="#F0FDFA" stroke="#99F6E4" stroke-width="1"/>
    <text x="672" y="877" fill="#134E4A" font-size="10" font-weight="700" text-anchor="middle">settings/{uid}</text>
    <text x="635" y="892" fill="#475569" font-size="8.5">• Sensitivity</text>
    <text x="635" y="904" fill="#475569" font-size="8.5">• Model config</text>
    <text x="635" y="916" fill="#475569" font-size="8.5">• History toggles</text>

    <!-- Firebase Auth Box -->
    <rect x="740" y="835" width="280" height="95" rx="8" fill="#FFFFFF" stroke="#0D9488" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="740" y="835" width="280" height="22" rx="6" fill="#CCFBF1"/>
    <text x="880" y="850" fill="#115E59" font-size="11" font-weight="700" text-anchor="middle">Firebase Authentication</text>
    <text x="750" y="872" fill="#334155" font-size="10">• Email / Password Credentials</text>
    <text x="750" y="888" fill="#334155" font-size="10">• Google Sign-In (GoogleAuthProvider)</text>
    <text x="750" y="904" fill="#334155" font-size="10">• GitHub Sign-In (GithubAuthProvider)</text>
    <text x="750" y="920" fill="#334155" font-size="10">• JWT Token Verification</text>

    <!-- Local Server Files Box -->
    <rect x="1035" y="835" width="455" height="95" rx="8" fill="#FFFFFF" stroke="#0D9488" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1035" y="835" width="455" height="22" rx="6" fill="#CCFBF1"/>
    <text x="1262" y="850" fill="#115E59" font-size="11" font-weight="700" text-anchor="middle">Server-Side Local Filesystem Storage (karnakavach_backend/)</text>
    <text x="1045" y="872" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="700">feedback_dataset.csv</tspan>: Appended ground truth feedback from /api/ml-feedback</text>
    <text x="1045" y="888" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="700">dataset.csv</tspan>: Base training dataset (columns: sender, subject, body, label)</text>
    <text x="1045" y="904" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="700">models/metrics.json &amp; version.json</tspan>: Evaluation history &amp; active version ID</text>
    <text x="1045" y="920" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="700">karnakavach_ml_settings.json</tspan>: Auto-retrain thresholds &amp; settings</text>

    <!-- Client Browser LocalStorage Box -->
    <rect x="1505" y="835" width="365" height="95" rx="8" fill="#FFFFFF" stroke="#0D9488" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1505" y="835" width="365" height="22" rx="6" fill="#CCFBF1"/>
    <text x="1687" y="850" fill="#115E59" font-size="11" font-weight="700" text-anchor="middle">Browser Local Storage Fallbacks</text>
    <text x="1515" y="872" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="600">karnakavach_offline_user</tspan>: Guest session if auth offline</text>
    <text x="1515" y="888" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="600">karnakavach_scans_${uid}</tspan>: Scan history if Firestore offline</text>
    <text x="1515" y="904" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="600">karnakavach_settings</tspan>: Client preferences fallback</text>
    <text x="1515" y="920" fill="#334155" font-size="9.5">• <tspan font-family="'Consolas', monospace" font-weight="600">karnakavach_registered_users</tspan>: Offline login registry</text>
  </g>

  <!-- ==================== LAYER 5: MODEL RETRAINING & LIFECYCLE ==================== -->
  <g id="layer-ml-lifecycle">
    <rect x="35" y="965" width="1180" height="200" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="35" y="965" width="290" height="28" rx="6" fill="#334155"/>
    <text x="45" y="984" fill="#FFFFFF" font-size="12" font-weight="700" letter-spacing="0.5">LAYER 5: MODEL TRAINING &amp; EVALUATION</text>
    <text x="340" y="984" fill="#475569" font-size="12" font-weight="600">Offline Training Pipeline • Feedback-Driven Retraining • Evaluation Metrics</text>

    <!-- Lifecycle Process Flow -->
    <rect x="55" y="1005" width="140" height="65" rx="6" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
    <text x="125" y="1025" fill="#1E293B" font-size="10" font-weight="700" text-anchor="middle">Data Sources</text>
    <text x="125" y="1042" fill="#64748B" font-size="9" text-anchor="middle">• dataset.csv</text>
    <text x="125" y="1055" fill="#64748B" font-size="9" text-anchor="middle">• feedback_dataset.csv</text>

    <line x1="195" y1="1037" x2="225" y2="1037" stroke="#475569" stroke-width="2" marker-end="url(#arrowDark)"/>

    <rect x="225" y="1005" width="160" height="65" rx="6" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
    <text x="305" y="1025" fill="#1E293B" font-size="10" font-weight="700" text-anchor="middle">dataset_builder.py</text>
    <text x="305" y="1040" fill="#64748B" font-size="8.5" text-anchor="middle">• Merge seed + feedback</text>
    <text x="305" y="1052" fill="#64748B" font-size="8.5" text-anchor="middle">• Deduplicate by SHA-256 ID</text>
    <text x="305" y="1064" fill="#64748B" font-size="8.5" text-anchor="middle">• Label validation (0 / 1)</text>

    <line x1="385" y1="1037" x2="415" y2="1037" stroke="#475569" stroke-width="2" marker-end="url(#arrowDark)"/>

    <rect x="415" y="1005" width="160" height="65" rx="6" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
    <text x="495" y="1025" fill="#1E293B" font-size="10" font-weight="700" text-anchor="middle">Feature Engineering</text>
    <text x="495" y="1040" fill="#64748B" font-size="8.5" text-anchor="middle">• text_cleaner.py</text>
    <text x="495" y="1052" fill="#64748B" font-size="8.5" text-anchor="middle">• extractor.py tokens</text>
    <text x="495" y="1064" fill="#64748B" font-size="8.5" text-anchor="middle">• Stratified 80/20 Split</text>

    <line x1="575" y1="1037" x2="605" y2="1037" stroke="#475569" stroke-width="2" marker-end="url(#arrowDark)"/>

    <rect x="605" y="1005" width="170" height="65" rx="6" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
    <text x="690" y="1025" fill="#1E293B" font-size="10" font-weight="700" text-anchor="middle">Train &amp; Calibration</text>
    <text x="690" y="1040" fill="#64748B" font-size="8.5" text-anchor="middle">• TF-IDF (1-3 ngrams, 8k)</text>
    <text x="690" y="1052" fill="#64748B" font-size="8.5" text-anchor="middle">• LogisticRegression(C=0.8)</text>
    <text x="690" y="1064" fill="#64748B" font-size="8.5" text-anchor="middle">• Calibrated Threshold=0.60</text>

    <line x1="775" y1="1037" x2="805" y2="1037" stroke="#475569" stroke-width="2" marker-end="url(#arrowDark)"/>

    <rect x="805" y="1005" width="165" height="65" rx="6" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.5"/>
    <text x="887" y="1025" fill="#1E293B" font-size="10" font-weight="700" text-anchor="middle">Model Evaluation</text>
    <text x="887" y="1040" fill="#64748B" font-size="8.5" text-anchor="middle">• Accuracy, Precision, Recall</text>
    <text x="887" y="1052" fill="#64748B" font-size="8.5" text-anchor="middle">• F1-Score &amp; ROC-AUC</text>
    <text x="887" y="1064" fill="#64748B" font-size="8.5" text-anchor="middle">• Confusion Matrix</text>

    <line x1="970" y1="1037" x2="1000" y2="1037" stroke="#475569" stroke-width="2" marker-end="url(#arrowDark)"/>

    <rect x="1000" y="1005" width="195" height="65" rx="6" fill="#FFFFFF" stroke="#059669" stroke-width="2"/>
    <text x="1097" y="1025" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Deploy Artifacts (.pkl)</text>
    <text x="1097" y="1040" fill="#047857" font-size="8.5" text-anchor="middle">• Backup current model</text>
    <text x="1097" y="1052" fill="#047857" font-size="8.5" text-anchor="middle">• Write phishing_model.pkl</text>
    <text x="1097" y="1064" fill="#047857" font-size="8.5" text-anchor="middle">• Write tfidf_vectorizer.pkl</text>

    <rect x="55" y="1085" width="1140" height="65" rx="6" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
    <text x="70" y="1103" fill="#0F172A" font-size="10" font-weight="700">Verified Model Performance Metrics (karnakavach_backend/models/metrics.json):</text>
    <text x="70" y="1122" fill="#334155" font-size="9.5">• <tspan font-weight="700">Model Version 2.0:</tspan> Accuracy: 100% | Precision: 100% | Recall: 100% | F1-Score: 100% | ROC-AUC: 1.000 | Dataset: 138 emails (89 Legitimate, 49 Phishing)</text>
    <text x="70" y="1138" fill="#334155" font-size="9.5">• <tspan font-weight="700">Baseline Version 1.0:</tspan> Accuracy: 96.15% | Precision: 100% | Recall: 88.89% | F1-Score: 94.12% | ROC-AUC: 0.9935 | Dataset: 130 emails</text>
  </g>

  <!-- ==================== LAYER 6: DEPLOYMENT & EXTERNAL SERVICES ==================== -->
  <g id="layer-deployment">
    <rect x="1235" y="965" width="650" height="200" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" filter="url(#cardShadow)"/>
    <rect x="1235" y="965" width="310" height="28" rx="6" fill="#1E293B"/>
    <text x="1245" y="984" fill="#FFFFFF" font-size="12" font-weight="700" letter-spacing="0.5">LAYER 6: DEPLOYMENT &amp; INFRASTRUCTURE</text>
    <text x="1565" y="984" fill="#475569" font-size="12" font-weight="600">Docker Container • Render Cloud</text>

    <!-- Docker Container Box -->
    <rect x="1250" y="1005" width="305" height="145" rx="8" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1250" y="1005" width="305" height="22" rx="6" fill="#E0F2FE"/>
    <text x="1402" y="1020" fill="#0369A1" font-size="11" font-weight="700" text-anchor="middle">Unified Docker Container (Dockerfile)</text>
    <text x="1260" y="1040" fill="#334155" font-size="9.5">• Base: <tspan font-family="'Consolas', monospace" font-weight="700">node:20-bookworm-slim</tspan></text>
    <text x="1260" y="1056" fill="#334155" font-size="9.5">• Dual Runtime: Node.js 20 LTS + Python 3.11</text>
    <text x="1260" y="1072" fill="#334155" font-size="9.5">• Isolated Virtualenv: <tspan font-family="'Consolas', monospace">/opt/venv</tspan> on PATH</text>
    <text x="1260" y="1088" fill="#334155" font-size="9.5">• Python deps: scikit-learn, pandas, joblib</text>
    <text x="1260" y="1104" fill="#334155" font-size="9.5">• Node deps: express, @google/genai, firebase</text>
    <text x="1260" y="1120" fill="#334155" font-size="9.5">• Exposes Port: 3000 | CMD: ["npm", "start"]</text>
    <text x="1260" y="1136" fill="#0369A1" font-size="9.5" font-weight="600">Single container hosts both React UI &amp; Node/Py Backend</text>

    <!-- Cloud Hosting & External Services -->
    <rect x="1570" y="1005" width="300" height="145" rx="8" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5" filter="url(#cardShadow)"/>
    <rect x="1570" y="1005" width="300" height="22" rx="6" fill="#F1F5F9"/>
    <text x="1720" y="1020" fill="#334155" font-size="11" font-weight="700" text-anchor="middle">Cloud Hosting &amp; External APIs</text>
    <text x="1580" y="1040" fill="#0F172A" font-size="10" font-weight="700">Render Web Service (render.yaml):</text>
    <text x="1590" y="1056" fill="#475569" font-size="9.5">• Region: Oregon | Plan: Free | Env: Docker</text>
    <text x="1580" y="1076" fill="#0F172A" font-size="10" font-weight="700">External Cloud Integrations:</text>
    <text x="1590" y="1092" fill="#EA580C" font-size="9.5" font-weight="600">• Google Gemini API (HTTPS REST)</text>
    <text x="1590" y="1108" fill="#0D9488" font-size="9.5" font-weight="600">• Google Cloud Firestore (gRPC / HTTPS)</text>
    <text x="1590" y="1124" fill="#0D9488" font-size="9.5" font-weight="600">• Firebase Authentication (OAuth 2.0)</text>
    <text x="1590" y="1140" fill="#475569" font-size="9">• Zero local cloud credential hardcoding (dotenv)</text>
  </g>

  <!-- ==================== LEGEND BLOCK ==================== -->
  <rect x="35" y="1170" width="1850" height="25" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
  <text x="50" y="1187" fill="#0F172A" font-size="10" font-weight="700">ARCHITECTURE COLOR KEY:</text>
  
  <rect x="230" y="1176" width="12" height="12" rx="2" fill="#2563EB"/>
  <text x="248" y="1186" fill="#334155" font-size="10">Frontend (React/TS)</text>

  <rect x="410" y="1176" width="12" height="12" rx="2" fill="#7C3AED"/>
  <text x="428" y="1186" fill="#334155" font-size="10">Application Backend (Express)</text>

  <rect x="650" y="1176" width="12" height="12" rx="2" fill="#059669"/>
  <text x="668" y="1186" fill="#334155" font-size="10">Machine Learning (Python/Scikit)</text>

  <rect x="910" y="1176" width="12" height="12" rx="2" fill="#EA580C"/>
  <text x="928" y="1186" fill="#334155" font-size="10">External AI (Gemini Flash)</text>

  <rect x="1130" y="1176" width="12" height="12" rx="2" fill="#0D9488"/>
  <text x="1148" y="1186" fill="#334155" font-size="10">Database &amp; Persistence (Firestore)</text>

  <rect x="1400" y="1176" width="12" height="12" rx="2" fill="#334155"/>
  <text x="1418" y="1186" fill="#334155" font-size="10">Retraining &amp; Infrastructure</text>

  <text x="1680" y="1186" fill="#64748B" font-size="10" font-style="italic">Arrows represent verified request/response dataflow</text>

</svg>"""
    return svg_content

# ─────────────────────────────────────────────────────────────────────────────
# 2. GENERATE SYSTEM FLOW SVG
# ─────────────────────────────────────────────────────────────────────────────
def generate_flow_svg():
    svg_content = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1280" width="1920" height="1280" style="background:#F8FAFC; font-family:'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;">
  <defs>
    <filter id="flowShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#0F172A" flood-opacity="0.08"/>
    </filter>

    <marker id="mDark" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/>
    </marker>
    <marker id="mBlue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB"/>
    </marker>
    <marker id="mGreen" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669"/>
    </marker>
    <marker id="mOrange" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA580C"/>
    </marker>
    <marker id="mPurple" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#7C3AED"/>
    </marker>
    <marker id="mRed" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626"/>
    </marker>
  </defs>

  <!-- ==================== HEADER BLOCK ==================== -->
  <rect x="0" y="0" width="1920" height="85" fill="#0F172A"/>
  <rect x="0" y="85" width="1920" height="4" fill="#7C3AED"/>
  
  <text x="40" y="38" fill="#F8FAFC" font-size="24" font-weight="800" letter-spacing="0.5">KarnaKavach — End-to-End System Flow</text>
  <text x="40" y="64" fill="#94A3B8" font-size="14" font-weight="500">Complete Execution Flow from User Access to Multi-Engine Analysis, Risk Scoring, and Retraining</text>
  
  <rect x="1500" y="24" width="380" height="40" rx="6" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <circle cx="1520" cy="44" r="6" fill="#38BDF8"/>
  <text x="1536" y="49" fill="#E2E8F0" font-size="12" font-family="'Consolas', monospace" font-weight="600">STANDARD FLOWCHART NOTATION</text>

  <!-- ==================== SECTION 1: INGESTION & VALIDATION ==================== -->
  <!-- Start Oval -->
  <ellipse cx="140" cy="135" rx="70" ry="26" fill="#0F172A" filter="url(#flowShadow)"/>
  <text x="140" y="140" fill="#FFFFFF" font-size="13" font-weight="700" text-anchor="middle">START</text>

  <line x1="210" y1="135" x2="260" y2="135" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Step: Open Web App -->
  <rect x="260" y="110" width="170" height="50" rx="6" fill="#EFF6FF" stroke="#3B82F6" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="345" y="130" fill="#1E3A8A" font-size="11" font-weight="700" text-anchor="middle">1. User Opens App</text>
  <text x="345" y="146" fill="#1E40AF" font-size="9.5" text-anchor="middle">Vite SPA Interface</text>

  <line x1="430" y1="135" x2="480" y2="135" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Decision: Auth Check -->
  <polygon points="560,110 640,135 560,160 480,135" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="560" y="132" fill="#92400E" font-size="10" font-weight="700" text-anchor="middle">Authenticated</text>
  <text x="560" y="144" fill="#92400E" font-size="9" text-anchor="middle">Session?</text>

  <!-- No Auth Branch -->
  <line x1="560" y1="160" x2="560" y2="200" stroke="#DC2626" stroke-width="2" marker-end="url(#mRed)"/>
  <text x="570" y="180" fill="#DC2626" font-size="10" font-weight="700">No</text>
  
  <rect x="475" y="200" width="170" height="50" rx="6" fill="#FEF2F2" stroke="#EF4444" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="560" y="220" fill="#991B1B" font-size="10" font-weight="700" text-anchor="middle">Sign In / Register</text>
  <text x="560" y="235" fill="#B91C1C" font-size="9" text-anchor="middle">Email, Google, GitHub, Guest</text>
  
  <path d="M 645 225 L 700 225 L 700 135 L 720 135" fill="none" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Yes Auth Branch -->
  <line x1="640" y1="135" x2="720" y2="135" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>
  <text x="665" y="127" fill="#059669" font-size="10" font-weight="700">Yes</text>

  <!-- Step: Open Analyzer View -->
  <rect x="720" y="110" width="190" height="50" rx="6" fill="#EFF6FF" stroke="#3B82F6" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="815" y="130" fill="#1E3A8A" font-size="11" font-weight="700" text-anchor="middle">2. Open Email Analyzer</text>
  <text x="815" y="146" fill="#1E40AF" font-size="9.5" text-anchor="middle">AnalyzerView.tsx Workspace</text>

  <line x1="910" y1="135" x2="960" y2="135" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Decision: Input Format -->
  <polygon points="1040,110 1120,135 1040,160 960,135" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1040" y="132" fill="#1E40AF" font-size="10" font-weight="700" text-anchor="middle">Input Format</text>
  <text x="1040" y="144" fill="#1E40AF" font-size="9" text-anchor="middle">Selected?</text>

  <!-- Branch: Raw EML Input -->
  <line x1="1040" y1="160" x2="1040" y2="200" stroke="#7C3AED" stroke-width="2" marker-end="url(#mPurple)"/>
  <text x="1050" y="180" fill="#7C3AED" font-size="10" font-weight="700">Raw EML</text>

  <rect x="945" y="200" width="190" height="50" rx="6" fill="#FAF5FF" stroke="#7C3AED" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1040" y="220" fill="#5B21B6" font-size="10.5" font-weight="700" text-anchor="middle">POST /api/parse_email</text>
  <text x="1040" y="235" fill="#6D28D9" font-size="9" text-anchor="middle">Spawns parse_cli.py → Form auto-fill</text>

  <path d="M 1135 225 L 1180 225 L 1180 145 L 1220 145" fill="none" stroke="#7C3AED" stroke-width="2" marker-end="url(#mPurple)"/>

  <!-- Branch: Structured Fields -->
  <line x1="1120" y1="135" x2="1220" y2="135" stroke="#2563EB" stroke-width="2" marker-end="url(#mBlue)"/>
  <text x="1135" y="127" fill="#2563EB" font-size="10" font-weight="700">Form Fields</text>

  <!-- Step: Ingestion and Validation -->
  <rect x="1220" y="110" width="220" height="50" rx="6" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1330" y="130" fill="#1E3A8A" font-size="11" font-weight="700" text-anchor="middle">3. User Submits Payload</text>
  <text x="1330" y="146" fill="#1E40AF" font-size="9.5" text-anchor="middle">Sender, Subject, Body, Img, Atts</text>

  <line x1="1440" y1="135" x2="1490" y2="135" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Decision: Input Valid? -->
  <polygon points="1560,110 1630,135 1560,160 1490,135" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1560" y="132" fill="#92400E" font-size="10" font-weight="700" text-anchor="middle">Is Input</text>
  <text x="1560" y="144" fill="#92400E" font-size="9" text-anchor="middle">Valid?</text>

  <line x1="1560" y1="160" x2="1560" y2="200" stroke="#DC2626" stroke-width="2" marker-end="url(#mRed)"/>
  <text x="1570" y="180" fill="#DC2626" font-size="10" font-weight="700">No</text>
  
  <rect x="1485" y="200" width="150" height="40" rx="6" fill="#FEF2F2" stroke="#EF4444" stroke-width="1"/>
  <text x="1560" y="224" fill="#991B1B" font-size="10" font-weight="700" text-anchor="middle">Show UI Error Alert</text>

  <line x1="1630" y1="135" x2="1710" y2="135" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>
  <text x="1655" y="127" fill="#059669" font-size="10" font-weight="700">Yes</text>

  <!-- Step: Mode Router Decision -->
  <rect x="1710" y="105" width="175" height="60" rx="6" fill="#0F172A" stroke="#334155" stroke-width="2" filter="url(#flowShadow)"/>
  <text x="1797" y="128" fill="#F8FAFC" font-size="11" font-weight="700" text-anchor="middle">4. Engine Selector</text>
  <text x="1797" y="146" fill="#38BDF8" font-size="10" font-family="'Consolas', monospace" font-weight="700" text-anchor="middle">ML | AI | Hybrid</text>

  <!-- ==================== THREE ANALYSIS BRANCHES ==================== -->

  <!-- Branch 1: Machine Learning Route -->
  <path d="M 1797 165 L 1797 290 L 300 290 L 300 330" fill="none" stroke="#059669" stroke-width="2.5" marker-end="url(#mGreen)"/>
  <rect x="680" y="278" width="160" height="22" rx="4" fill="#ECFDF5" stroke="#10B981" stroke-width="1"/>
  <text x="760" y="293" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">BRANCH A: Analyze with ML</text>

  <!-- Branch 2: Gemini AI Route -->
  <path d="M 1797 165 L 1797 300 L 960 300 L 960 330" fill="none" stroke="#EA580C" stroke-width="2.5" marker-end="url(#mOrange)"/>
  <rect x="1220" y="288" width="160" height="22" rx="4" fill="#FFF7ED" stroke="#F97316" stroke-width="1"/>
  <text x="1300" y="303" fill="#9A3412" font-size="10" font-weight="700" text-anchor="middle">BRANCH B: Analyze with AI</text>

  <!-- Branch 3: Hybrid Analysis Route -->
  <path d="M 1797 165 L 1797 330" fill="none" stroke="#7C3AED" stroke-width="2.5" marker-end="url(#mPurple)"/>
  <rect x="1695" y="278" width="190" height="22" rx="4" fill="#FAF5FF" stroke="#8B5CF6" stroke-width="1"/>
  <text x="1790" y="293" fill="#5B21B6" font-size="10" font-weight="700" text-anchor="middle">BRANCH C: Hybrid Analysis (Default)</text>

  <!-- ==================== BRANCH A: ML PIPELINE ==================== -->
  <g id="branch-a-ml">
    <rect x="50" y="330" width="500" height="340" rx="8" fill="#F0FDF4" stroke="#86EFAC" stroke-width="2" filter="url(#flowShadow)"/>
    <rect x="50" y="330" width="500" height="26" rx="6" fill="#059669"/>
    <text x="300" y="348" fill="#FFFFFF" font-size="12" font-weight="700" text-anchor="middle">BRANCH A — MACHINE LEARNING PIPELINE (POST /api/ml-analyze)</text>

    <rect x="75" y="375" width="450" height="42" rx="6" fill="#FFFFFF" stroke="#059669" stroke-width="1.5"/>
    <text x="300" y="393" fill="#065F46" font-size="10.5" font-weight="700" text-anchor="middle">A1. Spawn Child Process: python predict_cli.py</text>
    <text x="300" y="407" fill="#64748B" font-size="9.5" text-anchor="middle">Streams sender, subject, and body via stdin as JSON</text>

    <line x1="300" y1="417" x2="300" y2="435" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

    <rect x="75" y="435" width="450" height="42" rx="6" fill="#FFFFFF" stroke="#059669" stroke-width="1.5"/>
    <text x="300" y="453" fill="#065F46" font-size="10.5" font-weight="700" text-anchor="middle">A2. Feature Extraction &amp; Synthetic Signal Token Injection</text>
    <text x="300" y="467" fill="#64748B" font-size="9.5" text-anchor="middle">clean_text() + inject TRUSTED_DOMAIN, BRAND_IMPERSONATION, etc.</text>

    <line x1="300" y1="477" x2="300" y2="495" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

    <rect x="75" y="495" width="450" height="42" rx="6" fill="#FFFFFF" stroke="#059669" stroke-width="1.5"/>
    <text x="300" y="513" fill="#065F46" font-size="10.5" font-weight="700" text-anchor="middle">A3. TF-IDF Vectorization &amp; Logistic Regression Inference</text>
    <text x="300" y="527" fill="#64748B" font-size="9.5" text-anchor="middle">models/tfidf_vectorizer.pkl (8k) + models/phishing_model.pkl → predict_proba()</text>

    <line x1="300" y1="537" x2="300" y2="555" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

    <rect x="75" y="555" width="450" height="45" rx="6" fill="#FFFFFF" stroke="#059669" stroke-width="1.5"/>
    <text x="300" y="573" fill="#065F46" font-size="10.5" font-weight="700" text-anchor="middle">A4. Calibration Overrides &amp; Calibrated Decision Threshold</text>
    <text x="300" y="587" fill="#64748B" font-size="9.5" text-anchor="middle">Trusted Domain cap ≤ 0.30 | Suspicious TLD ≥ 0.65 | Threshold = 0.60</text>

    <line x1="300" y1="600" x2="300" y2="618" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

    <rect x="75" y="618" width="450" height="42" rx="6" fill="#ECFDF5" stroke="#10B981" stroke-width="1.5"/>
    <text x="300" y="635" fill="#065F46" font-size="10.5" font-weight="700" text-anchor="middle">A5. Format ML Result Object</text>
    <text x="300" y="649" fill="#047857" font-size="9" font-family="'Consolas', monospace" text-anchor="middle">{verdict: Phishing|Legitimate, confidence, probability, reasons[]}</text>
  </g>

  <!-- ==================== BRANCH B: AI PIPELINE ==================== -->
  <g id="branch-b-ai">
    <rect x="710" y="330" width="500" height="340" rx="8" fill="#FFF7ED" stroke="#FDBA74" stroke-width="2" filter="url(#flowShadow)"/>
    <rect x="710" y="330" width="500" height="26" rx="6" fill="#EA580C"/>
    <text x="960" y="348" fill="#FFFFFF" font-size="12" font-weight="700" text-anchor="middle">BRANCH B — AI ANALYSIS PIPELINE (POST /api/analyze)</text>

    <rect x="735" y="375" width="450" height="42" rx="6" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.5"/>
    <text x="960" y="393" fill="#9A3412" font-size="10.5" font-weight="700" text-anchor="middle">B1. Preemptive URL Heuristic Extraction</text>
    <text x="960" y="407" fill="#64748B" font-size="9.5" text-anchor="middle">Regex scans up to 5 URLs → spawns url_cli.py for link risk score</text>

    <line x1="960" y1="417" x2="960" y2="435" stroke="#EA580C" stroke-width="2" marker-end="url(#mOrange)"/>

    <!-- Decision: API Key Available? -->
    <polygon points="960,435 1040,460 960,485 880,460" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
    <text x="960" y="457" fill="#92400E" font-size="10" font-weight="700" text-anchor="middle">Gemini Key</text>
    <text x="960" y="469" fill="#92400E" font-size="9" text-anchor="middle">Available?</text>

    <!-- Fallback No Key Branch -->
    <line x1="880" y1="460" x2="745" y2="460" stroke="#DC2626" stroke-width="2" marker-end="url(#mRed)"/>
    <text x="810" y="452" fill="#DC2626" font-size="9.5" font-weight="700">No / Demo</text>

    <rect x="735" y="485" width="210" height="52" rx="5" fill="#FEF2F2" stroke="#EF4444" stroke-width="1.5"/>
    <text x="840" y="502" fill="#991B1B" font-size="9.5" font-weight="700" text-anchor="middle">B3a. Cognitive Simulation</text>
    <text x="840" y="516" fill="#B91C1C" font-size="8.5" text-anchor="middle">• Linguistic Urgency Matching</text>
    <text x="840" y="528" fill="#B91C1C" font-size="8.5" text-anchor="middle">• Brand impersonation heuristic</text>

    <!-- Yes Key Branch -->
    <line x1="960" y1="485" x2="960" y2="520" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>
    <text x="970" y="505" fill="#059669" font-size="10" font-weight="700">Yes</text>

    <rect x="960" y="520" width="225" height="52" rx="5" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.5"/>
    <text x="1072" y="538" fill="#9A3412" font-size="9.5" font-weight="700" text-anchor="middle">B3b. Call Gemini API</text>
    <text x="1072" y="552" fill="#64748B" font-size="8.5" text-anchor="middle">• gemini-2.5-flash with retry</text>
    <text x="1072" y="563" fill="#64748B" font-size="8.5" text-anchor="middle">• JSON Schema + Multimodal</text>

    <path d="M 840 537 L 840 595 L 960 595" fill="none" stroke="#DC2626" stroke-width="1.5"/>
    <path d="M 1072 572 L 1072 595 L 960 595" fill="none" stroke="#059669" stroke-width="1.5"/>
    <line x1="960" y1="595" x2="960" y2="618" stroke="#EA580C" stroke-width="2" marker-end="url(#mOrange)"/>

    <rect x="735" y="618" width="450" height="42" rx="6" fill="#FFF7ED" stroke="#F97316" stroke-width="1.5"/>
    <text x="960" y="635" fill="#9A3412" font-size="10.5" font-weight="700" text-anchor="middle">B4. Format AI Threat Report</text>
    <text x="960" y="649" fill="#9A3412" font-size="9" font-family="'Consolas', monospace" text-anchor="middle">{riskScore, riskLevel, summary, confidence, threatVectors[]}</text>
  </g>

  <!-- ==================== BRANCH C: HYBRID PIPELINE ==================== -->
  <g id="branch-c-hybrid">
    <rect x="1370" y="330" width="500" height="340" rx="8" fill="#FAF5FF" stroke="#C4B5FD" stroke-width="2" filter="url(#flowShadow)"/>
    <rect x="1370" y="330" width="500" height="26" rx="6" fill="#7C3AED"/>
    <text x="1620" y="348" fill="#FFFFFF" font-size="12" font-weight="700" text-anchor="middle">BRANCH C — HYBRID FUSION (POST /api/hybrid-analyze)</text>

    <rect x="1395" y="375" width="450" height="48" rx="6" fill="#FFFFFF" stroke="#7C3AED" stroke-width="1.5"/>
    <text x="1620" y="393" fill="#5B21B6" font-size="10.5" font-weight="700" text-anchor="middle">C1. Spawn hybrid_predict_cli.py</text>
    <text x="1620" y="406" fill="#64748B" font-size="9" text-anchor="middle">• Rule Engine (16 heuristic rules) → Rule Score R (0-100)</text>
    <text x="1620" y="417" fill="#64748B" font-size="9" text-anchor="middle">• Machine Learning inference → ML Probability M (0-100)</text>

    <line x1="1620" y1="423" x2="1620" y2="442" stroke="#7C3AED" stroke-width="2" marker-end="url(#mPurple)"/>

    <rect x="1395" y="442" width="450" height="42" rx="6" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.5"/>
    <text x="1620" y="460" fill="#9A3412" font-size="10.5" font-weight="700" text-anchor="middle">C2. Call Gemini AI with Context</text>
    <text x="1620" y="474" fill="#64748B" font-size="9.5" text-anchor="middle">Inject email, Rule triggers, and ML verdict into prompt → AI Score A</text>

    <line x1="1620" y1="484" x2="1620" y2="505" stroke="#7C3AED" stroke-width="2" marker-end="url(#mPurple)"/>

    <rect x="1395" y="505" width="450" height="52" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/>
    <text x="1620" y="521" fill="#92400E" font-size="10.5" font-weight="700" text-anchor="middle">C3. Score Fusion &amp; Fallback Reweighting</text>
    <text x="1620" y="536" fill="#B45309" font-size="10" font-family="'Consolas', monospace" font-weight="700" text-anchor="middle">AI Available:     Score = round(0.25*R + 0.35*M + 0.40*A)</text>
    <text x="1620" y="549" fill="#B45309" font-size="10" font-family="'Consolas', monospace" font-weight="700" text-anchor="middle">AI Failed:        Score = round(0.40*R + 0.60*M)</text>

    <line x1="1620" y1="557" x2="1620" y2="578" stroke="#7C3AED" stroke-width="2" marker-end="url(#mPurple)"/>

    <rect x="1395" y="578" width="450" height="82" rx="6" fill="#FAF5FF" stroke="#7C3AED" stroke-width="1.5"/>
    <text x="1620" y="595" fill="#5B21B6" font-size="10.5" font-weight="700" text-anchor="middle">C4. Classification &amp; Comparison Engine</text>
    <text x="1620" y="610" fill="#6D28D9" font-size="9.5" font-weight="700" text-anchor="middle">Risk Level: HIGH (≥ 70) | MEDIUM (35-69) | LOW (&lt; 35)</text>
    <text x="1620" y="625" fill="#475569" font-size="9" text-anchor="middle">• Compare ML vs AI: Agreement vs Discrepancy Analysis</text>
    <text x="1620" y="638" fill="#475569" font-size="9" text-anchor="middle">• Merge Rule Badges + AI Vectors (max 15 threat vectors)</text>
    <text x="1620" y="651" fill="#475569" font-size="9" text-anchor="middle">• Extract recommendations &amp; threat category</text>
  </g>

  <!-- ==================== SECTION 3: CONVERGENCE & PERSISTENCE ==================== -->
  <!-- Convergence Arrows -->
  <path d="M 300 670 L 300 710 L 960 710" fill="none" stroke="#059669" stroke-width="2.5"/>
  <path d="M 960 670 L 960 710" fill="none" stroke="#EA580C" stroke-width="2.5"/>
  <path d="M 1620 670 L 1620 710 L 960 710" fill="none" stroke="#7C3AED" stroke-width="2.5"/>

  <line x1="960" y1="710" x2="960" y2="735" stroke="#334155" stroke-width="3" marker-end="url(#mDark)"/>

  <!-- Step: Display Results -->
  <rect x="735" y="735" width="450" height="58" rx="8" fill="#0F172A" stroke="#334155" stroke-width="2" filter="url(#flowShadow)"/>
  <text x="960" y="757" fill="#F8FAFC" font-size="12" font-weight="700" text-anchor="middle">5. Display Unified Threat Report to User</text>
  <text x="960" y="774" fill="#38BDF8" font-size="10" text-anchor="middle">AnalyzerView Gauge • IntelligenceView Forensic Radar • PDF Export Option</text>

  <line x1="960" y1="793" x2="960" y2="820" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Decision: Save History? -->
  <polygon points="960,820 1040,845 960,870 880,845" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="960" y="842" fill="#92400E" font-size="10" font-weight="700" text-anchor="middle">saveHistory</text>
  <text x="960" y="854" fill="#92400E" font-size="9" text-anchor="middle">Enabled?</text>

  <line x1="880" y1="845" x2="680" y2="845" stroke="#64748B" stroke-width="2" marker-end="url(#mDark)"/>
  <text x="760" y="837" fill="#64748B" font-size="10" font-weight="700">No / Disabled</text>
  
  <rect x="520" y="825" width="160" height="40" rx="5" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
  <text x="600" y="849" fill="#475569" font-size="9.5" font-weight="600" text-anchor="middle">Skip Scan History Save</text>

  <line x1="1040" y1="845" x2="1140" y2="845" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>
  <text x="1065" y="837" fill="#059669" font-size="10" font-weight="700">Yes</text>

  <!-- Decision: Firestore Connected? -->
  <polygon points="1220,820 1300,845 1220,870 1140,845" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1220" y="842" fill="#92400E" font-size="10" font-weight="700" text-anchor="middle">Firestore</text>
  <text x="1220" y="854" fill="#92400E" font-size="9" text-anchor="middle">Connected?</text>

  <!-- Cloud Firestore Save Branch -->
  <line x1="1300" y1="845" x2="1370" y2="845" stroke="#0D9488" stroke-width="2" marker-end="url(#mDark)"/>
  <text x="1320" y="837" fill="#0D9488" font-size="9.5" font-weight="700">Yes</text>
  
  <rect x="1370" y="825" width="220" height="40" rx="6" fill="#F0FDFA" stroke="#0D9488" stroke-width="1.5"/>
  <text x="1480" y="842" fill="#115E59" font-size="10" font-weight="700" text-anchor="middle">saveScanToFirestore()</text>
  <text x="1480" y="855" fill="#134E4A" font-size="9" text-anchor="middle">Writes to scans/{scanId} collection</text>

  <!-- LocalStorage Fallback Branch -->
  <line x1="1220" y1="870" x2="1220" y2="905" stroke="#DC2626" stroke-width="2" marker-end="url(#mRed)"/>
  <text x="1230" y="890" fill="#DC2626" font-size="9.5" font-weight="700">No / Error</text>
  
  <rect x="1120" y="905" width="200" height="40" rx="6" fill="#FEF2F2" stroke="#EF4444" stroke-width="1.5"/>
  <text x="1220" y="922" fill="#991B1B" font-size="10" font-weight="700" text-anchor="middle">localStorage Fallback</text>
  <text x="1220" y="935" fill="#B91C1C" font-size="9" text-anchor="middle">Writes karnakavach_scans_${uid}</text>

  <!-- ==================== SECTION 4: FEEDBACK & CONTINUOUS RETRAINING LOOP ==================== -->
  <line x1="960" y1="870" x2="960" y2="960" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Decision: User Feedback? -->
  <polygon points="960,960 1040,985 960,1010 880,985" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="960" y="982" fill="#92400E" font-size="10" font-weight="700" text-anchor="middle">User Submits</text>
  <text x="960" y="994" fill="#92400E" font-size="9" text-anchor="middle">Feedback?</text>

  <!-- No Feedback Branch -->
  <line x1="880" y1="985" x2="720" y2="985" stroke="#64748B" stroke-width="2" marker-end="url(#mDark)"/>
  <text x="780" y="977" fill="#64748B" font-size="10" font-weight="700">No</text>
  
  <rect x="560" y="965" width="160" height="40" rx="5" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
  <text x="640" y="989" fill="#475569" font-size="10" font-weight="600" text-anchor="middle">Awaiting Next Action</text>

  <!-- Yes Feedback Branch -->
  <line x1="1040" y1="985" x2="1140" y2="985" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>
  <text x="1065" y="977" fill="#059669" font-size="10" font-weight="700">Yes</text>

  <!-- Step: Ingest Feedback -->
  <rect x="1140" y="960" width="310" height="50" rx="6" fill="#F0FDF4" stroke="#059669" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1295" y="980" fill="#065F46" font-size="10.5" font-weight="700" text-anchor="middle">6. Ingest Ground-Truth Feedback</text>
  <text x="1295" y="996" fill="#047857" font-size="9" text-anchor="middle">Firestore feedback + POST /api/ml-feedback → feedback_dataset.csv</text>

  <line x1="1450" y1="985" x2="1520" y2="985" stroke="#334155" stroke-width="2" marker-end="url(#mDark)"/>

  <!-- Decision: Retrain Triggered? -->
  <polygon points="1600,960 1680,985 1600,1010 1520,985" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" filter="url(#flowShadow)"/>
  <text x="1600" y="981" fill="#92400E" font-size="9.5" font-weight="700" text-anchor="middle">Threshold Met /</text>
  <text x="1600" y="993" fill="#92400E" font-size="9" text-anchor="middle">User Click?</text>

  <line x1="1680" y1="985" x2="1750" y2="985" stroke="#64748B" stroke-width="2" marker-end="url(#mDark)"/>
  <text x="1700" y="977" fill="#64748B" font-size="9.5" font-weight="700">No</text>
  
  <rect x="1750" y="965" width="130" height="40" rx="5" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
  <text x="1815" y="989" fill="#475569" font-size="9.5" font-weight="600" text-anchor="middle">Store in Feedback CSV</text>

  <line x1="1600" y1="1010" x2="1600" y2="1055" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>
  <text x="1610" y="1035" fill="#059669" font-size="10" font-weight="700">Yes</text>

  <!-- Retraining Pipeline Box -->
  <rect x="735" y="1055" width="1145" height="135" rx="8" fill="#FFFFFF" stroke="#059669" stroke-width="2" filter="url(#flowShadow)"/>
  <rect x="735" y="1055" width="1145" height="24" rx="6" fill="#059669"/>
  <text x="1307" y="1071" fill="#FFFFFF" font-size="11" font-weight="700" text-anchor="middle">7. REAL-TIME RETRAINING PIPELINE (retrain.py with Server-Sent Events SSE)</text>

  <!-- Retraining Steps -->
  <rect x="750" y="1090" width="200" height="85" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
  <text x="850" y="1110" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Step 1: Merge Data</text>
  <text x="850" y="1126" fill="#047857" font-size="8.5" text-anchor="middle">• dataset_builder.py</text>
  <text x="850" y="1138" fill="#047857" font-size="8.5" text-anchor="middle">• Merge dataset + feedback</text>
  <text x="850" y="1150" fill="#047857" font-size="8.5" text-anchor="middle">• SHA-256 deduplication</text>
  <text x="850" y="1162" fill="#047857" font-size="8.5" text-anchor="middle">• Validate label integrity</text>

  <line x1="950" y1="1132" x2="980" y2="1132" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

  <rect x="980" y="1090" width="200" height="85" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
  <text x="1080" y="1110" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Step 2: Safe Backup</text>
  <text x="1080" y="1126" fill="#047857" font-size="8.5" text-anchor="middle">• Backup current model</text>
  <text x="1080" y="1138" fill="#047857" font-size="8.5" text-anchor="middle">• Backup vectorizer</text>
  <text x="1080" y="1150" fill="#047857" font-size="8.5" text-anchor="middle">• Auto rollback if metrics</text>
  <text x="1080" y="1162" fill="#047857" font-size="8.5" text-anchor="middle">  fail validation gates</text>

  <line x1="1180" y1="1132" x2="1210" y2="1132" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

  <rect x="1210" y="1090" width="210" height="85" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
  <text x="1315" y="1110" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Step 3: Fit &amp; Calibrate</text>
  <text x="1315" y="1126" fill="#047857" font-size="8.5" text-anchor="middle">• Fit TF-IDF (1-3 ngrams)</text>
  <text x="1315" y="1138" fill="#047857" font-size="8.5" text-anchor="middle">• Fit LogisticRegression</text>
  <text x="1315" y="1150" fill="#047857" font-size="8.5" text-anchor="middle">• Calibrate threshold (0.60)</text>
  <text x="1315" y="1162" fill="#047857" font-size="8.5" text-anchor="middle">• Stream progress via SSE</text>

  <line x1="1420" y1="1132" x2="1450" y2="1132" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

  <rect x="1450" y="1090" width="200" height="85" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
  <text x="1550" y="1110" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Step 4: Evaluate</text>
  <text x="1550" y="1126" fill="#047857" font-size="8.5" text-anchor="middle">• Accuracy, Recall, F1</text>
  <text x="1550" y="1138" fill="#047857" font-size="8.5" text-anchor="middle">• Confusion Matrix</text>
  <text x="1550" y="1150" fill="#047857" font-size="8.5" text-anchor="middle">• Compare with v1 baseline</text>
  <text x="1550" y="1162" fill="#047857" font-size="8.5" text-anchor="middle">• Check degradation rules</text>

  <line x1="1650" y1="1132" x2="1680" y2="1132" stroke="#059669" stroke-width="2" marker-end="url(#mGreen)"/>

  <rect x="1680" y="1090" width="185" height="85" rx="5" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1"/>
  <text x="1772" y="1110" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Step 5: Promote Active</text>
  <text x="1772" y="1126" fill="#047857" font-size="8.5" text-anchor="middle">• Overwrite model.pkl</text>
  <text x="1772" y="1138" fill="#047857" font-size="8.5" text-anchor="middle">• Overwrite vectorizer.pkl</text>
  <text x="1772" y="1150" fill="#047857" font-size="8.5" text-anchor="middle">• Update metrics.json</text>
  <text x="1772" y="1162" fill="#047857" font-size="8.5" text-anchor="middle">• Register in ml_models</text>

  <!-- Complete Retraining Loop Back to Branch A -->
  <path d="M 1772 1175 L 1772 1215 L 300 1215 L 300 670" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="6,4" marker-end="url(#mGreen)"/>
  <rect x="860" y="1203" width="270" height="22" rx="4" fill="#ECFDF5" stroke="#10B981" stroke-width="1"/>
  <text x="995" y="1218" fill="#065F46" font-size="10" font-weight="700" text-anchor="middle">Continuous Feedback Loop: Live Model Updated for Next Inference</text>

  <!-- End Oval -->
  <ellipse cx="640" cy="1122" rx="60" ry="24" fill="#0F172A" filter="url(#flowShadow)"/>
  <text x="640" y="1127" fill="#FFFFFF" font-size="12" font-weight="700" text-anchor="middle">END</text>

  <!-- Flow Legend -->
  <rect x="50" y="1235" width="1820" height="25" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
  <text x="65" y="1251" fill="#0F172A" font-size="10" font-weight="700">FLOWCHART SYMBOLS:</text>
  <text x="210" y="1251" fill="#334155" font-size="10">• <tspan font-weight="700">Oval</tspan>: Terminal (Start / End)</text>
  <text x="420" y="1251" fill="#334155" font-size="10">• <tspan font-weight="700">Rectangle</tspan>: Processing Operation</text>
  <text x="660" y="1251" fill="#334155" font-size="10">• <tspan font-weight="700">Diamond</tspan>: Decision Gate</text>
  <text x="870" y="1251" fill="#334155" font-size="10">• <tspan font-weight="700">Dashed Arrow</tspan>: Feedback &amp; Retraining Loop</text>
  <text x="1200" y="1251" fill="#64748B" font-size="10" font-style="italic">Strictly matches live codebase routing &amp; fallback logic</text>

</svg>"""
    return svg_content

# ─────────────────────────────────────────────────────────────────────────────
# 3. GENERATE MERMAID SOURCE FILES
# ─────────────────────────────────────────────────────────────────────────────
def generate_architecture_mmd():
    return """%%{init: {'theme': 'base', 'themeVariables': { 'fontFamily': 'Segoe UI, Inter, sans-serif', 'primaryColor': '#EFF6FF', 'primaryBorderColor': '#2563EB', 'primaryTextColor': '#1E3A8A', 'lineColor': '#475569'}}}%%
flowchart TB

    subgraph L1["Layer 1: User Interface / Presentation Layer (React 19 + TypeScript)"]
        User["Security Analyst / End User"]
        AuthView["AuthView.tsx<br/>(Firebase Auth / OAuth / Offline Guest)"]
        DashboardView["DashboardView.tsx<br/>(Threat Metrics, Gauge, Quick Trigger)"]
        AnalyzerView["AnalyzerView.tsx<br/>(Form / EML Parser Input, Mode Selector)"]
        IntelligenceView["IntelligenceView.tsx<br/>(Forensic Drilldown, Radar, PDF Export)"]
        HistoryView["HistoryView.tsx<br/>(Audit Log, Search, Re-Analyze)"]
        SettingsView["SettingsView.tsx<br/>(Sensitivity, Model Config, MLCenter)"]
        FeedbackPanels["Feedback Panels<br/>(FeedbackPanel & MLFeedbackPanel)"]
        
        User --> AnalyzerView
        User --> DashboardView
        User --> HistoryView
        User --> IntelligenceView
        User --> SettingsView
        User --> AuthView
    end

    subgraph L2["Layer 2: Application Backend / API Layer (Node.js 20 + Express 4.21)"]
        ExpressServer["Express Server (server.ts, Port 3000)"]
        ParseEmailAPI["POST /api/parse_email<br/>(RFC822/MIME Parser)"]
        AnalyzeUrlAPI["POST /api/analyze-url<br/>(Link Threat Checker)"]
        MLAnalyzeAPI["POST /api/ml-analyze<br/>(ML Prediction Dispatcher)"]
        AnalyzeAIAPI["POST /api/analyze<br/>(Gemini Flash + Heuristic Pre-scan)"]
        HybridAnalyzeAPI["POST /api/hybrid-analyze<br/>(Tri-Engine Fusion Coordinator)"]
        MLFeedbackAPI["POST /api/ml-feedback<br/>(Feedback Ingestion)"]
        RetrainAPI["POST /api/retrain-pipeline<br/>(SSE Streaming Retrain)"]
        GeminiClient["Resilient Gemini Client Module<br/>(Exponential Backoff + Model Cascade)"]
        
        ExpressServer --> ParseEmailAPI
        ExpressServer --> AnalyzeUrlAPI
        ExpressServer --> MLAnalyzeAPI
        ExpressServer --> AnalyzeAIAPI
        ExpressServer --> HybridAnalyzeAPI
        ExpressServer --> MLFeedbackAPI
        ExpressServer --> RetrainAPI
        AnalyzeAIAPI --> GeminiClient
        HybridAnalyzeAPI --> GeminiClient
    end

    subgraph L3["Layer 3: Phishing Detection & Analysis Layer"]
        subgraph ModeML["Mode A: Machine Learning Pipeline"]
            PredictCli["predict_cli.py"]
            TextCleaner["text_cleaner.py<br/>(Normalization)"]
            Extractor["extractor.py<br/>(Synthetic Signal Tokens)"]
            TFIDF["tfidf_vectorizer.pkl<br/>(1-3 n-grams, 8000 features)"]
            PhishingModel["phishing_model.pkl<br/>(Logistic Regression, C=0.8)"]
            Calibration["Decision Calibration<br/>(Threshold=0.60, Trusted Cap)"]
            
            PredictCli --> TextCleaner --> Extractor --> TFIDF --> PhishingModel --> Calibration
        end

        subgraph ModeAI["Mode B: Cloud AI Engine"]
            GeminiAPI["Google Gemini 2.5 Flash<br/>(Cascade: 2.0-flash → 1.5-flash)"]
            CognitiveSim["Cognitive Simulation Fallback<br/>(Linguistic Urgency & Brand Mimicry)"]
        end

        subgraph ModeHybrid["Mode C: Deterministic Rule Engine & Fusion"]
            RuleEngine["rule_engine.py<br/>(16+ Security Rules)"]
            HybridScore["Score Fusion Algorithm:<br/>With AI: 0.25R + 0.35M + 0.40A<br/>Fallback: 0.40R + 0.60M"]
            RiskClassifier["Risk Classification:<br/>High: ≥70 | Med: 35-69 | Low: <35"]
            
            RuleEngine --> HybridScore --> RiskClassifier
        end

        subgraph SubsystemURL["Subsystem D: Link & URL Analyzer"]
            UrlAnalyzer["url_analyzer.py<br/>(8 Deterministic Heuristic Checks:<br/>IP Host, Shorteners, Obfuscation, Length)"]
        end
    end

    subgraph L4["Layer 4: Data & Persistence Layer"]
        subgraph CloudFirestore["Google Cloud Firestore"]
            FS_Users["users/{uid}"]
            FS_Scans["scans/{scanId}"]
            FS_Feedback["feedback/{id}"]
            FS_MLModels["ml_models/{docId}"]
            FS_Settings["settings/{uid}"]
        end
        FirebaseAuth["Firebase Authentication<br/>(Email/Password, Google, GitHub)"]
        subgraph LocalStorage["Server Local Storage"]
            CSV_Feedback["feedback_dataset.csv"]
            CSV_Base["dataset.csv"]
            JSON_Metrics["models/metrics.json"]
        end
        ClientStorage["Browser LocalStorage Fallback<br/>(karnakavach_scans_${uid}, etc.)"]
    end

    subgraph L5["Layer 5: Continuous Learning & Retraining Lifecycle"]
        DatasetBuilder["dataset_builder.py<br/>(Merge, Sanitize, Deduplicate)"]
        RetrainPipeline["retrain.py<br/>(Stratified Split, Backup, Fit, Evaluate)"]
        MetricsEvaluation["Model Evaluation<br/>(Acc: 100%, F1: 1.0, ROC-AUC: 1.0)"]
        ArtifactDeployment["Artifact Promotion<br/>(Overwrite active .pkl files)"]
        
        DatasetBuilder --> RetrainPipeline --> MetricsEvaluation --> ArtifactDeployment
    end

    subgraph L6["Layer 6: Deployment & Infrastructure"]
        DockerContainer["Unified Docker Container<br/>(node:20-bookworm-slim + Python 3.11)"]
        RenderCloud["Render Web Service<br/>(Docker Runtime, Port 3000, Oregon)"]
        ExternalCloud["External Cloud Services<br/>(Gemini API, Firebase Auth & Firestore)"]
        
        DockerContainer --> RenderCloud
        DockerContainer -.-> ExternalCloud
    end

    %% Key Inter-Layer Connections
    AnalyzerView -->|"HTTP POST /api/analyze"| AnalyzeAIAPI
    AnalyzerView -->|"HTTP POST /api/ml-analyze"| MLAnalyzeAPI
    AnalyzerView -->|"HTTP POST /api/hybrid-analyze"| HybridAnalyzeAPI
    AnalyzerView -->|"HTTP POST /api/parse_email"| ParseEmailAPI
    
    MLAnalyzeAPI --> PredictCli
    AnalyzeAIAPI --> GeminiAPI
    AnalyzeAIAPI -.->|No Key| CognitiveSim
    HybridAnalyzeAPI --> RuleEngine
    HybridAnalyzeAPI --> PredictCli
    HybridAnalyzeAPI --> GeminiAPI
    
    FeedbackPanels -->|"POST /api/ml-feedback"| MLFeedbackAPI
    FeedbackPanels -->|"saveFeedback()"| FS_Feedback
    FeedbackPanels -.->|Offline| ClientStorage
    
    MLFeedbackAPI --> CSV_Feedback
    CSV_Feedback --> DatasetBuilder
    CSV_Base --> DatasetBuilder
    ArtifactDeployment --> PhishingModel
    ArtifactDeployment --> TFIDF
    
    AnalyzerView -->|"saveScanToFirestore()"| FS_Scans
    AnalyzerView -.->|Offline| ClientStorage
    AuthView --> FirebaseAuth
    AuthView -.->|Offline| ClientStorage
    
    UrlAnalyzer -.-> AnalyzeAIAPI
    UrlAnalyzer -.-> PredictCli
    UrlAnalyzer -.-> AnalyzeUrlAPI
"""

def generate_flow_mmd():
    return """%%{init: {'theme': 'base', 'themeVariables': { 'fontFamily': 'Segoe UI, Inter, sans-serif'}}}%%
flowchart TD
    Start([Start]) --> OpenApp[User Opens KarnaKavach App]
    OpenApp --> AuthCheck{Authenticated?}
    
    AuthCheck -- No --> AuthFlow[User Signs In: Email/Pass, Google, GitHub, or Guest Session]
    AuthFlow --> AnalyzerView[Open Email Analyzer Interface]
    AuthCheck -- Yes --> AnalyzerView
    
    AnalyzerView --> InputType{Input Format?}
    InputType -- Raw EML --> ParseAPI[POST /api/parse_email<br/>parse_cli.py Heuristic RFC822 Extraction]
    ParseAPI --> FormPopulate[Auto-Populate Sender, Subject, Body, Atts]
    InputType -- Form Fields --> FormPopulate
    
    FormPopulate --> Validate{Is Input Valid?}
    Validate -- No --> ErrorAlert[Display Validation Error Alert]
    ErrorAlert --> AnalyzerView
    
    Validate -- Yes --> ModeSelect{Selected Analysis Mode?}
    
    %% Branch A: ML Analysis
    ModeSelect -- Analyze with ML --> ML_Req[POST /api/ml-analyze]
    ML_Req --> ML_Spawn[Spawn predict_cli.py via Stdin JSON]
    ML_Spawn --> ML_Clean[Text Cleaning & Token Injection<br/>extractor.py]
    ML_Clean --> ML_Vec[TF-IDF Vectorizer Transform<br/>tfidf_vectorizer.pkl]
    ML_Vec --> ML_Inference[Logistic Regression Prediction<br/>phishing_model.pkl]
    ML_Inference --> ML_Calib[Domain Trust Override & Calibrated Threshold<br/>Threshold = 0.60]
    ML_Calib --> ML_Res[Format ML Result Object<br/>Verdict, Confidence, Probability, Reasons]
    
    %% Branch B: AI Analysis
    ModeSelect -- Analyze with AI --> AI_Req[POST /api/analyze]
    AI_Req --> AI_URLCheck[Embedded URL Scan<br/>Spawns url_cli.py on up to 5 Links]
    AI_URLCheck --> AI_KeyCheck{Gemini Key Present?}
    AI_KeyCheck -- Yes --> AI_Call[Call Gemini Flash Model<br/>gemini-2.5-flash with Retries & Cascade]
    AI_KeyCheck -- No / Failed --> AI_Sim[Run Cognitive Heuristic Simulation<br/>Linguistic Urgency & Brand Mimicry]
    AI_Call --> AI_Res[Format AI Threat Report<br/>Score, Level, Summary, Vectors]
    AI_Sim --> AI_Res
    
    %% Branch C: Hybrid Analysis
    ModeSelect -- Hybrid Analysis --> Hyb_Req[POST /api/hybrid-analyze]
    Hyb_Req --> Hyb_Local[Spawn hybrid_predict_cli.py<br/>Execute Rule Engine + ML Model Locally]
    Hyb_Local --> Hyb_Rule[Rule Engine: 16+ Deterministic Heuristics<br/>Produces Rule Score R]
    Hyb_Local --> Hyb_ML[ML Model: Predicts Probability M]
    Hyb_Rule & Hyb_ML --> Hyb_AIReq[Call Gemini AI with Rule & ML Context]
    
    Hyb_AIReq --> Hyb_AICheck{Gemini Call Success?}
    Hyb_AICheck -- Yes --> Hyb_Fusion[Tri-Engine Score Fusion:<br/>Score = round 0.25R + 0.35M + 0.40A]
    Hyb_AICheck -- No / Missing --> Hyb_Fallback[No-AI Fallback Reweighting:<br/>Score = round 0.40R + 0.60M]
    
    Hyb_Fusion & Hyb_Fallback --> Hyb_Class[Risk Tiering: High ≥70 | Med 35-69 | Low <35<br/>Engine Comparison: ML vs AI Agreement]
    
    %% Convergence
    ML_Res & AI_Res & Hyb_Class --> DisplayRes[Display Results on Dashboard & Forensic Workspace]
    DisplayRes --> UpdateIntel[Update Radar Chart & Enable PDF Forensic Export]
    
    %% Storage Path
    DisplayRes --> SaveHistoryCheck{saveHistory Enabled?}
    SaveHistoryCheck -- Yes --> FS_Check{Firestore Online?}
    FS_Check -- Yes --> FS_Save[saveScanToFirestore<br/>Write to scans/{scanId}]
    FS_Check -- No / Error --> LS_Save[Write to Browser localStorage<br/>karnakavach_scans_${uid}]
    SaveHistoryCheck -- No --> SkipSave[Skip Scan History Saving]
    
    %% Feedback & Retraining Loop
    FS_Save & LS_Save & SkipSave --> FeedbackCheck{User Submits Feedback?}
    FeedbackCheck -- No --> Done([End / Await Next Scan])
    
    FeedbackCheck -- Yes --> IngestFeedback[1. Write to Firestore feedback/{id}<br/>2. POST /api/ml-feedback → feedback_dataset.csv]
    IngestFeedback --> RetrainTriggerCheck{Threshold Reached or Admin Click?}
    RetrainTriggerCheck -- No --> Done
    
    RetrainTriggerCheck -- Yes --> RetrainPipe[POST /api/retrain-pipeline<br/>Execute retrain.py with SSE Real-time Logs]
    RetrainPipe --> MergeData[Step 1: Merge dataset.csv + feedback_dataset.csv<br/>SHA-256 Deduplication]
    MergeData --> BackupModel[Step 2: Backup Existing Model Artifacts]
    BackupModel --> TrainModel[Step 3: Fit TF-IDF & Logistic Regression]
    TrainModel --> EvalModel[Step 4: Evaluate Metrics: Accuracy, F1, ROC-AUC]
    EvalModel --> DeployModel[Step 5: Overwrite active .pkl files & Update Registry]
    DeployModel -.->|Live Model Updated for Future Scans| ML_Vec
    DeployModel --> Done
"""

# ─────────────────────────────────────────────────────────────────────────────
# 4. WRITE FILES TO DISK
# ─────────────────────────────────────────────────────────────────────────────
arch_svg_path = os.path.join(DIAGRAM_DIR, "KarnaKavach_System_Architecture.svg")
flow_svg_path = os.path.join(DIAGRAM_DIR, "KarnaKavach_System_Flow.svg")
arch_mmd_path = os.path.join(DIAGRAM_DIR, "KarnaKavach_System_Architecture.mmd")
flow_mmd_path = os.path.join(DIAGRAM_DIR, "KarnaKavach_System_Flow.mmd")
arch_png_path = os.path.join(DIAGRAM_DIR, "KarnaKavach_System_Architecture.png")
flow_png_path = os.path.join(DIAGRAM_DIR, "KarnaKavach_System_Flow.png")

print("Writing SVG and Mermaid files...")
with open(arch_svg_path, "w", encoding="utf-8") as f:
    f.write(generate_architecture_svg())

with open(flow_svg_path, "w", encoding="utf-8") as f:
    f.write(generate_flow_svg())

with open(arch_mmd_path, "w", encoding="utf-8") as f:
    f.write(generate_architecture_mmd())

with open(flow_mmd_path, "w", encoding="utf-8") as f:
    f.write(generate_flow_mmd())

print("SVG and MMD files written successfully.")

# ─────────────────────────────────────────────────────────────────────────────
# 5. RASTERIZE SVGs TO HIGH-RESOLUTION PNGs VIA HEADLESS CHROME
# ─────────────────────────────────────────────────────────────────────────────
def rasterize_svg(svg_path, png_path, width, height):
    print(f"Rasterizing {os.path.basename(svg_path)} to {os.path.basename(png_path)} ({width}x{height} at 2x scale)...")
    
    # Create a temporary HTML wrapper for pixel-perfect SVG rendering
    temp_html = svg_path.replace(".svg", "_temp.html")
    with open(svg_path, "r", encoding="utf-8") as f:
        svg_raw = f.read()
    
    html_wrapper = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body {{
    margin: 0;
    padding: 0;
    background: #F8FAFC;
    width: {width}px;
    height: {height}px;
    overflow: hidden;
  }}
  svg {{
    width: {width}px;
    height: {height}px;
    display: block;
  }}
</style>
</head>
<body>
{svg_raw}
</body>
</html>"""

    with open(temp_html, "w", encoding="utf-8") as f:
        f.write(html_wrapper)
    
    # Run Chrome Headless Screenshot
    cmd = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        f"--window-size={width},{height}",
        "--force-device-scale-factor=2",
        f"--screenshot={png_path}",
        f"file:///{temp_html.replace(os.sep, '/')}"
    ]
    
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        print(f"Chrome screenshot error: {proc.stderr}")
    else:
        print(f"Rasterization complete: {png_path} ({os.path.getsize(png_path)} bytes)")
    
    if os.path.exists(temp_html):
        os.remove(temp_html)

rasterize_svg(arch_svg_path, arch_png_path, 1920, 1200)
rasterize_svg(flow_svg_path, flow_png_path, 1920, 1280)

print("\nDiagram generation finished successfully.")
