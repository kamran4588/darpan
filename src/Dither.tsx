import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CITIES, GROUPS, INDIA_PATHS, STATES, STATE_PATHS, change, countFor, fmt, pct, rateFor, regionOf, yoy, type City, type Group, type Region } from './store'
import type { CrimeId } from './data/content'
import { NFHS6 } from './data/content'
import { ArrowRight } from 'lucide-react'
import { Move, Yr } from './Cards'

/* Three blues by rank. Amber is a count in doubt, pink is what the law excludes, grey is an older table. */
type Hue = 'n0' | 'n1' | 'n2' | 'warn' | 'mar' | 'old'

type Box = { x: number; y: number; w: number; h: number }
type Dot = [number, number, number]
type Shape = { code: string; d: string; m: [number, number, number, number] }
const boxOf = (d: string): Box => { const n = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]), xs = n.map(p => p[0]), ys = n.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x || 1, h: Math.max(...ys) - y || 1 } }
export const BOX: Record<string, Box> = Object.fromEntries(Object.entries(INDIA_PATHS).map(([c, d]) => [c, boxOf(d)])), MAIN: Record<string, Box> = Object.fromEntries(Object.entries(INDIA_PATHS).map(([c, d]) => [c, boxOf(d.split('Z')[0])]))
export const mid = (c: string) => ({ x: MAIN[c].x + MAIN[c].w / 2, y: MAIN[c].y + MAIN[c].h / 2 }), SMALL = ['CH', 'PY', 'DN', 'LD', 'DL', 'GA', 'SK', 'TR']

/* Five equal groups by rate. Zero always takes the smallest dot. */
export function steps(c: CrimeId) { const v = STATES.map(s => rateFor(s, c) ?? 0), sorted = [...v].sort((a, b) => a - b), cut = [0.2, 0.4, 0.6, 0.8].map(q => sorted[Math.floor(q * v.length)]); return Object.fromEntries(STATES.map((s, i) => [s.code, v[i] ? cut.filter(x => v[i] >= x).length : 0])) as Record<string, number> }

/* Turns outlines into a halftone. Each shape is drawn off screen, then every cell of a honeycomb asks how much land it covers. */
let pen: CanvasRenderingContext2D | null = null
function halftone(shapes: Shape[], W: number, H: number, p: number): Record<string, Dot[]> {
  const q = p / 4, cw = Math.ceil(W / q) + 6, ch = Math.ceil(H / q) + 6, dy = p * 0.866, cols = Math.ceil(W / p) + 1, rows = Math.ceil(H / dy) + 1, own = new Int16Array(cols * rows).fill(-1), best = new Float32Array(cols * rows), sum = new Float32Array(cols * rows)
  pen ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const c = pen; if (!c) return {}
  c.canvas.width = cw; c.canvas.height = ch
  shapes.forEach((s, n) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); c.setTransform(s.m[0] / q, 0, 0, s.m[1] / q, s.m[2] / q, s.m[3] / q); c.fill(new Path2D(s.d)); const px = c.getImageData(0, 0, cw, ch).data
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = Math.round(((k + (r % 2 ? 0.5 : 0)) * p) / q), y = Math.round((r * dy) / q); let a = 0; for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < cw && v < ch) a += px[(v * cw + u) * 4 + 3] } a /= 4080; if (a > 0.04) { const z = r * cols + k; sum[z] += a; if (a > best[z]) { best[z] = a; own[z] = n } } }
  })
  const out: Record<string, Dot[]> = Object.fromEntries(shapes.map(s => [s.code, []]))
  own.forEach((n, z) => { if (n >= 0) { const r = Math.floor(z / cols), k = z % cols; out[shapes[n].code].push([(k + (r % 2 ? 0.5 : 0)) * p, r * dy, Math.min(1, sum[z])]) } })
  return out
}
const saved: Record<number, Record<string, Dot[]>> = {}
function india(p: number) {
  if (saved[p]) return saved[p]
  const o = halftone(Object.entries(INDIA_PATHS).map(([code, d]) => ({ code, d, m: [1, 1, 0, 0] })), 656, 736, p)
  for (const c of Object.keys(INDIA_PATHS)) if (o[c] && !o[c].length) { const m = mid(c); o[c].push([m.x, m.y, 0.7]) }
  return (saved[p] = o)
}
const f1 = (n: number) => +n.toFixed(1)
/* Flat ellipses, slightly wider than tall, or 45° strokes where the law itself keeps the count empty. */
const draw = (dots: Dot[], p: number, k: number) => dots.map(([x, y, a]) => { const r = p * 0.46 * Math.sqrt(a) * k, e = r * 0.88; return `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(e)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(e)} 0 1 0 ${f1(-2 * r)} 0` }).join('')
const stroke = (dots: Dot[], p: number) => dots.map(([x, y, a]) => { const r = p * 0.36 * Math.sqrt(a); return `M${f1(x - r)} ${f1(y + r)}L${f1(x + r)} ${f1(y - r)}` }).join('')

export function useSize() { const ref = useRef<HTMLDivElement>(null), [s, set] = useState({ w: 400, h: 280 }); useLayoutEffect(() => { const f = () => ref.current && set({ w: ref.current.clientWidth, h: ref.current.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(ref.current!); addEventListener('resize', f); return () => { o.disconnect(); removeEventListener('resize', f) } }, []); return { ref, ...s } }
type Rect = { x: number; y: number; w: number; h: number }
const hit = (a: Rect, b: Rect, g = 0) => a.x < b.x + b.w + g && a.x + a.w + g > b.x && a.y < b.y + b.h + g && a.y + a.h + g > b.y
const gap = (r: Rect, p: { x: number; y: number }) => Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
/* A fine line ties a callout to its place when it had to sit further off. */
export const Tie = ({ r, p, always }: { r: Rect; p: { x: number; y: number; r: number }; always?: boolean }) => (r.w > 0 && gap(r, p) > p.r + (always ? 2 : 12) ? <line className="tie" x1={p.x} y1={p.y} x2={Math.max(r.x, Math.min(r.x + r.w, p.x))} y2={Math.max(r.y, Math.min(r.y + r.h, p.y))} /> : null)
/* Puts each callout next to its bubble, over open sea where it can, never over another callout. */
type Spot = { x: number; y: number; r: number }
const orders = (n: number): number[][] => (n < 2 ? [[...Array(n).keys()]] : orders(n - 1).flatMap(o => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)])))
/* Labels placed first get the best spots, so every order is tried and the calmest result kept. */
export function seat(at: Spot[], size: [number, number][], W: number, H: number, land: [number, number, number][], block: Rect[] = [], soft: Spot[] = [], near = false): Rect[] {
  const id = at.map((_, i) => i), tries = at.length < 4 ? orders(at.length) : [id, [...id].reverse(), [...id].sort((p, q) => size[q][0] - size[p][0]), [...id].sort((p, q) => at[p].y - at[q].y), [...id].sort((p, q) => at[q].y - at[p].y)]
  return tries.map(o => place(at, size, W, H, land, block, soft, o, near)).reduce((x, y) => (y.cost < x.cost ? y : x)).out
}
function place(at: Spot[], size: [number, number][], W: number, H: number, land: [number, number, number][], block: Rect[], soft: Spot[], order: number[], near: boolean) {
  const done: Rect[] = [], out: Rect[] = []; let total = 0
  order.forEach((i, n) => { const p = at[i]; const [w, h] = size[i]; let top: Rect | null = null, cost = Infinity; const turns = near ? 32 : 16; for (const far of near ? [4, 10, 18, 28, 40, 56, 76, 100, 128, 160] : [8, 22, 40, 64, 92, 124]) for (let a = 0; a < turns; a++) { const t = (a / turns) * Math.PI * 2, x = p.x + Math.cos(t) * (p.r + far + w / 2) - w / 2, y = p.y + Math.sin(t) * (p.r + far + h / 2) - h / 2, r = { x, y, w, h }; if (x < 0 || y < 0 || x + w > W || y + h > H) continue; const c = far * 1.5 + land.reduce((n, d) => n + (d[0] > x && d[0] < x + w && d[1] > y && d[1] < y + h ? d[2] : 0), 0) + at.reduce((n, o, j) => n + (hit(r, { x: o.x - o.r, y: o.y - o.r, w: o.r * 2, h: o.r * 2 }, near && j !== i ? 5 : 0) ? (j === i ? 400 : 1600) : 0), 0) + soft.filter(o => hit(r, { x: o.x - o.r, y: o.y - o.r, w: o.r * 2, h: o.r * 2 })).length * 120 + (at.some((o, j) => j !== i && (near ? gap(r, o) - o.r < gap(r, p) - p.r + 4 : gap(r, o) < gap(r, p))) ? 700 : 0) + [...done, ...block].filter(o => hit(r, o, 6)).length * 4000; if (c < cost) { cost = c; top = r } } total += Math.min(cost, 1e5); if (n && cost > 3500) { out[i] = { x: -999, y: -999, w: 0, h: 0 }; total += 1e5; return } const r = (out[i] = top || { x: Math.max(0, Math.min(W - w, p.x + p.r + 8)), y: Math.max(0, Math.min(H - h, p.y - h / 2)), w, h }); done.push(r) })
  return { out, cost: total }
}
export const survey = (r: Region) => (NFHS6[r.code] ? `${NFHS6[r.code].now}%` : 'Not surveyed')
export interface Mark { code: string; hue: Hue; v: string; d?: number | null; size: number }
/* India as a dotted bitmap. Bigger dots mean a higher rate. Bubbles mark the states being named. */
export function IndiaDots({ crime, sel, onPick, onOpen, pitch, mode, marks, label }: { crime: CrimeId; sel?: string; onPick: (c: string) => void; onOpen: (c: string) => void; pitch: number; mode?: Group; marks: Mark[]; label: string }) {
  const { ref, w, h } = useSize(), [hov, setHov] = useState(''), wait = useRef(0), dots = useMemo(() => india(pitch), [pitch]), st = useMemo(() => steps(crime), [crime]), mar = crime === 'marital', k = Math.min(w / 656, h / 736), X = (w - 656 * k) / 2, Y = (h - 736 * k) / 2
  const art = useMemo(() => Object.fromEntries(STATES.map(s => [s.code, mar ? stroke(dots[s.code] || [], pitch) : draw(dots[s.code] || [], pitch, 0.6 + st[s.code] * 0.1)])), [dots, st, mar, pitch]), land = useMemo(() => { const lit = mode && mode !== 'all' ? GROUPS[mode].list.map(s => s.code) : []; return Object.entries(dots).flatMap(([c, l]) => (lit.includes(c) ? l.map(d => [d[0], d[1], 14]) : l.filter((_, i) => i % 2 === 0).map(d => [d[0], d[1], 1]))) }, [dots, mode])
  const pick = GROUPS[mode || 'all'].list, lit = (c: string) => (sel === c ? ' sel' : hov === c ? ' hot' : mode && mode !== 'all' && pick.some(s => s.code === c) ? ` ${mode}` : ''), px = (c: string) => { const m = mid(c); return { x: X + m.x * k, y: Y + m.y * k } }, big = Math.max(...marks.map(m => m.size), 1)
  const live: Mark[] = sel ? marks.filter(m => m.code === sel) : marks, over: Mark | null = hov && !live.some(m => m.code === hov) ? { code: hov, hue: mar ? 'mar' : 'n0', v: mar ? survey(regionOf(hov)) : fmt(countFor(regionOf(hov), crime)), d: crime === 'all' ? yoy(regionOf(hov)) : null, size: 0 } : null, shown = over ? [over] : live
  const at = shown.map(m => ({ ...px(m.code), r: m.size ? 7 + 13 * Math.sqrt(m.size / big) : 6 })), size = shown.map(m => [Math.max(m.code === sel ? 136 : 112, regionOf(m.code).name.length * 6.6 + 26, m.v.length * 7.4 + (m.d == null ? 26 : 86)), m.code === sel ? 80 : 54] as [number, number]), seats = seat(at, size, w, h, land.map(d => [X + d[0] * k, Y + d[1] * k, d[2]] as [number, number, number]))
  const enter = (c: string) => { clearTimeout(wait.current); wait.current = window.setTimeout(() => setHov(c), 50) }, leave = () => { clearTimeout(wait.current); wait.current = window.setTimeout(() => setHov(''), 160) }; useEffect(() => () => clearTimeout(wait.current), [])
  const on = (c: string) => ({ 'data-code': c, onPointerEnter: () => enter(c), onPointerLeave: leave, onClick: () => { setHov(''); onPick(c) } })
  return <div className="dmap" ref={ref}><svg width={w} height={h} role="group" aria-label={label}><g transform={`translate(${f1(X)} ${f1(Y)}) scale(${k.toFixed(4)})`}>
      {STATES.map(s => <path key={s.code} d={art[s.code]} className={(mar ? 'ds' : 'dt') + lit(s.code) + (mode && mode !== 'all' && !lit(s.code) ? ' off' : '')} />)}
      {STATES.map(s => <path key={s.code} d={INDIA_PATHS[s.code]} className="hitp" {...on(s.code)} />)}{SMALL.map(c => <circle key={c} cx={mid(c).x} cy={mid(c).y} r="13" className="hitp" {...on(c)} />)}</g>
      {shown.map((m, i) => <g key={m.code} className={`bub ${m.hue}`}><Tie r={seats[i]} p={at[i]} /><circle cx={at[i].x} cy={at[i].y} r={at[i].r} />{m.code === sel && <circle cx={at[i].x} cy={at[i].y} r={at[i].r * 0.55} />}</g>)}</svg>
    {shown.map((m, i) => seats[i].w > 0 && <div key={m.code} className={'co' + (m.code === sel ? ' own' : '')} style={{ left: seats[i].x, top: seats[i].y, width: seats[i].w }} onPointerEnter={() => clearTimeout(wait.current)}><span>{regionOf(m.code).name}</span><p><b>{m.v}</b>{m.d != null && <Move v={m.d} />}</p>{m.code === sel && <button className="lk" onClick={() => onOpen(m.code)}>Open state page<ArrowRight size={14} strokeWidth={1.75} /></button>}</div>)}</div>
}
/* One state from its detailed outline, with its neighbours fainter and each city as a circle sized by rate. */
export interface MapPin { id: string; xy: number[]; hue: string; t: string; s: string }
export function StateDots({ r, city, hot, every, onHot, onCity, pins = [], faint, bare, mark, onPlace }: { pins?: MapPin[]; faint?: boolean; bare?: boolean; mark?: number[] | null; onPlace?: ((p: number[]) => void) | null; r: Region; city: string; hot: string; every?: boolean; onHot: (n: string) => void; onCity: (n: string) => void }) {
  const { ref, w, h } = useSize(), [pin, setPin] = useState(''), b = BOX[r.code], own = STATE_PATHS[r.code], cities = useMemo(() => CITIES.filter(c => c.st === r.code).sort((p, q) => q.rate - p.rate), [r.code]), k = Math.min((w - 24) / b.w, (h - 24) / b.h, 60), X = w / 2 - (b.x + b.w / 2) * k, Y = h / 2 - (b.y + b.h / 2) * k, sx = (b.w / own.w) * k, sy = (b.h / own.h) * k, p = 7
  const [mine, near] = useMemo(() => { if (w < 50) return ['', '']; const all = halftone([{ code: 'own', d: own.d, m: [sx, sy, X + b.x * k, Y + b.y * k] }, ...STATES.filter(s => s.code !== r.code).map(s => ({ code: s.code, d: INDIA_PATHS[s.code], m: [k, k, X, Y] as Shape['m'] }))], w, h, p), { own: o, ...rest } = all; return [draw(o || [], p, 0.96), draw(Object.values(rest).flat(), p, 0.6)] }, [r.code, w, h, k])
  const at = (c: City) => ({ x: X + b.x * k + c.xy[0] * sx, y: Y + b.y * k + c.xy[1] * sy }), top = Math.max(...cities.map(c => c.rate), 1), rad = (c: City) => 6 + 12 * (c.rate / top), name = hot || city, few = every ? cities : cities.filter(c => c.name === name), spots = few.map(c => ({ ...at(c), r: rad(c) })), size = few.map(c => (every ? (w < 360 ? [c.name.length * 5.6 + String(c.rate).length * 6.2 + 48, 24] : [c.name.length * 6.4 + String(c.rate).length * 7 + 72, 28]) : [Math.max(158, c.name.length * 6.6 + 26), 54]) as [number, number]), seats = seat(spots, size, w, h, [], [], cities.filter(c => !few.includes(c)).map(c => ({ ...at(c), r: rad(c) })), every)
  const put = (p: number[]) => ({ x: X + b.x * k + p[0] * sx, y: Y + b.y * k + p[1] * sy }), told = pins.find(p => p.id === pin), tp = told && put(told.xy)
  return <div className={'dmap' + (faint ? ' faint' : '')} ref={ref}><svg width={w} height={h} role="group" aria-label={`Map of ${r.name} with ${cities.length} cities`}><path d={near} className="dt far" /><path d={mine} className="dt mine" />
      {!bare && cities.map(c => { const q = at(c), me = city === c.name; return <g key={c.name} className={`bub cpin ${c.year === 2024 ? 'n0' : 'old'}${me ? ' sel' : ''}${hot === c.name ? ' hot' : ''}`} role="button" tabIndex={0} aria-pressed={me} aria-label={`${c.name}: ${c.rate} per lakh women, ${c.year}`} onPointerEnter={() => onHot(c.name)} onPointerLeave={() => onHot('')} onFocus={() => onHot(c.name)} onBlur={() => onHot('')} onClick={() => onCity(me ? '' : c.name)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCity(me ? '' : c.name) } }}><circle cx={q.x} cy={q.y} r={Math.max(rad(c), 14)} className="hitp" /><circle cx={q.x} cy={q.y} r={rad(c)} />{me && <circle cx={q.x} cy={q.y} r={rad(c) * 0.5} />}</g> })}
      {pins.map(p => { const q = put(p.xy); return <g key={p.id} className={`mpin ${p.hue}`} role="button" tabIndex={0} aria-label={`${p.t}: ${p.s}`} onPointerEnter={() => setPin(p.id)} onPointerLeave={() => setPin('')} onFocus={() => setPin(p.id)} onBlur={() => setPin('')} onClick={() => setPin(p.id)}><circle cx={q.x} cy={q.y} r="14" className="hitp" /><circle cx={q.x} cy={q.y} r="9" /><circle cx={q.x} cy={q.y} r="3" className="core" /></g> })}{mark && <g className="mpin blue new"><circle cx={put(mark).x} cy={put(mark).y} r="11" /><circle cx={put(mark).x} cy={put(mark).y} r="3" className="core" /></g>}
      {onPlace && <rect className="placer" width={w} height={h} onClick={e => { const q = e.currentTarget.getBoundingClientRect(); onPlace([Math.max(0, Math.min(own.w, (e.clientX - q.left - X - b.x * k) / sx)), Math.max(0, Math.min(own.h, (e.clientY - q.top - Y - b.y * k) / sy))].map(v => Math.round(v * 10) / 10)) }} />}
      {!bare && few.map((c, i) => <Tie key={c.name} r={seats[i]} p={spots[i]} always={every} />)}</svg>
    {told && tp && <div className="co pinco" style={{ left: Math.max(0, Math.min(w - 208, tp.x - 104)), top: tp.y > 104 ? tp.y - 16 : tp.y + 16, width: 208, transform: tp.y > 104 ? 'translateY(-100%)' : 'none' }}><span>{told.t}</span><p>{told.s}</p></div>}{!bare && few.map((c, i) => seats[i].w > 0 && <div key={c.name} className={'co' + (every ? ' mini' + (w < 360 ? ' tight' : '') : '') + (every && c.name === name ? ' own' : '')} style={{ left: seats[i].x, top: seats[i].y, width: seats[i].w }}><span>{c.name}</span>{every ? <><b>{c.rate}</b><Yr y={c.year} /></> : <p><b>{c.rate}</b><small>per lakh</small><Yr y={c.year} /></p>}</div>)}</div>
}
/* The states a map names by default: the three with the most cases. */
export const leaders = (c: CrimeId, n = 3): Mark[] => (c === 'marital' ? ['BR', 'TG', 'KL'].map((code, i) => ({ code, hue: 'mar' as Hue, v: survey(regionOf(code)), size: [36, 31, 18][i] })) : [...STATES].sort((x, y) => countFor(y, c)! - countFor(x, c)!).slice(0, n).map((s, i) => ({ code: s.code, hue: (['n0', 'n1', 'n2'] as Hue[])[Math.min(i, 2)], v: fmt(countFor(s, c)), d: c === 'all' ? yoy(s) : null, size: countFor(s, c)! })))
export const markOf = (r: Region, c: CrimeId): Mark => ({ code: r.code, hue: c === 'marital' ? 'mar' : 'n0', v: c === 'marital' ? survey(r) : fmt(countFor(r, c)), d: c === 'all' ? yoy(r) : null, size: 1 })
export const groupMarks = (g: Group, n = 5): Mark[] => GROUPS[g].list.slice(0, n).map(s => ({ code: s.code, hue: g === 'audit' ? 'warn' : 'n0', v: g === 'audit' ? pct(s.cs) : fmt(s.y[2]), d: change(s), size: 0 }))
