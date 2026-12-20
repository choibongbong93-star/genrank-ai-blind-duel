// Fallback snapshot loader.
// `public/data/fallback/` holds the last accepted weekly GenRank.com numbers in the same
// BlindBundle shape as the live API proxy. It is what a clone without GENRANK_API_KEY serves,
// and what the live proxy falls back to when the upstream API errors.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let dirCache;

function fallbackDir() {
  if (dirCache !== undefined) return dirCache;
  const candidates = [
    process.env?.GENRANK_FALLBACK_DIR,
    path.resolve(process.cwd(), 'public/data/fallback'),
    path.resolve(process.cwd(), 'data/fallback'),
    path.resolve(here, '../../public/data/fallback'),
    path.resolve(here, '../../data/fallback'),
  ].filter(Boolean);
  dirCache = candidates.find((dir) => fs.existsSync(path.join(dir, 'meta.json'))) || null;
  return dirCache;
}

const jsonCache = new Map();

function readJson(rel) {
  const dir = fallbackDir();
  if (!dir) return null;
  const file = path.join(dir, rel);
  if (!file.startsWith(dir) || !fs.existsSync(file)) return null;
  if (jsonCache.has(file)) return jsonCache.get(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  jsonCache.set(file, data);
  return data;
}

export function isSafeCategoryKey(key) {
  return typeof key === 'string' && /^[a-z0-9][a-z0-9-]{1,80}$/.test(key);
}

export function getFallbackMeta() {
  return readJson('meta.json');
}

export function getFallbackCategories() {
  return readJson('categories.json');
}

export function getFallbackCategory(key) {
  if (!isSafeCategoryKey(key)) return null;
  return readJson(path.join('categories', `${key}.json`));
}

export function listFallbackKeys() {
  const dir = fallbackDir();
  if (!dir) return [];
  const sub = path.join(dir, 'categories');
  if (!fs.existsSync(sub)) return [];
  return fs.readdirSync(sub).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();
}
