// Frontend data client.
// 1) Tries our server-side proxy (/api/*) — live GenRank.com API v2 data, key stays on the server.
// 2) When no server is present (e.g. pure static GitHub Pages hosting) it transparently loads the
//    weekly snapshot bundled at data/fallback/*.json, which carries its own mode/notice/week.

import type { Bundle, CategoriesResponse, CategoryRow, Meta } from './types';

const BASE = import.meta.env.BASE_URL || './';
const FALLBACK_BASE = `${BASE}data/fallback/`;

let apiAvailable: boolean | null = null;
let probePromise: Promise<boolean> | null = null;
const cache = new Map<string, Promise<unknown>>();

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson<T>(url: string, ms = 8000): Promise<T> {
  const res = await fetchWithTimeout(url, ms);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) throw new Error('Not JSON');
  return JSON.parse(text) as T;
}

async function probeApi(): Promise<boolean> {
  if (apiAvailable !== null) return apiAvailable;
  // Pure static hosting (GitHub Pages) has no /api — skip the probe to keep the console clean.
  if (typeof location !== 'undefined' && /\.github\.io$/i.test(location.hostname)) {
    apiAvailable = false;
    return false;
  }
  if (!probePromise) {
    probePromise = (async () => {
      try {
        const health = await fetchJson<{ ok?: boolean }>(`${BASE}api/health`, 2200);
        apiAvailable = !!health?.ok;
      } catch {
        apiAvailable = false;
      }
      return apiAvailable;
    })();
  }
  return probePromise;
}

function memo<T>(key: string, loader: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) cache.set(key, loader().catch((err) => { cache.delete(key); throw err; }));
  return cache.get(key) as Promise<T>;
}

const STATIC_NOTICE =
  '정적 호스팅(GitHub Pages)에서는 주간 자동 갱신 스냅샷(2026-52주)을 표시해요. Vercel처럼 서버가 있는 배포에서는 실시간 GenRank.com API v2 응답을 그대로 보여줍니다.';

export function getMeta(): Promise<Meta> {
  return memo('meta', async () => {
    if (await probeApi()) {
      try {
        return await fetchJson<Meta>(`${BASE}api/meta`, 6000);
      } catch {
        /* fall through to static snapshot */
      }
    }
    const meta = await fetchJson<Meta>(`${FALLBACK_BASE}meta.json`, 8000);
    return { ...meta, mode: 'snapshot', has_live_api: false, notice: meta.notice || STATIC_NOTICE };
  });
}

export function getCategories(): Promise<CategoriesResponse> {
  return memo('categories', async () => {
    if (await probeApi()) {
      try {
        return await fetchJson<CategoriesResponse>(`${BASE}api/categories`, 8000);
      } catch {
        /* fall through */
      }
    }
    const data = await fetchJson<CategoriesResponse>(`${FALLBACK_BASE}categories.json`, 8000);
    return { ...data, meta: { ...data.meta, mode: 'snapshot', notice: data.meta.notice || STATIC_NOTICE } };
  });
}

export function getCategory(key: string): Promise<Bundle> {
  return memo(`cat:${key}`, async () => {
    if (await probeApi()) {
      try {
        return await fetchJson<Bundle>(`${BASE}api/category/${encodeURIComponent(key)}`, 12000);
      } catch (err) {
        if (err instanceof Error && err.message === 'HTTP 404') {
          // category not in live index → try snapshot as last resort below
        }
      }
    }
    const bundle = await fetchJson<Bundle>(`${FALLBACK_BASE}categories/${encodeURIComponent(key)}.json`, 10000);
    return { ...bundle, meta: { ...bundle.meta, mode: 'snapshot', notice: bundle.meta.notice || STATIC_NOTICE } };
  });
}

export function pickStartCategory(categories: CategoryRow[]): string {
  const preferred = ['services-restaurant-brands', 'content-film-korean', 'content-music-trot'];
  for (const p of preferred) if (categories.some((c) => c.key === p)) return p;
  return categories[0]?.key || '';
}

export function dataModeLabel(meta: Meta): { label: string; tone: 'live' | 'snapshot' | 'warn' } {
  if (meta.mode === 'live') return { label: '실시간 API', tone: 'live' };
  if (meta.notice && meta.has_live_api) return { label: '스냅샷 대체', tone: 'warn' };
  return { label: '주간 스냅샷', tone: 'snapshot' };
}
