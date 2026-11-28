import React, { useState } from 'react';
import { useStore, effectiveAt } from '../store.jsx';
import { bottlenecks, OPEN_STAGES, ts } from '../../lib/engine.js';
import { Card, Drawer, Pill, Seg, SortTable, L, Lk, P, dt, STAGE_LABEL, GROUP_COLOR, GROUP_LABEL, Dot, Tag } from '../ui.jsx';
import { OppModal, PaymentModal, TaskModal, NewOppModal } from '../forms.jsx';
import { LuPlus, LuSparkles, LuListPlus, LuPencil, LuIndianRupee, LuSearch } from 'react-icons/lu';

function OppDrawer({ id, onClose }) {
  const { S, db, askAI } = useStore();
  const o = S.oppById[id]; const [edit, setEdit] = useState(false), [pay, setPay] = useState(false), [task, setTask] = useState(null);
  if (!o) return null;
  const hist = db.opportunity_history.filter(h => h.opportunity_id === id).sort((a, b) => ts(a.effective_at) - ts(b.effective_at));
  const pays = db.payments.filter(p => p.opportunity_id === id), brand = S.brandById[o.brand_id];
  const ints = S.interactions.filter(i => i.brand_id === o.brand_id).sort((a, b) => ts(b.occurred_at) - ts(a.occurred_at)).slice(0, 8);
  return <Drawer title={o.brand_name} sub={`${o.opportunity_id} · ${o.originating_campaign_name} · ${o.support_type}`} onClose={onClose}
    actions={<button className="btn sm" onClick={() => askAI(`Tell me about opportunity ${o.opportunity_id} (${o.brand_name}): where it stands, risks, and the next best action.`)}><LuSparkles />Ask AI</button>}>
    <div className="row" style={{ marginBottom: 12 }}><Pill k={o.stage} /><span className="pill">{L(o.value_inr)}</span><span className="pill">{o.owner_name}</span><span className="pill">brand: {o.brand_status}</span><span className="pill">{o.days_in_stage} d in stage</span></div>
    <div className="row" style={{ marginBottom: 16 }}>
      <button className="btn pri" onClick={() => setEdit(true)}><LuPencil />Update stage / value</button>
      {o.is_won && <button className="btn" onClick={() => setPay(true)}><LuIndianRupee />Record payment</button>}
      <button className="btn" onClick={() => setTask({ opportunity_id: o.opportunity_id, owner_id: o.owner_id || 'T01', title: `Next step: ${o.brand_name}` })}><LuListPlus />Task</button>
    </div>
    <h4 style={{ margin: '4px 0 10px' }}>Stage history (full-state versions)</h4>
    <div className="timeline">{hist.map(h => <div className="it" key={h.history_id} style={{ opacity: ts(h.effective_at) > S.cut ? .45 : 1 }}>
      <div className="row small"><Pill k={h.stage} /><b>{L(h.stage === 'partner_confirmed' ? h.confirmed_value_inr : h.proposed_value_inr)}</b><span className="muted">{dt(h.effective_at)} · {h.owner_name}</span>{ts(h.effective_at) > S.cut && <span className="tag model">after selected date</span>}{String(h.history_id).startsWith('OHX') && <span className="tag plan">edited</span>}</div></div>)}</div>
    <h4 style={{ margin: '16px 0 8px' }}>Payments</h4>
    {pays.length ? pays.map(p => <div key={p.id} className="small">Invoice {L(p.invoice_amount_inr)} on {dt(p.invoice_date)} · paid {L(p.paid_amount_inr)} {p.paid_date ? 'on ' + dt(p.paid_date) : '(unpaid)'}</div>) : <p className="muted small">No payment recorded (none exist in the 2025 source).</p>}
    <h4 style={{ margin: '16px 0 8px' }}>Brand</h4>
    <p className="small" style={{ margin: 0 }}>{brand?.industry} · qualification <Pill k={brand?.status}>{brand?.status}</Pill> {brand?.status_reason && <span className="muted">— {brand.status_reason}</span>}</p>
    <h4 style={{ margin: '16px 0 8px' }}>Latest interactions</h4>
    {ints.map(i => <div key={i.interaction_id} className="small" style={{ margin: '4px 0' }}><span className="muted">{dt(i.occurred_at)}</span> · {i.campaign_name} · <b>{i.event_type.replace('_', ' ')}</b> ({i.outcome}) · {i.contact_name}</div>)}
    {edit && <OppModal opp={o} onClose={() => setEdit(false)} />}{pay && <PaymentModal opp={o} onClose={() => setPay(false)} />}{task && <TaskModal task={task} onClose={() => setTask(null)} />}
  </Drawer>;
}

function Board({ opps, onOpen }) {
  const { S, oppVersion, asOf } = useStore(); const [over, setOver] = useState(null), [showClosed, setShowClosed] = useState(true);
  const stages = showClosed ? [...OPEN_STAGES, 'partner_confirmed', 'lost', 'withdrawn'] : OPEN_STAGES;
  const R = S.settings.rules;
  return <><div className="row" style={{ marginBottom: 8 }}><label className="small"><input type="checkbox" checked={showClosed} onChange={e => setShowClosed(e.target.checked)} /> show closed stages</label><span className="muted small">Drag a card to another stage to record a new version effective {dt(asOf)}.</span></div>
    <div className="kanban">{stages.map(st => { const list = opps.filter(o => o.stage === st).sort((a, b) => b.value_inr - a.value_inr);
      return <div key={st} className={`col ${over === st ? 'drop' : ''}`} onDragOver={e => { e.preventDefault(); setOver(st); }} onDragLeave={() => setOver(null)}
        onDrop={e => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); const o = S.oppById[id]; if (o && o.stage !== st) oppVersion(o, { stage: st }, effectiveAt(asOf), `${o.brand_name} → ${STAGE_LABEL[st]}`); }}>
        <h4><span>{STAGE_LABEL[st]}</span><span>{list.length} · {Lk(list.reduce((a, o) => a + o.value_inr, 0))}</span></h4>
        {list.map(o => <div key={o.opportunity_id} className="kc" draggable onDragStart={e => e.dataTransfer.setData('text/plain', o.opportunity_id)} onClick={() => onOpen(o.opportunity_id)}>
          <div className="n">{o.brand_name}</div>
          <div className="m"><Dot c={GROUP_COLOR[o.channel_group] || 'var(--s7)'} />{o.originating_campaign_name}</div>
          <div className="m"><b style={{ color: 'var(--ink)' }}>{Lk(o.value_inr)}</b>{o.support_type !== 'cash' && <span className="tag model">in-kind</span>}<span>{o.owner_name?.split(' ')[0]}</span><span>{o.days_in_stage}d</span>
            {o.stage === 'negotiating' && o.days_in_stage > R.negotiation_max_days && <span className="flag">stale {o.days_in_stage}d</span>}
            {o.is_open && o.brand_status !== 'qualified' && <span className="flag w">brand {o.brand_status}</span>}</div>
        </div>)}</div>; })}</div></>;
}

export default function Pipeline() {
  const { S } = useStore();
  const [tab, setTab] = useState('board'), [open, setOpen] = useState(null), [newOpp, setNewOpp] = useState(null), [q, setQ] = useState(''), [grp, setGrp] = useState('all');
  const b = bottlenecks(S);
  const opps = S.opps.filter(o => (grp === 'all' || o.channel_group === grp) && (!q || (o.brand_name + o.originating_campaign_name + (o.owner_name || '')).toLowerCase().includes(q.toLowerCase())));
  return <>
    <div className="grid g3">
      <Card title={`Qualified, no proposal · ${b.qualified_without_opportunity.length}`} hint={`Faster-proposals rule: proposal within 48 h, escalate after ${S.settings.rules.leak_escalate_days} days`}>
        <div style={{ maxHeight: 210, overflow: 'auto' }}>{b.qualified_without_opportunity.map(x => <div key={x.brand_id} className="row small" style={{ padding: '5px 0', borderBottom: '1px solid #f0eef6' }}>
          <b style={{ flex: 1 }}>{x.brand}</b><span className="muted">{x.source_campaign}</span><span className={x.days_waiting >= 7 ? 'flag' : ''} style={{ color: x.days_waiting >= 7 ? 'var(--crit-ink)' : undefined, fontWeight: 700 }}>{x.days_waiting}d</span>
          <button className="btn sm" onClick={() => setNewOpp(S.brandById[x.brand_id])}>Propose</button></div>)}{!b.qualified_without_opportunity.length && <div className="empty">None — no leak</div>}</div></Card>
      <Card title={`Stale negotiations · ${b.stale_negotiations.length}`} hint={`Negotiating for more than ${S.settings.rules.negotiation_max_days} days`}>
        <div style={{ maxHeight: 210, overflow: 'auto' }}>{b.stale_negotiations.map(x => <div key={x.opportunity_id} className="row small click" style={{ padding: '5px 0', borderBottom: '1px solid #f0eef6', cursor: 'pointer' }} onClick={() => setOpen(x.opportunity_id)}>
          <b style={{ flex: 1 }}>{x.brand}</b><span className="muted">{x.campaign}</span><b>{Lk(x.value_inr)}</b><span style={{ color: 'var(--crit-ink)', fontWeight: 700 }}>{x.days_in_stage}d</span></div>)}{!b.stale_negotiations.length && <div className="empty">None</div>}</div></Card>
      <Card title="Stage conversion" hint="Opportunity level, as of the selected date">
        {[['Opportunities', b.stage_conversion.opportunities, null], ['Reached proposal', b.stage_conversion.reached_proposal, b.stage_conversion.opp_to_proposal], ['Reached negotiation', b.stage_conversion.reached_negotiation, b.stage_conversion.proposal_to_negotiation], ['Confirmed', b.stage_conversion.confirmed, b.stage_conversion.negotiation_to_confirmed]].map(([l, n, r]) =>
          <div key={l} className="row small" style={{ padding: '6px 0', borderBottom: '1px solid #f0eef6' }}><span style={{ flex: 1 }}>{l}</span><b>{n}</b><span className="muted" style={{ width: 46, textAlign: 'right' }}>{r != null ? P(r) : ''}</span></div>)}
        <p className="small muted" style={{ marginTop: 8 }}>{b.open_opportunities_on_unqualified_brands.length} open opportunities sit on brands that are not qualified.</p></Card>
    </div>
    <Card title="Opportunity pipeline" right={<div className="row"><div className="row" style={{ border: '1px solid var(--line-2)', borderRadius: 8, padding: '2px 8px', background: '#fff' }}><LuSearch className="muted" /><input style={{ border: 0, outline: 0, width: 150 }} placeholder="Search brand / owner" value={q} onChange={e => setQ(e.target.value)} /></div>
      <Seg value={grp} onChange={setGrp} options={[['all', 'All'], ['warm', 'Warm'], ['inbound', 'Inbound'], ['cold', 'Cold']]} /><Seg value={tab} onChange={setTab} options={[['board', 'Board'], ['table', 'Table']]} /><button className="btn pri" onClick={() => setNewOpp({})}><LuPlus />New opportunity</button></div>}>
      {tab === 'board' ? <Board opps={opps} onOpen={setOpen} /> :
        <SortTable rows={opps} onRow={r => setOpen(r.opportunity_id)} rowKey="opportunity_id" initial={{ k: 'value_inr', dir: 'desc' }} cols={[
          { k: 'brand_name', h: 'Brand', f: r => <b>{r.brand_name}</b> }, { k: 'originating_campaign_name', h: 'Source', f: r => <span><Dot c={GROUP_COLOR[r.channel_group] || 'var(--s7)'} />{r.originating_campaign_name}</span> },
          { k: 'stage', h: 'Stage', f: r => <Pill k={r.stage} /> }, { k: 'value_inr', h: 'Value', r: 1, f: r => L(r.value_inr) }, { k: 'support_type', h: 'Type' }, { k: 'owner_name', h: 'Owner' },
          { k: 'brand_status', h: 'Brand status', f: r => <Pill k={r.brand_status}>{r.brand_status}</Pill> }, { k: 'days_in_stage', h: 'Days in stage', r: 1 }, { k: 'confirmed_at', h: 'Confirmed', f: r => r.confirmed_at ? dt(r.confirmed_at) : '' }, { k: 'industry', h: 'Industry' }]} />}
    </Card>
    {open && <OppDrawer id={open} onClose={() => setOpen(null)} />}{newOpp && <NewOppModal brand={newOpp.brand_id ? newOpp : null} onClose={() => setNewOpp(null)} />}
  </>;
}
