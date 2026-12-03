/**
 * KarnaKavach Browser Shield — Background Service Worker (Manifest V3)
 * Orchestrates navigation inspection, Trust Guard, local & backend URL analysis,
 * declarativeNetRequest dynamic rules, badge updates, and local threat history.
 */

import {
  getSettings,
  saveSettings,
  getBlacklist,
  getWhitelist,
  getTrustProfiles,
  saveTrustProfiles,
  incrementStat,
  appendHistory,
  getStorage,
  setStorage,
} from "./utils/storage.js";
import {
  isSupportedWebUrl,
  normalizeHostname,
  analyzeUrlLocal,
  classifyRiskScore,
} from "./utils/urlAnalyzer.js";
import { evaluateTrustProfiles } from "./utils/trustGuard.js";
import {
  findBlacklistMatch,
  findWhitelistMatch,
  addToBlacklist,
  removeFromBlacklist,
  addToWhitelist,
  removeFromWhitelist,
  syncDynamicBlockRules,
} from "./utils/blocklist.js";
import { analyzeUrlWithBackend, checkBackendHealth } from "./utils/apiClient.js";

// Temporary per-tab allow-once bypass for "Continue at My Own Risk" (never applies to explicit blacklist)
const allowOnceMap = new Map(); // tabId -> Set<normalizedHost>

function isExtensionPageUrl(url) {
  if (!url || typeof url !== "string") return true;
  return (
    url.startsWith("chrome-extension://") ||
    url.startsWith("edge-extension://") ||
    url.startsWith("chrome://") ||
    url.startsWith("edge://") ||
    url.startsWith("about:") ||
    url.startsWith("devtools://")
  );
}

/**
 * Pure evaluation pipeline (reusable in unit tests without Chrome APIs).
 */
export async function evaluateNavigation(rawUrl, context = {}) {
  const {
    pageTitle = "",
    hasPasswordField = false,
    forceBackend = false,
    settings: injectedSettings,
    blacklist: injectedBlacklist,
    whitelist: injectedWhitelist,
    trustProfiles: injectedProfiles,
  } = context;

  const settings = injectedSettings || (await getSettings());
  const blacklist = injectedBlacklist || (await getBlacklist());
  const whitelist = injectedWhitelist || (await getWhitelist());
  const trustProfiles = injectedProfiles || (await getTrustProfiles());

  if (!isSupportedWebUrl(rawUrl) || isExtensionPageUrl(rawUrl)) {
    return {
      supported: false,
      url: rawUrl || "",
      hostname: "",
      protocol: "",
      riskScore: 0,
      classification: "Low Risk",
      indicators: [],
      source: "Unsupported Protocol",
      actionTaken: "Ignored",
      scannedAt: new Date().toISOString(),
    };
  }

  const localResult = analyzeUrlLocal(rawUrl);
  const { hostname, normalizedHost, protocol } = localResult;
  const indicators = [...localResult.indicators];
  let riskScore = localResult.riskScore;
  let source = "Local Heuristics";
  let actionTaken = "Allowed";

  // 1. Explicit Blacklist Check (Highest Priority — overrides whitelist & trust)
  const blMatch = findBlacklistMatch(hostname, blacklist);
  if (blMatch) {
    indicators.unshift({
      name: "Previously blacklisted domain",
      severity: "high",
      explanation: `Domain "${blMatch.domain}" is on your persistent blacklist. Reason: ${blMatch.reason}`,
      source: "Persistent Blacklist",
      recommendedAction: "Keep this site blocked or remove it in Options if you trust it.",
    });
    return {
      supported: true,
      url: rawUrl,
      hostname,
      normalizedHost,
      protocol,
      riskScore: 100,
      classification: "High Risk",
      indicators,
      source: "Persistent Blacklist",
      actionTaken: "Blocked",
      isBlacklisted: true,
      isWhitelisted: false,
      identityMismatch: null,
      matchedTrustedProfile: null,
      backendOnline: null,
      scannedAt: new Date().toISOString(),
    };
  }

  // 2. Personalized Trust Guard Check
  const trustEval = evaluateTrustProfiles(rawUrl, trustProfiles, pageTitle);
  if (trustEval.identityMismatch) {
    riskScore = Math.min(100, Math.max(riskScore + 55, 70));
    indicators.unshift({
      name: "Organizational identity mismatch",
      severity: "high",
      explanation: trustEval.identityMismatch.explanation,
      source: "Personalized Trust Guard",
      recommendedAction: `Only sign in on your configured official domains: ${trustEval.identityMismatch.officialDomains.join(", ")}`,
    });
    source = "Trust Guard + Local Heuristics";
  }

  // 3. Explicit Whitelist / Official Trust Profile Check
  const wlMatch = findWhitelistMatch(hostname, whitelist);
  const isTrustedOfficial = Boolean(trustEval.matchedTrustedProfile || wlMatch);
  if (isTrustedOfficial && !trustEval.identityMismatch) {
    // Trusted domains cap heuristic false positives, while still noting HTTP if unencrypted
    riskScore = protocol === "http" ? Math.min(riskScore, 35) : Math.min(riskScore, 15);
    if (wlMatch) {
      indicators.push({
        name: "User-trusted domain",
        severity: "low",
        explanation: `Domain "${wlMatch.domain}" is in your personal trust list (${wlMatch.note || "Trusted"}). Note: trusted lists do not guarantee a site cannot be compromised.`,
        source: "Trusted Website List",
        recommendedAction: "Remain cautious if anything on the page looks unusual.",
      });
    } else if (trustEval.matchedTrustedProfile) {
      indicators.push({
        name: "Verified Trust Profile match",
        severity: "low",
        explanation: `Hostname matches your configured "${trustEval.matchedTrustedProfile.organization}" trust profile.`,
        source: "Personalized Trust Guard",
        recommendedAction: "Normal browsing permitted.",
      });
    }
  }

  // 4. Optional Backend API URL Analysis (Consent-gated, strips query/fragment)
  let backendUsed = false;
  let backendError = null;
  const shouldCallBackend =
    (settings.backendConsent || forceBackend) &&
    !isTrustedOfficial &&
    settings.backendUrl;

  if (shouldCallBackend) {
    const apiRes = await analyzeUrlWithBackend(rawUrl, settings.backendUrl);
    if (apiRes.ok && apiRes.data) {
      backendUsed = true;
      source = trustEval.identityMismatch
        ? "Trust Guard + KarnaKavach Backend"
        : "Local + KarnaKavach Backend";
      const backendScore = Number(apiRes.data.risk_score || 0);
      riskScore = Math.max(riskScore, backendScore);

      if (Array.isArray(apiRes.data.reasons)) {
        for (const reason of apiRes.data.reasons) {
          const alreadyMentioned = indicators.some((i) =>
            i.explanation.toLowerCase().includes(String(reason).toLowerCase().slice(0, 20))
          );
          if (!alreadyMentioned) {
            indicators.push({
              name: "Backend URL analysis finding",
              severity: backendScore >= 70 ? "high" : backendScore >= 40 ? "medium" : "low",
              explanation: String(reason),
              source: "KarnaKavach /api/analyze-url",
              recommendedAction: "Review URL details before proceeding.",
            });
          }
        }
      }
    } else if (apiRes.error) {
      backendError = apiRes.error;
    }
  }

  // 5. Credential Submission Guard indicator (when password field detected on risky site)
  const preClass = classifyRiskScore(riskScore);
  if (hasPasswordField && (preClass !== "Low Risk" || trustEval.identityMismatch)) {
    riskScore = Math.min(100, Math.max(riskScore, 75));
    indicators.unshift({
      name: "Password input field on a suspicious website",
      severity: "high",
      explanation: "A password/login form was detected on a page flagged as suspicious or mismatched.",
      source: "Credential Submission Guard",
      recommendedAction: "Do NOT enter your password. Leave this website immediately.",
    });
  }

  const classification = classifyRiskScore(riskScore);
  if (classification === "High Risk") actionTaken = "Warned / Blocked";
  else if (classification === "Suspicious") actionTaken = "Warned";

  return {
    supported: true,
    url: rawUrl,
    hostname,
    normalizedHost,
    protocol,
    riskScore: Math.min(100, Math.max(0, Math.round(riskScore))),
    classification,
    indicators,
    source,
    actionTaken,
    isBlacklisted: false,
    isWhitelisted: Boolean(wlMatch),
    identityMismatch: trustEval.identityMismatch,
    matchedTrustedProfile: trustEval.matchedTrustedProfile,
    backendUsed,
    backendError,
    scannedAt: new Date().toISOString(),
  };
}

async function updateBadgeForTab(tabId, result, protectionEnabled) {
  if (typeof chrome === "undefined" || !chrome.action) return;
  try {
    if (!protectionEnabled) {
      await chrome.action.setBadgeText({ tabId, text: "OFF" });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: "#64748b" });
      return;
    }
    if (!result || !result.supported) {
      await chrome.action.setBadgeText({ tabId, text: "" });
      return;
    }
    if (result.classification === "High Risk") {
      await chrome.action.setBadgeText({ tabId, text: "!!" });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: "#ef4444" });
    } else if (result.classification === "Suspicious") {
      await chrome.action.setBadgeText({ tabId, text: "!" });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: "#f59e0b" });
    } else {
      await chrome.action.setBadgeText({ tabId, text: "OK" });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: "#10b981" });
    }
  } catch {
    // Tab may have closed before badge update
  }
}

async function storeLatestTabResult(tabId, result) {
  const { tabScans = {} } = await getStorage(["tabScans"]);
  // Keep map compact
  const keys = Object.keys(tabScans);
  if (keys.length > 40) {
    delete tabScans[keys[0]];
  }
  tabScans[String(tabId)] = result;
  await setStorage({ tabScans });
}

async function handleTabScan(tabId, rawUrl, opts = {}) {
  const settings = await getSettings();
  if (!settings.protectionEnabled && !opts.manual) {
    await updateBadgeForTab(tabId, null, false);
    return null;
  }

  if (!isSupportedWebUrl(rawUrl) || isExtensionPageUrl(rawUrl)) {
    await updateBadgeForTab(tabId, null, settings.protectionEnabled);
    return null;
  }

  const result = await evaluateNavigation(rawUrl, {
    pageTitle: opts.pageTitle || "",
    hasPasswordField: Boolean(opts.hasPasswordField),
    forceBackend: Boolean(opts.forceBackend),
    settings,
  });

  await storeLatestTabResult(tabId, result);
  await updateBadgeForTab(tabId, result, settings.protectionEnabled);

  if (!opts.skipStats) {
    await incrementStat("websitesAnalyzed");
    if (result.classification === "Suspicious") {
      await incrementStat("suspiciousDetected");
    } else if (result.classification === "High Risk") {
      if (result.isBlacklisted) {
        await incrementStat("threatsBlocked");
      } else {
        await incrementStat("suspiciousDetected");
      }
    }
  }

  // Record suspicious/blocked events (or all scans if configured)
  if (result.classification !== "Low Risk" || settings.recordAllScans) {
    await appendHistory({
      id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      url: result.url,
      hostname: result.hostname,
      riskScore: result.riskScore,
      classification: result.classification,
      timestamp: result.scannedAt,
      source: result.source,
      indicators: result.indicators,
      actionTaken: result.actionTaken,
    });
  }

  // Redirect High Risk navigations (unless user explicitly clicked Continue at My Own Risk for this host)
  const bypassedHosts = allowOnceMap.get(tabId);
  const isBypassed = bypassedHosts && bypassedHosts.has(result.normalizedHost);

  if (
    settings.protectionEnabled &&
    settings.autoBlockHighRiskRedirect &&
    result.classification === "High Risk" &&
    !isBypassed &&
    !opts.manual &&
    typeof chrome !== "undefined" &&
    chrome.tabs &&
    chrome.runtime
  ) {
    const warningParams = new URLSearchParams({
      url: result.url,
      domain: result.hostname,
      score: String(result.riskScore),
      source: result.isBlacklisted ? "blacklist" : "analysis",
      tabId: String(tabId),
    });
    const warningUrl = chrome.runtime.getURL(`warning.html?${warningParams.toString()}`);
    await setStorage({ lastWarningScan: result });
    try {
      await chrome.tabs.update(tabId, { url: warningUrl });
    } catch {
      // Ignore if tab closed
    }
  }

  return result;
}

// ── Chrome Extension Event Listeners ─────────────────────────────────────────
if (typeof chrome !== "undefined" && chrome.runtime) {
  chrome.runtime.onInstalled.addListener(async () => {
    await getTrustProfiles(); // Seed default profiles on first install
    await syncDynamicBlockRules();
  });

  chrome.runtime.onStartup.addListener(async () => {
    await syncDynamicBlockRules();
  });

  if (chrome.webNavigation) {
    chrome.webNavigation.onCommitted.addListener(async (details) => {
      if (details.frameId !== 0) return;
      if (isExtensionPageUrl(details.url)) return;
      await handleTabScan(details.tabId, details.url);
    });
  }

  if (chrome.tabs) {
    chrome.tabs.onRemoved.addListener((tabId) => {
      allowOnceMap.delete(tabId);
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Security check: only accept messages from our own extension
    if (sender.id !== chrome.runtime.id) {
      sendResponse({ ok: false, error: "Unauthorized message sender." });
      return false;
    }

    (async () => {
      try {
        switch (message?.type) {
          case "GET_TAB_SCAN": {
            const tabId = message.tabId;
            const tabUrl = message.url;
            const { tabScans = {} } = await getStorage(["tabScans"]);
            let scan = tabScans[String(tabId)];
            if (!scan && tabUrl && isSupportedWebUrl(tabUrl) && !isExtensionPageUrl(tabUrl)) {
              scan = await handleTabScan(tabId, tabUrl, { manual: true, skipStats: true });
            }
            const settings = await getSettings();
            const health = await checkBackendHealth(settings.backendUrl);
            sendResponse({ ok: true, scan, settings, backendHealth: health });
            break;
          }

          case "SCAN_CURRENT_TAB": {
            const scan = await handleTabScan(message.tabId, message.url, {
              manual: true,
              forceBackend: Boolean(message.forceBackend),
            });
            const settings = await getSettings();
            const health = await checkBackendHealth(settings.backendUrl);
            sendResponse({ ok: true, scan, settings, backendHealth: health });
            break;
          }

          case "GET_PAGE_STATUS": {
            // Sent by content.js with pageTitle and hasPasswordField (no form values!)
            const tabId = sender.tab?.id;
            const url = sender.tab?.url || message.url;
            if (!tabId || !url || isExtensionPageUrl(url)) {
              sendResponse({ ok: false });
              break;
            }
            const settings = await getSettings();
            if (!settings.protectionEnabled) {
              sendResponse({ ok: true, protectionEnabled: false });
              break;
            }
            const result = await evaluateNavigation(url, {
              pageTitle: String(message.pageTitle || "").slice(0, 200),
              hasPasswordField: Boolean(message.hasPasswordField),
              settings,
            });
            await storeLatestTabResult(tabId, result);
            await updateBadgeForTab(tabId, result, settings.protectionEnabled);
            sendResponse({ ok: true, protectionEnabled: true, scan: result });
            break;
          }

          case "TOGGLE_PROTECTION": {
            const updated = await saveSettings({ protectionEnabled: Boolean(message.enabled) });
            await syncDynamicBlockRules();
            if (message.tabId) {
              await updateBadgeForTab(message.tabId, null, updated.protectionEnabled);
            }
            sendResponse({ ok: true, settings: updated });
            break;
          }

          case "BLOCK_DOMAIN": {
            const list = await addToBlacklist(message.domain, message.reason);
            await incrementStat("threatsBlocked");
            sendResponse({ ok: true, blacklist: list });
            break;
          }

          case "UNBLOCK_DOMAIN": {
            const list = await removeFromBlacklist(message.domain);
            sendResponse({ ok: true, blacklist: list });
            break;
          }

          case "TRUST_DOMAIN": {
            const list = await addToWhitelist(message.domain, message.note);
            sendResponse({ ok: true, whitelist: list });
            break;
          }

          case "UNTRUST_DOMAIN": {
            const list = await removeFromWhitelist(message.domain);
            sendResponse({ ok: true, whitelist: list });
            break;
          }

          case "ALLOW_ONCE_CONTINUE": {
            const targetUrl = String(message.url || "");
            const tabId = Number(message.tabId || sender.tab?.id || 0);
            if (!isSupportedWebUrl(targetUrl)) {
              sendResponse({ ok: false, error: "Invalid target URL." });
              break;
            }
            const host = normalizeHostname(new URL(targetUrl).hostname);
            const blacklist = await getBlacklist();
            if (findBlacklistMatch(host, blacklist)) {
              sendResponse({
                ok: false,
                error: "This domain is explicitly blacklisted. Remove it from your blacklist in Options first.",
              });
              break;
            }
            if (tabId) {
              if (!allowOnceMap.has(tabId)) allowOnceMap.set(tabId, new Set());
              allowOnceMap.get(tabId).add(host);
            }
            sendResponse({ ok: true });
            break;
          }

          case "SYNC_RULES": {
            const syncRes = await syncDynamicBlockRules();
            sendResponse({ ok: true, ...syncRes });
            break;
          }

          case "SAVE_TRUST_PROFILES": {
            await saveTrustProfiles(Array.isArray(message.profiles) ? message.profiles : []);
            sendResponse({ ok: true });
            break;
          }

          case "SCAN_GMAIL_EMAIL": {
            const sender = String(message.sender || "").slice(0, 256);
            const subject = String(message.subject || "").slice(0, 512);
            const body = String(message.body || "").slice(0, 15000);
            const links = Array.isArray(message.links) ? message.links.slice(0, 10) : [];
            const useBackend = Boolean(message.useBackend);

            const settings = await getSettings();
            const reasons = [];
            let score = 0;

            // 1. Local link analysis across links in Gmail body
            for (const link of links) {
              if (isSupportedWebUrl(link)) {
                const linkEval = analyzeUrlLocal(link);
                if (linkEval.riskScore > score) score = linkEval.riskScore;
                if (linkEval.riskScore >= 40) {
                  reasons.push(`Suspicious link (${linkEval.hostname}): ${linkEval.riskScore}/100`);
                }
              }
            }

            // 2. Local linguistic urgency / credential check
            const textLower = `${subject} ${body}`.toLowerCase();
            const urgentTerms = ["urgent", "verify your account", "suspended", "password", "otp", "click here", "wire transfer", "invoice"];
            const hits = urgentTerms.filter((t) => textLower.includes(t));
            if (hits.length >= 2) {
              score = Math.min(100, score + 35);
              reasons.push(`Phishing urgency/credential phrases detected: ${hits.slice(0, 4).join(", ")}`);
            } else if (hits.length === 1) {
              score = Math.min(100, score + 15);
              reasons.push(`Sensitive term detected: "${hits[0]}"`);
            }

            // 3. Sender domain Trust Guard check
            const emailMatch = sender.match(/@([\w.\-]+)/);
            if (emailMatch) {
              const senderUrl = `https://${emailMatch[1]}/`;
              const profiles = await getTrustProfiles();
              const tg = evaluateTrustProfiles(senderUrl, profiles, sender);
              if (tg.identityMismatch) {
                score = Math.min(100, Math.max(score + 50, 75));
                reasons.unshift(tg.identityMismatch.explanation);
              }
            }

            let source = "Local Gmail Heuristics";

            // 4. Optional Backend Hybrid/ML scan when requested & allowed
            if ((useBackend || settings.backendConsent) && settings.backendUrl) {
              try {
                const base = settings.backendUrl.replace(/\/+$/, "");
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 8000);
                const res = await fetch(`${base}/api/hybrid-analyze`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ sender, subject, body }),
                  signal: controller.signal,
                });
                clearTimeout(timer);
                if (res.ok) {
                  const data = await res.json();
                  score = Math.max(score, Number(data.riskScore || 0));
                  source = "KarnaKavach Hybrid Backend";
                  if (Array.isArray(data.threatVectors)) {
                    for (const v of data.threatVectors.slice(0, 3)) {
                      if (v?.title) reasons.push(`${v.title}: ${v.description || ""}`);
                    }
                  }
                }
              } catch {
                // Keep local heuristic result if backend is unreachable
              }
            }

            const classification = classifyRiskScore(score);
            if (classification !== "Low Risk") {
              await appendHistory({
                id: `gmail_${Date.now()}`,
                url: "https://mail.google.com/",
                hostname: emailMatch ? `gmail:${emailMatch[1]}` : "mail.google.com",
                riskScore: score,
                classification,
                timestamp: new Date().toISOString(),
                source,
                indicators: reasons.map((r) => ({ name: "Gmail Shield", severity: classification === "High Risk" ? "high" : "medium", explanation: r })),
                actionTaken: "Warned in Gmail",
              });
            }

            sendResponse({
              ok: true,
              result: {
                riskScore: Math.round(score),
                classification,
                source,
                reasons: reasons.length > 0 ? reasons : ["No phishing indicators detected in this email."],
              },
            });
            break;
          }

          default:
            sendResponse({ ok: false, error: "Unknown message type." });
        }
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || "Internal extension error." });
      }
    })();

    return true; // keep async channel open
  });
}
