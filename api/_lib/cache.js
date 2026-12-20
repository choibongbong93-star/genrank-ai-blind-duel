// Tiny in-process TTL cache with in-flight de-duplication and stale-on-error fallback.
// Keeps upstream GenRank.com API calls far below the rate limit (30/min, 1,000/day, 10,000/month).
// On Vercel, warm serverless instances reuse this Map; responses also carry CDN cache headers.

const store = new Map();
const inflight = new Map();

export function cacheClear() {
  store.clear();
  inflight.clear();
}

export function cacheStats() {
  return { entries: store.size, inflight: inflight.size };
}

/**
 * @param {string} key
 * @param {number} ttlMs
 * @param {(etag: string|null|undefined) => Promise<{data:any, etag?:string|null}|{notModified:true}>} loader
 * @param {{allowStale?: boolean}} [opts]
 * @returns {Promise<{value:any, state:'hit'|'miss'|'revalidated'|'stale', etag?:string|null, error?:Error}>}
 */
export async function cached(key, ttlMs, loader, opts = {}) {
  const { allowStale = true } = opts;
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) return { value: hit.value, state: 'hit', etag: hit.etag };

  if (inflight.has(key)) {
    try {
      await inflight.get(key);
    } catch {
      /* the other caller failed — fall through and try ourselves */
    }
    const again = store.get(key);
    if (again && again.expires > Date.now()) return { value: again.value, state: 'hit', etag: again.etag };
  }

  const load = (async () => {
    try {
      const res = await loader(hit?.etag);
      if (res && res.notModified && hit) {
        hit.expires = Date.now() + ttlMs;
        return { value: hit.value, state: 'revalidated', etag: hit.etag };
      }
      const value = res && typeof res === 'object' && 'data' in res ? res.data : res;
      const entry = { value, etag: res?.etag ?? null, expires: Date.now() + ttlMs, storedAt: Date.now() };
      store.set(key, entry);
      return { value: entry.value, state: 'miss', etag: entry.etag };
    } catch (error) {
      if (allowStale && hit) return { value: hit.value, state: 'stale', etag: hit.etag, error };
      throw error;
    }
  })();

  inflight.set(key, load);
  try {
    return await load;
  } finally {
    inflight.delete(key);
  }
}
