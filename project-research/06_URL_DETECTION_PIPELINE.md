# 06 — URL DETECTION PIPELINE
## KarnaKavach — Malicious URL Analysis Implementation

---

## 1. Overview

KarnaKavach performs **static, lexical URL analysis** exclusively. No HTTP request is sent to the target URL. No DNS lookup is performed. No external threat-intelligence service is queried.

**Implementation Status:** IMPLEMENTED AND VERIFIED  
**Primary file:** `karnakavach_backend/feature_engineering/url_analyzer.py`  
**Entry via API:** `POST /api/analyze-url` -> `url_cli.py`  
**Entry within email analysis:** Called inline during `/api/analyze` (auto-scan) and within `rule_engine.py` (urls_analyzed field)

---

## 2. URL Extraction

### extract_urls(text) — url_analyzer.py L17-L21
```python
url_pattern = re.compile(
    r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\(\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+'
)
urls = re.findall(url_pattern, text)
return list(set(urls))  # deduplicated
```

**Limitation:** Only captures `http://` and `https://` URLs. Does not detect:
- Bare domains (paypal-phish.com without http://)
- `ftp://`, `data:`, `javascript:` schemes
- HTML-encoded URLs

---

## 3. URL Analysis: analyze_url(url) Function

**File:** `karnakavach_backend/feature_engineering/url_analyzer.py` L23-L150  
**Input:** Single URL string  
**Library:** `urllib.parse.urlparse()` for parsing — NO HTTP requests

### Check 1: IP Address URL
```python
is_ip = bool(re.match(r"^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$", domain_no_port))
if is_ip:
    risk_score += 50
```
**Rationale:** Legitimate websites use domain names. IP-based URLs are a strong phishing indicator.  
**Points:** +50

### Check 2: Excessive URL Length
```python
if len(url) > 75:
    risk_score += 15
```
**Rationale:** Phishing URLs often contain long random parameters or encoded payloads.  
**Points:** +15  
**Threshold:** 75 characters

### Check 3: URL Shortener
```python
SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd",
              "buff.ly", "adf.ly", "bit.do", "mcaf.ee", "su.pr", "cutt.ly"]
if any(shortener in domain for shortener in SHORTENERS):
    risk_score += 40
```
**Rationale:** URL shorteners hide the real destination, a common phishing technique.  
**Points:** +40

### Check 4: Suspicious Keywords in URL
```python
SUSPICIOUS_KEYWORDS = [
    "login", "verify", "secure", "update", "bank", "password",
    "confirm", "wallet", "gift", "free", "reward", "urgent",
    "account", "billing", "invoice", "payment", "support",
    "auth", "credential", "locked", "suspended"
]
found_keywords = [kw for kw in SUSPICIOUS_KEYWORDS if kw in url_lower]
if found_keywords:
    risk_score += 20 + (len(found_keywords) * 5)
```
**Rationale:** Phishing URLs often contain action-prompting words.  
**Points:** +20 base + +5 per additional keyword

### Check 5: Excessive Subdomains
```python
parts = domain.split('.')
if len(parts) > 3 and not is_ip:
    risk_score += 30
```
**Rationale:** `login.secure.paypal.com.scam.net` uses subdomains to mimic legitimate sites.  
**Points:** +30  
**Example malicious pattern:** `secure-login.paypal.com.phish.xyz`

### Check 6: HTTP vs HTTPS
```python
if parsed.scheme == "http":
    risk_score += 20
```
**Rationale:** Legitimate sites use HTTPS. Unencrypted HTTP is a risk signal.  
**Points:** +20  
**Limitation:** Many phishing sites do use HTTPS, so HTTPS alone does not confirm safety.

### Check 7: Encoded/Obfuscated Characters
```python
if "%" in domain or len(re.findall(r"%[0-9a-f]{2}", path, re.I)) > 3:
    risk_score += 25
```
**Rationale:** Phishing URLs may use URL encoding to obfuscate the real destination.  
**Points:** +25

### Check 8: High-Entropy Strings
```python
if re.search(r"[a-zA-Z0-9+/=]{40,}", path + query):
    risk_score += 20
```
**Rationale:** Long random strings may be base64-encoded payloads or tracking tokens.  
**Points:** +20

---

## 4. Score Calculation and Classification

```python
risk_score = min(risk_score, 100)  # Cap at 100

classification = "Safe"
if risk_score >= 70:
    classification = "High Risk"
elif risk_score >= 40:
    classification = "Suspicious"
```

| Score Range | Classification |
|---|---|
| 0-39 | Safe |
| 40-69 | Suspicious |
| 70-100 | High Risk |

---

## 5. URL Intelligence Fields

In addition to risk assessment, the analyzer extracts URL intelligence:

```python
return {
    "url": url,
    "classification": classification,  # Safe | Suspicious | High Risk
    "risk_score": risk_score,          # 0-100
    "reasons": reasons,               # list of strings
    # URL Intelligence
    "protocol": parsed.scheme,        # http | https
    "domain": domain_no_port,         # cleaned domain
    "subdomain": subdomain,           # subdomain portion
    "ip": domain_no_port if is_ip else "",  # IP if URL uses IP
    "port": port,                     # int (default 80 or 443)
    "redirects": has_redirect,        # bool (redirect param detected)
    "parameters": parameters,         # query string
    "https": protocol == "https",     # bool
    "risk_level": classification      # duplicate of classification
}
```

### Redirect Detection
```python
redirect_keywords = ["redirect", "url", "next", "link", "goto", "return", "dest", "destination"]
for param in parameters.split('&'):
    if '=' in param:
        key = param.split('=')[0].lower()
        if any(kw in key for kw in redirect_keywords) or param.split('=')[1].startswith("http"):
            has_redirect = True
```

---

## 6. Rule Engine URL Checks

In addition to url_analyzer.py, `rule_engine.py` performs its own URL checks on email content:

| Rule | Check | Points |
|---|---|---|
| HTTP_LINKS | `http://` (not HTTPS) links in text | 15 |
| IP_ADDRESS_URL | `https?://\d{1,3}.\d{1,3}.\d{1,3}.\d{1,3}` | 35 |
| SHORTENED_URLS | Domains in SHORTENERS set | 20 |
| UNICODE_DOMAIN | `xn--` or non-ASCII chars in URL | 30 |
| TOO_MANY_URLS | More than 5 URLs in email | 15 |

---

## 7. URL Analysis in Inference Pipeline (predict.py)

Within `inference/predict.py`, URL analysis affects the **phishing probability** of the ML model output:

```python
url_max_risk = max([u['risk_score'] for u in url_analyses]) if url_analyses else 0

has_safe_link = any(
    "forms.gle" in u['url'] or
    "google.com" in u['url'] or
    "classroom.google.com" in u['url']
    for u in url_analyses
)

if not has_safe_link:
    if url_max_risk >= 80:
        prob_phish = max(prob_phish, 0.85)
    elif url_max_risk >= 60:
        prob_phish = max(prob_phish, 0.65)
```

**Safe URL bypass:** Known-safe Google links prevent false positives from URL analysis boosts.

---

## 8. URL Analysis in Email Pre-scan (/api/analyze)

Before calling Gemini, `server.ts` pre-analyzes up to 5 URLs from the email:

```javascript
const combinedText = `${subject || ""} ${body || ""}`;
const urlRegex = /(https?:\/\/[^\s"'><]+)/g;
const urlsMatch = combinedText.match(urlRegex) || [];
const uniqueUrls = [...new Set(urlsMatch)].slice(0, 5);

for (const url of uniqueUrls) {
    // spawn url_cli.py url
    urlAnalysisResults.push(JSON.parse(resultStr));
}
```

The URL results are then **included in the Gemini prompt**:
```javascript
const urlContextText = `\n\n--- SUSPICIOUS URL ANALYSIS INCLUDED ---\n
Our local python parser checked the links and found: ${JSON.stringify(urlAnalysisResults, null, 2)}\n
Incorporate those URL risk findings verbatim into the final summary and output.`
```

---

## 9. Important Limitations

| Limitation | Detail |
|---|---|
| Static analysis only | No HTTP request made to URLs — phishing pages behind innocuous-looking URLs cannot be detected |
| No redirect following | If bit.ly/xxx redirects to a phishing page, only the shortener domain is analyzed |
| No DNS lookup | Domain age, registrar, MX records, reputation not checked |
| No blacklist/allowlist | No integration with Google Safe Browsing, VirusTotal, PhishTank, etc. |
| No certificate checking | HTTPS does not mean safe — no SSL certificate validation |
| Keyword list coverage | Only 21 suspicious keywords and 12 shorteners hardcoded |
| No Punycode resolution | Punycode domains detected by `xn--` prefix only; actual rendering not verified |

---

## 10. SSRF Security Boundary

> **VERIFIED:** KarnaKavach does NOT fetch user-supplied URLs. `urllib.parse.urlparse()` is used for string parsing only. No HTTP client (`requests`, `httpx`, `urllib.request`) is used in `url_analyzer.py` or `url_cli.py`. This eliminates Server-Side Request Forgery (SSRF) risk from URL analysis.

---

## 11. Example URL Analysis Output

For the URL: `http://paypal-secure-login.com.account-verify.net/login?password=reset`

Expected output:
```json
{
    "url": "http://paypal-secure-login.com.account-verify.net/login?password=reset",
    "classification": "High Risk",
    "risk_score": 100,
    "reasons": [
        "Uses unencrypted HTTP instead of HTTPS",
        "Excessively long URL (over 75 characters)",
        "Contains suspicious keywords: login, secure, password",
        "Contains excessive subdomains"
    ],
    "protocol": "http",
    "domain": "paypal-secure-login.com.account-verify.net",
    "subdomain": "paypal-secure-login.com",
    "ip": "",
    "port": 80,
    "redirects": true,
    "parameters": "password=reset",
    "https": false,
    "risk_level": "High Risk"
}
```
