// Vercel Serverless Function (Node runtime) — every /api/* request is rewritten here by vercel.json.
// Reads GENRANK_API_KEY from the server environment only; the key is never sent to the browser.

import { handle } from './_lib/handler.js';

export default async function vercelHandler(req, res) {
  const result = await handle({ method: req.method || 'GET', url: req.url || '/api' });
  res.statusCode = result.status;
  for (const [name, value] of Object.entries(result.headers || {})) res.setHeader(name, value);
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(result.body));
}
