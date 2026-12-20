// Framework-free request handler shared by the Vercel serverless function (api/index.js)
// and the local Node server (server.mjs).

import { GenrankError } from './genrank.js';
import { getCategories, getCategory, getHealth, getMeta } from './service.js';

function json(status, body, cacheControl = 'no-store') {
  return {
    status,
    body,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  };
}

function errorResponse(err) {
  if (err instanceof GenrankError) {
    const body = { error: err.message, code: err.code };
    if (err.retryAfter != null) body.retry_after_seconds = err.retryAfter;
    if (err.retryAt) body.retry_at = err.retryAt;
    const status = err.httpStatus || 502;
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (err.retryAfter != null) headers['Retry-After'] = String(err.retryAfter);
    return { status, body, headers };
  }
  console.error('[api] unexpected error', err);
  return json(500, { error: 'Unexpected server error.', code: 'INTERNAL_ERROR' });
}

/**
 * @param {{method: string, url: string}} request  url is a path + query string, e.g. "/api/category/services-restaurant-brands"
 * @returns {Promise<{status:number, body:any, headers:Record<string,string>}>}
 */
export async function handle(request) {
  const method = (request.method || 'GET').toUpperCase();
  const url = new URL(request.url || '/api', 'http://localhost');
  const pathname = url.pathname.replace(/\/+$/, '') || '/api';

  if (method !== 'GET' && method !== 'HEAD') {
    return { status: 405, body: { error: 'Method Not Allowed', code: 'METHOD_NOT_ALLOWED' }, headers: { Allow: 'GET, HEAD', 'Content-Type': 'application/json; charset=utf-8' } };
  }

  try {
    if (pathname === '/api/health') return json(200, getHealth(), 'no-store');

    if (pathname === '/api/meta') {
      const meta = await getMeta();
      if (!meta) return json(503, { error: 'No GenRank.com data is available. Set GENRANK_API_KEY or keep the fallback snapshot.', code: 'NO_DATA' });
      return json(200, meta, 'public, s-maxage=600, stale-while-revalidate=86400');
    }

    if (pathname === '/api/categories') {
      const data = await getCategories();
      return json(200, data, 'public, s-maxage=3600, stale-while-revalidate=86400');
    }

    if (pathname.startsWith('/api/category/')) {
      const key = decodeURIComponent(pathname.slice('/api/category/'.length));
      const data = await getCategory(key);
      return json(200, data, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }

    return json(404, { error: 'Not Found', code: 'NOT_FOUND' });
  } catch (err) {
    return errorResponse(err);
  }
}
