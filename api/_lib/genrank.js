// GenRank.com API v2 client (server-side only — the API key never leaves the server).
// Docs: https://www.genrank.com/api/v2/docs.md
// - Every route needs `Authorization: Bearer grk_…` and `language=ko`.
// - The API sends no CORS headers, so the browser must talk to our proxy, never to GenRank.com directly.
// - Responses carry ETag; we pass If-None-Match so an unchanged edition answers 304.

import { LANGUAGE, UPSTREAM_BASE } from './constants.js';

export class GenrankError extends Error {
  constructor(message, info = {}) {
    super(message);
    this.name = 'GenrankError';
    this.code = info.code || 'UPSTREAM_ERROR';
    this.upstreamStatus = info.upstreamStatus ?? null;
    this.httpStatus = info.httpStatus ?? 502;
    this.retryAfter = info.retryAfter ?? null;
    this.retryAt = info.retryAt ?? null;
  }
}

export function getApiKey() {
  const key = typeof process !== 'undefined' ? process.env?.GENRANK_API_KEY : '';
  return typeof key === 'string' ? key.trim() : '';
}

export function hasApiKey() {
  return getApiKey().length > 0;
}

export function cacheTtlMs() {
  const raw = typeof process !== 'undefined' ? Number(process.env?.GENRANK_CACHE_TTL_SECONDS) : NaN;
  const seconds = Number.isFinite(raw) && raw >= 60 ? raw : 21_600; // default 6h
  return Math.round(seconds * 1000);
}

const lastRateInfo = { remainingMinute: null, quotaDay: null, quotaMonth: null, seenAt: null };

export function getLastRateInfo() {
  return { ...lastRateInfo };
}

/**
 * GET a GenRank API v2 route.
 * @param {string} path e.g. '/categories' or '/categories/services-restaurant-brands/rankings'
 * @param {{params?: Record<string, string|number|undefined>, etag?: string|null, language?: string, timeoutMs?: number}} [options]
 * @returns {Promise<{data?: any, notModified?: boolean, etag?: string|null}>}
 */
export async function apiGet(path, options = {}) {
  const { params = {}, etag = null, language = LANGUAGE, timeoutMs = 8000 } = options;
  const key = getApiKey();
  if (!key) throw new GenrankError('GENRANK_API_KEY is not configured on the server.', { code: 'NO_API_KEY', httpStatus: 503 });

  const url = new URL(`${UPSTREAM_BASE}${path}`);
  url.searchParams.set('language', language);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }

  const headers = { Authorization: `Bearer ${key}`, Accept: 'application/json' };
  if (etag) headers['If-None-Match'] = etag;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { headers, signal: controller.signal, cache: 'no-store' });
  } catch (err) {
    throw new GenrankError(`GenRank.com API request failed (${path}): ${err?.name === 'AbortError' ? 'timeout' : err?.message || 'network error'}`, { code: 'UPSTREAM_UNREACHABLE', httpStatus: 504 });
  } finally {
    clearTimeout(timer);
  }

  // remember quota headers for /api/health diagnostics (never exposes the key)
  const num = (name) => {
    const v = res.headers.get(name);
    const n = v == null ? null : Number(v);
    return Number.isFinite(n) ? n : null;
  };
  lastRateInfo.remainingMinute = num('x-ratelimit-remaining');
  lastRateInfo.quotaDay = num('x-quota-remaining');
  lastRateInfo.quotaMonth = num('x-quota-month-remaining');
  lastRateInfo.seenAt = new Date().toISOString();

  if (res.status === 304) return { notModified: true, etag };

  if (!res.ok) {
    let body = null;
    try {
      body = await res.json();
    } catch {
      /* ignore non-JSON error body */
    }
    const retryAfterHeader = res.headers.get('retry-after');
    const retryAfter = body?.retry_after_seconds ?? (retryAfterHeader != null ? Number(retryAfterHeader) : null);
    throw new GenrankError(body?.error || `GenRank.com API answered ${res.status} for ${path}`, {
      code: body?.code || `HTTP_${res.status}`,
      upstreamStatus: res.status,
      httpStatus: res.status === 429 ? 429 : res.status === 404 ? 404 : res.status === 400 ? 400 : 502,
      retryAfter: Number.isFinite(retryAfter) ? retryAfter : null,
      retryAt: body?.retry_at || null,
    });
  }

  const data = await res.json();
  return { data, etag: res.headers.get('etag') };
}
