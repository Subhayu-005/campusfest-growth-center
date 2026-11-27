// Persistence: an append-only change log in Supabase (table gc_changes). The original dataset stays
// untouched in lib/seed.js; current state = seed + changes, so "Reset" simply clears the log.
const URL_ = () => (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const KEY = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';
export const hasSupabase = () => !!(URL_() && KEY());
// Works with both legacy service_role JWTs (eyJ…) and new secret keys (sb_secret_…)
const H = extra => ({ apikey: KEY(), ...(KEY().startsWith('eyJ') ? { Authorization: `Bearer ${KEY()}` } : {}), 'Content-Type': 'application/json', ...extra });

export async function loadChanges() {
  if (!hasSupabase()) return null;
  const out = []; let from = 0; const page = 1000;
  for (;;) {
    const r = await fetch(`${URL_()}/rest/v1/gc_changes?select=*&order=id.asc`, { headers: H({ Range: `${from}-${from + page - 1}`, 'Range-Unit': 'items' }) });
    if (!r.ok) throw new Error(`Supabase read failed: ${r.status} ${await r.text()}`);
    const rows = await r.json(); out.push(...rows); if (rows.length < page) break; from += page;
  }
  return out.map(fromRow);
}
const fromRow = r => ({ id: r.id, table: r.table_name, record_id: r.record_id, op: r.op, data: r.data, actor: r.actor, note: r.note, created_at: r.created_at });

export async function appendChanges(changes) {
  const rows = changes.map(c => ({ table_name: c.table, record_id: String(c.record_id), op: c.op || 'upsert', data: c.data ?? null, actor: c.actor || 'user', note: c.note || null }));
  const r = await fetch(`${URL_()}/rest/v1/gc_changes`, { method: 'POST', headers: H({ Prefer: 'return=representation' }), body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(`Supabase write failed: ${r.status} ${await r.text()}`);
  return (await r.json()).map(fromRow);
}

export async function resetChanges() {
  const r = await fetch(`${URL_()}/rest/v1/gc_changes?id=gte.0`, { method: 'DELETE', headers: H() });
  if (!r.ok) throw new Error(`Supabase reset failed: ${r.status} ${await r.text()}`);
}
