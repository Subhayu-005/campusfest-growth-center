import { hasSupabase, loadChanges, appendChanges, resetChanges } from '../lib/store.js';
export default async function handler(req, res) {
  try {
    if (!hasSupabase()) return res.status(200).json({ mode: 'local', changes: [] });
    if (req.method === 'GET') return res.status(200).json({ mode: 'supabase', changes: await loadChanges() });
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (body?.reset === 'RESET') { await resetChanges(); return res.status(200).json({ mode: 'supabase', changes: [] }); }
      const changes = (body?.changes || []).filter(c => c && c.table && c.record_id != null);
      if (!changes.length) return res.status(400).json({ error: 'No changes' });
      return res.status(200).json({ mode: 'supabase', saved: await appendChanges(changes) });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
