import React, { useState } from 'react';
import { useStore, newId } from '../store.jsx';
import { TABLES } from '../../lib/engine.js';
import { Card, Modal, Field, dt, Seg } from '../ui.jsx';
import { LuPlus, LuDownload, LuRotateCcw, LuSearch } from 'react-icons/lu';

function RowModal({ table, row, onClose }) {
  const { saveRecord, deleteRecord } = useStore();
  const key = TABLES[table][0], isNew = !row;
  const [r, setR] = useState(() => row ? { ...row } : { [key]: newId(table.slice(0, 3).toUpperCase()) });
  const fields = Object.keys(r);
  const [extra, setExtra] = useState('');
  const parse = v => (v === '' ? null : v === 'true' ? true : v === 'false' ? false : !isNaN(+v) && /^-?\d+(\.\d+)?$/.test(v) ? +v : v);
  return <Modal wide title={`${isNew ? 'Add row to' : 'Edit'} ${table}`} onClose={onClose} footer={<>{!isNew && <button className="btn danger" onClick={async () => { if (confirm('Delete this row?')) { await deleteRecord(table, r[key], 'Row deleted'); onClose(); } }}>Delete</button>}<span className="sp" />
    <button className="btn" onClick={onClose}>Cancel</button><button className="btn pri" onClick={async () => { if (await saveRecord(table, key, r, 'Row saved')) onClose(); }}>Save</button></>}>
    <div className="form">{fields.map(f => <Field key={f} label={f}>{typeof r[f] === 'object' && r[f] !== null ? <textarea value={JSON.stringify(r[f])} onChange={e => { try { setR(s => ({ ...s, [f]: JSON.parse(e.target.value) })); } catch {} }} /> :
      <input value={r[f] ?? ''} disabled={f === key && !isNew} onChange={e => setR(s => ({ ...s, [f]: parse(e.target.value) }))} />}</Field>)}
      <Field label="Add field"><div className="row"><input value={extra} onChange={e => setExtra(e.target.value)} placeholder="field_name" /><button className="btn sm" onClick={() => { if (extra) { setR(s => ({ ...s, [extra]: '' })); setExtra(''); } }}>Add</button></div></Field></div>
    <p className="muted small">Time fields use ISO with IST offset, e.g. 2025-03-10T12:00:00+05:30. History tables are full-state versions: add a new row rather than overwriting the past.</p></Modal>;
}

function Settings() {
  const { db, commit } = useStore();
  const s = db.settingsObj; const [rules, setRules] = useState(s.rules), [prob, setProb] = useState(s.stage_prob), [coll, setColl] = useState(s.collection);
  const save = () => commit([{ table: 'settings', record_id: 'main', data: { ...db.settings.find(x => x.id === 'main'), id: 'main', rules, stage_prob: prob, collection: coll } }], 'Settings saved');
  const num = (obj, set) => Object.entries(obj).map(([k, v]) => <Field key={k} label={k.replace(/_/g, ' ')}><input type="number" step="0.01" value={v} onChange={e => set(o => ({ ...o, [k]: +e.target.value }))} /></Field>);
  return <div><h4>Decision rule thresholds</h4><div className="form" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>{num(rules, setRules)}</div>
    <h4>Stage win probabilities (weighted pipeline)</h4><div className="form" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>{num(prob, setProb)}</div>
    <h4>Collection model (share collected before the festival by days-before-event at signing)</h4><div className="form" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>{num(coll, setColl)}</div>
    <div className="row" style={{ marginTop: 12 }}><button className="btn pri" onClick={save}>Save settings</button><span className="muted small">All of these are assumptions; analytics and the AI analyst recompute immediately.</span></div></div>;
}

const csv = rows => { const ks = [...new Set(rows.flatMap(r => Object.keys(r)))]; const esc = v => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return [ks.join(','), ...rows.map(r => ks.map(k => esc(r[k])).join(','))].join('\n'); };
const download = (name, text, type = 'text/csv') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };

export default function Data() {
  const { db, changes, reset, mode } = useStore();
  const [tab, setTab] = useState('tables'), [table, setTable] = useState('opportunity_history'), [q, setQ] = useState(''), [edit, setEdit] = useState(undefined), [limit, setLimit] = useState(100);
  const rows = (db[table] || []).filter(r => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const cols = [...new Set(rows.slice(0, 50).flatMap(r => Object.keys(r)))].slice(0, 12);
  return <>
    <Card right={<Seg value={tab} onChange={setTab} options={[['tables', 'Records'], ['log', `Change log (${changes.length})`], ['settings', 'Rules & assumptions']]} />} title="Data workspace" hint={`Original dataset is kept intact; every edit is an entry in the change log (${mode === 'supabase' ? 'stored in Supabase' : 'stored in this browser'}). Reset restores the original data for testing.`}>
      {tab === 'tables' && <>
        <div className="row" style={{ marginBottom: 10 }}>
          <select className="btn" value={table} onChange={e => { setTable(e.target.value); setLimit(100); }}>{Object.entries(TABLES).filter(([t]) => t !== 'settings').map(([t, [, d]]) => <option key={t} value={t}>{t} ({(db[t] || []).length}) — {d}</option>)}</select>
          <div className="row" style={{ border: '1px solid var(--line-2)', borderRadius: 8, padding: '3px 8px', background: '#fff' }}><LuSearch className="muted" /><input style={{ border: 0, outline: 0 }} placeholder="Filter rows" value={q} onChange={e => setQ(e.target.value)} /></div>
          <span className="muted small">{rows.length} rows</span><span className="sp" />
          <button className="btn" onClick={() => download(`${table}.csv`, csv(db[table] || []))}><LuDownload />CSV</button>
          <button className="btn pri" onClick={() => setEdit(null)}><LuPlus />Add row</button></div>
        <div className="scroll"><table className="t"><thead><tr>{cols.map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>
          {rows.slice(0, limit).map((r, i) => <tr key={i} className="click" onClick={() => setEdit(r)}>{cols.map(c => <td key={c} style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{typeof r[c] === 'object' && r[c] !== null ? JSON.stringify(r[c]) : String(r[c] ?? '')}</td>)}</tr>)}</tbody></table></div>
        {rows.length > limit && <button className="btn" style={{ marginTop: 8 }} onClick={() => setLimit(l => l + 200)}>Show more</button>}
      </>}
      {tab === 'log' && <>
        <div className="row" style={{ marginBottom: 10 }}><button className="btn" onClick={() => download('changes.json', JSON.stringify(changes, null, 2), 'application/json')}><LuDownload />Export log</button><span className="sp" />
          <button className="btn danger" onClick={() => { if (confirm('Restore the ORIGINAL dataset? This deletes every edit, task and decision made in the app.')) reset(); }}><LuRotateCcw />Reset to original data</button></div>
        <div className="scroll"><table className="t"><thead><tr><th>When</th><th>Table</th><th>Record</th><th>Op</th><th>Summary</th></tr></thead><tbody>
          {[...changes].reverse().map((c, i) => <tr key={i}><td>{c.created_at ? new Date(c.created_at).toLocaleString('en-IN') : ''}</td><td>{c.table}</td><td>{c.record_id}</td><td>{c.op}</td><td className="small" style={{ maxWidth: 520, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.data ? (c.data.title || c.data.stage || c.data.campaign_name || c.data.decision || JSON.stringify(c.data).slice(0, 120)) : ''}</td></tr>)}
          {!changes.length && <tr><td colSpan={5} className="empty">No edits yet — the app shows the original dataset.</td></tr>}</tbody></table></div></>}
      {tab === 'settings' && <Settings />}
    </Card>
    {edit !== undefined && <RowModal table={table} row={edit} onClose={() => setEdit(undefined)} />}
  </>;
}
