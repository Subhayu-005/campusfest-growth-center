import React, { useEffect, useRef, useState } from 'react';
import { useStore, newId, todayStr, addDays, effectiveAt } from './store.jsx';
import { Verdict, L } from './ui.jsx';
import { LuSend, LuX, LuSparkles, LuCheck, LuTrash2, LuMaximize2 } from 'react-icons/lu';

const SUGGEST = [
  'Why did we miss the confirmed-partnership goal, and what was the biggest bottleneck?',
  'Which campaigns should we scale, change or stop right now? Show the evidence.',
  'Compare warm vs cold channels on cost of effort and conversion.',
  'How much cash have we actually collected?',
  'Which qualified brands are still waiting for a proposal? Create tasks for the top 3.',
  'If our warm close rate is only 55%, what happens to the 2027 base target?',
];

function inline(s) {
  const out = []; let rest = s, k = 0; const re = /(\*\*[^*]+\*\*|`[^`]+`)/;
  while (rest) { const m = re.exec(rest); if (!m) { out.push(rest); break; } if (m.index) out.push(rest.slice(0, m.index));
    out.push(m[0].startsWith('**') ? <b key={k++}>{m[0].slice(2, -2)}</b> : <code key={k++}>{m[0].slice(1, -1)}</code>); rest = rest.slice(m.index + m[0].length); }
  return out;
}
export function Markdown({ text }) {
  const lines = String(text).split('\n'), blocks = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*\|/.test(l)) { const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) { if (!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i])) rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())); i++; }
      blocks.push(<table key={i}><tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, n) => j === 0 ? <th key={n}>{inline(c)}</th> : <td key={n}>{inline(c)}</td>)}</tr>)}</tbody></table>); continue; }
    if (/^\s*[-*•]\s+/.test(l)) { const items = []; while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*•]\s+/, '')); i++; } blocks.push(<ul key={i}>{items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>); continue; }
    if (/^\s*\d+[.)]\s+/.test(l)) { const items = []; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++; } blocks.push(<ol key={i}>{items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ol>); continue; }
    if (/^#{1,4}\s/.test(l)) { blocks.push(<p key={i}><b>{inline(l.replace(/^#+\s/, ''))}</b></p>); i++; continue; }
    if (l.trim()) blocks.push(<p key={i}>{inline(l)}</p>); i++;
  }
  return <>{blocks}</>;
}

function Proposal({ p, onDone }) {
  const { db, S, saveTask, logDecision, oppVersion, asOf } = useStore();
  const [state, setState] = useState(p._state || 'pending');
  const name = id => db.team.find(t => t.id === id)?.name || id;
  const apply = async () => {
    let ok = false, label = '';
    if (p.type === 'create_task') { const t = { id: newId('TK'), title: p.title, owner_id: p.owner_id || 'T06', due_date: p.due_date || addDays(todayStr(), 3), status: p.status || 'todo', priority: p.priority || 'medium', est_hours: p.est_hours || 2, strategy_id: p.strategy_id || '', campaign_id: p.campaign_id || '', opportunity_id: p.opportunity_id || '', notes: p.rationale, source: 'ai', created_at: new Date().toISOString() };
      ok = await saveTask(t, 'Task created from AI'); label = `created task ${t.id} “${t.title}” for ${name(t.owner_id)} due ${t.due_date}`; }
    else if (p.type === 'update_task') { const t = db.tasks.find(x => x.id === p.task_id); if (t) { const n = { ...t, ...Object.fromEntries(['title', 'owner_id', 'due_date', 'status', 'priority', 'est_hours'].filter(k => p[k] != null && p[k] !== '').map(k => [k, p[k]])), updated_at: new Date().toISOString() }; ok = await saveTask(n, 'Task updated'); label = `updated task ${t.id}`; } }
    else if (p.type === 'log_decision') { const isCamp = !!p.campaign_id; ok = await logDecision({ id: newId('DEC'), date: todayStr(), as_of: asOf, target_type: isCamp ? 'campaign' : 'strategy', target_id: p.campaign_id || p.strategy_id, decision: (p.decision || 'CHANGE').toUpperCase(), rationale: p.rationale, owner_id: p.owner_id || 'T06', source: 'ai' }); label = `logged ${p.decision} on ${p.campaign_id || p.strategy_id}`; }
    else if (p.type === 'update_opportunity') { const o = S.oppById[p.opportunity_id]; if (o) { ok = await oppVersion(o, { stage: p.stage || o.stage, value_inr: p.value_inr ?? o.value_inr, owner_id: p.owner_id || o.owner_id }, effectiveAt(asOf)); label = `updated ${o.brand_name}`; } }
    setState(ok ? 'done' : 'failed'); onDone(ok ? `User confirmed: ${label}.` : null);
  };
  const desc = p.type === 'create_task' ? <><b>Create task:</b> {p.title}<div className="muted">{name(p.owner_id || 'T06')} · due {p.due_date || 'in 3 days'} · {p.priority || 'medium'}{p.strategy_id ? ' · ' + p.strategy_id : ''}</div></>
    : p.type === 'log_decision' ? <><b>Log decision:</b> <Verdict v={(p.decision || 'CHANGE').toUpperCase()} /> on {p.campaign_id ? (db.campaigns.find(c => c.sponsor_campaign_id === p.campaign_id)?.campaign_name || p.campaign_id) : (db.strategies.find(s => s.id === p.strategy_id)?.name || p.strategy_id)}</>
    : p.type === 'update_opportunity' ? <><b>Update opportunity</b> {p.opportunity_id}: {p.stage ? 'stage → ' + p.stage : ''} {p.value_inr ? 'value → ' + L(p.value_inr) : ''}</>
    : <><b>Update task</b> {p.task_id}: {['status', 'owner_id', 'due_date', 'priority'].filter(k => p[k]).map(k => `${k} → ${p[k]}`).join(', ')}</>;
  return <div className="prop">{desc}<div className="muted small" style={{ marginTop: 4 }}>{p.rationale}</div>
    <div className="row">{state === 'pending' ? <><button className="btn sm pri" onClick={apply}><LuCheck />Confirm</button><button className="btn sm" onClick={() => { setState('dismissed'); onDone(null); }}>Dismiss</button></> : <span className="small" style={{ fontWeight: 700, color: state === 'done' ? 'var(--good-ink)' : 'var(--ink-3)' }}>{state === 'done' ? '✓ Saved' : state === 'failed' ? 'Could not apply' : 'Dismissed'}</span>}</div></div>;
}

export default function Chat({ page }) {
  const { asOf, mode, changes, chatSeed, setChatOpen } = useStore();
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(sessionStorage.getItem('gc_chat') || '[]'); } catch { return []; } });
  const [input, setInput] = useState(''), [busy, setBusy] = useState(false);
  const box = useRef(), lastSeed = useRef(null);
  useEffect(() => { try { sessionStorage.setItem('gc_chat', JSON.stringify(msgs.slice(-40))); } catch {} if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs, busy]);
  const send = async text => {
    const q = (text ?? input).trim(); if (!q || busy) return; setInput('');
    const history = [...msgs, { role: 'user', text: q }]; setMsgs(history); setBusy(true);
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.filter(m => m.role !== 'note').map(m => ({ role: m.role, text: m.text })), as_of: asOf, changes: mode === 'local' ? changes : undefined }) });
      const j = await r.json().catch(() => ({ reply: `Server returned ${r.status}. Is the API deployed?`, error: true }));
      setMsgs(m => [...m, { role: 'assistant', text: j.reply, trace: j.trace, proposals: j.proposals, error: j.error, model: j.model, as_of: asOf, confidence: j.confidence, data_gap: j.data_gap, checks: j.checks, degraded: j.degraded }]);
    } catch (e) { setMsgs(m => [...m, { role: 'assistant', text: 'Could not reach the AI service: ' + e.message, error: true }]); }
    setBusy(false);
  };
  useEffect(() => { if (chatSeed && chatSeed.t !== lastSeed.current) { lastSeed.current = chatSeed.t; send(chatSeed.q); } }, [chatSeed]); // eslint-disable-line
  const onDone = (mi, pi) => note => { setMsgs(m => { const n = [...m]; const msg = { ...n[mi] }; msg.proposals = msg.proposals.map((p, j) => j === pi ? { ...p, _state: note ? 'done' : 'dismissed' } : p); n[mi] = msg; if (note) n.push({ role: 'user', text: `[${note}]`, system: true }); return n; }); };
  return <div className={`chat ${page ? 'page' : ''}`}>
    <div className="chat-h"><LuSparkles size={20} /><div style={{ flex: 1 }}><b>AI Growth Analyst</b><small>Grounded in the live records · data as of {asOf}</small></div>
      {msgs.length > 0 && <button className="btn sm ghost" style={{ color: '#fff' }} title="Clear conversation" onClick={() => setMsgs([])}><LuTrash2 /></button>}
      {!page && <a className="btn sm ghost" style={{ color: '#fff' }} href="#/assistant" title="Open full page" onClick={() => setChatOpen(false)}><LuMaximize2 /></a>}
      {!page && <button className="btn sm ghost" style={{ color: '#fff' }} onClick={() => setChatOpen(false)}><LuX /></button>}</div>
    <div className="msgs" ref={box}>
      {!msgs.length && <div><p className="small muted" style={{ marginTop: 0 }}>Ask about performance, bottlenecks, what to scale or stop, or a what-if on the 2027 plan. Every number comes from tool calls on the current records; actions need your confirmation.</p>
        <div className="sugg">{SUGGEST.map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}</div></div>}
      {msgs.map((m, i) => m.system ? <div key={i} className="small muted" style={{ alignSelf: 'center' }}>{m.text}</div> :
        <div key={i} className={`msg ${m.role === 'user' ? 'u' : 'a'} ${m.error ? 'err' : ''}`}>
          {m.role === 'user' ? m.text : <Markdown text={m.text} />}
          {m.proposals?.map((p, j) => <Proposal key={p.proposal_id || j} p={p} onDone={onDone(i, j)} />)}
          {m.role === 'assistant' && !m.error && <div className="meta">
            {m.confidence && <span className={`conf ${m.confidence}`}>{m.confidence} confidence</span>}
            {m.checks && <span className={m.checks.unverified?.length ? 'chk warn' : 'chk'}>{m.checks.unverified?.length ? `${m.checks.unverified.length} figure(s) unverified` : 'figures checked against data ✓'}</span>}
            {m.data_gap && <span className="gap" title={m.data_gap}>data gap noted</span>}</div>}
          {(m.trace?.length > 0 || m.model) && <details className="trace"><summary>How I got this: live snapshot{m.trace?.length ? ` + ${m.trace.length} data request${m.trace.length > 1 ? 's' : ''}` : ''}{m.as_of ? ` · data as of ${m.as_of}` : ''}{m.checks?.ms ? ` · ${(m.checks.ms / 1000).toFixed(1)}s` : ''}{m.model ? ` · ${m.model}` : ''}</summary>
            {m.checks?.plan && <code>plan: {m.checks.plan}</code>}
            {m.trace?.map((t, j) => <code key={j}>{t.ok ? '✓' : '✗'} {t.tool}({Object.keys(t.args || {}).length ? JSON.stringify(t.args) : ''})</code>)}
            {m.data_gap && <code>data gap: {m.data_gap}</code>}</details>}
        </div>)}
      {busy && <div className="msg a"><div className="typing"><i /><i /><i /></div><div className="small muted">Planning → pulling live data → writing → checking figures…</div></div>}
    </div>
    <div className="chat-in"><textarea value={input} placeholder="Ask the analyst… (Enter to send)" onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
      <button className="btn acc" onClick={() => send()} disabled={busy || !input.trim()}><LuSend /></button></div>
  </div>;
}
