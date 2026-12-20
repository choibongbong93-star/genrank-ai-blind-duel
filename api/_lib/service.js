// Data service: decides live API vs. weekly snapshot, caches upstream calls, builds bundles.

import { cached, cacheStats } from './cache.js';
import { GenrankError, apiGet, cacheTtlMs, getLastRateInfo, hasApiKey } from './genrank.js';
import { buildBundle, normalizeCategoryRow, normalizeSurfaces } from './normalize.js';
import * as fb from './fallback.js';
import { CATEGORY_CATALOG, KO_SURFACES } from './constants.js';
import { editionLabel, previousWeekStart, weekLabelFromStart } from './weeks.js';

const SNAPSHOT_NOTICE =
  '실시간 API 키가 연결되지 않아 주간 스냅샷(2026-52주 공개 데이터)으로 표시해요. 같은 형식의 데이터를 API로 매주 자동 갱신하는 파이프라인이 연결되어 있습니다.';

const TTL = {
  meta: 30 * 60 * 1000,
  models: 24 * 60 * 60 * 1000,
  categories: 3 * 60 * 60 * 1000,
};

function curatedOrder() {
  return new Map(CATEGORY_CATALOG.map((c, i) => [c.key, i]));
}

/** Decorate a fallback snapshot bundle / list with the current mode + notice. */
function asSnapshot(bundle, notice = SNAPSHOT_NOTICE) {
  if (!bundle) return null;
  const meta = { ...bundle.meta, mode: 'snapshot', has_live_api: hasApiKey(), notice };
  return { ...bundle, meta };
}

/** GET /api/meta */
export async function getMeta() {
  const snap = fb.getFallbackMeta();
  if (!hasApiKey()) {
    if (snap) return { ...snap, mode: 'snapshot', has_live_api: false, notice: snap.notice || SNAPSHOT_NOTICE };
    return null;
  }
  try {
    const [runs, models] = await Promise.all([
      cached('gk:runs', TTL.meta, async (etag) => apiGet('/runs', { params: { weeks: 2 }, etag })),
      cached('gk:models', TTL.models, async (etag) => apiGet('/models', { params: { scope: 'national' }, etag })),
    ]);
    const runsList = Array.isArray(runs.value?.runs) ? runs.value.runs : [];
    const national = runsList
      .filter((r) => (r.scope || 'national') === 'national' && (!r.language || r.language === 'ko'))
      .sort((a, b) => String(b.week_start).localeCompare(String(a.week_start)));
    const latest = national.find((r) => r.status === 'completed') || national[0] || null;
    const weekStart = latest?.week_start || snap?.week_start || null;
    if (!weekStart) throw new GenrankError('No completed GenRank.com run reported.', { code: 'NO_RUN', httpStatus: 503 });

    return {
      mode: 'live',
      has_live_api: true,
      language: 'ko',
      week_start: weekStart,
      week_label: weekLabelFromStart(weekStart),
      edition: editionLabel(weekStart),
      previous_week: previousWeekStart(weekStart),
      methodology_version: snap?.methodology_version || null,
      generated_at: runs.value?.meta?.generated_at || new Date().toISOString(),
      source: '출처: GenRank.com',
      source_url: 'https://www.genrank.com/ko-kr',
      surfaces: normalizeSurfaces(models.value?.models),
      run: latest ? { status: latest.status, week_start: latest.week_start, questions_total: latest.questions_total ?? null, questions_completed: latest.questions_completed ?? null, completed_at: latest.completed_at ?? null } : null,
      notice: null,
    };
  } catch (err) {
    if (snap) {
      return { ...snap, mode: 'snapshot', has_live_api: true, notice: `GenRank.com API에 일시적으로 연결하지 못해(${err.code || 'ERROR'}) ${snap.week_label}주 저장 스냅샷을 표시해요.` };
    }
    throw err;
  }
}

/** GET /api/categories */
export async function getCategories() {
  const snap = fb.getFallbackCategories();
  if (!hasApiKey()) {
    if (!snap) throw new GenrankError('API key is not configured and no fallback snapshot exists.', { code: 'NO_DATA', httpStatus: 503 });
    return { ...asSnapshot(snap), categories: snap.categories || [] };
  }
  try {
    const res = await cached('gk:categories', TTL.categories, async (etag) => apiGet('/categories', { params: { limit: 1000 }, etag }));
    const raw = Array.isArray(res.value?.categories) ? res.value.categories : [];
    const order = curatedOrder();
    const rows = raw
      .filter((c) => c && c.key && (c.geo_mode || 'country') === 'country' && (c.brands ?? 0) >= 4 && (c.questions ?? 0) >= 2)
      .map(normalizeCategoryRow);
    rows.sort((a, b) => {
      const oa = order.has(a.key) ? order.get(a.key) : 999;
      const ob = order.has(b.key) ? order.get(b.key) : 999;
      if (oa !== ob) return oa - ob;
      return (b.brands || 0) - (a.brands || 0);
    });
    const capped = rows.slice(0, 240);
    const snapMeta = snap?.meta || fb.getFallbackMeta() || {};
    const weekStart = snapMeta.week_start && res.value?.meta?.week_start ? res.value.meta.week_start : snapMeta.week_start || null;
    return {
      meta: {
        ...snapMeta,
        mode: 'live',
        has_live_api: true,
        generated_at: res.value?.meta?.generated_at || new Date().toISOString(),
        week_start: weekStart,
        week_label: weekStart ? weekLabelFromStart(weekStart) : snapMeta.week_label || null,
        notice: res.state === 'stale' ? 'GenRank.com API가 응답하지 않아 직전 캐시로 표시해요.' : null,
      },
      categories: capped,
    };
  } catch (err) {
    if (snap) return { ...asSnapshot(snap, `GenRank.com API에 일시적으로 연결하지 못해(${err.code || 'ERROR'}) 저장된 카테고리 목록을 표시해요.`), categories: snap.categories || [] };
    throw err;
  }
}

/** GET /api/category/{key} — the full BlindBundle for one category. */
export async function getCategory(key) {
  if (!fb.isSafeCategoryKey(key)) throw new GenrankError('Invalid category key.', { code: 'INVALID_KEY', httpStatus: 400 });
  const snap = fb.getFallbackCategory(key);
  const ttl = cacheTtlMs();

  if (!hasApiKey()) {
    if (snap) return asSnapshot(snap);
    throw new GenrankError(`API 키가 없어 저장된 스냅샷에 없는 카테고리(${key})는 불러올 수 없어요.`, { code: 'SNAPSHOT_MISS', httpStatus: 404 });
  }

  try {
    const k = encodeURIComponent(key);
    const [detail, rankings, matrix, history, citations] = await Promise.all([
      cached(`gk:cat:${key}:detail`, ttl, async (etag) => apiGet(`/categories/${k}`, { etag })),
      cached(`gk:cat:${key}:rankings`, ttl, async (etag) => apiGet(`/categories/${k}/rankings`, { params: { limit: 10 }, etag })),
      cached(`gk:cat:${key}:matrix`, ttl, async (etag) => apiGet(`/categories/${k}/matrix`, { params: { limit: 10 }, etag })),
      cached(`gk:cat:${key}:history`, ttl, async (etag) => apiGet(`/categories/${k}/history`, { params: { weeks: 8, top: 5 }, etag })),
      cached(`gk:cat:${key}:citations`, ttl, async (etag) => apiGet(`/categories/${k}/citations`, { params: { limit: 10, urls: 0 }, etag })),
    ]);
    const states = [detail.state, rankings.state, matrix.state, history.state, citations.state];
    const stale = states.includes('stale');
    const bundle = buildBundle({
      detail: detail.value,
      rankings: rankings.value,
      matrix: matrix.value,
      history: history.value,
      citations: citations.value,
      models: null,
      mode: 'live',
    });
    bundle.meta.has_live_api = true;
    bundle.meta.cache_state = states.includes('miss') ? 'miss' : states.includes('revalidated') ? 'revalidated' : stale ? 'stale' : 'hit';
    bundle.meta.notice = stale ? 'GenRank.com API가 일시적으로 응답하지 않아 직전 캐시 데이터를 표시해요.' : null;
    return bundle;
  } catch (err) {
    if (snap) {
      const out = asSnapshot(snap, `GenRank.com API를 불러오지 못해(${err.code || 'ERROR'}) ${snap.meta?.week_label || ''}주 저장 스냅샷으로 표시해요.`);
      out.meta.has_live_api = true;
      out.meta.error_code = err.code || 'UPSTREAM_ERROR';
      return out;
    }
    throw err;
  }
}

/** GET /api/health */
export function getHealth() {
  const snap = fb.getFallbackMeta();
  return {
    ok: true,
    service: 'genrank-ai-blind-duel',
    hasApiKey: hasApiKey(),
    snapshotWeek: snap?.week_label || null,
    fallbackCategories: fb.listFallbackKeys().length,
    cache: cacheStats(),
    upstreamRate: getLastRateInfo(),
    panel: KO_SURFACES.map((s) => s.id),
  };
}
