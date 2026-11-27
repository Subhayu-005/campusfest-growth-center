import React, { useState } from 'react';
import { useStore, newId } from '../store.jsx';
import { campaignKpis, groupKpis, funnel } from '../../lib/engine.js';
import { Card, SortTable, Verdict, Seg, Drawer, Field, Modal, L, Lk, P, N, dt, GROUP_COLOR, GROUP_LABEL, Dot, Tag, Pill } from '../ui.jsx';
import { Funnel } from '../charts.jsx';
import { DecisionModal, TaskModal } from '../forms.jsx';
import { LuPlus, LuGavel, LuListPlus, LuSparkles } from 'react-icons/lu';

function CampaignDrawer({ c, onClose }) {
  const { S, db, saveRecord, askAI } = useStore();
  const raw = db.campaigns.find(x => x.sponsor_campaign_id === c.campaign_id);
  const [f, setF] = useState({ ...raw, budget_inr: raw.budget_inr ?? '', spend_inr: raw.spend_inr ?? '' });
  const [dec, setDec] = useState(false), [task, setTask] = useState(null);
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const decisions = db.decisions.filter(d => d.target_type === 'campaign' && d.target_id === c.campaign_id);
  const save = () => { const owner = db.team.find(t => t.id === f.owner_id); saveRecord('campaigns', 'sponsor_campaign_id', { ...f, owner_name: owner?.name || f.owner_name, budget_inr: f.budget_inr === '' ? null : +f.budget_inr, spend_inr: f.spend_inr === '' ? null : +f.spend_inr }, 'Campaign saved'); };
  return <Drawer title={c.campaign} sub={`${c.campaign_id} · ${c.channel} · ${GROUP_LABEL[c.channel_group] || c.channel_group}`} onClose={onClose}
    actions={<button className="btn sm" onClick={() => askAI(`Diagnose campaign ${c.campaign} (${c.campaign_id}): is it working, where is the bottleneck, and should we scale, change or stop it?`)}><LuSparkles />Ask AI</button>}>
    <div className="grid g3" style={{ marginBottom: 14 }}>
      <div className="card kpi"><div className="lab">Confirmed</div><div className="val">{c.confirmed}</div><div className="foot">{L(c.confirmed_value_inr)}</div></div>
      <div className="card kpi"><div className="lab">Win rate</div><div className="val">{P(c.win_rate_closed)}</div><div className="foot">of closed deals</div></div>
      <div className="card kpi"><div className="lab">Cost / deal</div><div className="val">{c.cost_per_confirmed_inr ? Lk(c.cost_per_confirmed_inr) : '—'}</div><div className="foot">{c.spend_inr == null ? 'no spend data' : 'from recorded spend'}</div></div>
    </div>
    <h4 style={{ margin: '6px 0' }}>Funnel</h4><Funnel rows={funnel(S, c.campaign_id)} />
    <h4 style={{ margin: '18px 0 8px' }}>Settings</h4>
    <div className="form">
      <Field label="Name" full><input value={f.campaign_name} onChange={e => set('campaign_name', e.target.value)} /></Field>
      <Field label="Owner"><select value={f.owner_id} onChange={e => set('owner_id', e.target.value)}>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Status"><select value={f.status} onChange={e => set('status', e.target.value)}>{['planned', 'active', 'scaling', 'changing', 'paused', 'stopped', 'completed'].map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Budget (₹)"><input type="number" value={f.budget_inr} onChange={e => set('budget_inr', e.target.value)} placeholder="not in source" /></Field>
      <Field label="Spend to date (₹)"><input type="number" value={f.spend_inr} onChange={e => set('spend_inr', e.target.value)} placeholder="not in source" /></Field>
      <Field label="Channel group"><select value={f.channel_group} onChange={e => set('channel_group', e.target.value)}>{['warm', 'inbound', 'cold', 'plan'].map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Objective" full><input value={f.objective || ''} onChange={e => set('objective', e.target.value)} /></Field>
    </div>
    <div className="row" style={{ marginTop: 12 }}><button className="btn pri" onClick={save}>Save campaign</button><button className="btn" onClick={() => setDec(true)}><LuGavel />Log decision</button><button className="btn" onClick={() => setTask({ campaign_id: c.campaign_id, owner_id: c.owner_id, title: '' })}><LuListPlus />Add task</button></div>
    <h4 style={{ margin: '18px 0 8px' }}>Decision log</h4>
    {decisions.length ? decisions.map(d => <div key={d.id} className="alert"><div><Verdict v={d.decision} /> <span className="muted small">{dt(d.date)} · data as of {dt(d.as_of)} · {db.team.find(t => t.id === d.owner_id)?.name}</span><div className="d" style={{ marginTop: 4 }}>{d.rationale}</div></div></div>) : <p className="muted small">No decisions logged yet.</p>}
    {dec && <DecisionModal init={{ target_type: 'campaign', target_id: c.campaign_id }} onClose={() => setDec(false)} />}{task && <TaskModal task={task} onClose={() => setTask(null)} />}
  </Drawer>;
}

function NewCampaign({ onClose }) {
  const { db, saveRecord } = useStore();
  const [c, setC] = useState({ sponsor_campaign_id: newId('SC'), campaign_name: '', channel: 'introduction', channel_group: 'warm', objective: '', audience: '', owner_id: 'T01', status: 'planned', budget_inr: '', spend_inr: 0, planned_start_at: '2026-12-01T09:00:00+05:30', planned_end_at: '2027-03-19T18:00:00+05:30', created_at: new Date().toISOString() });
  const set = (k, v) => setC(s => ({ ...s, [k]: v }));
  return <Modal title="New campaign" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn pri" disabled={!c.campaign_name} onClick={async () => { const o = db.team.find(t => t.id === c.owner_id); if (await saveRecord('campaigns', 'sponsor_campaign_id', { ...c, owner_name: o?.name, budget_inr: c.budget_inr === '' ? null : +c.budget_inr, spend_inr: +c.spend_inr || 0 }, 'Campaign created')) onClose(); }}>Create</button></>}>
    <div className="form">
      <Field label="Name" full><input autoFocus value={c.campaign_name} onChange={e => set('campaign_name', e.target.value)} placeholder="e.g. 2025 Sponsor Renewals" /></Field>
      <Field label="Channel"><select value={c.channel} onChange={e => set('channel', e.target.value)}>{['introduction', 'email', 'linkedin', 'web_inbound', 'event', 'local_field'].map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Channel group"><select value={c.channel_group} onChange={e => set('channel_group', e.target.value)}>{['warm', 'inbound', 'cold', 'plan'].map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Owner"><select value={c.owner_id} onChange={e => set('owner_id', e.target.value)}>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Budget (₹)"><input type="number" value={c.budget_inr} onChange={e => set('budget_inr', e.target.value)} /></Field>
      <Field label="Objective" full><input value={c.objective} onChange={e => set('objective', e.target.value)} /></Field>
    </div></Modal>;
}

function StrategyCards() {
  const { db, saveRecord, askAI } = useStore();
  const [dec, setDec] = useState(null);
  const tasksBy = id => db.tasks.filter(t => t.strategy_id === id);
  return <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(330px,1fr))' }}>
    {[...db.strategies].sort((a, b) => a.rank - b.rank).map(s => { const ts = tasksBy(s.id), done = ts.filter(t => t.status === 'done').length, owner = db.team.find(t => t.id === s.owner_id);
      return <div key={s.id} className="strat">
        <div className="row"><div className="rk">{s.rank}</div><b style={{ flex: 1 }}>{s.id} · {s.name}</b><span className="pill">{s.decision}</span></div>
        <p className="small muted" style={{ margin: '8px 0' }}>{s.concept}</p>
        <div className="small" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <div>Owner: <b>{owner?.name}</b></div><div>Status: <Pill k={s.status === 'stopped' ? 'lost' : s.status}>{s.status}</Pill></div>
          <div>Budget: <b>{Lk(s.budget_inr?.base)}</b> <Tag kind="plan">plan</Tag></div><div>Spend: <b>{Lk(s.spend_inr || 0)}</b></div>
          <div>+Cash (base): <b>{L(s.incremental_cash_inr?.base)}</b></div><div>RICE: <b>{s.rice?.score}</b> · {s.hours} h</div>
        </div>
        <div style={{ margin: '10px 0 4px' }} className="small muted">Tasks {done}/{ts.length} done</div><div className="progress"><i style={{ width: ts.length ? (done / ts.length * 100) + '%' : 0 }} /></div>
        <details className="small" style={{ marginTop: 8 }}><summary style={{ cursor: 'pointer', fontWeight: 600 }}>Thresholds & KPIs</summary>
          <p style={{ margin: '6px 0' }}><Verdict v="SCALE" /> {s.scale_if}</p><p style={{ margin: '6px 0' }}><Verdict v="CHANGE" /> {s.change_if}</p><p style={{ margin: '6px 0' }}><Verdict v="STOP" /> {s.stop_if}</p>
          <p className="muted" style={{ margin: '6px 0' }}>KPIs: {s.kpis?.join(' · ')}</p><p className="muted" style={{ margin: '6px 0' }}>Timeline: {s.timeline}</p></details>
        <div className="row" style={{ marginTop: 10 }}>
          <select className="btn sm" value={s.status} onChange={e => saveRecord('strategies', 'id', { ...s, status: e.target.value }, `${s.id} status updated`)}>{['planned', 'active', 'scaling', 'changing', 'paused', 'stopped'].map(x => <option key={x}>{x}</option>)}</select>
          <button className="btn sm" onClick={() => { const v = prompt(`Spend to date for ${s.id} (₹)`, s.spend_inr || 0); if (v != null && !isNaN(+v)) saveRecord('strategies', 'id', { ...s, spend_inr: +v }, 'Spend updated'); }}>Update spend</button>
          <button className="btn sm" onClick={() => setDec({ target_type: 'strategy', target_id: s.id })}><LuGavel />Decide</button>
          <button className="btn sm ghost" onClick={() => askAI(`How is strategy ${s.id} (${s.name}) set up, what are its thresholds, and what would make us scale, change or stop it?`)}><LuSparkles /></button>
        </div></div>; })}
    {dec && <DecisionModal init={dec} onClose={() => setDec(null)} />}</div>;
}

export default function Campaigns() {
  const { S, alerts } = useStore();
  const [by, setBy] = useState('campaign'), [sel, setSel] = useState(null), [add, setAdd] = useState(false);
  const k = campaignKpis(S);
  const verdictOf = id => alerts.find(a => a.campaign_id === id)?.verdict;
  const cols = [
    { k: 'campaign', h: 'Campaign', f: r => <span style={{ display: 'inline-block', minWidth: 190 }}><Dot c={GROUP_COLOR[r.channel_group] || 'var(--s7)'} /><b>{r.campaign}</b><div className="muted small">{r.owner} · {r.status}</div></span> },
    { k: 'verdict', h: 'Rule', f: r => verdictOf(r.campaign_id) ? <Verdict v={verdictOf(r.campaign_id)} /> : <span className="muted small">—</span>, sort: r => verdictOf(r.campaign_id) || '' },
    { k: 'touches', h: 'Touches', r: 1 }, { k: 'brands_reached', h: 'Brands', r: 1 }, { k: 'reply_rate', h: 'Reply %', r: 1, f: r => P(r.reply_rate) },
    { k: 'meetings_held', h: 'Meetings', r: 1 }, { k: 'qualified_brands', h: 'Qualified', r: 1 },
    { k: 'qualified_to_opportunity', h: 'Qual→Opp', r: 1, f: r => P(r.qualified_to_opportunity), title: 'Qualified brands that have an opportunity' },
    { k: 'opportunities', h: 'Opps', r: 1 }, { k: 'proposals', h: 'Proposals', r: 1 }, { k: 'confirmed', h: 'Won', r: 1 },
    { k: 'win_rate_closed', h: 'Win %', r: 1, f: r => P(r.win_rate_closed) }, { k: 'confirmed_value_inr', h: 'Value', r: 1, f: r => <b>{L(r.confirmed_value_inr)}</b> },
    { k: 'open_pipeline_inr', h: 'Open pipe', r: 1, f: r => L(r.open_pipeline_inr) },
    { k: 'budget_inr', h: 'Budget', r: 1, f: r => r.budget_inr == null ? <span className="muted">n/a</span> : Lk(r.budget_inr) }, { k: 'spend_inr', h: 'Spend', r: 1, f: r => r.spend_inr == null ? <span className="muted">n/a</span> : Lk(r.spend_inr) },
  ];
  const gcols = [{ k: by, h: by.replace('_', ' '), f: r => <b>{r[by]}</b> }, { k: 'opportunities', h: 'Opps', r: 1 }, { k: 'proposals', h: 'Proposals', r: 1 }, { k: 'confirmed', h: 'Won', r: 1 }, { k: 'lost_or_withdrawn', h: 'Lost/withdrawn', r: 1 },
    { k: 'win_rate_closed', h: 'Win %', r: 1, f: r => P(r.win_rate_closed) }, { k: 'confirmed_value_inr', h: 'Confirmed', r: 1, f: r => <b>{L(r.confirmed_value_inr)}</b> }, { k: 'confirmed_inkind_inr', h: 'of which in-kind', r: 1, f: r => L(r.confirmed_inkind_inr) },
    { k: 'avg_deal_inr', h: 'Avg deal', r: 1, f: r => Lk(r.avg_deal_inr) }, { k: 'open_pipeline_inr', h: 'Open pipe', r: 1, f: r => L(r.open_pipeline_inr) }, { k: 'median_days_to_confirm', h: 'Days to win', r: 1 }];
  return <>
    <Card title="Acquisition campaigns" hint="Click a campaign to diagnose it, edit budget/owner/status, or log a decision. 2025 source data has no sponsor spend, so budget and spend show n/a until entered."
      right={<div className="row"><Seg value={by} onChange={setBy} options={[['campaign', 'Campaign'], ['channel_group', 'Channel'], ['owner', 'Owner'], ['industry', 'Industry']]} /><button className="btn pri" onClick={() => setAdd(true)}><LuPlus />New campaign</button></div>}>
      {by === 'campaign' ? <SortTable cols={cols} rows={k} onRow={r => setSel(r.campaign_id)} initial={{ k: 'confirmed_value_inr', dir: 'desc' }} rowKey="campaign_id" /> : <SortTable cols={gcols} rows={groupKpis(S, by)} initial={{ k: 'confirmed_value_inr', dir: 'desc' }} />}
    </Card>
    <Card title="2027 strategy portfolio (S1–S5)" hint="Ranked by commercial RICE. Budgets, contributions and thresholds are plan assumptions; status, spend and decisions are live and editable."><StrategyCards /></Card>
    {sel && k.find(x => x.campaign_id === sel) && <CampaignDrawer key={sel} c={k.find(x => x.campaign_id === sel)} onClose={() => setSel(null)} />}{add && <NewCampaign onClose={() => setAdd(false)} />}
  </>;
}
