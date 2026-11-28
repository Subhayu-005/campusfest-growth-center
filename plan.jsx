import React, { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { planParams } from '../../lib/engine.js';
import { PLAN_META, runPlanModel, planBridge, deepMerge, MODEL_PARAMS } from '../../lib/plan.js';
import { Card, Kpi, Seg, Tag, L, Lk, P, Verdict } from '../ui.jsx';
import { Waterfall, BarList } from '../charts.jsx';
import { LuSave, LuRotateCcw, LuSparkles } from 'react-icons/lu';
import { StrategyCards } from './campaigns.jsx';

const SLIDERS = [
  { k: 'sign_warm', label: 'Warm close rate (proposal → signed)', min: .3, max: .96, step: .01, pct: true, note: '2025 synthetic: 96%' },
  { k: 'ren.3', label: 'Renewal sign rate (renew and revive)', min: .2, max: .8, step: .01, pct: true },
  { k: 'nm.3', label: 'Near-miss revival sign rate (renew and revive)', min: .1, max: .7, step: .01, pct: true },
  { k: 'sla', label: 'Qualified → proposal with faster proposals', min: .5, max: 1, step: .01, pct: true },
  { k: 'top.3', label: 'Top-account close rate (tiered pricing)', min: 0, max: .6, step: .01, pct: true },
  { k: 'slots.assoc', label: 'Associate slots', min: 4, max: 20, step: 1 },
  { k: 'slots.act', label: 'Activation slots', min: 4, max: 20, step: 1 },
  { k: 'price.assoc', label: 'Associate price (₹ lakh)', min: .6, max: 1.4, step: .05 },
  { k: 'price.title', label: 'Title price (₹ lakh)', min: 1.5, max: 6, step: .25 },
  { k: 'mix.0', label: 'Share of value signed >6 weeks out', min: .1, max: .8, step: .01, pct: true, note: 'mid share adjusts; late fixed' },
];
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
function setPath(o, p, v) { const ks = p.split('.'); const out = structuredClone(o); let cur = out; ks.slice(0, -1).forEach(k => cur = cur[k]); cur[ks.at(-1)] = v;
  if (p === 'mix.0') { const late = out.mix[2]; out.mix[1] = Math.max(0, +(1 - v - late).toFixed(3)); } return out; }

export default function Plan() {
  const { S, db, commit, askAI } = useStore();
  const [sc, setSc] = useState('base');
  const saved = planParams(S, sc);
  const [draft, setDraft] = useState(null);
  const P0 = draft?.sc === sc ? draft.P : saved;
  const m = useMemo(() => runPlanModel(P0), [P0]), base = useMemo(() => runPlanModel(MODEL_PARAMS[sc]), [sc]), br = useMemo(() => planBridge(P0), [P0]);
  const cap = db.team.reduce((a, t) => a + (+t.weekly_hours || 0), 0), capTotal = Math.round(cap * 15.4);
  const dirty = draft?.sc === sc;
  const saveOverrides = async () => { const s = db.settingsObj; const ov = { ...(s.model_overrides || {}) }; ov[sc] = diff(MODEL_PARAMS[sc], P0);
    if (await commit([{ table: 'settings', record_id: 'main', data: { ...db.settings.find(x => x.id === 'main'), id: 'main', model_overrides: ov } }], `Saved ${sc} assumptions`)) setDraft(null); };
  const resetOverrides = async () => { const s = db.settingsObj; const ov = { ...(s.model_overrides || {}) }; delete ov[sc]; await commit([{ table: 'settings', record_id: 'main', data: { ...db.settings.find(x => x.id === 'main'), id: 'main', model_overrides: ov } }], 'Restored strategy assumptions'); setDraft(null); };
  const t = PLAN_META.targets_cash_collected_inr;
  return <>
    <div className="banner"><b>CampusFest 2027 · Bengaluru · 10–11 Apr 2027.</b> This page is the plan, built from the 2025 data plus assumptions. Selling window 1 Dec 2026 → last signing 19 Mar 2027 → cash in by 9 Apr 2027.</div>
    <div className="grid g6">
      <Kpi label="Base target · cash collected" value={L(t.base)} foot={`${L(PLAN_META.targets_signed_inr.base)} signed · ${PLAN_META.targets_sponsors.base} sponsors`} />
      <Kpi label="Stretch" tag={<Tag kind="plan">plan</Tag>} value={L(t.stretch)} foot={`${PLAN_META.targets_sponsors.stretch} sponsors · needs ~2,600 visitors`} />
      <Kpi label="Downside" tag={<Tag kind="plan">plan</Tag>} value={L(t.downside)} foot="Warm close 55%, no premium, 2025 timing, prices −10%" />
      <Kpi label="2025 baseline" tag={<Tag kind="src">data</Tag>} value={L(PLAN_META.baseline_2025.confirmed_cash_inr)} foot={`cash confirmed (20 deals) · modelled collected ≈${L(PLAN_META.baseline_2025.modelled_2025_cash_collected_inr)} (collection by signing date)`} />
      <Kpi label={`Scenario model (${sc})`} tag={dirty ? <Tag kind="model">what-if</Tag> : null} value={L(m.collected)} foot={`${L(m.gross_signed)} signed · ${m.deals.toFixed(1)} deals · collect ${P(m.collection_rate, 1)}`} />
      <Kpi label="Team hours needed" value={`${Math.round(m.hours)} h`} foot={`of ${capTotal} h capacity (${db.team.length} × ${cap / db.team.length} h/wk × 15.4 wk)`} progress={m.hours / capTotal} />
    </div>
    <div className="grid g-6-4">
      <Card title="How we get there: contribution bridge" hint="Cash collected, marginal credit in execution order: faster proposals → renew and revive → referral engine → tiered pricing → local packs (increments add up exactly)" right={<Seg value={sc} onChange={v => { setSc(v); }} options={[['base', 'Base'], ['stretch', 'Stretch']]} />}>
        <Waterfall fmt={x => '₹' + (x / 1e5).toFixed(1) + 'L'} start={{ label: 'BAU', value: br[0].collected }} steps={br.slice(1).map(r => ({ label: r.id, delta: r.delta, key: r.id }))} endLabel="2027" />
        <p className="small muted">BAU = 2025 channels and timing with the warm close rate normalised. Demand ({m.demand_nonlocal.toFixed(0)} willing non-local sponsors) vs inventory ({m.slots_nonlocal} slots): {m.demand_nonlocal > m.slots_nonlocal ? 'inventory binds, so price and tiers carry the upside.' : 'demand binds, so more demand-side work (renewals, referrals) pays.'}</p>
      </Card>
      <Card title="What-if calculator" hint="Move an assumption to see the effect on cash collected. Save to make it the team's working assumption (the AI analyst uses it too)."
        right={<div className="row"><button className="btn sm" disabled={!dirty} onClick={saveOverrides}><LuSave />Save</button><button className="btn sm ghost" onClick={resetOverrides} title="Back to strategy values"><LuRotateCcw /></button></div>}>
        {SLIDERS.map(s => { const v = get(P0, s.k); return <div key={s.k} className="slider"><div className="lab"><span>{s.label}</span><span className="muted">{s.note}</span></div>
          <input type="range" min={s.min} max={s.max} step={s.step} value={v} onChange={e => setDraft({ sc, P: setPath(P0, s.k, +e.target.value) })} />
          <b className="num" style={{ textAlign: 'right' }}>{s.pct ? P(v) : v}</b></div>; })}
        <div className="row" style={{ marginTop: 8 }}><span className="small">Δ vs strategy {sc}: <b style={{ color: m.collected - base.collected >= 0 ? 'var(--good-ink)' : 'var(--crit-ink)' }}>{m.collected - base.collected >= 0 ? '+' : '−'}{L(Math.abs(m.collected - base.collected))}</b></span><span className="sp" />
          <button className="btn sm ghost" onClick={() => askAI(`Using run_plan_scenario on the ${sc} plan: which single assumption is our cash-collected target most sensitive to, and what is the downside if it misses?`)}><LuSparkles />Ask AI</button></div>
      </Card>
    </div>
    <Card title="The five strategies" hint="Owner, budget, expected extra cash and the line at which we scale, change or stop each one. Status, spend and decisions are editable."><StrategyCards /></Card>
    <div className="grid g2">
      <Card title="Signed deals by source (model)" hint="Expected signed deals per channel before the inventory cap">
        <BarList rows={Object.entries(m.channels).map(([k, v]) => ({ label: k, value: v.signed, color: 'var(--s1)', note: `${v.entries} entries → ${v.prop.toFixed(1)} proposals` })).concat([{ label: 'Local packs', value: m.local.signed, color: 'var(--s3)' }])} fmt={x => x.toFixed(1)} />
      </Card>
      <Card title="Portfolio guardrails (checked every Monday)" hint="From the strategy; the Overview runs the 2025-equivalent rules on the data">
        <table className="t"><thead><tr><th>Guardrail</th><th>Line</th><th>Action</th></tr></thead><tbody>
          <tr><td><b>Pace</b></td><td>≥30% signed by 31 Jan · ≥50% by 27 Feb · ≥90% by 19 Mar</td><td>Miss by &gt;10 pts → bring forward S2 scale-up and S4 premium decision</td></tr>
          <tr><td><b>Coverage</b></td><td>Weighted pipeline ≥1.5× remaining target to 27 Feb</td><td>&lt;1.2× → stop new top-of-funnel, work open deals</td></tr>
          <tr><td><b>Inventory</b></td><td>Tier sold out before 31 Jan</td><td>+10% on remaining tiers; stop adding demand-side effort</td></tr>
          <tr><td><b>Collection</b></td><td>Collected ≥87.5% × signed value due</td><td>Invoice unpaid &gt;21 days → owner calls finance contact</td></tr>
        </tbody></table>
      </Card>
    </div>
    <Card title="Strategy ranking" hint="Score = Value × Confidence × Timing ÷ Cost (₹L cash + hours × ₹500)">
      <table className="t"><thead><tr><th>#</th><th>Strategy</th><th className="r">Value ₹L</th><th className="r">Conf.</th><th className="r">Timing</th><th className="r">Cost ₹L</th><th className="r">Score</th><th>Decision</th><th className="r">+Cash base</th><th className="r">+Cash stretch</th></tr></thead>
        <tbody>{[...db.strategies].sort((a, b) => a.rank - b.rank).map(s => <tr key={s.id}><td>{s.rank}</td><td><b>{s.id}</b> {s.name}</td><td className="r">{s.rice.impact_l}</td><td className="r">{s.rice.confidence}</td><td className="r">{s.rice.time_fit}</td><td className="r">{s.rice.cost_l}</td><td className="r"><b>{s.rice.score}</b></td><td>{s.decision}</td><td className="r">{L(s.incremental_cash_inr.base)}</td><td className="r">{L(s.incremental_cash_inr.stretch)}</td></tr>)}</tbody></table>
    </Card>
  </>;
}
function diff(a, b) { const out = {}; for (const k of Object.keys(b)) { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out[k] = b[k]; } return out; }
