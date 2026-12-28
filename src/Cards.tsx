import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import type { Item } from './items'
import type { Src } from './data/content'
import { fmt, pct } from './store'
import { Source, Tick } from './ui'

/* An accent says what a card is about. Blue: cases and places. Violet: crime types and police. Teal: change over time. Green: courts. Plum: community. Amber: a count in doubt. Red: rising or stuck. Pink: the law. Olive: surveys. */
export type Hue = 'blue' | 'violet' | 'teal' | 'green' | 'plum' | 'amber' | 'red' | 'pink' | 'olive' | 'grey'
export const Pill = ({ hue = 'grey', children }: { hue?: Hue; children: ReactNode }) => <em className={`pill ${hue}`}>{children}</em>
/* One card: a quiet label, one figure below it, and a round arrow when there is more. Sources and saving appear on hover, or always on a card marked full. */
export function Card({ icon: Ic, hue = 'blue', full, title, src, note, item, right, go, to, className = '', children }: { icon?: LucideIcon; hue?: Hue; full?: boolean; title: string; src?: Src; note?: string; item?: Item | null; right?: ReactNode; go?: () => void; to?: string; className?: string; children: ReactNode }) {
  return <section className={`card ${className}`} aria-label={title}><header className="hd">{Ic && <i className={`ico ${hue}`}><Ic size={15} strokeWidth={1.5} /></i>}<h2>{title}</h2>{full ? <>{src && <Source s={src} note={note} />}<span className="gap" />{item && <Tick item={item} short />}</> : <><span className="more">{src && <Source s={src} note={note} />}{item && <Tick item={item} short />}</span><span className="gap" /></>}{right}{go && <button className="arrow" aria-label={`Open ${to || title}`} title={`Open ${to || title}`} onClick={go}><ArrowUpRight size={16} strokeWidth={1.5} /></button>}</header>{children}</section>
}
/* A sharp fall is orange because it may mean under-reporting. A rise is plain ink, and small moves stay grey. */
export const lean = (v: number) => (v >= 3 ? 'up' : v <= -10 ? 'dn' : 'flat')
export const Delta = ({ v }: { v: number }) => <em className={`dl ${lean(v)}`}>{pct(v, true)}</em>
export const Move = ({ v }: { v: number }) => <span className={`mv ${lean(v)}`}>{Math.abs(v) < 0.05 ? null : v < 0 ? <ArrowDownRight size={14} strokeWidth={2} /> : <ArrowUpRight size={14} strokeWidth={2} />}{Math.abs(v) < 0.05 ? 'No change' : pct(v, true)}</span>
export const Big = ({ v, unit, d, word, hero, children }: { v: string; unit?: ReactNode; d?: number | null; word?: boolean; hero?: boolean; children?: ReactNode }) => <div className={'big' + (word ? ' word' : '') + (hero ? ' hero' : '')}><div><p><b>{v}</b>{d != null && <Delta v={d} />}</p>{unit && <span>{unit}</span>}</div>{children}</div>
/* Cities above 2 million have 2024 figures. Cities of 1 to 2 million stop at the 2022 table. So a city never appears without its year. */
export const Yr = ({ y }: { y: number }) => <em className={'yr' + (y === 2024 ? '' : ' old')}>{y}</em>
export const YearKey = ({ hint }: { hint?: string }) => <p className="yrs"><span className="blue"><i />Cities, 2024</span><span className="grey"><i />Cities, 2022{hint}</span></p>
export const Key = ({ items }: { items: [string, string][] }) => <div className="keys">{items.map(([t, l]) => <span key={l}><i className={t} />{l}</span>)}</div>

const short = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(n % 1000 ? 1 : 0)}k` : String(+n.toFixed(2)))
function ticks(max: number) { const raw = max / 3, pow = 10 ** Math.floor(Math.log10(raw || 1)), step = [1, 2, 2.5, 5, 10].map(m => m * pow).find(s => s >= raw)!; return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step) }
export interface BarD { k: string; l: string; a: number; b?: number; v: string; sub?: string; d?: number; key?: boolean }
/* Pastel columns with a solid cap. The inner part, when there is one, is a share of the same column. */
export function Bars({ data, on, onPick, label, tone = 'plain', suffix = '', line }: { data: BarD[]; on?: string; onPick?: (k: string) => void; label: string; tone?: 'plain' | 'hatch'; suffix?: string; line?: number }) {
  const [hov, setHov] = useState(-1), t = ticks(Math.max(...data.map(d => d.a), line || 0, 0.01)), top = t[t.length - 1], keyed = !on && tone === 'plain', h = hov >= 0 ? data[hov] : null, at = ((hov + 0.5) / data.length) * 100
  return <div className={'bars' + (data.length > 20 ? ' many' : '')} role="group" aria-label={label} onPointerLeave={() => setHov(-1)}><div className="plot">
    {t.map(v => <i key={v} className="gy" style={{ bottom: `${(v / top) * 100}%` }}><span>{short(v)}{suffix}</span></i>)}
    {line != null && <i className="gavg" style={{ bottom: `${(line / top) * 100}%` }} />}
    {data.map((d, i) => <button key={d.k} tabIndex={onPick ? 0 : -1} className={'bcol' + (on ? (d.k === on ? ' on' : ' off') : keyed ? (d.key ? ' key' : ' rest') : '') + (hov === i ? ' hot' : '')} aria-pressed={on ? d.k === on : undefined} aria-label={`${d.l}: ${d.v}${d.sub ? `, ${d.sub}` : ''}`} onPointerEnter={() => setHov(i)} onFocus={() => setHov(i)} onBlur={() => setHov(-1)} onClick={() => onPick?.(d.k)}><i className={`b1 ${tone}`} style={{ height: `${Math.max((d.a / top) * 100, 0.6)}%` }}>{d.b != null && <i className="b2" style={{ height: `${d.a ? Math.min((d.b / d.a) * 100, 100) : 0}%` }} />}</i></button>)}
    {h && <div className={'tw' + (at > 70 ? ' left' : '')} style={{ '--x': `${at}%` } as CSSProperties} role="presentation"><span>{h.l}</span><p><b>{h.v}</b>{h.d != null && <Move v={h.d} />}</p>{h.sub && <small>{h.sub}</small>}</div>}</div>
    <div className="bx" aria-hidden="true">{data.map((d, i) => <span key={d.k} className={d.k === on || hov === i ? 'on' : ''}>{d.k}</span>)}</div></div>
}
/* Three years as a soft area. The last stretch is dashed: the BNS replaced the IPC in July 2024, so that year is not fully comparable. */
export function Area({ a, b, name, bname }: { a: number[]; b?: number[]; name: string; bname?: string }) {
  const box = useRef<HTMLDivElement>(null), id = useId().replace(/[^a-z0-9]/gi, ''), [s, setS] = useState({ w: 320, h: 180 }), [hov, setHov] = useState(-1)
  useLayoutEffect(() => { const f = () => { const e = box.current; if (e) setS({ w: e.clientWidth, h: Math.max(120, e.clientHeight) }) }; f(); const o = new ResizeObserver(f); o.observe(box.current!); return () => o.disconnect() }, [])
  const ix = (y: number[]) => (b ? y.map(v => (v / y[0]) * 100) : y), A = ix(a), B = b && ix(b), all = [...A, ...(B || [])], hi = Math.max(...all), lo = Math.min(...all), pad = (hi - lo || hi * 0.1) * 0.5, L = 12, R = 12, T = 12, D = 24, X = (i: number) => L + ((s.w - L - R) * i) / 2, Y = (v: number) => s.h - D - ((v - lo + pad) / (hi - lo + pad * 1.6 || 1)) * (s.h - D - T)
  const seg = (y: number[], i: number) => { const m = (X(i) + X(i + 1)) / 2; return `C${m} ${Y(y[i])} ${m} ${Y(y[i + 1])} ${X(i + 1)} ${Y(y[i + 1])}` }, path = (y: number[]) => `M${X(0)} ${Y(y[0])}${seg(y, 0)}`, tail = (y: number[]) => `M${X(1)} ${Y(y[1])}${seg(y, 1)}`, col = (s.w - L - R) / 2
  const row = (y: number[]) => fmt(y[hov]), step = (y: number[]) => (hov ? (y[hov] / y[hov - 1] - 1) * 100 : null)
  return <div className="arc" ref={box} onPointerLeave={() => setHov(-1)}><svg width={s.w} height={s.h} role="img" aria-label={`${name}: ${a.map((v, i) => `${2022 + i} ${fmt(v)}`).join(', ')}`}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gs0" /><stop offset="1" className="gs1" /></linearGradient></defs>
    {hov >= 0 && <rect className="hl" x={Math.max(0, X(hov) - col / 4)} y={T} width={Math.min(col / 2, s.w - X(hov) + col / 4)} height={s.h - D - T} />}
    {[0, 1, 2, 3].map(i => <line key={i} className="gl" x1="0" x2={s.w} y1={T + ((s.h - D - T) * i) / 3} y2={T + ((s.h - D - T) * i) / 3} />)}
    <path d={`${path(A)}${seg(A, 1)}L${X(2)} ${s.h - D}L${X(0)} ${s.h - D}Z`} fill={`url(#${id})`} />{B && <><path className="lb" d={path(B)} /><path className="lb ds" d={tail(B)} /></>}<path className="la" d={path(A)} /><path className="la ds" d={tail(A)} />
    {[0, 1, 2].map(i => <text key={i} x={X(i)} y={s.h - 6} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} className={hov === i ? 'on' : ''}>{2022 + i}</text>)}
    {[...(B ? [[B, 'pb2']] : []), [A, 'pa']].map(([y, c]) => (y as number[]).map((v, i) => (hov === i || (hov < 0 && i === 2)) && <circle key={`${c}${i}`} cx={X(i)} cy={Y(v)} r="4" className={c as string} />))}
    {[0, 1, 2].map(i => <rect key={i} x={i ? X(i) - col / 2 : 0} y="0" width={i === 1 ? col : col / 2 + 12} height={s.h} fill="transparent" onPointerEnter={() => setHov(i)} />)}</svg>
    {hov >= 0 && <div className={'tw' + (s.w < 340 ? ' over' : hov === 2 ? ' left' : '')} style={s.w < 340 ? { left: s.w / 2, top: -54 } : { left: X(hov), top: 0 }}><span>{2022 + hov}{hov === 2 ? ', BNS from July' : ''}</span><dl>{([[name, a, 'pa'], ...(b ? [[bname, b, 'pb2']] : [])] as [string, number[], string][]).map(([n, y, c]) => <div key={n}><dt><i className={c} />{n}</dt><dd>{row(y)}{step(y) != null && <Move v={step(y)!} />}</dd></div>)}</dl></div>}</div>
}
export interface Stripe { l: string; n: number; g: number; c: string }
/* One band for the whole, cut into stripes as wide as their share, with the groups named below. */
export function Band({ stripes, groups, hatch }: { stripes: Stripe[]; groups: { l: string; v: string; s: string; c: string }[]; hatch?: boolean }) {
  const [hov, setHov] = useState(-1), sum = stripes.reduce((x, y) => x + y.n, 0) || 1, h = hov >= 0 ? stripes[hov] : null, at = h ? ((stripes.slice(0, hov).reduce((x, y) => x + y.n, 0) + h.n / 2) / sum) * 100 : 0, sh = (n: number) => `${((n / sum) * 100).toFixed(1)}%`
  return <div className="bandw"><div className={'band' + (hatch ? ' hatched' : '')} role="img" aria-label={hatch ? 'Excluded by law, so there is nothing to count' : stripes.map(s => `${s.l} ${sh(s.n)}`).join(', ')} onPointerLeave={() => setHov(-1)}>{!hatch && stripes.map((s, i) => s.n > 0 && <i key={s.l} className={s.c + (hov >= 0 && hov !== i ? ' dim' : '')} style={{ flexGrow: s.n }} onPointerEnter={() => setHov(i)} />)}{h && <div className={'tw' + (at > 60 ? ' left' : '')} style={{ left: `${at}%` }}><span>{h.l}</span><p><b>{fmt(h.n)}</b><small>{sh(h.n)}</small></p></div>}</div>
    <div className="bandg" style={{ gridTemplateColumns: `repeat(${groups.length},minmax(max-content,1fr))` }}>{groups.map((g, i) => <div key={g.l} className={g.c + (h && h.g !== i ? ' dim' : '')}><i /><span>{g.l}</span><p><b>{g.v}</b><em>{g.s}</em></p></div>)}</div></div>
}
/* A figure, its name and one slim line below. lit: the row to look at first. open: not traced or not countable. */
export interface MeterRow { k: string; hue?: Hue; p: number | null; v: string; n?: string; yr?: number; lit?: boolean; open?: boolean; act?: () => void; on?: boolean; hot?: (b: boolean) => void }
export const Meters = ({ rows, label }: { rows: MeterRow[]; label: string }) => <ul className="mrows" aria-label={label}>{rows.map(r => { const x = <><b>{r.k}{r.yr && <Yr y={r.yr} />}</b><i className={(r.lit ? 'lit' : '') + (r.open ? ' open' : '')}><s style={{ width: `${Math.max(0, Math.min(100, r.p ?? 0))}%` }} /></i>{r.n != null && <small>{r.n}</small>}<em>{r.hue && <span className={'hq ' + r.hue} />}{r.v}</em></>; return <li key={r.k} className={r.on ? 'on' : ''}>{r.act ? <button aria-pressed={!!r.on} onClick={r.act} onPointerEnter={() => r.hot?.(true)} onPointerLeave={() => r.hot?.(false)}>{x}</button> : <div>{x}</div>}</li> })}</ul>
/* A small tile with one number. As a button it filters the page. */
export const Tile = ({ icon: Ic, hue = 'blue', k, v, s, on, act }: { icon?: LucideIcon; hue?: Hue; k: string; v: string; s?: string; on?: boolean; act?: () => void }) => act ? <button className={'card tilec' + (on ? ' on' : '')} aria-pressed={!!on} onClick={act}>{Ic ? <span className="hd"><i className={`ico ${hue}`}><Ic size={14} strokeWidth={1.75} /></i><em>{k}</em></span> : <span>{k}</span>}<b>{v}</b>{s && <small>{s}</small>}</button> : <div className="card tilec">{Ic ? <span className="hd"><i className={`ico ${hue}`}><Ic size={14} strokeWidth={1.75} /></i><em>{k}</em></span> : <span>{k}</span>}<b>{v}</b>{s && <small>{s}</small>}</div>
/* A share as a slim line, for tables. */
export const Ticks = ({ p, lit }: { p: number; lit?: boolean }) => <i className={'ticks' + (lit ? ' lit' : '')} aria-hidden="true"><s style={{ width: `${Math.max(0, Math.min(100, p))}%` }} /></i>
/* Two to four small facts in a row, with dotted lines between them. */
export const Strip = ({ items }: { items: { k: ReactNode; v: string; hue?: Hue; act?: () => void }[] }) => <dl className="strip">{items.map((x, i) => <div key={i}><dt>{x.act ? <button onClick={x.act}>{x.k}</button> : x.k}</dt><dd>{x.hue && <span className={'hq ' + x.hue} />}{x.v}</dd></div>)}</dl>
