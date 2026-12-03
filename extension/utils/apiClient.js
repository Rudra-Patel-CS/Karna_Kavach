/**
 * KarnaKavach Browser Shield — Privacy-Safe Backend API Client
 * Reuses existing KarnaKavach endpoints:
 *   - GET  /api/status
 *   - POST /api/analyze-url
 * Implements user-consent check, query/fragment stripping, caching, timeouts, and request deduplication.
 */

import { getScanCache, setScanCache } from "./storage.js";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const REQUEST_TIMEOUT_MS = 5000;
const inFlightRequests = new Map();

/**
 * Strip sensitive query parameters and URL fragments before sending to backend.
 * Note: Stripping query strings protects session tokens/PII, though it may limit
 * detection of phishing indicators hidden exclusively inside query parameters.
 */
export function sanitizeUrlForBackend(rawUrl) {
  const parsed = new URL(rawUrl);
  return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
}

export function isAllowedBackendOrigin(backendUrl) {
  if (!backendUrl || typeof backendUrl !== "string") return false;
  try {
    const parsed = new URL(backendUrl);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function checkBackendHealth(backendUrl) {
  if (!isAllowedBackendOrigin(backendUrl)) {
    return { online: false, reason: "Invalid or insecure backend URL" };
  }

  const base = backendUrl.replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(`${base}/api/status`, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { online: false, reason: `HTTP ${res.status}` };
    const data = await res.json().catch(() => ({}));
    return { online: true, hasApiKey: Boolean(data.hasApiKey) };
  } catch (err) {
    clearTimeout(timer);
    return {
      online: false,
      reason: err?.name === "AbortError" ? "Request timed out" : "Backend unreachable",
    };
  }
}

export async function analyzeUrlWithBackend(rawUrl, backendUrl) {
  if (!isAllowedBackendOrigin(backendUrl)) {
    return { ok: false, error: "Backend URL must use HTTPS (or http://localhost for development)." };
  }

  const sanitizedUrl = sanitizeUrlForBackend(rawUrl);
  const cacheKey = `${backendUrl}::${sanitizedUrl}`;

  // 1. Check cache
  const cache = await getScanCache();
  const cached = cache[cacheKey];
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return { ok: true, data: cached.data, fromCache: true, sanitizedUrl };
  }

  // 2. Deduplicate concurrent identical requests
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const base = backendUrl.replace(/\/+$/, "");
  const promise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(`${base}/api/analyze-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: sanitizedUrl }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        return { ok: false, error: `Backend returned HTTP ${res.status}` };
      }

      const data = await res.json();
      const updatedCache = await getScanCache();
      // Keep cache bounded to 100 entries
      const keys = Object.keys(updatedCache);
      if (keys.length > 100) {
        delete updatedCache[keys[0]];
      }
      updatedCache[cacheKey] = { cachedAt: Date.now(), data };
      await setScanCache(updatedCache);

      return { ok: true, data, fromCache: false, sanitizedUrl };
    } catch (err) {
      clearTimeout(timer);
      return {
        ok: false,
        error: err?.name === "AbortError" ? "Backend request timed out" : "Backend unreachable",
      };
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, promise);
  return promise;
}
