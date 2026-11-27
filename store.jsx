import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import seed from '../lib/seed.js';
import { buildDb, snapshot, alerts as runAlerts, fmtDate } from '../lib/engine.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
const LS = 'gc_changes_v1';
export const newId = p => `${p}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
export const todayStr = () => fmtDate(Date.now());
export const addDays = (d, n) => fmtDate(Date.parse(d + 'T12:00:00+05:30') + n * 86400000);

export function StoreProvider({ children }) {
  const [changes, setChanges] = useState([]);
  const [mode, setMode] = useState('loading');
  const [asOf, setAsOfRaw] = useState(() => { try { return localStorage.getItem('gc_asof') || seed.meta.default_as_of; } catch { return seed.meta.default_as_of; } });
  const [toast, setToast] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSeed, setChatSeed] = useState(null);
  const tRef = useRef();
  const flash = useCallback(m => { setToast(m); clearTimeout(tRef.current); tRef.current = setTimeout(() => setToast(null), 2600); }, []);
  const setAsOf = d => { setAsOfRaw(d); try { localStorage.setItem('gc_asof', d); } catch {} };

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/state'); const j = await r.json();
      if (r.ok && j.mode === 'supabase') { setMode('supabase'); setChanges(j.changes || []); return; }
      throw new Error('local');
    } catch {
      setMode('local'); try { setChanges(JSON.parse(localStorage.getItem(LS) || '[]')); } catch { setChanges([]); }
    }
  }, []);
  useEffect(() => { load(); const f = () => { if (document.visibilityState === 'visible') load(); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [load]);

  const db = useMemo(() => buildDb(seed, changes), [changes]);
  const S = useMemo(() => snapshot(db, asOf), [db, asOf]);
  const alerts = useMemo(() => runAlerts(S, Date.now()), [S]);

  const commit = useCallback(async (list, msg) => {
    const stamped = list.map(c => ({ op: 'upsert', actor: 'user', ...c, record_id: String(c.record_id), created_at: new Date().toISOString() }));
    if (mode === 'supabase') {
      try {
        const r = await fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ changes: stamped }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
        setChanges(c => [...c, ...j.saved]);
      } catch (e) { flash('Save failed: ' + e.message); return false; }
    } else {
      setChanges(c => { const n = [...c, ...stamped]; try { localStorage.setItem(LS, JSON.stringify(n)); } catch {} return n; });
    }
    if (msg) flash(msg); return true;
  }, [mode, flash]);

  const reset = useCallback(async () => {
    if (mode === 'supabase') { const r = await fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reset: 'RESET' }) }); if (!r.ok) return flash('Reset failed'); }
    try { localStorage.removeItem(LS); } catch {}
    setChanges([]); flash('Restored the original dataset');
  }, [mode, flash]);

  // ---- domain mutations (all go through the change log) ----
  const api = useMemo(() => ({
    saveRecord: (table, keyField, rec, msg) => commit([{ table, record_id: rec[keyField], data: rec }], msg),
    deleteRecord: (table, id, msg) => commit([{ table, record_id: id, op: 'delete', data: null }], msg),
    saveTask: (t, msg = 'Task saved') => commit([{ table: 'tasks', record_id: t.id, data: t }], msg),
    logDecision: (d, msg = 'Decision logged') => {
      const list = [{ table: 'decisions', record_id: d.id, data: d }], st = { STOP: 'stopped', SCALE: 'scaling', CHANGE: 'changing' }[d.decision];
      if (d.target_type === 'campaign') { const c = db.campaigns.find(x => x.sponsor_campaign_id === d.target_id); if (c) list.push({ table: 'campaigns', record_id: c.sponsor_campaign_id, data: { ...c, status: st } }); }
      if (d.target_type === 'strategy') { const x = db.strategies.find(y => y.id === d.target_id); if (x) list.push({ table: 'strategies', record_id: x.id, data: { ...x, status: st } }); }
      return commit(list, msg);
    },
    // opportunity edits create a new full-state history version, effective on the chosen date
    oppVersion: (opp, patch, effective, msg = 'Opportunity updated') => {
      const stage = patch.stage ?? opp.stage, value = +(patch.value_inr ?? opp.value_inr ?? 0);
      const owner_id = patch.owner_id ?? opp.owner_id, owner = db.team.find(t => t.id === owner_id);
      const rec = { history_id: newId('OHX'), opportunity_id: opp.opportunity_id, opportunity_name: opp.opportunity_name, brand_id: opp.brand_id, brand_name: opp.brand_name,
        stage, proposed_value_inr: value, confirmed_value_inr: stage === 'partner_confirmed' ? value : 0, owner_id, owner_name: owner?.name || opp.owner_name, effective_at: effective };
      return commit([{ table: 'opportunity_history', record_id: rec.history_id, data: rec, note: patch.note }], msg);
    },
    createOpportunity: (o, effective) => {
      const id = newId('OPP'), owner = db.team.find(t => t.id === o.owner_id), camp = db.campaigns.find(c => c.sponsor_campaign_id === o.sponsor_campaign_id), brand = db.brands.find(b => b.brand_id === o.brand_id);
      const opp = { opportunity_id: id, opportunity_name: `${brand?.brand_name} festival partnership`, brand_id: o.brand_id, brand_name: brand?.brand_name, primary_contact_id: null, primary_contact_name: null,
        sponsor_campaign_id: o.sponsor_campaign_id, originating_campaign_name: camp?.campaign_name, support_type: o.support_type || 'cash', created_at: effective };
      const h = { history_id: newId('OHX'), opportunity_id: id, opportunity_name: opp.opportunity_name, brand_id: o.brand_id, brand_name: brand?.brand_name, stage: o.stage || 'prospecting',
        proposed_value_inr: +o.value_inr || 0, confirmed_value_inr: 0, owner_id: o.owner_id, owner_name: owner?.name, effective_at: effective };
      return commit([{ table: 'opportunities', record_id: id, data: opp }, { table: 'opportunity_history', record_id: h.history_id, data: h }], `Opportunity created for ${brand?.brand_name}`);
    },
  }), [commit, db]);

  const askAI = useCallback(q => { setChatSeed({ q, t: Date.now() }); setChatOpen(true); }, []);
  const value = { seed, db, S, asOf, setAsOf, changes, mode, commit, reset, flash, toast, alerts, chatOpen, setChatOpen, chatSeed, askAI, reload: load, ...api };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// effective timestamp for edits: end of the selected snapshot day (so the edit is visible in the current view)
export const effectiveAt = asOf => `${asOf}T20:00:00+05:30`;
