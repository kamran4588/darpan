import { useId, useState, type ReactNode } from 'react'
import { fmt } from './store'
import type { Hue } from './Cards'
import { useSize } from './Dither'

/* Charts for two states side by side. Both are blue: bright for the first state, deep for the second. A square marker and the order tell them apart as well. */
export const Sw = ({ b }: { b?: boolean }) => <i className={'sw ' + (b ? 'b' : 'a')} aria-hidden="true" />
const Dark = ({ t, rows, style, className = '' }: { t: string; rows: [ReactNode, string, string][]; style?: React.CSSProperties; className?: string }) => <div className={'dk ' + className} style={style}><span>{t}</span><dl>{rows.map(([m, k, v]) => <div key={k}><dt>{m}{k}</dt><dd>{v}</dd></div>)}</dl></div>
const step = (raw: number) => { const p = 10 ** Math.floor(Math.log10(raw || 1)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw)! }
const short = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(n % 1000 ? 1 : 0)}k` : String(+n.toFixed(1)))

/* Three years of cases. As counts the scale starts at zero. As an index both states start at 100. */
export function Lines({ a, b, names, index }: { a: number[]; b: number[]; names: [string, string]; index: boolean }) {
  const { ref, w, h } = useSize(), id = useId().replace(/[^a-z0-9]/gi, ''), [hov, setHov] = useState(-1)
  const f = (y: number[]) => (index ? y.map(v => (v / (y[0] || 1)) * 100) : y), A = f(a), B = f(b), all = [...A, ...B], hi = Math.max(...all), lo = index ? Math.min(...all) : 0, gapv = step((hi - lo || 1) / 3), from = index ? Math.floor(lo / gapv) * gapv : 0, n = Math.max(1, Math.ceil((hi - from) / gapv - 1e-9)), to = from + n * gapv
  const L = 44, R = 12, T = 12, D = 28, H = Math.max(h, 160), X = (i: number) => L + 28 + ((w - L - R - 56) * i) / 2, Y = (v: number) => T + (H - T - D) * (1 - (v - from) / (to - from)), col = (w - L - R - 56) / 2
  const line = (y: number[], i: number, j: number) => `M${X(i)} ${Y(y[i])}L${X(j)} ${Y(y[j])}`, left = hov === 2
  return <div className="lines2" ref={ref} onPointerLeave={() => setHov(-1)}><svg width={w} height={H} role="img" aria-label={`${names[0]}: ${a.map((v, i) => `${2022 + i} ${fmt(v)}`).join(', ')}. ${names[1]}: ${b.map((v, i) => `${2022 + i} ${fmt(v)}`).join(', ')}`}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gs0" /><stop offset="1" className="gs1" /></linearGradient></defs>
    {hov >= 0 && <rect className="hl" x={X(hov) - 24} y={T} width="48" height={H - T - D} rx="4" />}
    {Array.from({ length: n + 1 }, (_, i) => from + i * gapv).map(v => <g key={v}><line className="gl" x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} /><text x={L - 12} y={Y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
    {!index && <path d={`M${X(0)} ${Y(A[0])}L${X(1)} ${Y(A[1])}L${X(2)} ${Y(A[2])}L${X(2)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill={`url(#${id})`} />}
    <path className="l2b" d={line(B, 0, 1)} /><path className="l2b ds" d={line(B, 1, 2)} /><path className="l2a" d={line(A, 0, 1)} /><path className="l2a ds" d={line(A, 1, 2)} />
    {B.map((v, i) => <rect key={i} className="m2b" x={X(i) - 4} y={Y(v) - 4} width="8" height="8" rx="2" />)}{A.map((v, i) => <circle key={i} className="m2a" cx={X(i)} cy={Y(v)} r="4.5" />)}
    {[0, 1, 2].map(i => <text key={i} x={X(i)} y={H - 6} textAnchor="middle" className={hov === i ? 'on' : ''}>{2022 + i}</text>)}
    {[0, 1, 2].map(i => <rect key={i} className="hot2" x={X(i) - (i ? col / 2 : 28)} y="0" width={i === 1 ? col : col / 2 + 28} height={H} fill="transparent" onPointerEnter={() => setHov(i)} />)}</svg>
    {hov >= 0 && <Dark t={`${2022 + hov}${hov === 2 ? ', BNS from July' : ''}`} rows={[[<Sw key="a" />, names[0], index ? `${A[hov].toFixed(1)}` : fmt(a[hov])], [<Sw key="b" b />, names[1], index ? `${B[hov].toFixed(1)}` : fmt(b[hov])], [<i key="d" className="sw" />, 'Difference', index ? Math.abs(A[hov] - B[hov]).toFixed(1) : fmt(Math.abs(a[hov] - b[hov]))]]} style={left ? { right: w - X(hov) + 32, top: T } : { left: X(hov) + 32, top: T }} />}</div>
}

/* One measure for two states: the figures, the name, and a slim line each on one scale. The tick is India. A missing value says so and draws no line. */
export interface Pair { k: string; hue?: Hue; a?: number | null; b?: number | null; va?: string; vb?: string; d?: ReactNode; india?: number; vi?: string; on?: boolean }
export function Pairs({ rows, max, names, label, two }: { rows: Pair[]; max: number; names: [string, string]; label: string; two?: boolean }) {
  const [hov, setHov] = useState(-1), p = (n?: number | null) => `${Math.max(0, Math.min(100, ((n ?? 0) / (max || 1)) * 100))}%`, bar = (n: number | null | undefined, c: string) => <i className={n ? c : c + ' nil'} style={{ width: p(n) }} />
  return <ul className={'pairs' + (two ? ' two' : '')} style={two ? { gridTemplateRows: `repeat(${Math.ceil(rows.length / 2)}, auto)` } : undefined} aria-label={label} onPointerLeave={() => setHov(-1)}>{rows.map((r, i) => <li key={r.k} className={r.on ? 'on' : ''} onPointerEnter={() => setHov(i)}><b>{r.hue && <span className={`hq ${r.hue}`} />}{r.k}</b>
    <p>{r.va && <span><Sw />{r.va}</span>}{r.vb && <span><Sw b />{r.vb}</span>}</p>{r.d != null && <em>{r.d}</em>}
    <div className="trk">{r.va && bar(r.a, 'a')}{r.vb && bar(r.b, 'b')}{r.india != null && <u style={{ left: p(r.india) }} />}</div>
    {hov === i && r.va && r.vb && <Dark className={i ? 'up' : 'low'} t={r.k} rows={[[<Sw key="a" />, names[0], r.va], [<Sw key="b" b />, names[1], r.vb], ...(r.vi ? [[<i key="i" className="sw in" />, 'India', r.vi] as [ReactNode, string, string]] : [])]} />}</li>)}</ul>
}

/* The rate of each state over its own slim line, with India as a third line in grey. */
export function Against({ rows, india, vi }: { rows: { name: string; n: number; v: string }[]; india: number; vi: string }) {
  const max = Math.max(...rows.map(r => r.n), india) * 1.12 || 1
  return <div className="against">{[...rows, { name: 'India', n: india, v: vi }].map((r, i) => <div key={r.name}><p><b>{r.v}</b><span>{r.name}</span></p><i className={['a', 'b', 'n'][i]} style={{ width: `${(r.n / max) * 100}%` }} /></div>)}</div>
}
