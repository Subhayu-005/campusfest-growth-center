import React, { useRef, useState, useEffect } from 'react';
import { tipOn, tipOff } from './ui.jsx';

function useWidth(def = 600) {
  const ref = useRef(); const [w, setW] = useState(def);
  useEffect(() => { if (!ref.current) return; const ro = new ResizeObserver(e => setW(Math.max(260, e[0].contentRect.width))); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  return [ref, w];
}
const niceMax = v => { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const ticks = (max, n = 4) => Array.from({ length: n + 1 }, (_, i) => max * i / n);

// Multi-series line chart with crosshair tooltip. series: [{key,label,color,dash}]
export function LineChart({ data, x, series, height = 220, fmt = v => v, xfmt = v => v }) {
  const [ref, W] = useWidth(); const [hi, setHi] = useState(null);
  const m = { l: 44, r: 30, t: 10, b: 26 }, w = W - m.l - m.r, h = height - m.t - m.b;
  const max = niceMax(Math.max(1, ...data.flatMap(d => series.map(s => +d[s.key] || 0))));
  const X = i => m.l + (data.length < 2 ? w / 2 : i * w / (data.length - 1)), Y = v => m.t + h - (v / max) * h;
  const move = e => { const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left; const i = Math.max(0, Math.min(data.length - 1, Math.round((px - m.l) / (w / Math.max(1, data.length - 1))))); setHi(i);
    tipOn(e, `${xfmt(data[i][x])}\n` + series.map(s => `${s.label}: ${fmt(data[i][s.key])}`).join('\n')); };
  return <div ref={ref}><svg className="chart" width={W} height={height} onMouseMove={move} onMouseLeave={() => { setHi(null); tipOff(); }}>
    <g className="grid">{ticks(max).map(t => <g key={t}><line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} /><text x={m.l - 6} y={Y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}</g>
    {data.map((d, i) => (i % Math.ceil(data.length / 8) === 0 || i === data.length - 1) && <text key={i} x={X(i)} y={height - 8} textAnchor="middle">{xfmt(d[x])}</text>)}
    {series.map(s => <path key={s.key} d={data.map((d, i) => `${i ? 'L' : 'M'}${X(i)},${Y(+d[s.key] || 0)}`).join('')} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash ? '5 4' : null} strokeLinejoin="round" />)}
    {hi != null && <><line x1={X(hi)} x2={X(hi)} y1={m.t} y2={m.t + h} stroke="#cfcbe0" />{series.map(s => <circle key={s.key} cx={X(hi)} cy={Y(+data[hi][s.key] || 0)} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />)}</>}
  </svg><div className="legend">{series.map(s => <span key={s.key}><i className="dotc" style={{ background: s.color }} />{s.label}</span>)}</div></div>;
}

// Stacked columns. series: [{key,label,color}]
export function Columns({ data, x, series, height = 200, fmt = v => v, xfmt = v => v }) {
  const [ref, W] = useWidth();
  const m = { l: 40, r: 10, t: 10, b: 26 }, w = W - m.l - m.r, h = height - m.t - m.b;
  const max = niceMax(Math.max(1, ...data.map(d => series.reduce((a, s) => a + (+d[s.key] || 0), 0))));
  const bw = Math.max(4, w / data.length - 4), Y = v => (v / max) * h;
  return <div ref={ref}><svg className="chart" width={W} height={height}>
    <g className="grid">{ticks(max).map(t => <g key={t}><line x1={m.l} x2={W - m.r} y1={m.t + h - Y(t)} y2={m.t + h - Y(t)} /><text x={m.l - 6} y={m.t + h - Y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}</g>
    {data.map((d, i) => { let acc = 0; const cx = m.l + i * (w / data.length) + 2;
      return <g key={i} onMouseMove={e => tipOn(e, `${xfmt(d[x])}\n` + series.map(s => `${s.label}: ${fmt(d[s.key])}`).join('\n'))} onMouseLeave={tipOff}>
        <rect x={cx - 2} y={m.t} width={bw + 4} height={h} fill="transparent" />
        {series.map((s, j) => { const v = +d[s.key] || 0; if (!v) return null; const hh = Y(v); const y = m.t + h - acc - hh; acc += hh; return <rect key={s.key} x={cx} y={y + (j ? 1 : 0)} width={bw} height={Math.max(0, hh - (j ? 1 : 0))} rx={j === series.length - 1 || true ? 2 : 0} fill={s.color} />; })}
        {(i % Math.ceil(data.length / 8) === 0) && <text x={cx + bw / 2} y={height - 8} textAnchor="middle">{xfmt(d[x])}</text>}
      </g>; })}
  </svg><div className="legend">{series.map(s => <span key={s.key}><i className="dotc" style={{ background: s.color }} />{s.label}</span>)}</div></div>;
}

// Horizontal bar list: rows [{label, value, color, note}]
export function BarList({ rows, fmt = v => v, max }) {
  const mx = max || Math.max(1, ...rows.map(r => r.value));
  return <div>{rows.map((r, i) => <div key={i} className="funnel-row" style={{ gridTemplateColumns: '190px 1fr 80px' }} onMouseMove={e => tipOn(e, `${r.label}\n${fmt(r.value)}${r.note ? '\n' + r.note : ''}`)} onMouseLeave={tipOff}>
    <div className="lbl" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</div>
    <div className="bar"><i style={{ width: (r.value / mx * 100) + '%', background: r.color || 'var(--s1)' }} /></div>
    <div className="num" style={{ textAlign: 'right', fontWeight: 650 }}>{fmt(r.value)}</div></div>)}</div>;
}

// Waterfall (bridge): steps [{label, delta}] with start and end totals
export function Waterfall({ start, steps, endLabel = 'Total', height = 240, fmt = v => v, colors = {} }) {
  const [ref, W] = useWidth();
  const m = { l: 44, r: 10, t: 18, b: 40 }, w = W - m.l - m.r, h = height - m.t - m.b;
  const bars = [{ label: start.label, from: 0, to: start.value, kind: 'total' }]; let acc = start.value;
  for (const s of steps) { bars.push({ label: s.label, from: acc, to: acc + s.delta, kind: s.delta >= 0 ? 'up' : 'down', key: s.key }); acc += s.delta; }
  bars.push({ label: endLabel, from: 0, to: acc, kind: 'total' });
  const max = niceMax(Math.max(...bars.map(b => Math.max(b.from, b.to)))), Y = v => m.t + h - (v / max) * h, bw = w / bars.length * 0.62;
  return <div ref={ref}><svg className="chart" width={W} height={height}>
    <g className="grid">{ticks(max).map(t => <g key={t}><line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} /><text x={m.l - 6} y={Y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}</g>
    {bars.map((b, i) => { const x = m.l + i * (w / bars.length) + (w / bars.length - bw) / 2, y0 = Y(Math.max(b.from, b.to)), hh = Math.abs(Y(b.from) - Y(b.to));
      const fill = b.kind === 'total' ? 'var(--brand)' : b.kind === 'down' ? 'var(--crit)' : (colors[b.key] || 'var(--s3)');
      return <g key={i} onMouseMove={e => tipOn(e, `${b.label}\n${b.kind === 'total' ? fmt(b.to) : (b.to - b.from >= 0 ? '+' : '') + fmt(b.to - b.from)}`)} onMouseLeave={tipOff}>
        <rect x={x} y={y0} width={bw} height={Math.max(1, hh)} rx={3} fill={fill} />
        {i < bars.length - 1 && <line x1={x + bw} x2={x + w / bars.length} y1={Y(b.to)} y2={Y(b.to)} stroke="#b9b5c9" strokeDasharray="3 3" />}
        <text className="val" x={x + bw / 2} y={y0 - 5} textAnchor="middle">{b.kind === 'total' ? fmt(b.to) : (b.to - b.from >= 0 ? '+' : '−') + fmt(Math.abs(b.to - b.from))}</text>
        <text className="lbl" x={x + bw / 2} y={height - 22} textAnchor="middle">{b.label}</text>
      </g>; })}
  </svg></div>;
}

export function Funnel({ rows }) {
  const mx = Math.max(1, ...rows.map(r => r.count));
  const color = r => (r.unit === 'brands' ? 'var(--s1)' : 'var(--s7)');
  return <div>{rows.map((r, i) => <div key={i} className="funnel-row" onMouseMove={e => tipOn(e, `${r.stage}\n${r.count} ${r.unit}${r.conversion_from_previous != null ? `\n${Math.round(r.conversion_from_previous * 100)}% of previous step` : ''}`)} onMouseLeave={tipOff}>
    <div className="lbl">{r.stage}</div>
    <div className="bar"><i style={{ width: (r.count / mx * 100) + '%', background: color(r) }} /></div>
    <div className="num" style={{ textAlign: 'right' }}><b>{r.count}</b> <span className="conv">{r.conversion_from_previous != null ? Math.round(r.conversion_from_previous * 100) + '%' : ''}</span></div></div>)}
    <div className="legend"><span><i className="dotc" style={{ background: 'var(--s1)' }} />Brands</span><span><i className="dotc" style={{ background: 'var(--s7)' }} />Opportunities</span><span className="muted">% = conversion from the step above</span></div></div>;
}
