import React, { useState } from 'react';
import { useStore, todayStr, addDays } from '../store.jsx';
import { campaignKpis, overview, funnel, weeklyTrend } from '../../lib/engine.js';
import { Card, Kpi, Verdict, Tag, L, P, dt, GROUP_COLOR, Seg } from '../ui.jsx';
import { LineChart, Columns, Funnel, BarList } from '../charts.jsx';
import { TaskModal, DecisionModal } from '../forms.jsx';
import { LuListPlus, LuGavel, LuSparkles } from 'react-icons/lu';

export function AlertList({ alerts, limit }) {
  const { askAI } = useStore();
  const [task, setTask] = useState(null), [dec, setDec] = useState(null);
  const shown = limit ? alerts.slice(0, limit) : alerts;
  return <>{shown.map(a => <div key={a.id} className={`alert ${a.severity}`}>
    <div style={{ flex: 1 }}>
      <div className="row"><Verdict v={a.verdict} /><span className="muted small">{a.rule}{a.strategy_id ? ` · ${a.strategy_id}` : ''}</span></div>
      <div className="t">{a.title}</div><div className="d">{a.detail}</div>
      <div className="acts">
        {a.task && <button className="btn sm" onClick={() => setTask({ ...a.task, title: a.task.title, due_date: addDays(todayStr(), a.severity === 'critical' ? 2 : 5), notes: `From alert “${a.rule}”: ${a.title}`, source: 'alert', campaign_id: a.campaign_id || '' })}><LuListPlus />Create task</button>}
        {(a.campaign_id || a.strategy_id) && a.verdict !== 'WATCH' && <button className="btn sm" onClick={() => setDec({ target_type: a.campaign_id ? 'campaign' : 'strategy', target_id: a.campaign_id || a.strategy_id, decision: a.verdict === 'SCALE' ? 'SCALE' : a.verdict === 'STOP' ? 'STOP' : 'CHANGE', rule: a.rule, rationale: `${a.title}. ${a.detail}` })}><LuGavel />Log decision</button>}
        <button className="btn sm ghost" onClick={() => askAI(`Explain this alert and what we should do: “${a.title}”. Check the underlying records.`)}><LuSparkles />Ask AI</button>
      </div></div></div>)}
    {!alerts.length && <div className="empty">No rule has fired at this date.</div>}
    {task && <TaskModal task={task} onClose={() => setTask(null)} />}{dec && <DecisionModal init={dec} onClose={() => setDec(null)} />}</>;
}

export default function Overview() {
  const { S, alerts, mode } = useStore();
  const ov = overview(S), k = campaignKpis(S), f = funnel(S), tr = weeklyTrend(S);
  const [trendView, setTrendView] = useState('count');
  const byGroup = ['warm', 'inbound', 'cold'].map(g => ({ g, v: k.filter(c => c.channel_group === g).reduce((a, c) => a + c.confirmed_value_inr, 0), t: k.filter(c => c.channel_group === g).reduce((a, c) => a + c.touches, 0) }));
  const totT = byGroup.reduce((a, x) => a + x.t, 0), totV = byGroup.reduce((a, x) => a + x.v, 0);
  return <>
    <div className="grid g6">
      <Kpi hero label="Confirmed partnerships" value={`${ov.confirmed_partnerships} / ${ov.confirmed_goal}`} foot={`${P(ov.confirmed_vs_goal)} of goal · ${ov.target_version}`} progress={ov.confirmed_vs_goal} />
      <Kpi label="Confirmed value" tag={<Tag kind="src">data</Tag>} value={L(ov.confirmed_value_inr)} foot={`${L(ov.confirmed_cash_inr)} cash · ${L(ov.confirmed_inkind_inr)} in-kind`} />
      <Kpi label="Cash collected" tag={ov.payments_recorded ? <Tag kind="src">payments</Tag> : <Tag kind="model">modelled</Tag>} value={L(ov.modelled_cash_collected_inr)} foot={ov.payments_recorded ? `${L(ov.cash_received_recorded_inr)} recorded received` : 'No payment data — signing-time collection model'} />
      <Kpi label="Qualified brands" value={`${ov.qualified_brands} / ${ov.qualified_goal}`} foot={`${P(ov.qualified_vs_goal)} of goal`} progress={ov.qualified_vs_goal} />
      <Kpi label="Open pipeline" value={L(ov.open_pipeline_inr)} foot={`${ov.open_opportunities} open · weighted ${L(ov.weighted_pipeline_inr)}`} tag={<Tag kind="model">weighted</Tag>} />
      <Kpi label="Pace vs plan curve" value={`${ov.confirmed_partnerships} vs ${ov.pace_expected_confirmed}`} foot={`${ov.days_to_event > 0 ? ov.days_to_event + ' days to festival' : 'Festival date reached'} · coverage ${ov.coverage_ratio ?? '—'}×`} progress={ov.pace_expected_confirmed ? ov.confirmed_partnerships / ov.pace_expected_confirmed : null} />
    </div>
    <div className="grid g-6-4">
      <Card title={`Decisions needed · ${alerts.length}`} hint="Scale / change / stop rules from the strategy, evaluated on the data as of the selected date. Each alert turns into a task or a logged decision.">
        <div style={{ maxHeight: 520, overflow: 'auto', paddingRight: 4 }}><AlertList alerts={alerts} /></div>
      </Card>
      <div className="grid" style={{ alignContent: 'start' }}>
        <Card title="Funnel" hint="Brand-level steps, then opportunity-level. Withdrawn deals are not counted as confirmed."><Funnel rows={f} /></Card>
        <Card title="Where the money came from" hint="Share of touches vs share of confirmed value, by channel group">
          {byGroup.map(x => <div key={x.g} style={{ margin: '8px 0' }}>
            <div className="row small"><b style={{ width: 70 }}>{x.g[0].toUpperCase() + x.g.slice(1)}</b><span className="muted">{x.t} touches ({P(totT ? x.t / totT : 0)})</span><span className="sp" /><b className="num">{L(x.v)}</b><span className="muted">({P(totV ? x.v / totV : 0)})</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginTop: 4 }}>
              <div className="progress" title="share of touches"><i style={{ width: P(totT ? x.t / totT : 0), background: '#cfcbe0' }} /></div>
              <div className="progress" title="share of value"><i style={{ width: P(totV ? x.v / totV : 0), background: GROUP_COLOR[x.g] }} /></div></div></div>)}
          <div className="legend"><span><i className="dotc" style={{ background: '#cfcbe0' }} />share of touches</span><span><i className="dotc" style={{ background: 'var(--s1)' }} />share of confirmed value (group colour)</span></div>
        </Card>
      </div>
    </div>
    <div className="grid g2">
      <Card title="Confirmed vs plan curve" hint={`Cumulative, weekly, to ${dt(S.asOf)}`} right={<Seg value={trendView} onChange={setTrendView} options={[['count', 'Deals'], ['value', 'Value']]} />}>
        {trendView === 'count' ? <LineChart data={tr} x="week_start" xfmt={dt} series={[{ key: 'confirmed_cumulative', label: 'Confirmed (actual)', color: 'var(--s1)' }, { key: 'pace_expected_confirmed', label: 'Plan curve × goal', color: 'var(--s2)', dash: true }]} />
          : <LineChart data={tr} x="week_start" xfmt={dt} fmt={L} series={[{ key: 'confirmed_value_cumulative_inr', label: 'Confirmed value', color: 'var(--s1)' }]} />}
      </Card>
      <Card title="Outreach effort per week" hint="Root touches (outreach sent, introductions, inbound forms) by channel group">
        <Columns data={tr} x="week_start" xfmt={dt} series={[{ key: 'touches_warm_inbound', label: 'Warm + inbound', color: 'var(--s1)' }, { key: 'touches_cold', label: 'Cold', color: 'var(--cold)' }]} />
      </Card>
    </div>
    <Card title="Confirmed value by source campaign" hint="One source per deal: the campaign recorded when the opportunity was created">
      <BarList rows={k.map(c => ({ label: c.campaign, value: c.confirmed_value_inr, color: GROUP_COLOR[c.channel_group] || 'var(--s7)', note: `${c.confirmed} deals · ${c.touches} touches` })).sort((a, b) => b.value - a.value)} fmt={L} />
    </Card>
    {mode === 'local' && <div className="banner">Running in local mode: edits are saved in this browser only. Connect Supabase (see setup) for shared, persistent changes.</div>}
  </>;
}
