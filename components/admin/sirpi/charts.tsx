'use client';
/**
 * Small SVG charts for the admin dashboards (no chart library).
 * Palette (validated for colour-vision deficiency, light surface): blue #257de0, orange #f47230, aqua #00b894, in that
 * fixed order. Orange and aqua are below 3:1 contrast on white, so every chart has a legend or a label naming it and a
 * table view. Marks: 2px lines, bars at most 24px with a 4px rounded data end and a square baseline, 2px gaps between
 * stacked segments, markers 8px+ with a white ring, 1px recessive gridlines, one y-axis. Text is never in series colour.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

export const C = { blue: '#257de0', orange: '#f47230', aqua: '#00b894' };
const GRID = '#eceef2', AXIS = '#6b7280', INK = '#0b0b10';
/** one hue, light to dark (magnitude) */
const SEQ = ['#e3eefb', '#bcd6f5', '#8db9ee', '#5b9ae6', '#257de0', '#1b63b5', '#134a88'];
export const seqColor = (t: number) => (t <= 0 ? '#f1f3f6' : SEQ[Math.min(SEQ.length - 1, Math.floor(t * SEQ.length - 1e-9))]);
export const seqInk = (t: number) => (t > 0.55 ? '#fff' : INK);
export const nf = (n: number, d = 0) => n.toLocaleString('en-IN', { maximumFractionDigits: d });

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** a round step for about four gridlines (whole numbers: these are counts) */
function niceStep(max: number) {
  const raw = Math.max(1, max / 4), p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p);
}
const scale = (max: number) => { const step = niceStep(max); const top = Math.max(step, Math.ceil(max / step) * step); return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) }; };
/** label every k-th x so labels never collide */
const every = (n: number, w: number, px = 64) => Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / px))));

function Tip({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 80), Math.max(80, w - 80));
  return <div className="adm-tip" style={{ left, top: y }} role="presentation">{children}</div>;
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return <ul className="adm-legend">{items.map((i) => <li key={i.name}><span style={{ background: i.color }} />{i.name}</li>)}</ul>;
}

/** one series over time, with a crosshair and tooltip (arrow keys move it too) */
export function LineChart({ points, name, color = C.blue, height = 240, fmt = (n: number) => nf(n), partialLast = false }: {
  points: { label: string; tip: string; v: number }[]; name: string; color?: string; height?: number; fmt?: (n: number) => string;
  /** the last point is an unfinished period (this week so far): drawn dashed */
  partialLast?: boolean;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<number | null>(null);
  const L = 44, R = 18, T = 14, B = 28, H = height;
  const iw = Math.max(10, w - L - R), ih = H - T - B, n = points.length;
  const { top: max, ticks: tk } = scale(Math.max(0, ...points.map((p) => p.v)));
  const x = (i: number) => L + (n <= 1 ? iw / 2 : (i * iw) / (n - 1));
  const y = (v: number) => T + ih - (v / max) * ih;
  const pts = points.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`);
  const dashed = partialLast && n > 1;
  const line = (dashed ? pts.slice(0, -1) : pts).map((p, i) => `${i ? 'L' : 'M'}${p}`).join('');
  const tail = dashed ? `M${pts[n - 2]}L${pts[n - 1]}` : '';
  const area = n ? `M${pts.join('L')}L${x(n - 1).toFixed(1)},${T + ih}L${x(0).toFixed(1)},${T + ih}Z` : '';
  const k = every(n, iw);
  const pick = (cx: number) => setHi(Math.max(0, Math.min(n - 1, Math.round(n <= 1 ? 0 : ((cx - L) / iw) * (n - 1)))));
  const last = n - 1;
  return (
    <div className="adm-chart" ref={ref} tabIndex={0} aria-label={`${name}: line chart. Use the arrow keys to read values.`}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') setHi((h) => Math.min(n - 1, (h ?? -1) + 1)); if (e.key === 'ArrowLeft') setHi((h) => Math.max(0, (h ?? n) - 1)); if (e.key === 'Escape') setHi(null); }}
      onBlur={() => setHi(null)}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={`${name} over time`}>
          {tk.map((t) => (
            <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} shapeRendering="crispEdges" />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={AXIS}>{fmt(t)}</text></g>
          ))}
          {points.map((p, i) => (i % k === 0 || i === last) && (i === last || last - i >= k * 0.6) ? <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill={AXIS}>{p.label}</text> : null)}
          <path d={area} fill={color} opacity={0.08} />
          <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {tail && <path d={tail} fill="none" stroke={color} strokeWidth={2} strokeDasharray="4 4" strokeLinecap="round" />}
          {n > 0 && hi === null && (
            <g><circle cx={x(last)} cy={y(points[last].v)} r={5} fill={color} stroke="#fff" strokeWidth={2} />
              <text x={Math.min(x(last), w - R - 2)} y={y(points[last].v) - 10} textAnchor="end" fontSize={12} fill={INK} fontWeight={600}>{fmt(points[last].v)}</text></g>
          )}
          {hi !== null && n > 0 && (
            <g><line x1={x(hi)} x2={x(hi)} y1={T} y2={T + ih} stroke={AXIS} strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={x(hi)} cy={y(points[hi].v)} r={5} fill={color} stroke="#fff" strokeWidth={2} /></g>
          )}
          <rect x={L - 8} y={0} width={iw + 16} height={H} fill="transparent" onPointerMove={(e) => pick(e.nativeEvent.offsetX)} onPointerLeave={() => setHi(null)} />
        </svg>
      )}
      {hi !== null && n > 0 && <Tip x={x(hi)} y={y(points[hi].v) - 12} w={w}><b>{fmt(points[hi].v)}</b> {name.toLowerCase()}<small>{points[hi].tip}</small></Tip>}
    </div>
  );
}

const topRounded = (x: number, y: number, w: number, h: number, r: number) => {
  r = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

/** stacked or grouped columns, per-column tooltip */
export function Bars({ rows, series, mode = 'stack', height = 240, fmt = (n: number) => nf(n), name }: {
  rows: { label: string; tip: string; values: number[] }[]; series: { name: string; color: string }[]; mode?: 'stack' | 'group'; height?: number; fmt?: (n: number) => string; name: string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<number | null>(null);
  const L = 44, R = 12, T = 14, B = 28, H = height;
  const iw = Math.max(10, w - L - R), ih = H - T - B, n = rows.length, step = iw / Math.max(1, n);
  const { top: max, ticks: tk } = scale(Math.max(0, ...rows.map((r) => (mode === 'stack' ? r.values.reduce((a, b) => a + b, 0) : Math.max(...r.values)))));
  const y = (v: number) => T + ih - (v / max) * ih;
  const m = series.length;
  const bw = mode === 'stack' ? Math.min(24, step * 0.62) : Math.min(16, (step * 0.7 - (m - 1) * 2) / m);
  const k = every(n, iw, 58);
  return (
    <div className="adm-chart" ref={ref} tabIndex={0} aria-label={`${name}: bar chart. Use the arrow keys to read values.`}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') setHi((h) => Math.min(n - 1, (h ?? -1) + 1)); if (e.key === 'ArrowLeft') setHi((h) => Math.max(0, (h ?? n) - 1)); if (e.key === 'Escape') setHi(null); }}
      onBlur={() => setHi(null)}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={name}>
          {tk.map((t) => (
            <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} shapeRendering="crispEdges" />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={AXIS}>{fmt(t)}</text></g>
          ))}
          {rows.map((r, i) => {
            const cx = L + step * i + step / 2;
            const out: ReactNode[] = [];
            if (mode === 'stack') {
              let base = 0;
              const topIdx = r.values.reduce((t, v, j) => (v > 0 ? j : t), -1);
              r.values.forEach((v, j) => {
                if (v <= 0) return;
                const y0 = y(base), y1 = y(base + v);
                const gap = base > 0 ? 2 : 0; // a 2px surface gap between segments
                const h = Math.max(1, y0 - y1 - gap);
                out.push(j === topIdx
                  ? <path key={j} d={topRounded(cx - bw / 2, y1, bw, h, 4)} fill={series[j].color} />
                  : <rect key={j} x={cx - bw / 2} y={y1} width={bw} height={h} fill={series[j].color} />);
                base += v;
              });
            } else {
              const total = m * bw + (m - 1) * 2;
              r.values.forEach((v, j) => {
                if (v <= 0) return;
                const bx = cx - total / 2 + j * (bw + 2);
                out.push(<path key={j} d={topRounded(bx, y(v), bw, y(0) - y(v), 4)} fill={series[j].color} />);
              });
            }
            return (
              <g key={i} opacity={hi === null || hi === i ? 1 : 0.45}>
                {out}
                {(i % k === 0) && <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} fill={AXIS}>{r.label}</text>}
                <rect x={L + step * i} y={T} width={step} height={ih} fill="transparent" onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} />
              </g>
            );
          })}
        </svg>
      )}
      {hi !== null && rows[hi] && (
        <Tip x={L + step * hi + step / 2} y={y(mode === 'stack' ? rows[hi].values.reduce((a, b) => a + b, 0) : Math.max(...rows[hi].values)) - 12} w={w}>
          <small>{rows[hi].tip}</small>
          {series.map((s, j) => <span key={s.name} className="adm-tip-row"><i style={{ background: s.color }} />{s.name}<b>{fmt(rows[hi].values[j])}</b></span>)}
          {mode === 'stack' && m > 1 && <span className="adm-tip-row"><i />Total<b>{fmt(rows[hi].values.reduce((a, b) => a + b, 0))}</b></span>}
        </Tip>
      )}
    </div>
  );
}

/** a grid of cells coloured by magnitude (one hue), with a per-cell tooltip */
export function Heatmap({ grid, rows, cols, colEvery = 3, unit, tip }: { grid: number[][]; rows: string[]; cols: string[]; colEvery?: number; unit: string; tip: (r: number, c: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<[number, number] | null>(null);
  const L = 40, T = 4, gap = 2, nc = cols.length;
  const cw = Math.max(8, (w - L - (nc - 1) * gap) / nc), ch = Math.min(30, Math.max(18, cw * 0.9));
  const max = Math.max(1, ...grid.flat());
  const H = T + rows.length * (ch + gap) + 20;
  return (
    <div className="adm-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={`Heatmap of ${unit}`}>
          {rows.map((r, i) => <text key={r} x={L - 8} y={T + i * (ch + gap) + ch / 2 + 4} textAnchor="end" fontSize={11} fill={AXIS}>{r}</text>)}
          {cols.map((c, j) => (j % colEvery === 0 ? <text key={c} x={L + j * (cw + gap) + cw / 2} y={H - 4} textAnchor="middle" fontSize={11} fill={AXIS}>{c}</text> : null))}
          {grid.map((row, i) => row.map((v, j) => (
            <rect key={`${i}-${j}`} x={L + j * (cw + gap)} y={T + i * (ch + gap)} width={cw} height={ch} rx={3} fill={seqColor(v / max)}
              stroke={hi && hi[0] === i && hi[1] === j ? INK : 'none'} strokeWidth={1.5}
              onPointerEnter={() => setHi([i, j])} onPointerLeave={() => setHi(null)} />
          )))}
        </svg>
      )}
      {hi && <Tip x={L + hi[1] * (cw + gap) + cw / 2} y={T + hi[0] * (ch + gap) - 6} w={w}><b>{nf(grid[hi[0]][hi[1]])}</b> {unit}<small>{tip(hi[0], hi[1])}</small></Tip>}
      <div className="adm-scale"><span>Less</span>{[0.01, 0.2, 0.4, 0.6, 0.8, 1].map((t) => <i key={t} style={{ background: seqColor(t) }} />)}<span>More</span></div>
    </div>
  );
}

/** horizontal bars in HTML: ranked lists, funnels */
export function HBars({ rows, color = C.blue, fmt = (n: number) => nf(n), max }: { rows: { key: string; label: ReactNode; value: number; note?: ReactNode }[]; color?: string; fmt?: (n: number) => string; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="adm-muted adm-nodata">Nothing in this period yet.</p>;
  return (
    <ul className="adm-hbars">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="adm-hbar-label">{r.label}</div>
          <div className="adm-hbar-track"><span style={{ width: `${Math.max(r.value > 0 ? 1.5 : 0, (r.value / top) * 100)}%`, background: color }} /></div>
          <div className="adm-hbar-value"><b>{fmt(r.value)}</b>{r.note && <small>{r.note}</small>}</div>
        </li>
      ))}
    </ul>
  );
}

/** a chart with its title, an optional legend and controls, and a Chart / Table switch */
export function ChartCard({ title, sub, legend, controls, table, children, className = '' }: {
  title: string; sub?: ReactNode; legend?: { name: string; color: string }[]; controls?: ReactNode; table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode; className?: string;
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  return (
    <section className={`adm-card adm-chart-card ${className}`}>
      <div className="adm-chart-head">
        <div><h2>{title}</h2>{sub && <p className="adm-sub">{sub}</p>}</div>
        <div className="adm-chart-tools">
          {controls}
          {table && (
            <div className="adm-seg adm-seg-sm" role="group" aria-label="View">
              <button type="button" className={view === 'chart' ? 'is-on' : ''} onClick={() => setView('chart')}>Chart</button>
              <button type="button" className={view === 'table' ? 'is-on' : ''} onClick={() => setView('table')}>Table</button>
            </div>
          )}
        </div>
      </div>
      {legend && legend.length > 1 && view === 'chart' && <Legend items={legend} />}
      {view === 'chart' || !table ? children : (
        <div className="adm-table-wrap adm-table-scroll">
          <table className="adm-table adm-table-compact">
            <thead><tr>{table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{typeof c === 'number' ? nf(c, 2) : c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** a segmented control */
export function Seg<T extends string | number>({ value, options, onChange, label, small = true }: { value: T; options: { value: NoInfer<T>; label: string }[]; onChange: (v: NoInfer<T>) => void; label: string; small?: boolean }) {
  return (
    <div className={`adm-seg${small ? ' adm-seg-sm' : ''}`} role="group" aria-label={label}>
      {options.map((o) => <button key={String(o.value)} type="button" className={o.value === value ? 'is-on' : ''} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/** a number with its change against the previous period */
export function Delta({ cur, prev, show = true }: { cur: number; prev: number; show?: boolean }) {
  if (!show) return null;
  if (!prev && !cur) return <span className="adm-delta">no change</span>;
  if (!prev) return <span className="adm-delta is-up"><i aria-hidden="true">▲</i> new</span>;
  const p = (cur - prev) / prev;
  if (Math.abs(p) < 0.005) return <span className="adm-delta">no change</span>;
  return <span className={`adm-delta ${p > 0 ? 'is-up' : 'is-down'}`}><i aria-hidden="true">{p > 0 ? '▲' : '▼'}</i> {nf(Math.abs(p) * 100)}%<span className="adm-sr"> {p > 0 ? 'up' : 'down'}</span></span>;
}

export function Avatar({ src, name, size = 32 }: { src: string | null; name: string; size?: number }) {
  return src
    ? <img className="adm-ava" src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" loading="lazy" />
    : <span className="adm-ava adm-ava-letter" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{(name || '?').slice(0, 1).toUpperCase()}</span>;
}
