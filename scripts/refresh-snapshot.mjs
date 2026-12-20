#!/usr/bin/env node
// Weekly snapshot refresher — runs SERVER-SIDE with GENRANK_API_KEY (GitHub Actions secret or local env).
// Pulls the latest completed GenRank.com API v2 edition for every tracked category and rewrites
// public/data/fallback/*.json in the exact BlindBundle shape the app already renders.
//
// Usage:  GENRANK_API_KEY=grk_… node scripts/refresh-snapshot.mjs
// Quota:  ~5 calls per category + 2 meta calls. 11 categories ≈ 57 calls / week
//         (hackathon dev-track key: 30/min, 1,000/day, 10,000/month → ~228 calls/month).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'public/data/fallback');
const catDir = path.join(outDir, 'categories');

const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const { CATEGORY_CATALOG, emojiFor, parentLabelFor } = await imp('api/_lib/constants.js');
const service = await imp('api/_lib/service.js');

const key = (process.env.GENRANK_API_KEY || '').trim();
if (!key) {
  console.log('[refresh-snapshot] GENRANK_API_KEY 가 설정되지 않아 건너뜁니다. 기존 스냅샷을 유지합니다.');
  process.exit(0);
}

const stamp = new Date().toISOString();
const SNAPSHOT_NOTICE =
  '정적 호스팅(GitHub Pages)용 주간 스냅샷 — GenRank.com API v2로 매주 자동 갱신돼요. Vercel처럼 서버가 있는 배포에서는 실시간 API 응답을 그대로 보여줍니다.';

fs.mkdirSync(catDir, { recursive: true });

const meta = await service.getMeta();
if (meta.mode !== 'live') {
  console.error('[refresh-snapshot] 실시간 메타데이터를 가져오지 못했습니다:', meta.notice || meta.mode);
  process.exit(1);
}
console.log(`[refresh-snapshot] 최신 호: ${meta.week_label}주 (${meta.week_start} 시작, ${meta.edition} 에디션, 방법론 ${meta.methodology_version || '?'})`);

const fallbackOrder = CATEGORY_CATALOG.map((c) => c.key);
const existing = new Set(fs.existsSync(catDir) ? fs.readdirSync(catDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')) : []);
const keys = [...new Set([...fallbackOrder, ...existing])];

const rows = [];
let refreshed = 0;
for (const categoryKey of keys) {
  try {
    const bundle = await service.getCategory(categoryKey);
    if (bundle.meta.mode !== 'live') throw new Error(bundle.meta.error_code || 'fallback returned');
    const snap = {
      ...bundle,
      meta: {
        ...bundle.meta,
        mode: 'snapshot',
        has_live_api: false,
        generated_at: stamp,
        notice: SNAPSHOT_NOTICE,
      },
    };
    delete snap.meta.cache_state;
    delete snap.meta.error_code;
    fs.writeFileSync(path.join(catDir, `${categoryKey}.json`), JSON.stringify(snap, null, 2) + '\n');
    rows.push({
      key: categoryKey,
      name: snap.category.name,
      emoji: snap.category.emoji || emojiFor(categoryKey),
      parent: snap.category.parent || parentLabelFor(categoryKey),
      questions: snap.category.questions,
      brands: snap.category.brands,
      source_url: snap.category.source_url,
    });
    refreshed += 1;
    console.log(
      `  ✓ ${categoryKey.padEnd(34)} #1 ${String(snap.rankings[0]?.name || '–').padEnd(14)} 합의도 ${snap.analysis.consensus_index ?? '–'} · 일치 ${snap.analysis.top_pick_agreement.agree}/${snap.analysis.top_pick_agreement.total}`,
    );
  } catch (err) {
    console.warn(`  ✗ ${categoryKey}: ${err.code || err.message} — 기존 스냅샷을 유지합니다.`);
    if (existing.has(categoryKey)) {
      try {
        const prev = JSON.parse(fs.readFileSync(path.join(catDir, `${categoryKey}.json`), 'utf8'));
        rows.push({
          key: categoryKey,
          name: prev.category.name,
          emoji: prev.category.emoji || emojiFor(categoryKey),
          parent: prev.category.parent || parentLabelFor(categoryKey),
          questions: prev.category.questions,
          brands: prev.category.brands,
          source_url: prev.category.source_url,
        });
      } catch {
        /* ignore unreadable old file */
      }
    }
  }
}

if (!refreshed) {
  console.error('[refresh-snapshot] 한 개 카테고리도 갱신하지 못했습니다. 파일을 바꾸지 않습니다.');
  process.exit(1);
}

// keep curated order first
const order = new Map(fallbackOrder.map((k, i) => [k, i]));
rows.sort((a, b) => (order.get(a.key) ?? 999) - (order.get(b.key) ?? 999));

const metaOut = {
  ...meta,
  mode: 'snapshot',
  has_live_api: false,
  generated_at: stamp,
  notice: SNAPSHOT_NOTICE,
  stats: {
    categories_covered: rows.length,
    refreshed_at: stamp,
    coverage_note:
      'GenRank.com 한국어 지수 공개 페이지에서 확인한 대표 카테고리 스냅샷입니다. API 키를 설정하면 전체 순위 카테고리를 실시간으로 조회합니다.',
  },
};
delete metaOut.run;

fs.writeFileSync(path.join(outDir, 'categories.json'), JSON.stringify({ meta: metaOut, categories: rows }, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify(metaOut, null, 2) + '\n');
console.log(`[refresh-snapshot] ${refreshed}/${keys.length}개 카테고리 갱신 완료 · ${path.relative(root, outDir)}`);
