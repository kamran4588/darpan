import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import raw from './data/ncrb.json'
import maps from './data/maps.json'
import { crimeOf, SCENARIOS, type Court, type CrimeId, type Src } from './data/content'
import type { Item } from './items'
import type { Turn } from './Drawers'
import { upgrade, type Format, type Report, type Tone } from './report'
import type { Split } from './split'
import { boxOf, keyIn, useAuth, type Workspace } from './auth'

export interface Caste { y: number[]; rate: number | null; cs: number | null; rapeW: number; rapeC: number }
export interface Region { code: string; name: string; y: number[]; pop: number; rate: number; cs: number; conv: number | null; pend: number; pendN: number; convN: number; done: number; court: number; sent: number; half: number[]; crime: Record<string, number>; dowryDeaths: number; cruelty: number; pocso: number; sc: Caste; st: Caste; rapeW: number; age: { minor: number; a18: number; a30: number; a45: number; a60: number }; prox: { family: number; partner: number; known: number; unknown: number } }
export interface City { name: string; st: string; year: number; n: number; rate: number; cs: number; xy: number[] }
export const INDIA = raw.india as unknown as Region
export const STATES = raw.states as unknown as Region[]
export const CITIES = raw.cities as City[]
export const INDIA_PATHS = maps.india as Record<string, string>
export const STATE_PATHS = maps.state as unknown as Record<string, { d: string; w: number; h: number }>
export const regionOf = (c: string) => (c === 'IN' ? INDIA : STATES.find(s => s.code === c)!)
export const place = (r: Region) => (r.code === 'IN' ? 'India' : r.name)

export const fmt = (n: number | null | undefined) => (n == null ? 'n/a' : n.toLocaleString('en-IN'))
export const pct = (n: number | null | undefined, sign = false) => (n == null ? 'n/a' : `${sign && n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`)
export const compact = (n: number) => (n >= 1e5 ? `${(n / 1e5).toFixed(n >= 1e6 ? 1 : 2)} lakh` : fmt(n))
export const change = (r: Region) => (r.y[2] / r.y[0] - 1) * 100
export const yoy = (r: Region) => (r.y[2] / r.y[1] - 1) * 100
export const moved = (n: number) => (Math.abs(n) < 0.05 ? 'unchanged' : `${n < 0 ? 'down' : 'up'} ${Math.abs(n).toFixed(1)}%`)
export const countFor = (r: Region, c: CrimeId) => (c === 'all' ? r.y[2] : c === 'marital' ? null : r.crime[c])
export const rateFor = (r: Region, c: CrimeId) => { const n = countFor(r, c); return n == null ? null : c === 'all' ? r.rate : c === 'acid' ? Math.round((n / r.pop) * 1000) / 10 : Math.round((n / r.pop) * 100) / 100 }
export const rateText = (r: Region, c: CrimeId) => { const v = rateFor(r, c); return v == null ? 'n/a' : v.toFixed(c === 'all' || c === 'acid' ? 1 : 2) }
export const unit = (c: CrimeId) => (c === 'acid' ? 'crore' : 'lakh')
export const isFalling = (r: Region) => r.y[2] >= 100 && (yoy(r) <= -10 || change(r) <= -15)
export const isAudit = (r: Region) => isFalling(r) && r.cs < 77.2
export const courtFor = (r: Region, c: CrimeId): { court: Court | null; national: boolean } => {
  if (c === 'all' && r.code !== 'IN') return { national: false, court: { sent: r.sent, cs: r.cs, court: r.court, done: r.done, conv: r.convN, pend: r.pendN, convRate: r.conv ?? 0, pendRate: r.pend } }
  return { national: r.code !== 'IN', court: crimeOf(c).court }
}
export type Group = 'all' | 'epicentres' | 'surge' | 'audit'
export const GROUPS: Record<Group, { label: string; title: string; list: Region[] }> = {
  all: { label: 'All 36', title: 'All 36 states and territories', list: [...STATES].sort((a, b) => b.y[2] - a.y[2]) },
  epicentres: { label: 'Top epicentres', title: 'Five states, about half of all cases', list: STATES.filter(s => s.y[2] >= 30000).sort((a, b) => b.y[2] - a.y[2]) },
  surge: { label: 'Rising', title: 'Rising in five large states', list: STATES.filter(s => change(s) >= 10 && s.y[2] >= 1000).sort((a, b) => change(b) - change(a)) },
  audit: { label: 'Reporting audit', title: 'Six states need a ground check', list: STATES.filter(isAudit).sort((a, b) => a.cs - b.cs) },
}

export type View = 'home' | 'states' | 'state' | 'compare' | 'funnel' | 'law' | 'notes' | 'ask' | 'team' | 'help' | 'saved'
export type Tab = 'attrition' | 'capacity' | 'updates'
export type Step = 'snapshot' | 'community'
export interface Doc { id: string; name: string; text: string; size: number }
export type Legal = 'all' | 'exclusion' | 'bailable' | 'over'
export interface Nod { id: string; x: number; y: number; item?: Item; text?: string }
export type LinkTag = 'causes' | 'barrier' | 'target'
export interface Link { from: string; to: string; tag?: LinkTag }
export interface Note { id: string; title: string; html: string; rev: number; report: Report | null; nodes: Nod[]; links: Link[]; files: Doc[]; split?: Split }
export type Mode = 'canvas' | 'page' | 'report' | 'budget'
export const NW = 196
const STEP = 320
export const tall = (n: Nod) => (n.item ? 132 : 92 + Math.ceil((n.text || '').length / 32) * 18)
const slot = (nodes: Nod[], cols: number[]) => { for (let r = 0; r < 60; r++) for (const c of cols) { const x = 32 + c * STEP, y = 32 + r * 152; if (!nodes.some(n => Math.abs(n.x - x) < NW + 24 && n.y < y + 140 && n.y + tall(n) > y - 12)) return { x, y } } return { x: 32, y: 32 } }
const wayTo = (links: Link[], a: string, b: string): boolean => { const seen = new Set<string>(), go = (x: string): boolean => x === b || links.some(l => l.from === x && !seen.has(l.to) && (seen.add(l.to), go(l.to))); return go(a) }
export interface Me { ngo: string; name: string }
export interface Toast { id: number; text: string; undo?: () => void; label?: string }
type Drawer = 'intake' | 'sources' | null
type Go = Partial<{ duo: [string, string]; geo: string; crime: CrimeId; group: Group; tab: Tab; legal: Legal; step: Step; clause: number }>
type Sample = ((input: string, o?: object) => Promise<{ text: string }>) & { json: (input: string, o?: object) => Promise<unknown> }
export interface Ctx {
  view: View; go: (v: View, o?: Go) => void; geo: string; setGeo: (g: string) => void; crime: CrimeId; setCrime: (c: CrimeId) => void
  group: Group; tab: Tab; legal: Legal; step: Step; clause: number; setClause: (n: number) => void; duo: [string, string]; setDuo: (x: string, y: string) => void
  items: Item[]; has: (id: string) => boolean; toggle: (i: Item) => void; drop: (id: string) => void
  addText: (text?: string, from?: string) => string; addCase: (i: Item, text: string) => void; place: (id: string, x: number, y: number) => void; write: (id: string, text: string) => void; cut: (id: string) => void
  addFile: (d: Doc) => void; dropFile: (id: string) => void
  tag: (l: Link, t?: LinkTag) => void; addItem: (i: Item, quiet?: boolean) => void
  link: (from: string, to: string) => void; unlink: (l: Link) => void; join: (ls: Link[]) => void; arrange: () => void; suggest: () => void
  notes: Note[]; note: Note; edit: (n: Partial<Note>, bump?: boolean) => void; openNote: (id: string) => void; newNote: () => void; deleteNote: () => void
  mode: Mode; setMode: (p: Mode) => void; shown: number[]; showClauses: (n: number[]) => void; format: Format; setFormat: (f: Format) => void; tone: Tone; setTone: (t: Tone) => void
  rail: boolean; setRail: (b: boolean) => void; jump: boolean; setJump: (b: boolean) => void; cmp: string; setCmp: (g: string) => void; compare: (g: string) => void
  drawer: Drawer; chat: Turn[]; setChat: Dispatch<SetStateAction<Turn[]>>; open: (d: Exclude<Drawer, null> | 'ask', o?: { scenario?: string; ask?: string; attach?: '' | 'note' | 'report' }) => void; close: () => void
  scenario: string; setScenario: (s: string) => void; seed: string; clearSeed: () => void; attach: '' | 'note' | 'report'; setAttach: (b: '' | 'note' | 'report') => void
  toasts: Toast[]; toast: (t: string, undo?: () => void, label?: string) => void; dismiss: (id: number) => void; copy: (t: string, what: string, quiet?: boolean) => void
  me: Me; ws: Workspace; per: boolean; layer: 'hot' | 'help' | 'logs'; setLayer: (l: 'hot' | 'help' | 'logs') => void; watch: number[]; setWatch: (n: number) => void
  busy: boolean; setBusy: (b: boolean) => void; ai: Sample | null; framed: boolean; saveFile: (name: string, data: string | Blob, type: string) => void
}
const C = createContext<Ctx>(null!)
export const useApp = () => useContext(C)
const read = <T,>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem('wji2.' + k) || 'null'); return v ?? d } catch { return d } }
const save = (k: string, v: unknown) => { try { localStorage.setItem('wji2.' + k, JSON.stringify(v)) } catch { return } }
const VIEWS: View[] = ['home', 'states', 'state', 'compare', 'funnel', 'law', 'notes', 'ask', 'team', 'help', 'saved'], CR = ['all', 'dowry', 'cyber', 'acid', 'rape', 'trafficking', 'marital']
const parse = (hash = location.hash) => {
  const [v, g = 'in', c = 'all', s = ''] = hash.replace('#', '').split('-'), view = VIEWS.includes(v as View) ? (v as View) : 'home', geo = STATES.some(x => x.code === g.toUpperCase()) ? g.toUpperCase() : 'IN'
  const two = STATES.some(x => x.code === s.toUpperCase()) ? s.toUpperCase() : '', x = geo === 'IN' ? 'UP' : geo, duo: [string, string] = view === 'compare' ? [x, two && two !== x ? two : x === 'MH' ? 'UP' : 'MH'] : ['UP', 'MH']
  return { duo, view: view === 'state' && geo === 'IN' ? ('states' as View) : view, geo: view === 'compare' ? 'IN' : geo, crime: (CR.includes(c) ? c : 'all') as CrimeId, group: (s in GROUPS ? s : 'all') as Group, tab: (['attrition', 'capacity', 'updates'].includes(s) ? s : 'attrition') as Tab, legal: (['exclusion', 'bailable', 'over'].includes(s) ? s : 'all') as Legal, step: (s === 'community' ? s : 'snapshot') as Step }
}
const blank = (): Note => ({ id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, title: '', html: '', rev: 0, report: null, nodes: [], links: [], files: [] })
/* What each workspace may open. A page outside the list is never drawn: the app shows Explore data for the same state instead. */
const OPEN: View[] = ['home', 'states', 'state', 'law', 'help', 'ask', 'saved']
type At = ReturnType<typeof parse>
const barred = (m: At, per: boolean, inn: boolean) => (per ? !OPEN.includes(m.view) || (m.view === 'saved' && !inn) || m.group === 'audit' : m.view === 'help' || m.view === 'saved')
export const fit = (m: At, per: boolean, inn: boolean): At => { const bad = barred(m, per, inn); return !bad && !per ? m : { ...m, view: bad ? 'home' : m.view, group: m.group === 'audit' && per ? 'all' : m.group, step: per ? 'snapshot' : m.step, legal: per ? 'all' : m.legal } }
const NOTHING: Note = { id: 'none', title: '', html: '', rev: 0, report: null, nodes: [], links: [], files: [] }
const cap = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude

export function Provider({ children }: { children: ReactNode }) {
  const auth = useAuth(), { user, ws } = auth, per = ws === 'personal', inn = !!user, box = boxOf(user), K = (k: string) => keyIn(box, k)
  const h = useMemo(() => parse(), [])
  const [full, setAt] = useState(h), at = useMemo(() => fit(full, per, inn), [full, per, inn]), [clause, setClause] = useState(1)
  const [notes, setNotes] = useState<Note[]>(() => { const n = read<Note[]>(K('notes'), []).map(x => ({ ...x, nodes: x.nodes || [], links: x.links || [], files: x.files || [], report: upgrade(x.report) })), old = box ? [] : read<Item[]>('items', []), l = n.length ? n : [blank()]; if (old.length) { const at = l.find(x => x.id === read(K('noteId'), '')) || l[0]; for (const i of old) if (!at.nodes.some(q => q.id === i.id)) at.nodes = [...at.nodes, { id: i.id, item: i, ...slot(at.nodes, i.clause ? [2] : [0, 1]) }]; save('items', []) } return l }), [noteId, setNoteId] = useState(() => read(K('noteId'), ''))
  const [mode, setMode] = useState<Mode>('canvas'), [shown, showClauses] = useState<number[]>([1]), [format, setFormat] = useState<Format>(() => read('format', 'brief' as Format)), [tone, setTone] = useState<Tone>(() => read('tone', 'field' as Tone)), [rail, setRailNow] = useState(() => innerWidth > 1100 && read('rail', true)), setRail = (b: boolean) => { setRailNow(b); if (innerWidth > 1100) save('rail', b) }, /* The chat has columns of its own, so the menu starts slim there. Opening it lasts until you leave. */ [teamRail, setTeamRail] = useState(false), [jump, setJump] = useState(false), [cmp, setCmp] = useState('')
  const [drawer, setDrawer] = useState<Drawer>(null), [scenario, setScenario] = useState('cruelty'), [seed, setSeed] = useState(''), [chatN, setChatN] = useState<Turn[]>([]), [chatP, setChatP] = useState<Turn[]>([]), [marks, setMarks] = useState<Item[]>(() => read(K('saved'), [])), [layer, setLayer] = useState<'hot' | 'help' | 'logs'>('hot'), [watch, setWatched] = useState<number[]>(() => read(K('watch'), [])), [attach, setAttach] = useState<'' | 'note' | 'report'>('')
  const me = useMemo<Me>(() => (user?.type === 'ngo' ? { ngo: user.orgName, name: user.orgName } : { ngo: '', name: user?.name || '' }), [user])
  const [toasts, setToasts] = useState<Toast[]>([]), [busy, setBusy] = useState(false), [ai, setAi] = useState<Sample | null>(null), [saver, setSaver] = useState<{ save: (r: object) => Promise<unknown> } | null>(null)
  const back = useRef<HTMLElement | null>(null), n = useRef(0), note = notes.find(x => x.id === noteId) || notes[0], items = note.nodes.flatMap(x => (x.item ? [x.item] : []))
  const change = (f: (x: Note) => Partial<Note>) => setNotes(l => l.map(x => (x.id === note.id ? { ...x, ...f(x) } : x)))
  useEffect(() => save(K('notes'), notes), [notes]); useEffect(() => save(K('noteId'), note.id), [note.id]); useEffect(() => { if (inn || marks.length) save(K('saved'), marks) }, [marks]); useEffect(() => { if (watch.length || !per) save(K('watch'), watch) }, [watch]); useEffect(() => { save('format', format); save('tone', tone) }, [format, tone])
  useLayoutEffect(() => { const s = at.view === 'states' ? at.group : at.view === 'funnel' ? at.tab : at.view === 'law' ? at.legal : at.view === 'home' && at.step === 'community' ? at.step : '', u = at.view === 'compare' ? `#compare-${at.duo[0]}-${at.crime}-${at.duo[1]}`.toLowerCase() : `#${at.view}-${at.geo.toLowerCase()}-${at.crime}${s ? `-${s}` : ''}`; if (location.hash !== u) history.replaceState(null, '', u) }, [at])
  const shutOut = () => toast('That page is part of the NGO workspace', () => auth.setWs('ngo'), 'NGO access')
  useEffect(() => { const f = (e: HashChangeEvent) => { const m = parse(new URL(e.newURL).hash); setAt(a => (m.view === 'compare' ? m : { ...m, duo: a.duo })); if (per && barred(m, true, inn)) shutOut() }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [per, inn])
  useEffect(() => { if (per && barred(h, true, inn) && !auth.say) shutOut() }, [])
  useEffect(() => { document.querySelector('.area')?.scrollTo(0, 0) }, [at.view, at.group, at.tab, at.step])
  useEffect(() => { if (at.view !== 'team') setTeamRail(false) }, [at.view])
  useEffect(() => { if (!cap?.use) return; cap.use('sample').then(s => s && setAi(() => s as Sample), () => undefined); cap.use('downloads').then(s => s && setSaver(s as typeof saver), () => undefined) }, [])
  /* A comparison belongs to the state page. Leaving it ends the comparison. */
  const was = useRef(at.view); useEffect(() => { if (was.current === 'state' && at.view !== 'state') setCmp(''); was.current = at.view }, [at.view])
  const toast = useCallback((text: string, undo?: () => void, label?: string) => { const id = ++n.current; setToasts(t => [...t.slice(-1), { id, text, undo, label }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), undo ? 6000 : 2600) }, [])
  useEffect(() => { if (auth.say) { toast(auth.say.t); auth.said() } }, [auth.say])
  /* Leaving the NGO workspace shuts its drawers at once. */
  useEffect(() => { setDrawer(null); setJump(false); setCmp(''); document.querySelector('.area')?.scrollTo(0, 0) }, [ws])
  const mark = (i: Item) => { const on = marks.some(x => x.id === i.id); setMarks(l => (on ? l.filter(x => x.id !== i.id) : [i, ...l])); toast(on ? 'Removed from bookmarks' : 'Saved to bookmarks', on ? () => setMarks(l => [i, ...l]) : () => v.go('saved'), on ? undefined : 'View') }
  const close = useCallback(() => { setDrawer(null); setTimeout(() => back.current?.focus(), 0) }, [])
  const v: Ctx = {
    ...at, go: (view, o = {}) => { const { clause: c, ...rest } = o; if (c) { setClause(c); showClauses(s => (s.includes(c) ? s : [...s, c])) } setAt(a => { const m = { ...a, group: 'all' as Group, tab: 'attrition' as Tab, legal: 'all' as Legal, step: 'snapshot' as Step, ...rest, view }; if (view === 'compare' && !o.duo && m.geo !== 'IN' && !m.duo.includes(m.geo)) m.duo = [m.geo, m.duo[0]]; if (per && (view === 'funnel' || view === 'compare')) m.view = m.geo === 'IN' ? 'home' : 'state'; return m.view === 'state' && m.geo === 'IN' ? { ...m, view: 'states' } : m }) },
    setGeo: geo => setAt(a => ({ ...a, geo, view: a.view === 'state' && geo === 'IN' ? 'states' : a.view })), setCrime: crime => setAt(a => ({ ...a, crime })), clause, setClause, setDuo: (x, y) => setAt(a => ({ ...a, duo: [x, y] })),
    items: per ? marks : items, has: id => (per ? marks : items).some(i => i.id === id),
    toggle: i => { if (per) return mark(i); if (items.some(x => x.id === i.id)) return v.cut(i.id); change(x => ({ nodes: [...x.nodes, { id: i.id, item: i, ...slot(x.nodes, i.clause || i.id.startsWith('case') ? [2, 3] : [0, 1]) }] })); toast('Saved to notes', () => { setMode('canvas'); v.go('notes') }, 'View in canvas') },
    addItem: (i, quiet) => { if (per) { if (!marks.some(x => x.id === i.id)) mark(i); return } if (items.some(x => x.id === i.id)) return; change(x => ({ nodes: [...x.nodes, { id: i.id, item: i, ...slot(x.nodes, i.clause ? [2, 3] : [0, 1]) }] })); if (!quiet) toast('Saved to notes', () => { setMode('canvas'); v.go('notes') }, 'View in canvas') },
    tag: (l, t) => change(x => ({ links: x.links.map(q => (q.from === l.from && q.to === l.to ? { ...q, tag: t } : q)) })),
    drop: id => v.cut(id),
    addText: (text = '', from) => { const id = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4)}`; change(x => { const p = x.nodes.find(q => q.id === from); return { nodes: [...x.nodes, { id, text, ...(p ? { x: p.x + STEP, y: p.y } : slot(x.nodes, [1, 2])) }], links: from ? [...x.links, { from, to: id }] : x.links } }); return id },
    addCase: (i, text) => { change(x => { const has = x.nodes.some(q => q.id === i.id), a = has ? x.nodes : [...x.nodes, { id: i.id, item: i, ...slot(x.nodes, [2, 3]) }], c = a.find(q => q.id === i.id)!; if (!text.trim()) return { nodes: a }; const id = `t${Date.now().toString(36)}`; return { nodes: [...a, { id, text: text.trim(), ...slot(a, [3, 1]) }], links: [...x.links, { from: c.id, to: id }] } }); toast('Saved to notes', () => { setMode('canvas'); v.go('notes') }, 'View in canvas') },
    place: (id, x, y) => change(q => ({ nodes: q.nodes.map(z => (z.id === id ? { ...z, x: Math.round(x), y: Math.round(y) } : z)) })), write: (id, text) => change(q => ({ nodes: q.nodes.map(z => (z.id === id ? { ...z, text } : z)) })),
    cut: id => { const old = { nodes: note.nodes, links: note.links }, g = note.nodes.find(x => x.id === id); change(x => ({ nodes: x.nodes.filter(q => q.id !== id), links: x.links.filter(l => l.from !== id && l.to !== id) })); if (g) toast(`Removed from your note: ${g.item?.label || 'your card'}`, () => change(() => old)) },
    addFile: d => { if (note.files.some(f => f.name === d.name && f.text === d.text)) return; change(x => ({ files: [...x.files, d] })) }, dropFile: id => { const old = note.files; change(x => ({ files: x.files.filter(f => f.id !== id) })); toast('File removed', () => change(() => ({ files: old }))) },
    link: (from, to) => { if (from === to || note.links.some(l => l.from === from && l.to === to)) return; if (wayTo(note.links, to, from)) return toast('That would make a loop. Connect cards in one direction'); change(x => ({ links: [...x.links, { from, to }] })) },
    join: ls => { const old = note.links, ids = new Set(note.nodes.map(x => x.id)), all = [...old]; ls.forEach(l => { if (l.from !== l.to && ids.has(l.from) && ids.has(l.to) && !all.some(q => q.from === l.from && q.to === l.to) && !wayTo(all, l.to, l.from)) all.push(l) }); const n = all.length - old.length; if (n) { change(() => ({ links: all })); toast(`Added ${n} connection${n > 1 ? 's' : ''}. Check that each one makes sense`, () => change(() => ({ links: old }))) } else toast('No new connections to suggest') },
    unlink: l => { change(x => ({ links: x.links.filter(q => q.from !== l.from || q.to !== l.to) })); toast('Connection removed', () => change(x => ({ links: [...x.links, l] }))) },
    arrange: () => { const old = note.nodes; change(x => { const depth: Record<string, number> = {}, d = (id: string): number => (depth[id] ??= Math.max(-1, ...x.links.filter(l => l.to === id).map(l => d(l.from))) + 1), tied = (id: string) => x.links.some(l => l.from === id || l.to === id), cols: Nod[][] = [], y: number[] = [], at: Record<string, number> = {}; const seat = (id: string) => { const kids = x.links.filter(l => l.from === id).map(l => d(l.to)); return x.links.some(l => l.to === id) || !kids.length ? d(id) : Math.max(0, Math.min(...kids) - 1) }; x.nodes.filter(q => tied(q.id)).forEach(q => { (cols[seat(q.id)] ||= []).push(q) }); const out: Nod[] = []; cols.forEach((c, i) => { const want = (q: Nod) => { const p = x.links.filter(l => l.to === q.id).map(l => at[l.from] ?? 0); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : q.y }; [...c].sort((a, b) => want(a) - want(b)).forEach(q => { const top = Math.max(y[i] ?? 32, i ? Math.min(want(q), 1e5) : 0); at[q.id] = top; y[i] = top + tall(q) + 28; out.push({ ...q, x: 32 + i * STEP, y: Math.round(top) }) }) }); const base = Math.max(32, ...y.filter(Boolean)) + (out.length ? 24 : 0); x.nodes.filter(q => !tied(q.id)).forEach((q, i) => out.push({ ...q, x: 32 + (i % 3) * STEP, y: base + Math.floor(i / 3) * 152 })); return { nodes: x.nodes.map(q => out.find(o => o.id === q.id)!) } }); toast('Cards arranged', () => change(() => ({ nodes: old }))) },
    suggest: () => { const old = note.links, rank = (q: Nod) => (!q.item ? 5 : q.item.clause ? 3 : /^case/.test(q.id) ? 4 : /^(funnel|gap)/.test(q.id) ? 2 : /^community|-IN-/.test(q.id) ? 1 : 0), add: Link[] = []; [...note.nodes].sort((a, b) => rank(a) - rank(b)).forEach(q => { const r = rank(q), all = [...old, ...add]; if (!r || all.some(l => l.to === q.id)) return; const c = note.nodes.filter(p => rank(p) < r && !wayTo(all, q.id, p.id)).map(p => ({ p, s: rank(p) * 2 + (p.item?.crime && p.item.crime === q.item?.crime ? 5 : 0) + (p.item?.geo && p.item.geo !== 'IN' && p.item.geo === q.item?.geo ? 4 : 0) - all.filter(l => l.from === p.id).length })).sort((a, b) => b.s - a.s)[0]; if (c) add.push({ from: c.p.id, to: q.id, tag: q.item?.clause ? 'barrier' : !q.item || /^case/.test(q.id) ? 'target' : undefined }) }); if (!add.length) return toast('No new connections to suggest'); change(() => ({ links: [...old, ...add] })); toast(`Suggested ${add.length} connection${add.length > 1 ? 's' : ''}. Check that each one makes sense`, () => change(() => ({ links: old }))) },
    notes: per ? [] : notes, note: per ? NOTHING : note, edit: (p, bump) => setNotes(l => l.map(x => (x.id === note.id ? { ...x, ...p, rev: x.rev + (bump ? 1 : 0) } : x))), openNote: id => { setNoteId(id); setMode('canvas') },
    newNote: () => { const b = blank(); setNotes(l => [...l, b]); setNoteId(b.id); setMode('canvas') },
    deleteNote: () => { const old = notes, id = note.id, rest = notes.filter(x => x.id !== id), next = rest.length ? rest : [blank()]; setNotes(next); setNoteId(next[next.length - 1].id); setMode('canvas'); toast('Note deleted', () => { setNotes(old); setNoteId(id) }) },
    mode, setMode, shown, showClauses, format, setFormat, tone, setTone, rail: at.view === 'team' ? teamRail : rail, setRail: at.view === 'team' ? setTeamRail : setRail, jump, setJump, cmp, setCmp,
    compare: g => { if (!cmp || cmp === g) { setCmp(cmp === g ? '' : g); if (cmp !== g) toast(`Comparing ${regionOf(g).name}. Choose a second state`); return } v.go('compare', { duo: [cmp, g] }); setCmp('') },
    drawer, chat: per ? chatP : chatN, setChat: per ? setChatP : setChatN, open: (d, o) => { if (per && d === 'intake') { if (o?.scenario) setScenario(o.scenario); return v.go('help') } if (!drawer && d !== 'ask') back.current = document.activeElement as HTMLElement; if (o?.scenario) setScenario(o.scenario); else if (d === 'intake') { const s = SCENARIOS.find(x => x.crime === at.crime); if (s) setScenario(s.id) } if (o?.ask) setSeed(o.ask); if (o?.attach != null) setAttach(o.attach); if (d === 'ask') { setDrawer(null); v.go('ask') } else setDrawer(d) }, close, scenario, setScenario, seed, clearSeed: () => setSeed(''), attach, setAttach,
    toasts, toast, dismiss: id => setToasts(t => t.filter(x => x.id !== id)),
    copy: (t, what, quiet) => { const ok = () => { if (!quiet) toast(`Copied: ${what}`) }, old = () => { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); ok() }; navigator.clipboard ? navigator.clipboard.writeText(t).then(ok, old) : old() },
    me, ws, per, layer, setLayer, watch, setWatch: n => setWatched(l => (l.includes(n) ? l.filter(x => x !== n) : [...l, n])), busy, setBusy, ai, framed: !!cap?.use,
    saveFile: (name, data, type) => {
      if (saver) { saver.save({ filename: name, data }).then(() => toast(`Saved: ${name}`), (e: { code?: string }) => toast(e?.code === 'declined' ? 'Download cancelled' : 'This view cannot save files. Use Copy instead')); return }
      if (cap?.use) { toast('This view cannot save files. Use Copy instead'); return }
      const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast(`Downloaded: ${name}`)
    },
  }
  return <C.Provider value={v}>{children}</C.Provider>
}
export type { Src }
