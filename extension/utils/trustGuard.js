/**
 * KarnaKavach Browser Shield — Personalized Trust Guard
 * Uses proper hostname parsing and domain-boundary matching (never naive substring matching)
 * to detect organizational identity mismatches.
 */

import { normalizeHostname } from "./urlAnalyzer.js";

/**
 * Check if `hostname` matches `trustedDomain` at a proper domain boundary.
 * Example: "login.charusat.edu.in" matches "charusat.edu.in",
 *          "charusat.edu.in.evil.com" does NOT match "charusat.edu.in",
 *          "fakecharusat.edu.in" does NOT match "charusat.edu.in".
 */
export function domainMatchesBoundary(hostname, trustedDomain) {
  const host = normalizeHostname(hostname);
  const trusted = normalizeHostname(trustedDomain);
  if (!host || !trusted) return false;
  return host === trusted || host.endsWith("." + trusted);
}

/**
 * Evaluate whether a visited URL matches a configured Trust Profile
 * or exhibits an organizational identity mismatch.
 */
export function evaluateTrustProfiles(rawUrl, profiles, pageTitle = "") {
  if (!rawUrl || !Array.isArray(profiles) || profiles.length === 0) {
    return {
      matchedTrustedProfile: null,
      identityMismatch: null,
    };
  }

  let hostname = "";
  let fullLower = "";
  try {
    const parsed = new URL(rawUrl);
    hostname = normalizeHostname(parsed.hostname);
    fullLower = `${hostname} ${parsed.pathname.toLowerCase()} ${String(pageTitle || "").toLowerCase()}`;
  } catch {
    return { matchedTrustedProfile: null, identityMismatch: null };
  }

  // First check if hostname belongs to any enabled profile's official or login domains
  for (const profile of profiles) {
    if (!profile.enabled) continue;
    const allOfficial = [
      ...(profile.officialDomains || []),
      ...(profile.loginDomains || []),
    ];
    if (allOfficial.some((d) => domainMatchesBoundary(hostname, d))) {
      return {
        matchedTrustedProfile: profile,
        identityMismatch: null,
      };
    }
  }

  // Next, check if the hostname or page title references an organization's keywords/brand
  // while NOT hosted on any of that organization's official domains.
  for (const profile of profiles) {
    if (!profile.enabled) continue;
    const tokens = new Set();

    // Derive brand tokens from official domains (e.g. "charusat" from "charusat.edu.in")
    for (const dom of profile.officialDomains || []) {
      const clean = normalizeHostname(dom);
      const primary = clean.split(".")[0];
      if (primary && primary.length >= 4) tokens.add(primary);
    }
    for (const kw of profile.keywords || []) {
      const k = String(kw || "").toLowerCase().trim();
      if (k.length >= 4) tokens.add(k);
    }

    for (const token of tokens) {
      // Check if hostname contains the brand token (e.g. charusat-login.example)
      // or page title explicitly claims the organization
      const hostContainsToken = hostname.includes(token);
      const titleContainsToken = pageTitle && String(pageTitle).toLowerCase().includes(token);

      if (hostContainsToken || titleContainsToken) {
        return {
          matchedTrustedProfile: null,
          identityMismatch: {
            profileId: profile.id,
            organization: profile.organization,
            category: profile.category,
            officialDomains: profile.officialDomains || [],
            visitedHost: hostname,
            matchedToken: token,
            explanation: `This website ("${hostname}") appears to reference "${profile.organization}" (${token}) but does not match your configured official domains (${(profile.officialDomains || []).join(", ")}).`,
          },
        };
      }
    }
  }

  return {
    matchedTrustedProfile: null,
    identityMismatch: null,
  };
}
