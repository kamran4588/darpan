import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ClipboardList, CornerDownLeft, MapPin, NotebookPen, PanelsTopLeft, Scale, Search, TriangleAlert } from 'lucide-react'
import { useApp, STATES } from './store'
import { CLAUSES, CRIMES, SCENARIOS } from './data/content'
import { RIGHTS } from './data/rights'
import { APP, S14 } from './ui'

interface Hit { k: string; l: string; n: string; g: string; icon: typeof MapPin; run: () => void }
/* Ctrl K: type a state, crime, clause, note or case and press Enter. */
export default function JumpTo() {
  const a = useApp(), [q, setQ] = useState(''), [at, setAt] = useState(0), box = useRef<HTMLDivElement>(null), shut = () => a.setJump(false)
  const all = useMemo<Hit[]>(() => [
    ...STATES.map(s => ({ k: `s${s.code}`, l: s.name, n: a.view === 'home' ? 'Show on the map' : 'Open state map', g: 'States', icon: MapPin, run: () => (a.view === 'home' && a.step === 'snapshot' ? a.setGeo(s.code) : a.go('state', { geo: s.code })) })),
    ...CRIMES.map(c => ({ k: `c${c.id}`, l: c.label, n: 'Crime', g: 'Crimes', icon: TriangleAlert, run: () => ((!a.per && (a.view === 'law' || a.view === 'states')) || ['states', 'notes', 'help', 'saved', 'ask'].includes(a.view) ? a.go('home', { crime: c.id }) : a.setCrime(c.id)) })),
    ...(a.per ? [...RIGHTS.map(r => ({ k: `r${r.id}`, l: r.t, n: 'Rights', g: 'Rights', icon: Scale, run: () => a.open('intake', { scenario: r.id }) })), ...([['Explore data', () => a.go('home')], ['State safety', () => a.go('states', { geo: 'IN' })], ['Know your rights', () => a.go('law')], ['Help and compensation', () => a.go('help')], [`Ask ${APP} AI`, () => a.go('ask')], ['Sources', () => a.open('sources')]] as [string, () => void][]).map(([l, run]) => ({ k: `p${l}`, l, n: 'Screen', g: 'Screens', icon: PanelsTopLeft, run }))] : [
    ...CLAUSES.map(c => ({ k: `l${c.n}`, l: `${c.bns === 'Omitted' || c.bns === 'Unchanged' ? c.ipc : c.bns}: ${c.title}`, n: 'Clause', g: 'Clauses', icon: Scale, run: () => a.go('law', { clause: c.n }) })),
    ...SCENARIOS.map(s => ({ k: `i${s.id}`, l: s.label, n: 'Field intake', g: 'Cases', icon: ClipboardList, run: () => a.open('intake', { scenario: s.id }) })),
    ...a.notes.map((x, i) => ({ k: `n${x.id}`, l: x.title || `Untitled note ${i + 1}`, n: 'Note', g: 'Notes', icon: NotebookPen, run: () => { a.openNote(x.id); a.go('notes') } })),
    ...([['Home overview', () => a.go('home')], ['Community and watchlist', () => a.go('home', { step: 'community' })], ['State directory', () => a.go('states', { geo: 'IN' })], ['Reporting audit', () => a.go('states', { geo: 'IN', group: 'audit' })], ['State comparison', () => a.go('compare')], ['Justice funnel', () => a.go('funnel')], ['Capacity gaps', () => a.go('funnel', { tab: 'capacity' })], ['2026 updates', () => a.go('funnel', { tab: 'updates' })], ['IPC to BNS', () => a.go('law')], ['Notes and report', () => a.go('notes')], ['Budget split', () => { a.setMode('budget'); a.go('notes') }], ['Team sync', () => a.go('team')], [`Ask ${APP} AI`, () => a.open('ask', { attach: '' })], ['Sources', () => a.open('sources')]] as [string, () => void][]).map(([l, run]) => ({ k: `p${l}`, l, n: 'Screen', g: 'Screens', icon: PanelsTopLeft, run }))]),
  ], [a.view, a.step, a.notes, a.per])
  const t = q.trim().toLowerCase(), list = t ? all.map(h => ({ h, s: h.l.toLowerCase().startsWith(t) ? 0 : h.l.toLowerCase().split(/[\s:,(]+/).some(w => w.startsWith(t)) ? 1 : h.l.toLowerCase().includes(t) ? 2 : 9 })).filter(x => x.s < 9).sort((x, y) => x.s - y.s).slice(0, 9).map(x => x.h) : [...all.filter(h => h.g === 'Screens').slice(0, 9)]
  const pick = (h?: Hit) => { if (!h) return; shut(); h.run() }
  useEffect(() => { const back = document.activeElement as HTMLElement | null; box.current?.querySelector('input')?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); shut() } else if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation() } }; addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); back?.focus() } }, [])
  useEffect(() => { box.current?.querySelector('[data-on]')?.scrollIntoView({ block: 'nearest' }) }, [at])
  return createPortal(<div className="veil high" onPointerDown={e => { if (e.target === e.currentTarget) shut() }}><div ref={box} className="modal jumpbox" role="dialog" aria-modal="true" aria-label="Jump to">
    <label className="pf"><Search {...S14} /><input value={q} placeholder={a.per ? 'State, crime or right' : 'State, crime, clause, note or case'} aria-label="Jump to" role="combobox" aria-expanded="true" aria-controls="jl" aria-activedescendant={list[at] ? `j${at}` : undefined} onChange={e => { setQ(e.target.value); setAt(0) }} onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((at + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % Math.max(list.length, 1)) } else if (e.key === 'Enter') { e.preventDefault(); pick(list[at]) } }} /><kbd>Esc</kbd></label>
    <ul id="jl" role="listbox" aria-label="Results">{list.map((h, i) => { const Ic = h.icon; return <li key={h.k} id={`j${i}`} role="option" aria-selected={i === at} data-on={i === at ? '' : undefined} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(h)}><Ic {...S14} /><span>{h.l}</span><em>{h.n}</em>{i === at && <CornerDownLeft {...S14} />}</li> })}{!list.length && <li className="no">No match for “{q}”</li>}</ul></div></div>, document.body)
}
