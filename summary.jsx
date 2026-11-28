import React from 'react';
import { useStore } from '../store.jsx';
import { overview, campaignKpis, bottlenecks, planParams } from '../../lib/engine.js';
import { PLAN_META, runPlanModel, planBridge } from '../../lib/plan.js';
import { L, P, dt, Verdict } from '../ui.jsx';
import { LuArrowRight, LuSparkles } from 'react-icons/lu';

function Stat({ n, label, sub }) {
  return <div className="stat"><div className="stat-n num">{n}</div><div className="stat-l">{label}</div>{sub && <div className="stat-s">{sub}</div>}</div>;
}

export default function Summary() {
  const { S, db, alerts, askAI } = useStore();
  const ov = overview(S), k = campaignKpis(S), b = bottlenecks(S);
  const grp = g => k.filter(c => c.channel_group === g);
  const sum = (a, f) => a.reduce((x, c) => x + c[f], 0);
  const warmIn = [...grp('warm'), ...grp('inbound')], cold = grp('cold');
  const totT = sum(k, 'touches'), wiT = sum(warmIn, 'touches'), wiV = sum(warmIn, 'confirmed_value_inr'), coldT = sum(cold, 'touches'), coldWon = sum(cold, 'confirmed');
  const won = S.opps.filter(o => o.is_won), late = won.filter(o => o.days_before_event_signed < 21).reduce((a, o) => a + o.value_inr, 0);
  const m = runPlanModel(planParams(S, 'base')), br = planBridge(planParams(S, 'base'));
  const t = PLAN_META.targets_cash_collected_inr;
  const today = new Date().toISOString().slice(0, 10);
  const next = db.tasks.filter(x => x.status !== 'done').sort((a, b) => String(a.due_date).localeCompare(String(b.due_date))).slice(0, 4);
  const name = id => db.team.find(x => x.id === id)?.name || id;
  const crit = alerts.filter(a => a.verdict === 'STOP' || a.verdict === 'CHANGE');
  return <>
    <section className="story">
      <div className="story-col">
        <div className="eyebrow"><span className="dot-y" />Part 1 · What happened in 2025 <span className="muted">(source data, as of {dt(S.asOf)})</span></div>
        <div className="stats">
          <Stat n={`${ov.confirmed_partnerships} / ${ov.confirmed_goal}`} label="sponsors confirmed vs goal" sub={`${P(ov.confirmed_vs_goal)} of goal`} />
          <Stat n={L(ov.confirmed_cash_inr)} label="cash sponsorship confirmed" sub={`+ ${L(ov.confirmed_inkind_inr)} in-kind`} />
          <Stat n={L(ov.modelled_cash_collected_inr)} label="cash likely collected" sub={ov.payments_recorded ? 'from recorded payments' : 'estimate — no payment data'} />
          <Stat n={`${ov.qualified_brands} / ${ov.qualified_goal}`} label="brands qualified vs goal" sub={`${S.brands.length} brands researched`} />
        </div>
        <h3 className="h">What the numbers say</h3>
        <ol className="lessons">
          <li><b>Warm and inbound channels did all the work.</b> They were {P(totT ? wiT / totT : 0)} of outreach effort ({wiT} of {totT} touches) but brought {P(ov.confirmed_value_inr ? wiV / ov.confirmed_value_inr : 0)} of confirmed value. Cold channels (email, LinkedIn, old-conversation revival): {coldWon} sponsors from {coldT} touches.</li>
          <li><b>Interested brands were left waiting.</b> {b.qualified_without_opportunity.length} qualified brands never received a proposal, and {b.stale_negotiations.length} negotiations sat for more than {S.settings.rules.negotiation_max_days} days.</li>
          <li><b>Deals were signed late.</b> {L(late)} ({P(ov.confirmed_value_inr ? late / ov.confirmed_value_inr : 0)}) of value was signed in the last three weeks, when collecting cash before the festival is hardest.</li>
        </ol>
        <a className="link" href="#/overview">See the 2025 performance in detail <LuArrowRight /></a>
      </div>

      <div className="story-col">
        <div className="eyebrow"><span className="dot-p" />Part 2 · What we will do in 2027 <span className="muted">(plan — assumptions)</span></div>
        <div className="target">
          <div><div className="stat-n num">{L(t.base)}</div><div className="stat-l">base target: cash collected before CampusFest 2027</div></div>
          <div className="target-side"><div><b>{L(t.stretch)}</b> stretch</div><div><b>{L(t.downside)}</b> downside</div><div className="muted small">vs {L(PLAN_META.baseline_2025.confirmed_cash_inr)} cash confirmed in 2025</div></div>
        </div>
        <h3 className="h">Five bets, in priority order</h3>
        <table className="bets"><tbody>
          {[...db.strategies].sort((a, b) => a.rank - b.rank).map(s => { const d = br.find(r => r.id === s.id);
            return <tr key={s.id}><td className="muted" /><td><b>{s.rank}.</b> {s.name} <span className="muted small">({s.id})</span><div className="muted small">{name(s.owner_id)} · {s.status}</div></td><td className="r num">+{L(d?.delta)}</td></tr>; })}
          <tr className="tot"><td /><td>Model total with all five (base)</td><td className="r num"><b>{L(m.collected)}</b></td></tr>
        </tbody></table>
        <a className="link" href="#/plan">Open the 2027 plan and what-if model <LuArrowRight /></a>
      </div>
    </section>

    <section className="grid g2">
      <div className="card">
        <div className="card-h"><div className="grow"><h3>Decisions the rules are asking for</h3><p className="hint" style={{ margin: 0 }}>Scale / change / stop rules from the strategy, checked on the data as of {dt(S.asOf)}</p></div><a className="btn sm" href="#/overview">All {alerts.length}</a></div>
        {crit.slice(0, 4).map(a => <div key={a.id} className="line"><Verdict v={a.verdict} /><span>{a.title}</span></div>)}
        {!crit.length && <p className="muted">Nothing needs a decision at this date.</p>}
      </div>
      <div className="card">
        <div className="card-h"><div className="grow"><h3>Next up for the team</h3><p className="hint" style={{ margin: 0 }}>Open tasks by due date</p></div><a className="btn sm" href="#/tasks">All tasks</a></div>
        {next.map(x => <div key={x.id} className="line"><span className={`due ${x.due_date < today ? 'late' : ''}`}>{dt(x.due_date)}</span><span style={{ flex: 1 }}>{x.title}</span><span className="muted small">{name(x.owner_id).split(' ')[0]}</span></div>)}
        <button className="btn sm" style={{ marginTop: 10 }} onClick={() => askAI('What should the team focus on this week, and why? Use the data and the open tasks.')}><LuSparkles />Ask the analyst what to prioritise</button>
      </div>
    </section>
  </>;
}
