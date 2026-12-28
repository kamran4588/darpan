import { useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, PanelLeftClose, Search } from 'lucide-react'
import { useApp } from './store'
import { useAuth } from './auth'
import { useTeam } from './team'
import { AccountMenu, WorkspaceCard } from './Account'
import { navFor, type Group, type Line } from './nav'
import { Brand, useSmall } from './ui'

interface RowProps extends Line { open: boolean; flip: (k: string, open: boolean) => void; done: (k: string, go: () => void) => void }
/* One line of the panel, with its pages hanging from a curved branch. In the slim panel only the icon shows. */
const Row = ({ k, t, icon: Ic, hue, n, dot, on, go, subs, open, flip, done }: RowProps) => <li className={hue}><div className={'ni' + (on ? ' on' : '')}><button aria-label={t} aria-current={on && !subs ? 'page' : undefined} onClick={() => done(k, go)}><Ic size={16} strokeWidth={1.5} /><span>{t}</span>{n != null && <em key={n} className={dot ? 'pop1' : ''}>{n}</em>}</button>{subs && <button className="tw1" aria-label={`${open ? 'Hide' : 'Show'} ${t} pages`} aria-expanded={open} onClick={() => flip(k, !open)}><ChevronDown size={14} strokeWidth={1.75} /></button>}</div>
  {subs && <div className={'fold' + (open ? ' open' : '')} data-list={k} inert={!open}><ul className="tree">{subs.map(s => <li key={s.t}><button aria-label={s.t} aria-current={s.on ? 'page' : undefined} onClick={() => done('', s.go)}><span>{s.t}</span>{s.n != null && <em className={s.alert ? 'alert' : ''}>{s.n}</em>}</button></li>)}</ul></div>}</li>

/* The side panel: a white card like the ones beside it. Open, it names everything. Slim, it is a strip of icons in the same order. On a phone it slides over the page. */
/* The roomiest rhythm that fits the window. It never depends on which lists are open, so opening one moves nothing above it and its arrow stays under the pointer. Longer menus scroll. Row, gap between groups, space under a heading, sub-page row, space under the search box. */
const RHYTHM = [[36, 40, 8, 32, 20], [36, 36, 8, 32, 20], [36, 28, 4, 32, 20], [36, 24, 4, 32, 20], [32, 24, 4, 28, 20], [32, 20, 4, 28, 16], [32, 16, 4, 28, 12]], FRAME = 190
function useRhythm(groups: Group[]): CSSProperties {
  const [h, set] = useState(innerHeight); useEffect(() => { const f = () => set(innerHeight); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const rows = groups.reduce((n, g) => n + g[1].length, 0), heads = groups.filter(g => g[0]).length, need = ([nr, ns, hl, tr, fm]: number[], open: number) => heads * (20 + hl) + rows * nr + (rows - groups.length) * 4 + (groups.length - 1) * ns + open * (2 * tr + 12) + fm
  const [nr, ns, hl, tr, fm] = heads ? RHYTHM.slice(0, 4).find(x => need(x, 1) + FRAME <= h) || RHYTHM.slice(3).find(x => need(x, 0) + FRAME <= h) || RHYTHM[4] : RHYTHM[2]
  return { '--nr': `${nr}px`, '--ns': `${ns}px`, '--hl': `${hl}px`, '--tr': `${tr}px`, '--fm': `${fm}px` } as CSSProperties
}
/* Which lists are open. Only the arrow beside a name changes this, and it is remembered. */
const read = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem('wji2.lists') || '{}') || {} } catch { return {} } }
export default function Panel() {
  const a = useApp(), { user, ws } = useAuth(), team = useTeam(), small = useSmall(), slim = !a.rail && !small, list = useRef<HTMLDivElement>(null), [tip, setTip] = useState<{ t: string; y: number } | null>(null), [lists, setLists] = useState(read), [more, setMore] = useState(false)
  const { groups, ask, sources } = navFor(ws, a, !!user, team.waiting)
  const rhythm = useRhythm(groups)
  useEffect(() => { try { localStorage.setItem('wji2.lists', JSON.stringify(lists)) } catch { return } }, [lists])
  /* A soft edge at the bottom says there is more below. */
  const look = () => { const e = list.current; if (e) setMore(e.scrollHeight - e.scrollTop - e.clientHeight > 4) }
  useEffect(() => { look(); const t = setTimeout(look, 260); addEventListener('resize', look); return () => { clearTimeout(t); removeEventListener('resize', look) } }, [lists, ws, a.rail, a.view])
  /* Keeps the page you are on in sight when the list is taller than the screen. */
  useEffect(() => { const box = list.current, e = (a.rail && box?.querySelector<HTMLElement>('.fold.open [aria-current]')) || box?.querySelector<HTMLElement>('.ni.on'); if (!box || !e) return; const b = box.getBoundingClientRect(), r = e.getBoundingClientRect(); if (r.top < b.top + 16) box.scrollTop += r.top - b.top - 64; else if (r.bottom > b.bottom - 32) box.scrollTop += r.bottom - b.bottom + 64 }, [a.view, a.step, a.tab, a.legal, a.mode, a.group, a.rail])
  /* The button that opens the panel is not the one that closes it, so the keyboard focus moves across. */
  const first = useRef(true), page = useRef(a.view); useEffect(() => { const moved = page.current !== a.view; page.current = a.view; if (first.current) { first.current = false; return } setTip(null); if (moved) return; if (document.activeElement === document.body) document.querySelector<HTMLElement>(a.rail ? '.tog2' : '.tog1')?.focus() }, [a.rail])
  /* A list stays the way you left it. Going to another page never opens or closes one. */
  const flip = (k: string, open: boolean) => { setLists(l => ({ ...l, [k]: open })); if (open) setTimeout(() => { const box = list.current, e = box?.querySelector(`[data-list="${k}"]`); if (!box || !e) return; const over = e.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 32; if (over > 0) box.scrollBy({ top: over, behavior: 'smooth' }) }, 220) }, shut = () => { if (small) a.setRail(false) }, done = (_: string, go: () => void) => { setTip(null); go(); shut() }
  const row = (l: Line) => <Row key={l.k} {...l} open={!!l.subs && !!lists[l.k]} flip={flip} done={done} />
  const hint = (e: SyntheticEvent) => { if (!slim) return; const b = (e.target as Element).closest<HTMLElement>('button[aria-label]'); if (!b) return setTip(null); const r = b.getBoundingClientRect(); setTip({ t: b.dataset.tip || b.getAttribute('aria-label')!, y: r.top + r.height / 2 }) }, off = () => setTip(null)
  return <>{small && a.rail && <div className="nscrim" onClick={() => a.setRail(false)} />}<nav className="side" style={rhythm} aria-label="Main" inert={small && !a.rail} onPointerOver={hint} onPointerLeave={off} onFocus={hint} onBlur={off}>
    <header className="sh"><Brand />{!slim && <button className="icon tog2" aria-label="Hide menu" title="Hide menu" aria-expanded="true" onClick={() => a.setRail(false)}><PanelLeftClose size={18} strokeWidth={1.5} /></button>}</header>
    <button className="find1" aria-label="Search, Ctrl K" data-tip="Search" onClick={() => { setTip(null); shut(); a.setJump(true) }}><Search size={16} strokeWidth={1.5} /><span>Search</span><kbd>Ctrl</kbd><kbd>K</kbd></button>
    <div className={'navs' + (more ? ' below1' : '')} key={ws} ref={list} onScroll={look}>{groups.map(([h, l]) => <section key={h || 'four'}>{h && <h2>{h}</h2>}<ul className="nl">{l.map(row)}</ul></section>)}</div>
    <footer className="sf"><WorkspaceCard slim={slim} />{a.per && small && <ul className="nl bot">{row(ask)}</ul>}<div className="foot1"><AccountMenu /><button className={'srcs1' + (sources.on ? ' on' : '')} aria-label="Sources" title={slim ? undefined : 'Sources'} aria-current={sources.on ? 'page' : undefined} onClick={() => done('', sources.go)}><sources.icon size={16} strokeWidth={1.5} /></button></div></footer></nav>
    {slim && tip && createPortal(<div className="ntip" role="tooltip" style={{ top: tip.y }}>{tip.t}</div>, document.body)}</>
}
