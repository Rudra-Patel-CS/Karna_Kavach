import assert from "node:assert/strict";
import { analyzeUrlLocal, isSupportedWebUrl } from "../utils/urlAnalyzer.js";
import { domainMatchesBoundary, evaluateTrustProfiles } from "../utils/trustGuard.js";
import { sanitizeUrlForBackend, isAllowedBackendOrigin } from "../utils/apiClient.js";
import { evaluateNavigation } from "../background.js";
import { DEFAULT_TRUST_PROFILES, DEFAULT_SETTINGS } from "../utils/storage.js";

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`PASS: ${name}`);
  passed++;
}

await test("1. Normal legitimate website scores Low Risk", async () => {
  const res = await evaluateNavigation("https://example.org/about", {
    settings: { ...DEFAULT_SETTINGS, backendConsent: false },
    blacklist: [],
    whitelist: [],
    trustProfiles: DEFAULT_TRUST_PROFILES,
  });
  assert.equal(res.classification, "Low Risk");
  assert.ok(res.riskScore < 40);
});

await test("2. Suspicious HTTP URL with phishing keywords flags Suspicious/High Risk", async () => {
  const res = await evaluateNavigation("http://login-verify-account.example.com/update", {
    settings: { ...DEFAULT_SETTINGS, backendConsent: false },
    blacklist: [],
    whitelist: [],
    trustProfiles: [],
  });
  assert.ok(res.riskScore >= 40, `Expected >=40, got ${res.riskScore}`);
  assert.ok(res.indicators.some((i) => i.name === "Unencrypted HTTP"));
});

await test("3. Excessive subdomains increases risk score", async () => {
  const res = analyzeUrlLocal("https://login.secure.portal.verify.example.com/auth");
  assert.ok(res.indicators.some((i) => i.name === "Excessive subdomains"));
  assert.ok(res.riskScore >= 40);
});

await test("4. Domain-boundary matching rejects lookalike prefix/suffix", async () => {
  assert.equal(domainMatchesBoundary("login.charusat.edu.in", "charusat.edu.in"), true);
  assert.equal(domainMatchesBoundary("charusat.edu.in.evil.example", "charusat.edu.in"), false);
  assert.equal(domainMatchesBoundary("fakecharusat.edu.in", "charusat.edu.in"), false);
});

await test("5. Personalized Trust Guard detects CHARUSAT identity mismatch", async () => {
  const res = await evaluateNavigation("https://charusat-login.example/signin", {
    pageTitle: "CHARUSAT University Student Portal",
    settings: { ...DEFAULT_SETTINGS, backendConsent: false },
    blacklist: [],
    whitelist: [],
    trustProfiles: DEFAULT_TRUST_PROFILES,
  });
  assert.ok(res.identityMismatch !== null);
  assert.equal(res.classification, "High Risk");
  assert.ok(res.indicators.some((i) => i.name === "Organizational identity mismatch"));
});

await test("6. Official CHARUSAT domain passes Trust Guard", async () => {
  const res = await evaluateNavigation("https://egov.charusat.edu.in/login", {
    pageTitle: "CHARUSAT University Portal",
    settings: { ...DEFAULT_SETTINGS, backendConsent: false },
    blacklist: [],
    whitelist: [],
    trustProfiles: DEFAULT_TRUST_PROFILES,
  });
  assert.equal(res.identityMismatch, null);
  assert.equal(res.classification, "Low Risk");
});

await test("7. Explicit Blacklist overrides Whitelist", async () => {
  const res = await evaluateNavigation("https://blocked.example/home", {
    settings: { ...DEFAULT_SETTINGS, backendConsent: false },
    blacklist: [{ domain: "blocked.example", reason: "Known phishing", addedAt: new Date().toISOString() }],
    whitelist: [{ domain: "blocked.example", note: "Old trust", addedAt: new Date().toISOString() }],
    trustProfiles: [],
  });
  assert.equal(res.isBlacklisted, true);
  assert.equal(res.classification, "High Risk");
  assert.equal(res.riskScore, 100);
});

await test("8. Password input on suspicious site triggers Credential Submission Guard indicator", async () => {
  const res = await evaluateNavigation("http://account-verify.example/login", {
    hasPasswordField: true,
    settings: { ...DEFAULT_SETTINGS, backendConsent: false },
    blacklist: [],
    whitelist: [],
    trustProfiles: [],
  });
  assert.equal(res.classification, "High Risk");
  assert.ok(res.indicators.some((i) => i.name === "Password input field on a suspicious website"));
});

await test("9. Query parameters and fragments are stripped before backend call", async () => {
  const sanitized = sanitizeUrlForBackend("https://example.com/reset?token=secret123&otp=9999#frag");
  assert.equal(sanitized, "https://example.com/reset");
});

await test("10. Backend origin policy allows HTTPS and localhost only", async () => {
  assert.equal(isAllowedBackendOrigin("https://karnakavach.onrender.com"), true);
  assert.equal(isAllowedBackendOrigin("http://localhost:3000"), true);
  assert.equal(isAllowedBackendOrigin("http://evil.example.com:3000"), false);
  assert.equal(isSupportedWebUrl("chrome://extensions"), false);
  assert.equal(isSupportedWebUrl("https://example.com"), true);
});

console.log(`\nAll ${passed} extension unit tests passed.`);
