#!/usr/bin/env node
// Optional local screenshot QC (requires Playwright + Chromium, NOT a runtime dependency):
//   npm i -D playwright && npx playwright install chromium
//   npm run build && npm start &   (serves http://localhost:8787)
//   npm run screenshots
//
// Captures: screenshots/desktop_home.png, screenshots/mobile_quiz.png, screenshots/compare_view.png
// plus extra QC shots (full pages, report, result card).

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../screenshots');
const BASE = process.env.BASE_URL || 'http://localhost:8787/';
fs.mkdirSync(outDir, { recursive: true });

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--font-render-hinting=none'] });

async function open(page, url, selector) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector(selector, { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

// desktop
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await desktop.newPage();
await open(page, `${BASE}?tab=quiz`, '.hero');
await page.screenshot({ path: path.join(outDir, 'desktop_home.png') });
await page.screenshot({ path: path.join(outDir, 'desktop_home_full.png'), fullPage: true });

await open(page, `${BASE}?tab=compare&c=services-restaurant-brands`, '.heatmap');
await page.screenshot({ path: path.join(outDir, 'compare_full.png'), fullPage: true });
await page.locator('.grid-2').first().screenshot({ path: path.join(outDir, 'compare_view.png') });
await page.screenshot({ path: path.join(outDir, 'compare_top.png') });

await open(page, `${BASE}?tab=report&c=services-restaurant-brands`, '.report-hero');
await page.screenshot({ path: path.join(outDir, 'report_full.png'), fullPage: true });
await page.screenshot({ path: path.join(outDir, 'report_top.png') });

// mobile
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const m = await mobile.newPage();
await open(m, `${BASE}?tab=quiz`, '.hero');
await m.screenshot({ path: path.join(outDir, 'mobile_home.png') });
await m.screenshot({ path: path.join(outDir, 'mobile_home_full.png'), fullPage: true });

await m.locator('.cat-card', { hasText: '외식 프랜차이즈' }).click();
await m.waitForSelector('.option', { timeout: 15000 });
await m.waitForTimeout(500);
await m.screenshot({ path: path.join(outDir, 'mobile_question.png') });
await m.locator('.option', { hasText: '맘스터치' }).click();
await m.waitForSelector('.reveal');
await m.waitForTimeout(600);
await m.screenshot({ path: path.join(outDir, 'mobile_quiz.png') });
await m.screenshot({ path: path.join(outDir, 'mobile_quiz_full.png'), fullPage: true });

await browser.close();
console.log('screenshots written to', outDir);
