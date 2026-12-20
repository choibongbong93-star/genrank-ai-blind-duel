// Normalizers: GenRank API v2 JSON → the compact "BlindBundle" shape this app renders.
// The same shape is used by the live proxy and by the weekly fallback snapshot, so the UI
// never needs to know where the numbers came from (the `meta.mode` field tells it).

import { KO_SURFACES, SOURCE_TYPES, emojiFor, parentLabelFor, surfaceColorFor, surfaceIdFor, surfaceNameFor } from './constants.js';
import { editionLabel, previousWeekStart, weekLabelFromStart } from './weeks.js';
import { deriveAnalysis } from './analysis.js';

/** Build the panel list for a response when /models is not available. */
export function defaultSurfaces() {
  return KO_SURFACES.map((s) => ({ ...s }));
}

export function normalizeSurfaces(models) {
  if (!Array.isArray(models) || !models.length) return defaultSurfaces();
  const used = new Set();
  const out = [];
  for (const m of models) {
    let id = surfaceIdFor(m.model_id, m.name);
    if (used.has(id)) id = `${id}-${out.length + 1}`;
    used.add(id);
    out.push({
      id,
      name: surfaceNameFor(id, m.name),
      model: m.name || m.model_id || id,
      weight: typeof m.weight === 'number' ? m.weight : null,
      color: surfaceColorFor(id),
    });
  }
  return out;
}

export function normalizeRankings(rk, limit = 10) {
  const list = Array.isArray(rk?.rankings) ? rk.rankings : [];
  return list.slice(0, limit).map((r) => ({
    rank: r.rank,
    id: r.id ?? null,
    slug: r.slug ?? null,
    name: r.name,
    score: typeof r.score === 'number' ? r.score : null,
    previous_rank: r.previous_rank ?? null,
    change: r.previous_rank == null ? null : r.previous_rank - r.rank,
  }));
}

export function normalizeHistory(hs, weeks = 8) {
  const allWeeks = Array.isArray(hs?.weeks) ? hs.weeks.map((w) => (typeof w === 'string' ? w : w.week_start)).filter(Boolean) : [];
  const kept = allWeeks.slice(-weeks);
  const entities = (hs?.entities || []).map((e) => ({
    id: e.id ?? null,
    slug: e.slug ?? null,
    name: e.name,
    current_rank: e.current_rank ?? null,
    points: (e.points || [])
      .filter((p) => kept.includes(p.week_start))
      .map((p) => ({ week_start: p.week_start, rank: p.rank ?? null })),
  }));
  return { weeks: kept, entities };
}

export function normalizeMatrix(mx, surfacesFallback = null) {
  const rawSurfaces = Array.isArray(mx?.surfaces) && mx.surfaces.length ? mx.surfaces : [];
  const surfaces = rawSurfaces.length
    ? rawSurfaces.map((s) => {
        const id = surfaceIdFor(s.model_id, s.name);
        return {
          id,
          name: surfaceNameFor(id, s.name),
          model: s.name && s.name !== surfaceNameFor(id, s.name) ? s.name : KO_SURFACES.find((k) => k.id === id)?.model || s.name || id,
          weight: typeof s.weight === 'number' ? s.weight : KO_SURFACES.find((k) => k.id === id)?.weight ?? null,
          color: surfaceColorFor(id),
          model_id: s.model_id,
        };
      })
    : (surfacesFallback || defaultSurfaces()).map((s) => ({ ...s, model_id: s.model_id || s.id }));

  const byModelId = new Map(surfaces.map((s) => [s.model_id, s.id]));
  const rows = (mx?.rows || []).map((r) => ({
    id: r.id ?? null,
    slug: r.slug ?? null,
    rank: r.rank,
    name: r.name,
    cells: (r.cells || []).map((c) => ({
      surface_id: byModelId.get(c.model_id) || surfaceIdFor(c.model_id),
      mentions: c.mentions ?? 0,
      trials: c.trials ?? 0,
    })),
  }));
  const trials = rows[0]?.cells?.[0]?.trials ?? mx?.total?.trials ?? null;
  const cleanSurfaces = surfaces.map(({ model_id: _modelId, ...rest }) => rest);
  return {
    surfaces: cleanSurfaces,
    trials,
    window: mx?.window ? { from_week: mx.window.from_week ?? null, to_week: mx.window.to_week ?? null } : null,
    rows,
  };
}

export function normalizeCitations(ct) {
  if (!ct) return null;
  const domains = (ct.domains || []).map((d, i) => ({
    rank: i + 1,
    domain: d.domain,
    type: d.type || 'other',
    type_label: SOURCE_TYPES[d.type] || d.type || '그 외',
    responses: d.responses ?? 0,
    move: '',
  }));

  let types = (ct.types || []).map((t) => {
    const count = Array.isArray(t.by_model) ? t.by_model.reduce((a, m) => a + (m.responses || 0), 0) : t.responses ?? t.count ?? 0;
    return { type: t.type, label: SOURCE_TYPES[t.type] || t.type, count };
  });

  let partial = false;
  if (!types.length && domains.length) {
    // Fallback when a week has no type roll-up: aggregate the top domains only (partial).
    partial = true;
    const acc = new Map();
    for (const d of domains) acc.set(d.type, (acc.get(d.type) || 0) + d.responses);
    types = [...acc.entries()].map(([type, count]) => ({ type, label: SOURCE_TYPES[type] || type, count }));
  }
  const total = types.reduce((a, t) => a + t.count, 0);
  return {
    week_start: ct.week_start ?? null,
    types_partial: partial,
    domains,
    types: types
      .map((t) => ({ ...t, share: total > 0 ? t.count / total : 0 }))
      .sort((a, b) => b.count - a.count),
  };
}

/**
 * Assemble the bundle the frontend consumes from live API responses.
 * @param {object} input
 * @param {object} input.detail        /categories/{key}
 * @param {object} input.rankings      /categories/{key}/rankings?limit=10
 * @param {object} input.matrix        /categories/{key}/matrix?limit=10
 * @param {object} input.history       /categories/{key}/history?weeks=8&top=5
 * @param {object} input.citations     /categories/{key}/citations?limit=10&urls=0
 * @param {object} [input.models]      /models
 * @param {string} input.mode          'live' | 'cache'
 */
export function buildBundle({ detail, rankings, matrix, history, citations, models = null, mode = 'live', generatedAt = null }) {
  const key = detail?.category?.key || detail?.key || '';
  const weekStart = rankings?.meta?.week_start || matrix?.meta?.week_start || rankings?.week_start || null;
  const previousWeek = rankings?.previous_week || rankings?.meta?.previous_week || (weekStart ? previousWeekStart(weekStart) : null);
  const methodology = rankings?.meta?.methodology_version || rankings?.methodology_version || detail?.category?.methodology_version || null;

  const surfaces = normalizeSurfaces(models).map((s) => {
    const fromMatrix = matrix?.surfaces?.find((x) => surfaceIdFor(x.model_id, x.name) === s.id);
    return fromMatrix ? { ...s, weight: typeof fromMatrix.weight === 'number' ? fromMatrix.weight : s.weight } : s;
  });

  const bundle = {
    meta: {
      mode,
      language: 'ko',
      week_start: weekStart,
      week_label: weekStart ? weekLabelFromStart(weekStart) : null,
      edition: weekStart ? editionLabel(weekStart) : null,
      previous_week: previousWeek,
      methodology_version: methodology,
      generated_at: generatedAt || rankings?.meta?.generated_at || new Date().toISOString(),
      source: '출처: GenRank.com',
      source_url: 'https://www.genrank.com/ko-kr',
      surfaces,
      notice: null,
    },
    category: {
      key,
      name: detail?.category?.name || detail?.category?.name_ko || detail?.name || key,
      emoji: emojiFor(key),
      parent: parentLabelFor(key),
      questions: detail?.category?.questions ?? detail?.questions ?? null,
      brands: detail?.category?.brands ?? detail?.brands ?? null,
      weeks_measured: detail?.weeks_measured ?? null,
      latest_week: detail?.latest_week ?? weekStart,
      source_url: `https://www.genrank.com/ko-kr/c/${key}`,
    },
    rankings: normalizeRankings(rankings, 10),
    history: normalizeHistory(history, 8),
    matrix: normalizeMatrix(matrix, surfaces),
    citations: normalizeCitations(citations),
  };
  bundle.analysis = deriveAnalysis({ rankings: bundle.rankings, matrix: bundle.matrix, citations: bundle.citations });
  return bundle;
}

/** Compact category row for /api/categories (no leaders: the quiz must not spoil the answer). */
export function normalizeCategoryRow(c) {
  return {
    key: c.key,
    name: c.name_ko || c.name || c.key,
    emoji: emojiFor(c.key),
    parent: parentLabelFor(c.key),
    questions: c.questions ?? null,
    brands: c.brands ?? null,
    source_url: `https://www.genrank.com/ko-kr/c/${c.key}`,
  };
}
