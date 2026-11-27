import React, { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { StoreProvider, useStore } from './store.jsx';
import { Tip, dt } from './ui.jsx';
import Overview from './pages/overview.jsx';
import Campaigns from './pages/campaigns.jsx';
import Pipeline from './pages/pipeline.jsx';
import Tasks from './pages/tasks.jsx';
import Plan from './pages/plan.jsx';
import Data from './pages/data.jsx';
import Chat from './chat.jsx';
import { LuLayoutDashboard, LuMegaphone, LuKanban, LuListChecks, LuTarget, LuDatabase, LuSparkles, LuPlay, LuPause } from 'react-icons/lu';

const PAGES = [
  ['overview', 'Command center', LuLayoutDashboard, Overview, 'Funnel, targets vs actuals, pace and the decisions the rules call for'],
  ['campaigns', 'Campaigns & strategies', LuMegaphone, Campaigns, 'Campaign KPIs, diagnosis, budgets and the S1–S5 portfolio'],
  ['pipeline', 'Pipeline', LuKanban, Pipeline, 'Every opportunity by stage, leaks and stalls, payments'],
  ['tasks', 'Execution', LuListChecks, Tasks, 'Tasks, owners, deadlines, team load and the decision log'],
  ['plan', 'Plan 2027', LuTarget, Plan, 'Targets, contribution bridge, what-if model and guardrails'],
  ['data', 'Data', LuDatabase, Data, 'Edit any record, change log, reset, rules and assumptions'],
  ['assistant', 'AI analyst', LuSparkles, null, 'Ask questions of the live data; turn answers into tasks'],
];
const PRESETS = [['2025-02-07', '7 Feb'], ['2025-02-14', '14 Feb'], ['2025-02-28', '28 Feb'], ['2025-03-15', '15 Mar'], ['2025-04-11', '11 Apr']];

function useHash() { const [h, setH] = useState(() => location.hash.slice(2) || 'overview'); useEffect(() => { const f = () => setH(location.hash.slice(2) || 'overview'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return h; }

function AsOf() {
  const { asOf, setAsOf, db } = useStore(); const [play, setPlay] = useState(false); const t = useRef();
  useEffect(() => {
    if (!play) return; let d = '2025-01-20';
    const step = () => { setAsOf(d); const n = new Date(Date.parse(d + 'T12:00:00Z') + 7 * 864e5).toISOString().slice(0, 10); if (n > db.event.history_end) { setPlay(false); return; } d = n; };
    step(); const id = setInterval(step, 1100); return () => clearInterval(id);
  }, [play]); // eslint-disable-line
  return <div className="asof"><label>Data as of</label><input type="date" value={asOf} min={db.event.history_start} max={db.event.history_end} onChange={e => e.target.value && setAsOf(e.target.value)} />
    <div className="chips">{PRESETS.map(([d, l]) => <button key={d} className={`chip-btn ${asOf === d ? 'on' : ''}`} onClick={() => setAsOf(d)}>{l}</button>)}</div>
    <button className={`chip-btn ${play ? 'on' : ''}`} title="Replay the season week by week" onClick={() => setPlay(p => !p)}>{play ? <LuPause /> : <LuPlay />} Replay</button></div>;
}

function Shell() {
  const page = useHash(), st = useStore();
  const cur = PAGES.find(p => p[0] === page) || PAGES[0], Comp = cur[3];
  const crit = st.alerts.filter(a => a.severity === 'critical').length;
  return <div className="app">
    <aside className="side">
      <div className="logo"><div className="logo-mark">CF</div><div><b>Growth Center</b><span>CampusFest · Sponsorship</span></div></div>
      <nav className="nav">{PAGES.map(([id, label, I]) => <a key={id} href={`#/${id}`} className={cur[0] === id ? 'on' : ''}><I size={17} />{label}{id === 'overview' && crit > 0 && <span className="badge">{crit}</span>}</a>)}</nav>
      <div className="side-foot">
        <div><span className="dot" style={{ background: st.mode === 'supabase' ? '#38d36a' : st.mode === 'local' ? '#ffb020' : '#888' }} />{st.mode === 'supabase' ? 'Synced to Supabase' : st.mode === 'local' ? 'Local mode (this browser)' : 'Connecting…'}</div>
        <div>{st.changes.length} edit{st.changes.length === 1 ? '' : 's'} on top of the original data</div>
        <div style={{ marginTop: 6 }}>Objective: maximise sponsorship <b style={{ color: '#fff' }}>cash collected</b> before the festival.</div>
      </div>
    </aside>
    <main className="main">
      <div className="top"><div><h1>{cur[1]}</h1><div className="sub">{cur[4]} · {st.db.event.event_name} records (synthetic), {dt(st.db.event.history_start)} – {dt(st.db.event.history_end)}</div></div>{cur[0] !== 'plan' && <AsOf />}</div>
      <div className="content">{Comp ? <Comp /> : <Chat page />}</div>
    </main>
    {cur[0] !== 'assistant' && !st.chatOpen && <button className="fab" onClick={() => st.setChatOpen(true)}><LuSparkles />Ask the AI analyst</button>}
    {cur[0] !== 'assistant' && st.chatOpen && <Chat />}
    {st.toast && <div className="toast">{st.toast}</div>}<Tip />
  </div>;
}

createRoot(document.getElementById('root')).render(<StoreProvider><Shell /></StoreProvider>);
