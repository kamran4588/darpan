import { useId, useMemo, useState } from 'react'
import { fmt } from './store'
import { useSize } from './Dither'

/* From FIR to verdict. The upper line is every case registered, the lower line is how many reached each step in 2024.
   The hatching between them is the gap, and it turns orange on the step being looked at. */
export interface StepD { k: string; n: number }
export function Gap({ top, steps, at, picked, onPick, law }: { top: number; steps: StepD[]; at: number; picked: number; onPick: (i: number) => void; law?: boolean }) {
  const { ref, w, h } = useSize(), id = useId().replace(/[^a-z0-9]/gi, ''), [hov, setHov] = useState(-1), on = hov >= 0 ? hov : at
  const H = Math.max(h, 140), T = 40, D = 12, n = steps.length, max = Math.max(top, ...steps.map(s => s.n), 1), X = (i: number) => (w * (i + 0.5)) / n, Y = (v: number) => T + (H - T - D) * (1 - v / max)
  const curve = (i: number, back?: boolean) => { const [p, q] = back ? [i + 1, i] : [i, i + 1], m = (X(p) + X(q)) / 2; return `C${m} ${Y(steps[p].n)} ${m} ${Y(steps[q].n)} ${X(q)} ${Y(steps[q].n)}` }
  const share = (v: number) => `${((v / (top || 1)) * 100).toFixed(1)}%`, s = steps[on], miss = Math.max(0, top - s.n), left = on >= n / 2
  return <div className="gapw" onPointerLeave={() => setHov(-1)}><div className="gapb" ref={ref}><svg width={w} height={H} role="img" aria-label={law ? 'Excluded by law, so no case can start' : steps.map(x => `${x.k} ${fmt(x.n)}`).join(', ')}>
    <defs>{[['g', 'hg'], ['o', 'ho'], ['p', 'hp']].map(([k, c]) => <pattern key={k} id={id + k} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)"><line x1="1" y1="0" x2="1" y2="7" className={c} /></pattern>)}</defs>
    <line className="gl" x1="0" x2={w} y1={H - D} y2={H - D} />
    {law ? <rect x="0" y={T} width={w} height={H - T - D} fill={`url(#${id}p)`} /> : <>
      {steps.slice(1).map((_, i) => <path key={i} className={'gapf' + (i + 1 === on ? ' on' : '')} d={`M${X(i)} ${Y(top)}L${X(i + 1)} ${Y(top)}L${X(i + 1)} ${Y(steps[i + 1].n)}${curve(i, true)}Z`} fill={`url(#${id}${i + 1 === on ? 'o' : 'g'})`} />)}
      {steps.map((_, i) => <line key={`g${i}`} className={'guide' + (i === on ? ' on' : '')} x1={X(i)} x2={X(i)} y1={0} y2={H} />)}
      <path className="ltop" d={`M${X(0)} ${Y(top)}L${X(n - 1)} ${Y(top)}`} /><path className="lbot" d={`M${X(0)} ${Y(steps[0].n)}${steps.slice(1).map((_, i) => curve(i)).join('')}`} />
      {steps.map((x, i) => i === on ? <g key={i}><rect className="mt" x={X(i) - 6} y={Y(top) - 6} width="12" height="12" rx="3.5" />{i > 0 && <rect className="mb" x={X(i) - 6} y={Y(x.n) - 6} width="12" height="12" rx="3.5" />}</g> : <g key={i}><circle className="mt" cx={X(i)} cy={Y(top)} r="4" />{i > 0 && <circle className="mb" cx={X(i)} cy={Y(x.n)} r="4" />}</g>)}</>}
    {!law && steps.map((_, i) => <rect key={i} className="hot2" x={(w * i) / n} y="0" width={w / n} height={H} fill="transparent" onPointerEnter={() => setHov(i)} onClick={() => onPick(i)} />)}</svg>
    {hov >= 0 && !law && <div className="tw gaptw" style={left ? { right: w - X(on) + 20, top: 48 } : { left: X(on) + 20, top: 48 }}><span>{s.k}</span><dl><div><dt><i className="k-ink" />Registered</dt><dd>{fmt(top)}</dd></div><div><dt><i className="k-lit" />Reached</dt><dd>{fmt(s.n)}</dd></div><div><dt><i className="k-gap" />Gap</dt><dd>{miss ? `${fmt(miss)}, ${share(miss)}` : 'None'}</dd></div></dl></div>}</div>
    <div className="stepsb">{steps.map((x, i) => <button key={x.k} className={'stepb' + (i === on && !law ? ' on' : '')} aria-pressed={picked === i} aria-label={`${x.k}: ${law ? 'none possible' : `${fmt(x.n)}, ${share(x.n)} of FIRs`}. Show why cases drop here`} onPointerEnter={() => setHov(i)} onFocus={() => setHov(i)} onBlur={() => setHov(-1)} onClick={() => onPick(i)}><span>{x.k.startsWith('Charge') ? <>Charge<wbr />{x.k.slice(6)}</> : x.k}</span><b>{law ? 'None' : fmt(x.n)}</b></button>)}</div></div>
}

/* Two hundred cells, each half of one percent, filled column by column. */
export interface Part { k: string; n: number; c: string }
const COLS = 25, ROWS = 8, RAD = 10, HW = Math.sqrt(3) * RAD
const hex = (cx: number, cy: number, r: number) => `M${Array.from({ length: 6 }, (_, i) => { const t = (Math.PI / 3) * i - Math.PI / 2; return `${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}` }).join('L')}Z`
export function cellsOf(parts: Part[], total: number, n = COLS * ROWS) {
  if (!parts.length) return []
  const raw = parts.map(p => (p.n / (total || 1)) * n), out = raw.map((v, i) => (parts[i].n > 0 ? Math.max(1, Math.floor(v)) : 0))
  const by = raw.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((x, y) => y.r - x.r); let left = n - out.reduce((x, y) => x + y, 0)
  for (let j = 0; left > 0; j++, left--) out[by[j % by.length].i]++
  while (left < 0) { out[out.indexOf(Math.max(...out))]--; left++ }
  return out
}
export function Comb({ parts, total, law }: { parts: Part[]; total: number; law?: string }) {
  const [hov, setHov] = useState(-1), count = useMemo(() => cellsOf(parts, total), [parts, total])
  const own = useMemo(() => count.flatMap((c, i) => Array(c).fill(i) as number[]), [count])
  return <div className={'comb' + (hov >= 0 ? ' focusing' : '')} onPointerLeave={() => setHov(-1)}><svg viewBox={`0 0 ${((COLS + 0.5) * HW).toFixed(1)} ${(ROWS * 1.5 + 0.5) * RAD}`} role="img" aria-label={law || parts.map(p => `${p.k} ${((p.n / (total || 1)) * 100).toFixed(1)}%`).join(', ')}>
    {Array.from({ length: COLS * ROWS }, (_, q) => { const c = Math.floor(q / ROWS), r = q % ROWS, i = law ? -1 : own[q]; return <path key={q} d={hex((c + 0.5 + (r % 2 ? 0.5 : 0)) * HW, (r * 1.5 + 1) * RAD, RAD * 0.9)} className={law ? 'hx law' : `hx ${parts[i].c}${hov === i ? ' hot' : ''}`} onPointerEnter={() => setHov(i)} /> })}</svg>
    <ul>{law ? <li><i className="hxk law" /><span>{law}</span></li> : parts.map((p, i) => <li key={p.k} className={hov === i ? 'hot' : ''} onPointerEnter={() => setHov(i)}><i className={'hxk ' + p.c} /><span>{p.k}</span><em>{((p.n / (total || 1)) * 100).toFixed(1)}%</em><b>{fmt(p.n)}</b></li>)}</ul></div>
}
