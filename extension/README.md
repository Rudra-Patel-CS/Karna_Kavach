# KarnaKavach Browser Shield (Manifest V3)

Active real-time phishing protection, **Personalized Trust Guard**, **Credential Submission Guard**, persistent `declarativeNetRequest` domain blocking, and offline URL heuristics for **Google Chrome** and **Microsoft Edge**.

## Features
- **Automatic Website Analysis:** Inspects HTTP/HTTPS navigations locally using an 8-point URL heuristic engine (consistent with `karnakavach_backend/feature_engineering/url_analyzer.py`).
- **Privacy-First Optional Backend Sync:** Keeps URL inspection local by default. When the user opts in via Options, strips sensitive query parameters and fragments before calling `POST /api/analyze-url`.
- **Real-Time Browser Protection:**
  - `Low Risk (0–39)`: Green badge (`OK`)
  - `Suspicious (40–69)`: Amber badge (`!`) with explainable indicators
  - `High Risk (70–100)`: Red badge (`!!`) + full-page `KARNAKAVACH SECURITY ALERT` warning
- **Persistent Malicious Blacklist:** Synchronized with `chrome.declarativeNetRequest` dynamic rules so blacklisted domains are blocked before loading—even offline or after browser restart.
- **Personalized Trust Guard:** Strict domain-boundary matching for configured organizations (University, Banking, Email, Workplace, Custom) to detect organizational identity mismatches (e.g. `charusat-login.example` vs `charusat.edu.in`).
- **Credential Submission Guard:** Lightweight content script that detects `<input type="password">` on High-Risk or mismatched sites and displays a warning banner/submit confirmation without ever reading password values, keystrokes, OTPs, or cookies.

## Installation (Developer Mode)
1. Open `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder (or extract the downloaded `karnakavach-browser-shield.zip` and select the extracted folder).

## Known Technical Limitations
- Content-script form protection is best-effort and cannot intercept every custom JavaScript XHR/fetch submission or closed shadow-DOM forms.
- Stripping query parameters and fragments before optional backend API calls protects privacy but may limit detection of phishing indicators located solely inside query strings.
- The Python scikit-learn ML model runs on the KarnaKavach backend server, not inside the browser extension; offline browser protection relies on the JavaScript URL heuristic engine, Trust Guard, and persistent blocklist.
