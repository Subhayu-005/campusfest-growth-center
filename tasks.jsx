import React, { useState } from 'react';
import { useStore, todayStr } from './store.jsx';
import { ownerLoadTasks } from './engine.js';
import { Card, Seg, SortTable, Pill, Verdict, dt } from './ui.jsx';
import { TaskModal, DecisionModal } from './forms.jsx';
import { LuPlus, LuGavel, LuSparkles } from 'react-icons/lu';

const COLS = [['todo', 'To do'], ['in_progress', 'In progress'], ['blocked', 'Blocked'], ['done', 'Done']];

export default function Tasks() {
  const { db, S, saveTask, askAI } = useStore();
  const [view, setView] = useState('board'), [edit, setEdit] = useState(null), [owner, setOwner] = useState(''), [strat, setStrat] = useState(''), [over, setOver] = useState(null), [dec, setDec] = useState(false);
  const today = todayStr(), name = id => db.team.find(t => t.id === id)?.name || id;
  const tasks = db.tasks.filter(t => (!owner || t.owner_id === owner) && (!strat || t.strategy_id === strat));
  const load = ownerLoadTasks(S, Date.now());
  return <>
    <div className="grid g-6-4">
      <Card title="Team load — next 7 days" hint="Estimated hours of open tasks due within 7 days vs weekly capacity (6 people × 16 h: 2 h on weekdays, 3 h on weekend days)">
        {load.map(o => <div key={o.owner_id} className="row small" style={{ margin: '7px 0' }}>
          <span style={{ width: 130 }}><b>{o.owner}</b></span>
          <div className="progress" style={{ flex: 1, height: 10 }}><i style={{ width: Math.min(100, (o.utilisation || 0) * 100) + '%', background: o.utilisation > 1 ? 'var(--crit)' : o.utilisation > .8 ? 'var(--serious)' : 'var(--brand-2)' }} /></div>
          <span className="num" style={{ width: 90, textAlign: 'right' }}>{o.hours_due_7d} / {o.capacity_week} h</span><span className="muted" style={{ width: 80 }}>{o.open_tasks} open{o.overdue ? `, ${o.overdue} late` : ''}</span></div>)}
      </Card>
      <Card title="Decision log" hint="Every scale / change / stop call, with the evidence used" right={<button className="btn sm" onClick={() => setDec(true)}><LuGavel />Log decision</button>}>
        <div style={{ maxHeight: 230, overflow: 'auto' }}>{[...db.decisions].reverse().map(d => <div key={d.id} className="small" style={{ padding: '6px 0', borderBottom: '1px solid #f0eef6' }}>
          <div className="row"><Verdict v={d.decision} /><b>{d.target_type === 'campaign' ? db.campaigns.find(c => c.sponsor_campaign_id === d.target_id)?.campaign_name : (db.strategies.find(s => s.id === d.target_id)?.name || d.target_id)}</b><span className="muted">{dt(d.date)} · {name(d.owner_id)}</span></div>
          <div className="muted" style={{ marginTop: 3 }}>{d.rationale}</div></div>)}{!db.decisions.length && <div className="empty">No decisions yet. Log one from an alert on the Overview.</div>}</div>
      </Card>
    </div>
    <Card title="Tasks & action items" hint="Drag cards between columns to change status. Tasks created from alerts or the AI analyst are tagged with their source."
      right={<div className="row">
        <select className="btn" value={owner} onChange={e => setOwner(e.target.value)}><option value="">All owners</option>{db.team.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <select className="btn" value={strat} onChange={e => setStrat(e.target.value)}><option value="">All strategies</option>{db.strategies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <Seg value={view} onChange={setView} options={[['board', 'Board'], ['table', 'Table']]} />
        <button className="btn ghost" onClick={() => askAI('Review our open tasks: what is overdue, who is overloaded, and what should we reprioritise this week?')}><LuSparkles />Review</button>
        <button className="btn pri" onClick={() => setEdit({})}><LuPlus />New task</button></div>}>
      {view === 'board' ? <div className="kanban">{COLS.map(([st, label]) => { const list = tasks.filter(t => (t.status || 'todo') === st).sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
        return <div key={st} className={`col ${over === st ? 'drop' : ''}`} onDragOver={e => { e.preventDefault(); setOver(st); }} onDragLeave={() => setOver(null)}
          onDrop={e => { e.preventDefault(); setOver(null); const t = db.tasks.find(x => x.id === e.dataTransfer.getData('text/plain')); if (t && t.status !== st) saveTask({ ...t, status: st, updated_at: new Date().toISOString() }, `Moved to ${label}`); }}>
          <h4><span>{label}</span><span>{list.length}</span></h4>
          {list.map(t => { const late = t.status !== 'done' && t.due_date && t.due_date < today;
            return <div key={t.id} className="kc" draggable onDragStart={e => e.dataTransfer.setData('text/plain', t.id)} onClick={() => setEdit(t)}>
              <div className="n">{t.title}</div>
              <div className="m"><Pill k={t.priority}>{t.priority}</Pill>{t.strategy_id && <span className="pill">{db.strategies.find(s => s.id === t.strategy_id)?.name || t.strategy_id}</span>}<span>{name(t.owner_id).split(' ')[0]}</span>
                <span style={late ? { color: 'var(--crit-ink)', fontWeight: 700 } : null}>{late ? 'late · ' : ''}{dt(t.due_date)}</span>{t.est_hours ? <span>{t.est_hours} h</span> : null}{t.source && t.source !== 'manual' && <span className="tag plan">{t.source}</span>}</div></div>; })}</div>; })}</div>
        : <SortTable rows={tasks} onRow={setEdit} rowKey="id" initial={{ k: 'due_date', dir: 'asc' }} cols={[{ k: 'title', h: 'Task', f: r => <b>{r.title}</b> }, { k: 'owner_id', h: 'Owner', f: r => name(r.owner_id) }, { k: 'due_date', h: 'Due', f: r => dt(r.due_date) },
          { k: 'status', h: 'Status', f: r => <Pill k={r.status}>{r.status?.replace('_', ' ')}</Pill> }, { k: 'priority', h: 'Priority', f: r => <Pill k={r.priority}>{r.priority}</Pill> }, { k: 'strategy_id', h: 'Strategy' }, { k: 'est_hours', h: 'Hours', r: 1 }, { k: 'source', h: 'Source' }]} />}
    </Card>
    {edit && <TaskModal task={edit.id ? edit : null} onClose={() => setEdit(null)} />}{dec && <DecisionModal onClose={() => setDec(false)} />}
  </>;
}
