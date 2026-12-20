// Shared constants for the server-side GenRank integration and the fallback snapshot builder.

export const LANGUAGE = 'ko';
export const UPSTREAM_BASE = 'https://www.genrank.com/api/v2';
export const SITE_URL = 'https://www.genrank.com/ko-kr';
export const SOURCE_LINE = '출처: GenRank.com';
export const CONTEST_URL = 'https://www.genrank.com/ko-kr/contest';

// Quota notes (GenRank API v2 docs, 2026-12):
// - key issued on the site: 10 req/min, 100 req/day, 1,000 req/month
// - key tied to a contest development-track account: 30 req/min, 1,000 req/day, 10,000 req/month (until 2027-01-19)
// Every response from this proxy is cached (memory + CDN) so upstream calls stay far below those limits.

// Korean index panel, methodology v7.2 (week 2026-52, edition 2026-12-20).
// Order matches the API's matrix column order ("by weight as in /models").
export const KO_SURFACES = [
  { id: 'chatgpt', name: 'ChatGPT', model: 'GPT-6 Luna', weight: 0.25, color: '#34D399' },
  { id: 'naver-briefing', name: '네이버 AI 브리핑', model: 'Naver AI Briefing', weight: 0.23, color: '#A3E635' },
  { id: 'claude', name: 'Claude', model: 'Claude Haiku 5.5', weight: 0.19, color: '#F08A5D' },
  { id: 'gemini', name: 'Gemini', model: 'Gemini 3.5 Flash-Lite', weight: 0.16, color: '#60A5FA' },
  { id: 'google-aio', name: '구글 AI 개요', model: 'Google AI Overviews', weight: 0.09, color: '#FBBF24' },
  { id: 'naver-tab', name: '네이버 AI탭', model: 'Naver AI Tab', weight: 0.08, color: '#C084FC' },
];

export const SURFACE_COLORS = {
  chatgpt: '#34D399',
  'naver-briefing': '#A3E635',
  claude: '#F08A5D',
  gemini: '#60A5FA',
  'google-aio': '#FBBF24',
  'naver-tab': '#C084FC',
};

// Map an upstream model_id / model name to one of the six Korean-index service ids.
export function surfaceIdFor(modelId, modelName) {
  const s = `${modelId || ''} ${modelName || ''}`.toLowerCase();
  if (s.includes('overview')) return 'google-aio';
  if (s.includes('briefing')) return 'naver-briefing';
  if (s.includes('tab')) return 'naver-tab';
  if (s.includes('claude') || s.includes('anthropic')) return 'claude';
  if (s.includes('gemini')) return 'gemini';
  if (s.includes('gpt') || s.includes('openai')) return 'chatgpt';
  return (modelId || modelName || 'surface').toString().replace(/[^a-z0-9]+/gi, '-').toLowerCase();
}

export function surfaceNameFor(id, upstreamName) {
  const known = KO_SURFACES.find((s) => s.id === id);
  if (known) return known.name;
  return upstreamName || id;
}

export function surfaceColorFor(id) {
  return SURFACE_COLORS[id] || '#94A3B8';
}

// Source types published by the API (docs: /categories/{key}/citations → types).
export const SOURCE_TYPES = {
  portal: '포털',
  media: '언론',
  community: '커뮤니티',
  public: '공공',
  social: '소셜',
  directory: '리뷰 및 중개 플랫폼',
  reference: '참고 자료',
  shopping: '쇼핑',
  other: '그 외',
};

// Korean labels as rendered on the public pages → type codes.
export const SOURCE_TYPE_BY_LABEL = {
  포털: 'portal',
  언론: 'media',
  커뮤니티: 'community',
  공공: 'public',
  소셜: 'social',
  '리뷰 및 중개 플랫폼': 'directory',
  '참고 자료': 'reference',
  쇼핑: 'shopping',
  '그 외': 'other',
};

// Curated order + emoji for the categories included in the weekly snapshot / home screen.
export const CATEGORY_CATALOG = [
  { key: 'services-restaurant-brands', emoji: '🍔', mood: '먹거리' },
  { key: 'content-film-korean', emoji: '🎬', mood: '영화' },
  { key: 'content-music-trot', emoji: '🎤', mood: '트로트' },
  { key: 'software-entertainment-live', emoji: '📺', mood: '스트리밍' },
  { key: 'places-travel-attractions', emoji: '🗼', mood: '관광' },
  { key: 'places-travel-mountains', emoji: '⛰️', mood: '등산' },
  { key: 'places-study-cafes', emoji: '📚', mood: '스터디카페' },
  { key: 'software-ecommerce-platforms', emoji: '🛒', mood: '이커머스' },
  { key: 'orgs-brands', emoji: '🏷️', mood: '브랜드' },
  { key: 'orgs-companies', emoji: '🏢', mood: '기업' },
  { key: 'content-music-ballad', emoji: '🎧', mood: '발라드' },
];

export const CATEGORY_EMOJI = Object.fromEntries(CATEGORY_CATALOG.map((c) => [c.key, c.emoji]));

const PARENT_BY_PREFIX = [
  ['services', '서비스'],
  ['software', '소프트웨어 및 디지털 제품'],
  ['content', '콘텐츠 및 미디어'],
  ['places', '장소 및 위치'],
  ['orgs', '조직'],
  ['animals', '동물 및 자연'],
  ['events', '이벤트 및 경험'],
  ['products', '제품'],
  ['digital', '디지털 및 가상 자산'],
  ['concepts', '개념 및 지식'],
  ['activities', '활동 및 실천'],
  ['people', '인물'],
];

export function parentLabelFor(key) {
  const hit = PARENT_BY_PREFIX.find(([prefix]) => key.startsWith(prefix));
  return hit ? hit[1] : '';
}

export function emojiFor(key) {
  return CATEGORY_EMOJI[key] || '✨';
}
