/**
 * KarnaKavach Browser Shield — Blacklist, Whitelist & declarativeNetRequest Sync
 * Priority rule: Explicitly blacklisted domains ALWAYS take precedence over trusted domains
 * until the user removes the blocklist entry.
 */

import {
  getBlacklist,
  saveBlacklist,
  getWhitelist,
  saveWhitelist,
  getSettings,
} from "./storage.js";
import { normalizeHostname } from "./urlAnalyzer.js";
import { domainMatchesBoundary } from "./trustGuard.js";

const RULE_ID_OFFSET = 1000;

export function findBlacklistMatch(hostname, blacklist) {
  const host = normalizeHostname(hostname);
  if (!host || !Array.isArray(blacklist)) return null;
  return blacklist.find((entry) => domainMatchesBoundary(host, entry.domain)) || null;
}

export function findWhitelistMatch(hostname, whitelist) {
  const host = normalizeHostname(hostname);
  if (!host || !Array.isArray(whitelist)) return null;
  return whitelist.find((entry) => domainMatchesBoundary(host, entry.domain)) || null;
}

export async function addToBlacklist(domain, reason = "Blocked by user") {
  const clean = normalizeHostname(domain);
  if (!clean) throw new Error("Invalid domain name.");

  const list = await getBlacklist();
  const existingIdx = list.findIndex((item) => normalizeHostname(item.domain) === clean);
  const entry = {
    domain: clean,
    reason: String(reason || "Blocked by user").slice(0, 300),
    addedAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    list[existingIdx] = entry;
  } else {
    list.unshift(entry);
  }

  await saveBlacklist(list);
  await syncDynamicBlockRules();
  return list;
}

export async function removeFromBlacklist(domain) {
  const clean = normalizeHostname(domain);
  const list = await getBlacklist();
  const next = list.filter((item) => normalizeHostname(item.domain) !== clean);
  await saveBlacklist(next);
  await syncDynamicBlockRules();
  return next;
}

export async function addToWhitelist(domain, note = "User trusted site") {
  const clean = normalizeHostname(domain);
  if (!clean) throw new Error("Invalid domain name.");

  const list = await getWhitelist();
  const existingIdx = list.findIndex((item) => normalizeHostname(item.domain) === clean);
  const entry = {
    domain: clean,
    note: String(note || "User trusted site").slice(0, 200),
    addedAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    list[existingIdx] = entry;
  } else {
    list.unshift(entry);
  }

  await saveWhitelist(list);
  return list;
}

export async function removeFromWhitelist(domain) {
  const clean = normalizeHostname(domain);
  const list = await getWhitelist();
  const next = list.filter((item) => normalizeHostname(item.domain) !== clean);
  await saveWhitelist(next);
  return next;
}

/**
 * Synchronize stored blacklist with Chrome/Edge declarativeNetRequest dynamic rules.
 * Known blacklisted domains are redirected to warning.html BEFORE the page loads.
 * When protectionEnabled is false, dynamic rules are cleared.
 */
export async function syncDynamicBlockRules() {
  if (typeof chrome === "undefined" || !chrome.declarativeNetRequest) {
    return { synced: 0, supported: false };
  }

  const [settings, blacklist] = await Promise.all([getSettings(), getBlacklist()]);
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existingRules.map((r) => r.id);

  if (!settings.protectionEnabled || blacklist.length === 0) {
    if (removeRuleIds.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds });
    }
    return { synced: 0, supported: true };
  }

  const addRules = blacklist.slice(0, 500).map((entry, idx) => {
    const cleanDomain = normalizeHostname(entry.domain);
    const params = new URLSearchParams({
      blocked: cleanDomain,
      reason: entry.reason || "Persistent domain blacklist rule",
      source: "blacklist",
    });

    return {
      id: RULE_ID_OFFSET + idx,
      priority: 1,
      action: {
        type: "redirect",
        redirect: {
          extensionPath: `/warning.html?${params.toString()}`,
        },
      },
      condition: {
        requestDomains: [cleanDomain],
        resourceTypes: ["main_frame"],
      },
    };
  });

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules,
  });

  return { synced: addRules.length, supported: true };
}
