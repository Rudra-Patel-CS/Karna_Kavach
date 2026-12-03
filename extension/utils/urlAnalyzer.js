/**
 * KarnaKavach Browser Shield — Local URL Risk Analyzer (JavaScript Port)
 * Consistent with karnakavach_backend/feature_engineering/url_analyzer.py
 * Generates risk score (0-100), risk level, and structured explainable indicators.
 */

export const SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd",
  "buff.ly", "adf.ly", "bit.do", "mcaf.ee", "su.pr", "cutt.ly",
];

export const SUSPICIOUS_KEYWORDS = [
  "login", "verify", "secure", "update", "bank", "password",
  "confirm", "wallet", "gift", "free", "reward", "urgent",
  "account", "billing", "invoice", "payment", "support",
  "auth", "credential", "locked", "suspended",
];

export const SUSPICIOUS_TLDS = [
  ".xyz", ".tk", ".ml", ".ga", ".cf", ".gq", ".info",
  ".click", ".top", ".loan", ".work", ".download",
];

export function isSupportedWebUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeHostname(hostname) {
  if (!hostname || typeof hostname !== "string") return "";
  return hostname.toLowerCase().trim().replace(/\.+$/, "").replace(/^www\./, "");
}

export function classifyRiskScore(score) {
  const s = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));
  if (s >= 70) return "High Risk";
  if (s >= 40) return "Suspicious";
  return "Low Risk";
}

function makeIndicator(name, severity, explanation, source, recommendedAction) {
  return {
    name,
    severity, // "high" | "medium" | "low"
    explanation,
    source,
    recommendedAction,
  };
}

export function analyzeUrlLocal(rawUrl) {
  if (!isSupportedWebUrl(rawUrl)) {
    return {
      url: rawUrl || "",
      hostname: "",
      normalizedHost: "",
      protocol: "",
      subdomain: "",
      riskScore: 0,
      classification: "Low Risk",
      indicators: [],
      source: "Local Heuristics",
      unsupported: true,
    };
  }

  const parsed = new URL(rawUrl);
  const hostname = parsed.hostname.toLowerCase();
  const normalizedHost = normalizeHostname(hostname);
  const protocol = parsed.protocol.replace(":", "");
  const pathname = parsed.pathname.toLowerCase();
  const query = parsed.search.toLowerCase();
  const urlLower = rawUrl.toLowerCase();

  let riskScore = 0;
  const indicators = [];

  // 1. IP address instead of domain name (+50)
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  if (isIp) {
    riskScore += 50;
    indicators.push(
      makeIndicator(
        "IP address used instead of a hostname",
        "high",
        `This site is hosted directly on raw IP address "${hostname}" rather than a registered domain name.`,
        "Local URL Analyzer",
        "Avoid entering credentials; legitimate services rarely serve login pages on raw IP addresses."
      )
    );
  }

  // 2. Excessively long URL > 75 chars (+15)
  if (rawUrl.length > 75) {
    riskScore += 15;
    indicators.push(
      makeIndicator(
        "Obfuscated or excessively long URL",
        "low",
        `URL length is ${rawUrl.length} characters (>75), which can hide the true destination or parameters.`,
        "Local URL Analyzer",
        "Inspect the domain carefully before interacting with the page."
      )
    );
  }

  // 3. URL shortener (+40)
  if (SHORTENERS.some((s) => normalizedHost === s || normalizedHost.endsWith("." + s))) {
    riskScore += 40;
    indicators.push(
      makeIndicator(
        "URL shortening service",
        "medium",
        `Domain "${hostname}" is a known URL shortener that masks the final destination.`,
        "Local URL Analyzer",
        "Verify where the shortened link redirects before trusting it."
      )
    );
  }

  // 4. Suspicious keywords in URL (+20 + 5 * count)
  const foundKeywords = SUSPICIOUS_KEYWORDS.filter((kw) => urlLower.includes(kw));
  if (foundKeywords.length > 0) {
    riskScore += 20 + foundKeywords.length * 5;
    indicators.push(
      makeIndicator(
        "Suspicious keywords",
        foundKeywords.length >= 2 ? "high" : "medium",
        `URL contains phishing-related terms: ${foundKeywords.slice(0, 6).join(", ")}.`,
        "Local URL Analyzer",
        "Confirm you are on an official domain before submitting any information."
      )
    );
  }

  // 5. Excessive subdomains (>3 dots in hostname) (+30)
  const parts = hostname.split(".");
  if (parts.length > 3 && !isIp) {
    riskScore += 30;
    indicators.push(
      makeIndicator(
        "Excessive subdomains",
        "medium",
        `Hostname "${hostname}" has ${parts.length - 2} subdomain levels, a common technique to mimic trusted brands.`,
        "Local URL Analyzer",
        "Check the rightmost registrable domain rather than leading subdomains."
      )
    );
  }

  // 6. Unencrypted HTTP (+20)
  if (protocol === "http") {
    riskScore += 20;
    indicators.push(
      makeIndicator(
        "Unencrypted HTTP",
        "medium",
        "Connection uses plain HTTP without TLS/HTTPS encryption.",
        "Local URL Analyzer",
        "Do not enter passwords, payment details, or personal data over HTTP."
      )
    );
  }

  // 7. Encoded / obfuscated characters (+25)
  const encodedMatches = pathname.match(/%[0-9a-f]{2}/gi) || [];
  if (hostname.includes("%") || encodedMatches.length > 3 || hostname.includes("xn--")) {
    riskScore += 25;
    indicators.push(
      makeIndicator(
        "Obfuscated URL",
        "high",
        "URL contains percent-encoded characters or Punycode (xn--) homograph encoding.",
        "Local URL Analyzer",
        "Treat obfuscated links with caution and verify the real domain."
      )
    );
  }

  // 8. High entropy / Base64 patterns (+20)
  if (/[a-zA-Z0-9+/=]{40,}/.test(pathname + query)) {
    riskScore += 20;
    indicators.push(
      makeIndicator(
        "High-entropy encoded payload",
        "medium",
        "URL path or query contains a long random/Base64-like string.",
        "Local URL Analyzer",
        "Avoid clicking or submitting data on unfamiliar tracking/evasion links."
      )
    );
  }

  // 9. Suspicious cheap/abused TLD (+15)
  if (SUSPICIOUS_TLDS.some((tld) => normalizedHost.endsWith(tld))) {
    riskScore += 15;
    indicators.push(
      makeIndicator(
        "Suspicious domain",
        "medium",
        `Domain "${hostname}" uses a TLD frequently abused in phishing campaigns.`,
        "Local URL Analyzer",
        "Verify the legitimacy of the site owner."
      )
    );
  }

  riskScore = Math.min(100, riskScore);
  const subdomain = parts.length > 2 && !isIp ? parts.slice(0, -2).join(".") : "";

  return {
    url: rawUrl,
    hostname,
    normalizedHost,
    protocol,
    subdomain,
    riskScore,
    classification: classifyRiskScore(riskScore),
    indicators,
    source: "Local Heuristics",
    unsupported: false,
  };
}
