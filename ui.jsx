import React, { useState, useEffect } from 'react';
import { LuTrendingUp, LuOctagonX, LuRefreshCw, LuEye, LuInfo, LuX } from 'react-icons/lu';

export const L = x => (x == null || isNaN(x) ? '—' : '₹' + (x / 1e5).toFixed(x >= 1e7 ? 0 : 2) + 'L');
export const Lk = x => (x == null || isNaN(x) ? '—' : x >= 1e5 ? L(x) : '₹' + Math.round(x / 1000) + 'k');
export const P = (x, d = 0) => (x == null || isNaN(x) ? '—' : (x * 100).toFixed(d) + '%');
export const N = x => (x == null ? '—' : Number(x).toLocaleString('en-IN'));
export const dt = s => (s ? new Date(s.length === 10 ? s + 'T12:00:00+05:30' : s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Kolkata' }) : '—');
export const STAGE_LABEL = { prospecting: 'Prospecting', contacted: 'Contacted', proposal_sent: 'Proposal sent', negotiating: 'Negotiating', partner_confirmed: 'Confirmed', lost: 'Lost', withdrawn: 'Withdrawn' };
export const GROUP_COLOR = { warm: 'var(--s1)', inbound: 'var(--s2)', cold: 'var(--cold)', plan: 'var(--s7)' };
export const GROUP_LABEL = { warm: 'Warm', inbound: 'Inbound', cold: 'Cold', plan: 'New (2027)' };

const VICON = { SCALE: LuTrendingUp, STOP: LuOctagonX, CHANGE: LuRefreshCw, WATCH: LuEye, INFO: LuInfo };
export function Verdict({ v }) { const I = VICON[v] || LuInfo; return <span className={`v ${v}`}><I size={12} />{v}</span>; }
export const Pill = ({ k, children }) => <span className={`pill ${k}`}>{children || STAGE_LABEL[k] || k}</span>;
export const Tag = ({ kind, children }) => <span className={`tag ${kind}`} title={kind === 'model' ? 'Modelled estimate (assumption)' : kind === 'plan' ? 'Plan assumption from the 2027 strategy' : 'Sourced from the dataset'}>{children}</span>;
export const Dot = ({ c }) => <span className="dotc" style={{ background: c }} />;

export function Card({ title, hint, right, children, className = '', style }) {
  return <div className={`card ${className}`} style={style}>
    {(title || right) && <div className="card-h"><div className="grow">{title && <h3>{title}</h3>}{hint && <p className="hint" style={{ margin: 0 }}>{hint}</p>}</div>{right}</div>}
    {children}</div>;
}
export function Kpi({ label, value, foot, tag, progress, hero, onClick }) {
  return <div className={`card kpi ${hero ? 'hero' : ''}`} onClick={onClick} style={onClick ? { cursor: 'pointer' } : null}>
    <div className="lab">{label}{tag}</div><div className="val num">{value}</div><div className="foot">{foot}</div>
    {progress != null && <div className="bar"><i style={{ width: Math.min(100, progress * 100) + '%' }} /></div>}</div>;
}
export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => { const f = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return <><div className="modal-bg" onClick={onClose} /><div className="modal" style={wide ? { width: 'min(760px,94vw)' } : null} role="dialog"><div className="mh">{title}</div><div className="mb">{children}</div>{footer && <div className="mf">{footer}</div>}</div></>;
}
export function Drawer({ title, sub, onClose, children, actions }) {
  useEffect(() => { const f = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return <><div className="drawer-bg" onClick={onClose} /><div className="drawer" role="dialog"><div className="drawer-h"><div className="sp"><h2>{title}</h2>{sub && <div className="muted small" style={{ marginTop: 3 }}>{sub}</div>}</div>{actions}<button className="btn ghost" onClick={onClose} aria-label="Close"><LuX /></button></div><div className="drawer-b">{children}</div></div></>;
}
export const Field = ({ label, children, full }) => <div className={`fld ${full ? 'full' : ''}`}><label>{label}</label>{children}</div>;
export function Seg({ value, options, onChange }) { return <div className="seg">{options.map(([v, l]) => <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>; }

export function SortTable({ cols, rows, onRow, initial, maxHeight, rowKey }) {
  const [sort, setSort] = useState(initial || null);
  let rs = rows;
  if (sort) { const c = cols.find(c => c.k === sort.k); const get = c?.sort || (r => r[sort.k]); rs = [...rows].sort((a, b) => { const x = get(a), y = get(b); const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? '')); return sort.dir === 'asc' ? d : -d; }); }
  return <div className="scroll" style={maxHeight ? { maxHeight } : null}><table className="t"><thead><tr>{cols.map(c => <th key={c.k} className={`sort ${c.r ? 'r' : ''}`} title={c.title} onClick={() => setSort(s => ({ k: c.k, dir: s?.k === c.k && s.dir === 'desc' ? 'asc' : 'desc' }))}>{c.h}{sort?.k === c.k ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead>
    <tbody>{rs.map((r, i) => <tr key={rowKey ? r[rowKey] : i} className={onRow ? 'click' : ''} onClick={onRow ? () => onRow(r) : undefined}>{cols.map(c => <td key={c.k} className={`${c.r ? 'r num' : ''}`}>{c.f ? c.f(r) : r[c.k]}</td>)}</tr>)}
      {!rs.length && <tr><td colSpan={cols.length} className="empty">No rows</td></tr>}</tbody></table></div>;
}

export function Tip() {
  const [t, setT] = useState(null);
  useEffect(() => { window.__tip = setT; return () => { window.__tip = null; }; }, []);
  return t ? <div className="tip" style={{ left: t.x + 14, top: t.y + 12 }}>{t.html.split('\n').map((l, i) => <div key={i} style={i === 0 ? { fontWeight: 700 } : null}>{l}</div>)}</div> : null;
}
export const tipOn = (e, html) => window.__tip && window.__tip({ x: e.clientX, y: e.clientY, html });
export const tipOff = () => window.__tip && window.__tip(null);
