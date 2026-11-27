import seed from '../lib/seed.js';
import { buildDb } from '../lib/engine.js';
import { hasSupabase, loadChanges } from '../lib/store.js';
import { runAnalyst } from '../lib/gemini.js';
export const config = { maxDuration: 300 };
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    // Supabase is the source of truth when configured; otherwise use the browser's local change log.
    const changes = hasSupabase() ? await loadChanges() : (body.changes || []);
    const db = buildDb(seed, changes);
    const out = await runAnalyst({ messages: body.messages || [], asOf: body.as_of || seed.meta.default_as_of, db, now: Date.now() });
    res.status(200).json(out);
  } catch (e) { res.status(500).json({ reply: `Server error: ${e.message || e}`, error: true, trace: [], proposals: [] }); }
}
