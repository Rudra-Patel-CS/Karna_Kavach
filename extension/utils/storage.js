/**
 * KarnaKavach Browser Shield — Storage Layer
 * Manages chrome.storage.local state with safe defaults and in-memory fallback for tests.
 */

export const DEFAULT_SETTINGS = {
  protectionEnabled: true,
  backendUrl: "http://localhost:3000",
  backendConsent: false, // Privacy-first: local inspection by default; user opts in to backend URL checks
  historyLimit: 200,
  recordAllScans: false, // By default, retain only suspicious & blocked events
  autoBlockHighRiskRedirect: true,
};

export const DEFAULT_STATS = {
  websitesAnalyzed: 0,
  suspiciousDetected: 0,
  threatsBlocked: 0,
};

export const DEFAULT_TRUST_PROFILES = [
  {
    id: "profile_university_charusat",
    category: "University",
    organization: "CHARUSAT University",
    officialDomains: ["charusat.edu.in", "charusat.ac.in"],
    loginDomains: ["charusat.edu.in", "charusat.ac.in"],
    keywords: ["charusat", "charotar university"],
    enabled: true,
  },
  {
    id: "profile_banking",
    category: "Banking services",
    organization: "State Bank / Banking Portal",
    officialDomains: ["onlinesbi.sbi", "sbi.co.in", "hdfcbank.com", "icicibank.com"],
    loginDomains: ["retail.onlinesbi.sbi", "netbanking.hdfcbank.com"],
    keywords: ["onlinesbi", "hdfcbank", "icicibank"],
    enabled: true,
  },
  {
    id: "profile_email",
    category: "Email providers",
    organization: "Google / Microsoft Mail",
    officialDomains: ["google.com", "gmail.com", "microsoft.com", "outlook.com", "live.com"],
    loginDomains: ["accounts.google.com", "login.microsoftonline.com"],
    keywords: ["gmail", "outlook", "microsoft account", "google account"],
    enabled: true,
  },
  {
    id: "profile_social",
    category: "Social media",
    organization: "LinkedIn / GitHub",
    officialDomains: ["linkedin.com", "github.com"],
    loginDomains: ["linkedin.com", "github.com"],
    keywords: ["linkedin", "github"],
    enabled: true,
  },
];

// In-memory store for non-extension unit testing
const memoryStore = {};

function hasChromeStorage() {
  return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
}

export async function getStorage(keys) {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (res) => resolve(res || {}));
    });
  }
  const out = {};
  if (Array.isArray(keys)) {
    for (const k of keys) {
      if (k in memoryStore) out[k] = structuredClone(memoryStore[k]);
    }
  } else if (typeof keys === "string") {
    if (keys in memoryStore) out[keys] = structuredClone(memoryStore[keys]);
  } else if (keys && typeof keys === "object") {
    for (const [k, defVal] of Object.entries(keys)) {
      out[k] = k in memoryStore ? structuredClone(memoryStore[k]) : defVal;
    }
  }
  return out;
}

export async function setStorage(items) {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.set(items, () => resolve());
    });
  }
  for (const [k, v] of Object.entries(items)) {
    memoryStore[k] = structuredClone(v);
  }
}

export async function getSettings() {
  const { settings } = await getStorage(["settings"]);
  return { ...DEFAULT_SETTINGS, ...(settings || {}) };
}

export async function saveSettings(partial) {
  const current = await getSettings();
  const updated = { ...current, ...partial };
  await setStorage({ settings: updated });
  return updated;
}

export async function getStats() {
  const { stats } = await getStorage(["stats"]);
  return { ...DEFAULT_STATS, ...(stats || {}) };
}

export async function incrementStat(field) {
  const stats = await getStats();
  if (field in stats) {
    stats[field] = Number(stats[field] || 0) + 1;
    await setStorage({ stats });
  }
  return stats;
}

export async function getBlacklist() {
  const { blacklist } = await getStorage(["blacklist"]);
  return Array.isArray(blacklist) ? blacklist : [];
}

export async function saveBlacklist(list) {
  await setStorage({ blacklist: list });
}

export async function getWhitelist() {
  const { whitelist } = await getStorage(["whitelist"]);
  return Array.isArray(whitelist) ? whitelist : [];
}

export async function saveWhitelist(list) {
  await setStorage({ whitelist: list });
}

export async function getTrustProfiles() {
  const { trustProfiles } = await getStorage(["trustProfiles"]);
  if (Array.isArray(trustProfiles)) return trustProfiles;
  await setStorage({ trustProfiles: DEFAULT_TRUST_PROFILES });
  return DEFAULT_TRUST_PROFILES;
}

export async function saveTrustProfiles(profiles) {
  await setStorage({ trustProfiles: profiles });
}

export async function getHistory() {
  const { history } = await getStorage(["history"]);
  return Array.isArray(history) ? history : [];
}

export async function appendHistory(entry) {
  const settings = await getSettings();
  const limit = Math.max(10, Math.min(1000, Number(settings.historyLimit) || 200));
  const history = await getHistory();
  const next = [entry, ...history].slice(0, limit);
  await setStorage({ history: next });
  return next;
}

export async function deleteHistoryEntry(id) {
  const history = await getHistory();
  const next = history.filter((item) => item.id !== id);
  await setStorage({ history: next });
  return next;
}

export async function clearHistory() {
  await setStorage({ history: [] });
  return [];
}

export async function getScanCache() {
  const { scanCache } = await getStorage(["scanCache"]);
  return scanCache && typeof scanCache === "object" ? scanCache : {};
}

export async function setScanCache(cache) {
  await setStorage({ scanCache: cache });
}
