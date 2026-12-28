import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Bookmark, Building2, Check, CirclePlus, Info as InfoIcon, PanelLeftOpen, Search, UserRound, X } from 'lucide-react'
import { useApp } from './store'
import { useAuth } from './auth'
import { PlaceSearch } from './Place'
import type { Item, Tex, Tone } from './items'
import type { Src } from './data/content'

export const I = { strokeWidth: 1.5, size: 16 } as const
export const S14 = { strokeWidth: 1.5, size: 14 } as const

/* A quiet "i" that holds sources and definitions, so cards stay short. */
export function Info({ t, d, label = 'About this' }: { t: string; d?: string; label?: string }) {
  const b = useRef<HTMLButtonElement>(null), [at, setAt] = useState<{ x: number; y: number; up: boolean } | null>(null)
  const show = () => { const r = b.current!.getBoundingClientRect(), up = r.bottom + 90 > innerHeight; setAt({ x: Math.max(12, Math.min(r.left + r.width / 2 - 120, innerWidth - 252)), y: up ? r.top - 6 : r.bottom + 6, up }) }, hide = () => setAt(null)
  /* Tabbing to a button off screen scrolls it in, so a focused tip follows its button. Any other scroll closes it. */
  useEffect(() => { if (!at) return; const f = () => { const r = b.current!.getBoundingClientRect(); if (document.activeElement === b.current && r.top > -1 && r.bottom < innerHeight + 1) show(); else hide() }; addEventListener('scroll', f, true); return () => removeEventListener('scroll', f, true) }, [at])
  return <><button ref={b} type="button" className="info" aria-label={`${label}: ${t}${d ? `. ${d}` : ''}`} onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide} onClick={e => { e.stopPropagation(); show() }} onKeyDown={e => { if (e.key === 'Escape' && at) { e.stopPropagation(); hide() } }}><InfoIcon size={14} strokeWidth={1.5} /></button>
    {at && createPortal(<div className={'hint' + (at.up ? ' up' : '')} role="tooltip" style={{ left: at.x, top: at.y }}><b>{t}</b>{d && d !== t && <span>{d}</span>}</div>, document.body)}</>
}
export const Source = ({ s, note, full }: { s: Src; note?: string; full?: boolean }) => full ? <p className={'src' + (s.trace === 'brief' ? ' brief' : '')} title={s.detail}>{s.label}</p> : <span className="srcb">{s.trace === 'brief' && <em className="chipx amber est">Not traced</em>}<Info label="Source" t={s.label} d={[s.detail !== s.label && s.detail, note].filter(Boolean).join('. ')} /></span>
/* Saving is a checkbox drawn as a pill. It turns purple and says "Saved". short: a round button for rows. */
export const Tick = ({ item, short }: { item: Item; short?: boolean }) => { const a = useApp(), { user } = useAuth(), on = a.has(item.id), to = a.per ? 'bookmarks' : 'notes'; if (a.per && !user) return null; return <label className={'tick' + (short ? ' short' : '') + (on ? ' in' : '')} title={on ? `Remove from ${to}` : `Save to ${to}`} onClick={e => e.stopPropagation()}><input type="checkbox" checked={on} onChange={() => a.toggle(item)} aria-label={`Save to ${to}: ${item.label}`} /><i key={on ? 1 : 0}>{on ? <Check size={14} strokeWidth={1.5} /> : <Bookmark size={14} strokeWidth={1.5} />}</i>{!short && (on ? 'Saved' : a.per ? 'Bookmark' : 'Save to notes')}</label> }
export const Jump = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <button className="jump" onClick={onClick}>{children}<ArrowRight size={14} strokeWidth={1.5} /></button>
export const Go = ({ children, onClick, pri }: { children: ReactNode; onClick: () => void; pri?: boolean }) => <button className={'bt' + (pri ? ' pri' : '')} onClick={onClick}>{children}<ArrowRight {...S14} /></button>
export const Rows = ({ rows }: { rows: [string, ReactNode][] }) => <dl className="kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
export function Seg<T extends string>({ value, set, items, label }: { value: T; set: (v: T) => void; items: [T, string, ReactNode?][]; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{items.map(([k, l, ic]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => set(k)}>{ic}{l}</button>)}</div>
}
type Opts<T extends string> = { value: T; set: (v: T) => void; items: [T, string, (number | string)?, string?][]; label: string; className?: string }
/* One joined row of choices. */
export function Pick<T extends string>({ value, set, items, label, className = '' }: Opts<T>) {
  return <div className={`picks ${className}`} role="group" aria-label={label}>{items.map(([k, l, n, tip]) => <button key={k} type="button" aria-pressed={k === value} title={tip} onClick={() => set(k)}>{l}{n != null && <em>{n}</em>}</button>)}</div>
}
/* A filter you can take off. */
export const Chip = ({ children, off }: { children: ReactNode; off: () => void }) => <button className="fchip" aria-label={`Clear ${children}`} onClick={off}>{children}<X size={14} strokeWidth={1.5} /></button>
export const Bar = ({ p, tex = 'solid', tone = 'ink', h = 6 }: { p: number; tex?: Tex; tone?: Tone; h?: number }) => <span className="bar" style={{ height: h }}><i className={`${tex} ${tone}`} style={{ width: `${Math.max(p, 0.8)}%` }} /></span>

/* The name of the app, in one place. DESC goes beside it wherever the name travels on its own, because NGO Darpan is also the name of a government portal. */
export const APP = 'Darpan', DESC = 'women’s justice data'
/* The logo, from brand/logo-mark.svg: two frames, one per view, and the blue lens where they meet. The name beside it is drawn, not typed, so it is the same in every browser. */
export const Mark = ({ s = 24 }: { s?: number }) => <svg className="mk" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path fill="var(--ink)" d="M7 3h5a4 4 0 0 1 4 4h-2a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2v2a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z" /><path fill="var(--ink)" d="M17 21h-5a4 4 0 0 1-4-4h2a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2V8a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4Z" /><path fill="var(--bb)" d="M12 8h4v4a4 4 0 0 1-4 4H8v-4a4 4 0 0 1 4-4Z" /></svg>
const WORD = 'M29 19V5H33.59Q35.76 5 37.37 5.88Q38.98 6.76 39.86 8.33Q40.74 9.9 40.74 12Q40.74 14.07 39.86 15.65Q38.98 17.23 37.37 18.12Q35.76 19 33.59 19ZM31.21 17.03H33.62Q35.11 17.03 36.2 16.41Q37.3 15.79 37.9 14.66Q38.5 13.52 38.5 11.99Q38.5 10.45 37.89 9.33Q37.29 8.21 36.2 7.59Q35.11 6.97 33.62 6.97H31.21ZM45.1 19.23Q44.07 19.23 43.29 18.86Q42.51 18.5 42.08 17.85Q41.65 17.2 41.65 16.32Q41.65 15.5 42.01 14.84Q42.38 14.18 43.15 13.73Q43.91 13.28 45.08 13.09L48.62 12.51V14.18L45.5 14.72Q44.65 14.87 44.25 15.26Q43.86 15.65 43.86 16.25Q43.86 16.82 44.3 17.19Q44.75 17.55 45.43 17.55Q46.3 17.55 46.95 17.18Q47.59 16.81 47.96 16.18Q48.32 15.54 48.32 14.77V12.16Q48.32 11.42 47.76 10.94Q47.2 10.46 46.28 10.46Q45.44 10.46 44.81 10.9Q44.17 11.33 43.87 12.04L42.11 11.15Q42.4 10.4 43.03 9.83Q43.67 9.26 44.52 8.93Q45.38 8.61 46.34 8.61Q47.55 8.61 48.47 9.06Q49.4 9.51 49.92 10.31Q50.43 11.11 50.43 12.16V19H48.41V17.17L48.83 17.21Q48.48 17.83 47.93 18.29Q47.38 18.74 46.67 18.98Q45.96 19.23 45.1 19.23ZM52.36 19V8.83H54.38V10.89L54.19 10.59Q54.54 9.59 55.29 9.15Q56.04 8.71 57.09 8.71H57.71V10.64H56.83Q55.77 10.64 55.12 11.29Q54.47 11.94 54.47 13.14V19ZM58.6 22.76V8.83H60.62V10.94L60.38 10.46Q60.94 9.59 61.88 9.1Q62.82 8.61 64.03 8.61Q65.48 8.61 66.63 9.31Q67.78 10.01 68.45 11.21Q69.12 12.4 69.12 13.92Q69.12 15.41 68.45 16.62Q67.79 17.83 66.64 18.53Q65.48 19.23 64.02 19.23Q62.84 19.23 61.88 18.74Q60.91 18.25 60.37 17.33L60.71 16.93V22.76ZM63.81 17.25Q64.71 17.25 65.41 16.82Q66.11 16.39 66.51 15.63Q66.91 14.88 66.91 13.92Q66.91 12.95 66.51 12.2Q66.11 11.46 65.41 11.02Q64.71 10.58 63.81 10.58Q62.93 10.58 62.22 11.01Q61.52 11.45 61.12 12.2Q60.71 12.96 60.71 13.92Q60.71 14.88 61.12 15.63Q61.52 16.39 62.22 16.82Q62.93 17.25 63.81 17.25ZM73.67 19.23Q72.63 19.23 71.86 18.86Q71.08 18.5 70.64 17.85Q70.21 17.2 70.21 16.32Q70.21 15.5 70.58 14.84Q70.94 14.18 71.71 13.73Q72.48 13.28 73.64 13.09L77.18 12.51V14.18L74.06 14.72Q73.22 14.87 72.82 15.26Q72.42 15.65 72.42 16.25Q72.42 16.82 72.87 17.19Q73.31 17.55 74 17.55Q74.86 17.55 75.51 17.18Q76.16 16.81 76.52 16.18Q76.88 15.54 76.88 14.77V12.16Q76.88 11.42 76.32 10.94Q75.76 10.46 74.84 10.46Q74.01 10.46 73.37 10.9Q72.74 11.33 72.44 12.04L70.67 11.15Q70.96 10.4 71.6 9.83Q72.23 9.26 73.09 8.93Q73.94 8.61 74.91 8.61Q76.11 8.61 77.04 9.06Q77.96 9.51 78.48 10.31Q79 11.11 79 12.16V19H76.98V17.17L77.4 17.21Q77.04 17.83 76.49 18.29Q75.94 18.74 75.23 18.98Q74.52 19.23 73.67 19.23ZM80.92 19V8.83H82.94V10.83L82.71 10.56Q83.07 9.61 83.9 9.11Q84.73 8.61 85.83 8.61Q86.94 8.61 87.81 9.1Q88.67 9.59 89.17 10.45Q89.66 11.31 89.66 12.44V19H87.55V13.01Q87.55 12.24 87.26 11.71Q86.98 11.17 86.47 10.88Q85.97 10.58 85.3 10.58Q84.64 10.58 84.13 10.88Q83.61 11.17 83.32 11.71Q83.04 12.25 83.04 13.01V19Z'
export const Brand = () => { const a = useApp(); return <button className="brand1" aria-label={`${APP}, home`} data-tip="Home" onClick={() => a.go('home')}><Mark /><b><svg width="69" height="24" viewBox="24 0 69 24" aria-hidden="true"><path fill="var(--ink)" d={WORD} /></svg></b></button> }
/* True on a phone, where the panel slides over the page instead of sitting beside it. */
export function useSmall() { const [s, set] = useState(innerWidth <= 760); useEffect(() => { const f = () => set(innerWidth <= 760); addEventListener('resize', f); return () => removeEventListener('resize', f) }, []); return s }
/* On the right of the bar: the way in for guests, the way back for an NGO looking at Personal view, and the report button in the NGO workspace. */
function Actions({ pri }: { pri?: ReactNode }) {
  const a = useApp(), h = useAuth()
  if (!a.per) return <>{pri ?? <button className="bt pri" onClick={() => { a.setMode('report'); a.go('notes') }}><CirclePlus {...S14} />Build report</button>}</>
  if (h.user?.type === 'ngo') return <button className="bt pri" onClick={() => h.setWs('ngo')}><Building2 {...S14} />Back to NGO</button>
  return <><button className="bt ngo1" onClick={() => h.setWs('ngo')}>NGO access</button>{!h.user && <button className="bt pri" onClick={() => h.openSheet({ tab: 'in' })}><UserRound {...S14} />Sign in</button>}</>
}
/* Which part of the side menu a page belongs to. The breadcrumb starts there. */
const PART: Record<string, string> = { law: 'Law & action', notes: 'Synthesize', ask: 'Synthesize', team: 'Collaborate' }
/* The frame every page shares: a breadcrumb bar, one title with its filters, then the cards. */
export function Screen({ v, title, sub, here, crumbs = [], filters, pri, side, steps, children }: { v: string; title: string; sub?: ReactNode; here: string; crumbs?: [string, (() => void)?][]; filters?: ReactNode; pri?: ReactNode; side?: ReactNode; steps?: ReactNode; children: ReactNode }) {
  const a = useApp()
  return <div className="work"><header className="top">{!a.rail && <button className="icon tog1" aria-label="Show menu" title="Show menu" aria-expanded="false" onClick={() => a.setRail(true)}><PanelLeftOpen size={18} strokeWidth={1.5} /></button>}
      <ol className="crumbs" aria-label="Breadcrumb">{[[a.per ? 'Personal view' : PART[v] || 'Explore'] as [string, (() => void)?], ...crumbs].map(([t, go]) => <li key={t}>{go ? <button onClick={go}>{t}</button> : <span>{t}</span>}<i aria-hidden="true">/</i></li>)}<li><b aria-current="page">{here}</b></li></ol><span className="gap" />
      <PlaceSearch />{v !== 'ask' && <button className="bt ask1" onClick={() => a.open('ask', { attach: v === 'notes' ? (a.mode === 'report' && a.note.report ? 'report' : 'note') : '' })}>Ask {APP} AI</button>}<Actions pri={pri} /></header>
    <div className="head"><div><h1 className={title.length > 28 ? 'longn' : undefined}>{title}</h1>{sub && <p>{sub}</p>}</div><div className="filters">{filters}</div></div>{steps && <div className="stepsr">{steps}</div>}
    <div className={'area' + (side ? ' has' : '')}><main className={v}>{children}</main>{side && <div className="slot">{side}</div>}</div></div>
}
interface BoxProps<T extends string> { title: string; badge?: [string, string] | null; tabs?: [T, string, number?][]; tab?: T; setTab?: (t: T) => void; onClose?: () => void; closeLabel?: string; tools?: ReactNode; foot?: ReactNode; className?: string; children: ReactNode }
function Box<T extends string>({ title, badge, tabs, tab, setTab, onClose, closeLabel = 'Close', tools, foot, children }: BoxProps<T>) {
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => { body.current?.scrollTo(0, 0) }, [tab, title])
  return <><header><h2>{title}</h2>{badge && <em className={`chipx ${badge[1]}`}>{badge[0]}</em>}<span className="gap" />{tools}{onClose && <button className="icon" aria-label={closeLabel} title={closeLabel} onClick={onClose}><X size={16} strokeWidth={1.5} /></button>}</header>
    {tabs && <div className="ptabs" role="group" aria-label={`${title} sections`}>{tabs.map(([k, l, n]) => <button key={k} aria-pressed={k === tab} onClick={() => setTab!(k)}>{l}{n != null && <em>{n}</em>}</button>)}</div>}
    <div className="pb" ref={body}>{children}</div>{foot && <footer>{foot}</footer>}</>
}
/* The right-hand card. */
export function Side<T extends string>(p: BoxProps<T>) {
  const a = useApp(), box = useRef<HTMLElement>(null)
  useEffect(() => { if (!p.onClose || a.drawer) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) p.onClose!() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [p.onClose, a.drawer])
  useEffect(() => { if (p.onClose && innerWidth <= 1100) box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [p.title])
  return <aside ref={box} className={`panel card ${p.className || ''}`} aria-label={p.title} tabIndex={-1}><Box {...p} /></aside>
}
const trap = (e: KeyboardEvent, box: HTMLElement | null) => { if (e.key !== 'Tab' || !box) return; const f = [...box.querySelectorAll<HTMLElement>('button:not(:disabled),input:not([hidden]),textarea,summary')].filter(x => x.offsetWidth), i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1)?.focus() } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus() } }
/* The curved slide-over: Field intake assist and Sources. */
export function Slide<T extends string>({ w, ...p }: BoxProps<T> & { w: number }) {
  const a = useApp(), box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) a.close(); trap(e, box.current) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return <><div className="scrim" onClick={a.close} /><div ref={box} className={`panel drawer ${p.className || ''}`} role="dialog" aria-modal="true" aria-label={p.title} tabIndex={-1} style={{ width: w }}><Box {...p} onClose={a.close} /></div></>
}
export function Modal({ title, onClose, foot, mark, children }: { title: string; onClose: () => void; foot: ReactNode; mark?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), shut = useRef(onClose); shut.current = onClose
  useEffect(() => { const back = document.activeElement as HTMLElement | null; box.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); shut.current() } else if (e.key === 'Tab') { trap(e, box.current); e.stopImmediatePropagation() } }; addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); back?.focus() } }, [])
  return createPortal(<div className="veil" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}><div ref={box} className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}><header><h2>{mark && <Mark />}{title}</h2><button className="icon round" aria-label="Close" onClick={onClose}><X size={16} strokeWidth={1.5} /></button></header><div className="mb-in">{children}</div><footer>{foot}</footer></div></div>, document.body)
}
export const Toggle = ({ on, set, t, d, icon }: { on: boolean; set: (b: boolean) => void; t: string; d: string; icon: ReactNode }) => <button type="button" className="tog" role="switch" aria-checked={on} onClick={() => set(!on)}><i>{icon}</i><span><b>{t}</b>{d}</span><em /></button>

