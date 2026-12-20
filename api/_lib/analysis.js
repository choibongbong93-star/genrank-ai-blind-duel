// Derived analysis for one category edition.
// Pure functions only — used by the live API proxy (api/_lib/service.js) and by the
// weekly snapshot refresher (scripts/refresh-snapshot.mjs) so both paths give identical numbers.
//
// Definitions (also printed in the report screen and README):
// - mention rate of an entity on a surface = mentions / trials (share of that AI's answers naming the brand)
// - 합의도(consensus) of an entity = 1 − coefficient of variation (σ/μ) of its mention rates across the 6 surfaces, clamped to [0,1]
// - AI 합의도 지수 = mean consensus of the current top 5 brands × 100
// - AI 편향도 = 100 − 합의도 지수
// - 1위 일치(agreement) = number of surfaces whose top-mentioned brand among the top 8 equals the overall #1
// - 서비스 간 순위 일치도 = Spearman rank correlation of mention counts over the top 8 brands, per pair of surfaces

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function pstdev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length);
}

function averageRanksDesc(values) {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
  const ranks = new Array(values.length);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1].v === order[i].v) j += 1;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) ranks[order[k].i] = r;
    i = j + 1;
  }
  return ranks;
}

function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  const ma = mean(a.slice(0, n));
  const mb = mean(b.slice(0, n));
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i += 1) {
    const x = a[i] - ma;
    const y = b[i] - mb;
    num += x * y;
    da += x * x;
    db += y * y;
  }
  if (da === 0 || db === 0) return null;
  return clamp(num / Math.sqrt(da * db), -1, 1);
}

export function spearman(valuesA, valuesB) {
  return pearson(averageRanksDesc(valuesA), averageRanksDesc(valuesB));
}

// Korean particle helper: josa('맘스터치', '을', '를') → '를'
export function josa(word, withBatchim, withoutBatchim) {
  const text = String(word || '').trim();
  const last = text.slice(-1);
  if (!last) return withoutBatchim;
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 ? withBatchim : withoutBatchim;
  return withoutBatchim;
}

function gradeFor(consensusIndex) {
  if (consensusIndex == null) return { code: 'unknown', label: '측정 불가', emoji: '❔', desc: '이 카테고리는 AI 서비스별 언급 데이터가 아직 없어요.' };
  if (consensusIndex >= 82) return { code: 'strong', label: '한마음', emoji: '🤝', desc: '6개 AI가 거의 같은 브랜드를 불렀어요.' };
  if (consensusIndex >= 62) return { code: 'mixed', label: '살짝 갈림', emoji: '🤔', desc: 'AI마다 취향이 조금씩 달라요.' };
  return { code: 'split', label: '크게 갈림', emoji: '⚡', desc: 'AI 6곳이 서로 다른 브랜드를 밀었어요.' };
}

/**
 * @param {object} input
 * @param {Array<{rank:number,name:string,score:number,previous_rank:number|null}>} input.rankings
 * @param {object|null} input.matrix  { surfaces:[{id,name,model,weight}], trials, window:{from_week,to_week}, rows:[{rank,name,cells:[{surface_id,mentions,trials}]}] }
 * @param {object|null} input.citations { week_start, domains:[{domain,type,type_label,responses,move}], types:[{type,label,count,share}] }
 */
export function deriveAnalysis({ rankings = [], matrix = null, citations = null } = {}) {
  const surfaces = matrix?.surfaces || [];
  const rows = (matrix?.rows || []).filter((r) => r && r.name);
  const topRows = rows.slice(0, 8);
  const top5 = rows.slice(0, 5);
  const trials = matrix?.trials || rows[0]?.cells?.[0]?.trials || 0;

  const cellOf = (row, surfaceId) => (row.cells || []).find((c) => c.surface_id === surfaceId);
  const rateOf = (row, surfaceId) => {
    const c = cellOf(row, surfaceId);
    const t = c?.trials || trials;
    return t > 0 ? (c?.mentions || 0) / t : 0;
  };
  const mentionsOf = (row, surfaceId) => cellOf(row, surfaceId)?.mentions || 0;

  const overallTop1 = rankings[0]?.name || rows[0]?.name || null;

  // --- per-surface profile & top pick -------------------------------------
  const surfaceProfiles = surfaces.map((s) => {
    let best = null;
    for (const row of topRows) {
      const mentions = mentionsOf(row, s.id);
      const rate = rateOf(row, s.id);
      if (!best || rate > best.rate || (rate === best.rate && row.rank < best.rank)) {
        best = { name: row.name, rank: row.rank, rate, mentions };
      }
    }
    const avgRate = mean(top5.map((r) => rateOf(r, s.id)));
    const coverage = topRows.filter((r) => mentionsOf(r, s.id) > 0).length;
    return {
      surface_id: s.id,
      name: s.name,
      model: s.model || s.name,
      weight: s.weight ?? null,
      avg_rate: avgRate,
      coverage,
      top_pick: best ? best.name : null,
      top_pick_rank: best ? best.rank : null,
      top_pick_rate: best ? best.rate : null,
      top_pick_mentions: best ? best.mentions : null,
      agrees_with_majority: best ? best.name === overallTop1 : false,
    };
  });

  const meanOfSurfaceAvg = mean(surfaceProfiles.map((p) => p.avg_rate));
  for (const p of surfaceProfiles) {
    const ratio = meanOfSurfaceAvg > 0 ? p.avg_rate / meanOfSurfaceAvg : 1;
    p.lean = ratio >= 1.12 ? 'wide' : ratio <= 0.8 ? 'narrow' : 'mid';
    p.lean_label = p.lean === 'wide' ? '넓게 언급' : p.lean === 'narrow' ? '아껴 언급' : '고르게 언급';
  }

  const agreeCount = surfaceProfiles.filter((p) => p.agrees_with_majority).length;
  const picks = surfaceProfiles.map((p) => ({
    surface_id: p.surface_id,
    name: p.name,
    entity: p.top_pick,
    entity_rank: p.top_pick_rank,
    matches_overall: p.agrees_with_majority,
  }));

  // --- per-entity consensus ------------------------------------------------
  const entityConsensus = top5.map((row) => {
    const rates = surfaces.map((s) => ({ surface_id: s.id, rate: rateOf(row, s.id), mentions: mentionsOf(row, s.id), trials: cellOf(row, s.id)?.trials || trials }));
    const vals = rates.map((r) => r.rate);
    const m = mean(vals);
    const sd = pstdev(vals);
    const cv = m > 0 ? sd / m : 1;
    const consensus = m > 0 ? clamp(1 - cv, 0, 1) : 0;
    return {
      name: row.name,
      rank: row.rank,
      score: rankings.find((r) => r.name === row.name)?.score ?? null,
      consensus,
      consensus_pct: Math.round(consensus * 100),
      mean_rate: m,
      min_rate: Math.min(...vals),
      max_rate: Math.max(...vals),
      spread: Math.max(...vals) - Math.min(...vals),
      rates,
    };
  });

  const consensusIndex = entityConsensus.length ? Math.round(mean(entityConsensus.map((e) => e.consensus)) * 100) : null;
  const divergenceIndex = consensusIndex == null ? null : 100 - consensusIndex;

  let mostDivisive = null;
  let mostConsistent = null;
  for (const e of entityConsensus) {
    if (!mostDivisive || e.consensus < mostDivisive.consensus) mostDivisive = e;
    if (!mostConsistent || e.consensus > mostConsistent.consensus) mostConsistent = e;
  }

  // --- pairwise agreement (Spearman on mention counts over top 8) ----------
  const pairwise = surfaces.map((a) => surfaces.map((b) => (a.id === b.id ? 1 : spearman(topRows.map((r) => mentionsOf(r, a.id)), topRows.map((r) => mentionsOf(r, b.id))))));

  // --- week-over-week movers ------------------------------------------------
  const moversInput = rankings.slice(0, 10).map((r) => ({
    name: r.name,
    rank: r.rank,
    previous_rank: r.previous_rank ?? null,
    delta: r.previous_rank == null ? null : r.previous_rank - r.rank,
  }));
  const risers = moversInput.filter((m) => m.delta != null && m.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3);
  const fallers = moversInput.filter((m) => m.delta != null && m.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 3);
  const newcomers = moversInput.filter((m) => m.previous_rank == null).slice(0, 3);

  // --- source (citation) bias -------------------------------------------------
  let sourceBias = null;
  if (citations && (citations.types?.length || citations.domains?.length)) {
    const types = (citations.types || []).map((t) => ({ type: t.type, label: t.label, count: t.count }));
    const total = types.reduce((a, t) => a + t.count, 0);
    const typesWithShare = types
      .map((t) => ({ ...t, share: total > 0 ? t.count / total : 0 }))
      .sort((a, b) => b.count - a.count);
    const topType = typesWithShare[0] || null;
    const topNamedType = typesWithShare.find((t) => t.type !== 'other') || topType;
    const topDomain = citations.domains?.[0] || null;
    sourceBias = {
      week_start: citations.week_start || null,
      total_typed_responses: total,
      types: typesWithShare,
      top_type: topType,
      top_named_type: topNamedType,
      top_domain: topDomain,
    };
  }

  const grade = gradeFor(consensusIndex);

  // --- deterministic Korean headlines -----------------------------------------
  const headlines = [];
  if (overallTop1 && surfaces.length) {
    headlines.push(agreeCount === surfaceProfiles.length ? `AI 6곳 모두 '${overallTop1}'${josa(overallTop1, '을', '를')} 1위로 꼽았어요.` : `AI 6곳 중 ${agreeCount}곳이 '${overallTop1}'${josa(overallTop1, '을', '를')} 1위로 꼽았어요.`);
  }
  if (mostDivisive && mostConsistent && mostDivisive.name !== mostConsistent.name) {
    headlines.push(`가장 의견이 갈린 브랜드는 '${mostDivisive.name}'(합의도 ${mostDivisive.consensus_pct}%), 가장 고르게 불린 브랜드는 '${mostConsistent.name}'(${mostConsistent.consensus_pct}%)예요.`);
  }
  if (risers.length || fallers.length) {
    const parts = [];
    if (risers.length) parts.push(`가장 많이 오른 브랜드는 ${risers[0].previous_rank}위→${risers[0].rank}위 '${risers[0].name}'`);
    if (fallers.length) parts.push(`가장 많이 내린 브랜드는 ${fallers[0].previous_rank}위→${fallers[0].rank}위 '${fallers[0].name}'`);
    headlines.push(`지난주 대비 ${parts.join(', ')}${josa(fallers.length ? fallers[0].name : risers[0].name, '이에요', '예요')}.`);
  } else if (moversInput.length) {
    headlines.push('지난주와 상위 10개 브랜드 순위 변동은 없었어요.');
  }
  if (sourceBias?.top_named_type) {
    const d = sourceBias.top_domain;
    const t = sourceBias.top_named_type;
    headlines.push(`${d ? `가장 많이 인용된 사이트는 ${d.domain}이고, ` : ''}출처 유형 중 가장 많은 건 '${t.label}'(${Math.round(t.share * 100)}%)${josa(t.label, '이에요', '예요')}.`);
  }
  const dissenting = picks.filter((p) => !p.matches_overall && p.entity);
  if (dissenting.length) {
    const d = dissenting[0];
    headlines.push(`'${d.name}'${josa(d.name, '은', '는')} '${d.entity}'${josa(d.entity, '을', '를')} 1위로 지목해 전체 1위 '${overallTop1}'${josa(overallTop1, '과', '와')} 갈렸어요.`);
  }

  return {
    consensus_index: consensusIndex,
    divergence_index: divergenceIndex,
    grade,
    top_pick_agreement: { agree: agreeCount, total: surfaceProfiles.length, picks },
    entity_consensus: entityConsensus,
    most_divisive: mostDivisive,
    most_consistent: mostConsistent,
    surface_profiles: surfaceProfiles,
    pairwise_agreement: { surface_ids: surfaces.map((s) => s.id), values: pairwise },
    movers: { risers, fallers, newcomers },
    source_bias: sourceBias,
    headlines,
  };
}

// Helper for the quiz screen: what share of surfaces put the #1 brand first.
export function topPickAgreement(analysis) {
  return analysis?.top_pick_agreement || { agree: 0, total: 0, picks: [] };
}
