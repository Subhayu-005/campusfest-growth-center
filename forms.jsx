import React, { useState } from 'react';
import { useStore, newId, todayStr, addDays, effectiveAt } from './store.jsx';
import { Modal, Field, STAGE_LABEL } from './ui.jsx';
import { STAGES } from '../lib/engine.js';

export function TaskModal({ task, onClose }) {
  const { db, saveTask, deleteRecord } = useStore();
  const isNew = !task?.id;
  const [t, setT] = useState({ title: '', owner_id: 'T06', due_date: addDays(todayStr(), 3), status: 'todo', priority: 'medium', est_hours: 2, strategy_id: '', campaign_id: '', opportunity_id: '', notes: '', source: 'manual', ...task, id: task?.id || newId('TK') });
  const set = (k, v) => setT(s => ({ ...s, [k]: v }));
  const save = async () => { if (!t.title.trim()) return; if (await saveTask({ ...t, est_hours: +t.est_hours || 0, updated_at: new Date().toISOString(), created_at: t.created_at || new Date().toISOString() }, isNew ? 'Task created' : 'Task updated')) onClose(true); };
  return <Modal title={isNew ? 'New task' : 'Edit task'} onClose={() => onClose(false)} footer={<>
    {!isNew && <button className="btn danger" onClick={async () => { await deleteRecord('tasks', t.id, 'Task deleted'); onClose(true); }}>Delete</button>}<span className="sp" />
    <button className="btn" onClick={() => onClose(false)}>Cancel</button><button className="btn pri" onClick={save} disabled={!t.title.trim()}>Save task</button></>}>
    <div className="form">
      <Field label="Title" full><input autoFocus value={t.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Send proof pack to Cedar Pantry" /></Field>
      <Field label="Owner"><select value={t.owner_id} onChange={e => set('owner_id', e.target.value)}>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Due date"><input type="date" value={t.due_date} onChange={e => set('due_date', e.target.value)} /></Field>
      <Field label="Status"><select value={t.status} onChange={e => set('status', e.target.value)}>{['todo', 'in_progress', 'blocked', 'done'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></Field>
      <Field label="Priority"><select value={t.priority} onChange={e => set('priority', e.target.value)}>{['high', 'medium', 'low'].map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Estimated hours"><input type="number" min="0" step="0.5" value={t.est_hours} onChange={e => set('est_hours', e.target.value)} /></Field>
      <Field label="Strategy"><select value={t.strategy_id || ''} onChange={e => set('strategy_id', e.target.value)}><option value="">—</option>{db.strategies.map(s => <option key={s.id} value={s.id}>{s.id} · {s.name}</option>)}</select></Field>
      <Field label="Campaign"><select value={t.campaign_id || ''} onChange={e => set('campaign_id', e.target.value)}><option value="">—</option>{db.campaigns.map(c => <option key={c.sponsor_campaign_id} value={c.sponsor_campaign_id}>{c.campaign_name}</option>)}</select></Field>
      <Field label="Opportunity"><select value={t.opportunity_id || ''} onChange={e => set('opportunity_id', e.target.value)}><option value="">—</option>{db.opportunities.map(o => <option key={o.opportunity_id} value={o.opportunity_id}>{o.brand_name} ({o.opportunity_id})</option>)}</select></Field>
      <Field label="Notes / rationale" full><textarea value={t.notes || ''} onChange={e => set('notes', e.target.value)} /></Field>
    </div></Modal>;
}

export function DecisionModal({ init, onClose }) {
  const { db, asOf, logDecision } = useStore();
  const [d, setD] = useState({ id: newId('DEC'), date: todayStr(), as_of: asOf, target_type: 'campaign', target_id: '', decision: 'CHANGE', rationale: '', rule: '', owner_id: 'T06', ...init });
  const set = (k, v) => setD(s => ({ ...s, [k]: v }));
  const targets = d.target_type === 'campaign' ? db.campaigns.map(c => [c.sponsor_campaign_id, c.campaign_name]) : db.strategies.map(s => [s.id, `${s.id} · ${s.name}`]);
  return <Modal title="Log a scale / change / stop decision" onClose={() => onClose(false)} footer={<><button className="btn" onClick={() => onClose(false)}>Cancel</button>
    <button className="btn pri" disabled={!d.target_id || !d.rationale.trim()} onClick={async () => { if (await logDecision(d)) onClose(true); }}>Log decision</button></>}>
    <div className="form">
      <Field label="Applies to"><select value={d.target_type} onChange={e => setD(s => ({ ...s, target_type: e.target.value, target_id: '' }))}><option value="campaign">Campaign</option><option value="strategy">Strategy</option></select></Field>
      <Field label={d.target_type === 'campaign' ? 'Campaign' : 'Strategy'}><select value={d.target_id} onChange={e => set('target_id', e.target.value)}><option value="">Choose…</option>{targets.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <Field label="Decision"><select value={d.decision} onChange={e => set('decision', e.target.value)}>{['SCALE', 'CHANGE', 'STOP'].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Decided by"><select value={d.owner_id} onChange={e => set('owner_id', e.target.value)}>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Evidence / rationale" full><textarea value={d.rationale} onChange={e => set('rationale', e.target.value)} placeholder="Which rule fired, which numbers" /></Field>
    </div>
    <p className="muted small">Decision recorded against the data as of {asOf}. A campaign STOP also sets that campaign's status to “stopped”.</p></Modal>;
}

export function OppModal({ opp, onClose }) {
  const { db, asOf, oppVersion } = useStore();
  const [f, setF] = useState({ stage: opp.stage, value_inr: opp.value_inr, owner_id: opp.owner_id || 'T01', effective: asOf, note: '' });
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  return <Modal title={`Update ${opp.brand_name}`} onClose={() => onClose(false)} footer={<><button className="btn" onClick={() => onClose(false)}>Cancel</button>
    <button className="btn pri" onClick={async () => { if (await oppVersion(opp, f, effectiveAt(f.effective))) onClose(true); }}>Save new version</button></>}>
    <div className="form">
      <Field label="Stage"><select value={f.stage} onChange={e => set('stage', e.target.value)}>{STAGES.map(s => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</select></Field>
      <Field label="Value (₹)"><input type="number" min="0" step="5000" value={f.value_inr} onChange={e => set('value_inr', e.target.value)} /></Field>
      <Field label="Owner"><select value={f.owner_id} onChange={e => set('owner_id', e.target.value)}>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Effective date"><input type="date" value={f.effective} onChange={e => set('effective', e.target.value)} /></Field>
      <Field label="Note" full><input value={f.note} onChange={e => set('note', e.target.value)} placeholder="Optional" /></Field>
    </div>
    <p className="muted small">History is append-only: this adds a full-state version effective {f.effective} 20:00 IST. Views dated before it are unchanged; later recorded versions still apply after their own dates.</p></Modal>;
}

export function PaymentModal({ opp, onClose }) {
  const { saveRecord, asOf } = useStore();
  const [p, setP] = useState({ id: newId('PAY'), opportunity_id: opp.opportunity_id, brand_name: opp.brand_name, invoice_amount_inr: opp.value_inr, invoice_date: asOf, due_date: '', paid_amount_inr: opp.value_inr, paid_date: asOf, note: '' });
  const set = (k, v) => setP(s => ({ ...s, [k]: v }));
  return <Modal title={`Record invoice / payment — ${opp.brand_name}`} onClose={() => onClose(false)} footer={<><button className="btn" onClick={() => onClose(false)}>Cancel</button>
    <button className="btn pri" onClick={async () => { if (await saveRecord('payments', 'id', { ...p, invoice_amount_inr: +p.invoice_amount_inr || 0, paid_amount_inr: +p.paid_amount_inr || 0, paid_date: p.paid_date || null }, 'Payment recorded')) onClose(true); }}>Save</button></>}>
    <div className="form">
      <Field label="Invoice amount (₹)"><input type="number" value={p.invoice_amount_inr} onChange={e => set('invoice_amount_inr', e.target.value)} /></Field>
      <Field label="Invoice date"><input type="date" value={p.invoice_date} onChange={e => set('invoice_date', e.target.value)} /></Field>
      <Field label="Paid amount (₹)"><input type="number" value={p.paid_amount_inr} onChange={e => set('paid_amount_inr', e.target.value)} /></Field>
      <Field label="Paid date (blank = unpaid)"><input type="date" value={p.paid_date || ''} onChange={e => set('paid_date', e.target.value)} /></Field>
      <Field label="Note" full><input value={p.note} onChange={e => set('note', e.target.value)} /></Field>
    </div><p className="muted small">The 2025 source has no payment records. Recorded payments replace the modelled collection estimate for this deal.</p></Modal>;
}

export function NewOppModal({ brand, onClose }) {
  const { db, asOf, createOpportunity } = useStore();
  const [o, setO] = useState({ brand_id: brand?.brand_id || '', sponsor_campaign_id: brand?.qual_campaign_id || 'SC02', owner_id: 'T03', value_inr: 90000, stage: 'proposal_sent', support_type: 'cash', effective: asOf });
  const set = (k, v) => setO(s => ({ ...s, [k]: v }));
  return <Modal title="New opportunity" onClose={() => onClose(false)} footer={<><button className="btn" onClick={() => onClose(false)}>Cancel</button>
    <button className="btn pri" disabled={!o.brand_id} onClick={async () => { if (await createOpportunity(o, effectiveAt(o.effective))) onClose(true); }}>Create</button></>}>
    <div className="form">
      <Field label="Brand" full><select value={o.brand_id} onChange={e => set('brand_id', e.target.value)}><option value="">Choose…</option>{[...db.brands].sort((a, b) => a.brand_name.localeCompare(b.brand_name)).map(b => <option key={b.brand_id} value={b.brand_id}>{b.brand_name} · {b.industry}</option>)}</select></Field>
      <Field label="Source campaign"><select value={o.sponsor_campaign_id} onChange={e => set('sponsor_campaign_id', e.target.value)}>{db.campaigns.map(c => <option key={c.sponsor_campaign_id} value={c.sponsor_campaign_id}>{c.campaign_name}</option>)}</select></Field>
      <Field label="Owner"><select value={o.owner_id} onChange={e => set('owner_id', e.target.value)}>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Stage"><select value={o.stage} onChange={e => set('stage', e.target.value)}>{STAGES.slice(0, 5).map(s => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</select></Field>
      <Field label="Value (₹)"><input type="number" step="5000" value={o.value_inr} onChange={e => set('value_inr', e.target.value)} /></Field>
      <Field label="Support type"><select value={o.support_type} onChange={e => set('support_type', e.target.value)}><option value="cash">cash</option><option value="in_kind">in_kind</option></select></Field>
      <Field label="Effective date"><input type="date" value={o.effective} onChange={e => set('effective', e.target.value)} /></Field>
    </div></Modal>;
}
