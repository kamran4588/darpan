import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp } from './store'
import type { SecId, Tone } from './report'
import type { Split } from './split'
import { SAMPLE } from './sample'
import { keyIn, useAuth } from './auth'

/* What the team shares. On the Claude page it lives in the artifact's own database, so everyone with access sees it at once.
   In the offline file the same records stay in this browser. */
export interface FileRef { id: string; name: string; type: string; size: number }
export interface Card { id: string; title: string; format: string }
export interface Msg { id: string; ch: string; by: string; at: number; text: string; card?: Card; files?: FileRef[]; sample?: boolean }
export type Trouble = 'police' | 'hospital' | 'pressure'
export interface Log { id: string; st: string; place: string; kind: Trouble; at: number; note: string; by: string; xy?: number[]; sample?: boolean }
export type Status = 'active' | 'short' | 'silent'
export type Help = 'osc' | 'court' | 'ahtu' | 'shelter'
export interface Centre { id: string; st: string; place: string; kind: Help; status: Status; at: number; by: string; xy?: number[]; sample?: boolean }
export interface Channel { id: string; name: string; about: string }
export interface Shared { title: string; format: string; tone: Tone; at: string; secs: Record<SecId, string>; sources: string[]; split?: Split }

export const CHANNELS: Channel[] = [
  { id: 'weekly-sync', name: 'weekly-sync', about: 'What each team did this week, and what comes next' },
  { id: 'bihar-dowry-aid', name: 'bihar-dowry-aid', about: 'Dowry and cruelty cases in Bihar' },
  { id: 'manipur-field-audit', name: 'manipur-field-audit', about: 'Why FIRs fell in Manipur' },
  { id: 'pil-marital-rape', name: 'pil-marital-rape', about: 'Work for the Supreme Court hearing on 12 January 2027' },
  { id: 'field-escalations', name: 'field-escalations', about: 'Problems on the ground that need a senior person today' },
]
type Rec = Record<string, unknown>
type Col = 'chat' | 'logs' | 'centres' | 'channels' | 'reports'
const LIVE: Col[] = ['chat', 'logs', 'centres', 'channels']
interface Store { watch: (c: Col, cb: (d: Record<string, Rec>, sure: boolean) => void, fail: () => void) => () => void; put: (c: Col, id: string, d: Rec) => Promise<void>; del: (c: Col, id: string) => Promise<void>; get: (c: Col, id: string) => Promise<Rec | null>; blob: { save: (f: File, type: string) => Promise<string>; url: (id: string) => Promise<string>; del: (id: string) => Promise<unknown> } | null }
type Snap = { id: string; exists: boolean; data: () => Rec | undefined; metadata?: { fromCache?: boolean } }
type Db = { doc: (p: string) => { set: (d: Rec) => Promise<void>; delete: () => Promise<void>; get: () => Promise<Snap> }; collection: (p: string) => { limit: (n: number) => { onSnapshot: (ok: (s: { docs: Snap[]; metadata?: { fromCache?: boolean } }) => void, no: (e: unknown) => void) => () => void } } }
type User = { id: () => Promise<string | null>; can: (n: string) => Promise<boolean | null>; profiles: (ids: string[]) => Promise<Record<string, { name: string }>> }
type Assets = { upload: (b: Blob, o: { type: string }) => Promise<{ id: string }>; delete: (id: string) => Promise<void> }
const cap = () => (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude

/* Each NGO account on a computer keeps its own offline team space. */
const KEY = 'wji2.team.', at = (box: string, k: string) => keyIn(box, KEY + k)
const load = (box: string, c: Col): Record<string, Rec> => { try { return JSON.parse(localStorage.getItem(at(box, c)) || '{}') } catch { return {} } }
const idb = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('wji2', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const file = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await idb(); return new Promise<T>((ok, no) => { const r = f(d.transaction('files', mode).objectStore('files')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }) }
function local(box: string): Store {
  const subs: Partial<Record<Col, ((d: Record<string, Rec>, sure: boolean) => void)[]>> = {}, tell = (c: Col) => subs[c]?.forEach(f => f(load(box, c), true)), write = (c: Col, d: Record<string, Rec>) => { localStorage.setItem(at(box, c), JSON.stringify(d)); tell(c) }
  addEventListener('storage', e => { const c = LIVE.find(x => e.key === at(box, x)); if (c) tell(c) })
  return {
    watch: (c, cb) => { (subs[c] ||= []).push(cb); cb(load(box, c), true); return () => { subs[c] = subs[c]!.filter(x => x !== cb) } },
    put: async (c, id, d) => write(c, { ...load(box, c), [id]: d }), del: async (c, id) => { const { [id]: _, ...rest } = load(box, c); write(c, rest) }, get: async (c, id) => load(box, c)[id] || null,
    blob: { save: async f => { const id = fresh(); await file('readwrite', s => s.put(f, id)); return id }, url: async id => { const b = await file<Blob>('readonly', s => s.get(id)); return b ? URL.createObjectURL(b) : '' }, del: id => file('readwrite', s => s.delete(id)) },
  }
}
const remote = (db: Db, assets: Assets | null): Store => ({
  watch: (c, cb, fail) => db.collection(c).limit(1000).onSnapshot(s => cb(Object.fromEntries(s.docs.map(d => [d.id, d.data() || {}])), !s.metadata?.fromCache), fail),
  put: (c, id, d) => db.doc(`${c}/${id}`).set(d), del: (c, id) => db.doc(`${c}/${id}`).delete(), get: async (c, id) => { const s = await db.doc(`${c}/${id}`).get(); return s.exists ? s.data()! : null },
  blob: assets && { save: async (f, type) => (await assets.upload(f, { type })).id, url: async id => `/_blob/${id}`, del: id => assets.delete(id) },
})
export const fresh = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const week = (t: number) => Math.floor((t / 864e5 + 3) / 7)
const str = (v: unknown, n = 4000) => (typeof v === 'string' ? v.slice(0, n) : '')
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0)
const pair = (v: unknown) => (Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number' && isFinite(x)) ? (v as number[]) : undefined)
const one = <T extends string>(v: unknown, l: readonly T[]): T => (l.includes(v as T) ? (v as T) : l[0])
/* Files that both the shared page and the offline copy can keep. */
const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', csv: 'text/csv', md: 'text/markdown', json: 'application/json', txt: 'text/plain' }
export const FILES = Object.keys(TYPES).map(x => '.' + x).join(',')
/* Phone, Aadhaar and email patterns. Survivors must never be traceable from a shared note. */
export const traceable = (t: string) => /(?:\d[\s-]?){10,}/.test(t) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t)

interface Team {
  shared: boolean; state: 'loading' | 'ready' | 'late' | 'lost' | 'closed'; canWrite: boolean; canFile: boolean; me: string; name: (id: string) => string; people: string[]
  channels: Channel[]; msgs: Msg[]; logs: Log[]; centres: Centre[]; ch: string; open: (ch: string) => void; unread: (ch: string) => number; waiting: number
  post: (ch: string, text: string, o?: { card?: Card; files?: FileRef[] }) => Promise<boolean>; unsend: (m: Msg) => Promise<boolean>; share: (ch: string, r: Shared) => Promise<boolean>; report: (id: string) => Promise<Shared | null>
  addLog: (l: Omit<Log, 'id' | 'by' | 'at'>) => Promise<boolean>; addCentre: (c: Omit<Centre, 'id' | 'by' | 'at'>) => Promise<boolean>; remove: (c: 'logs' | 'centres', id: string) => Promise<boolean>; addChannel: (name: string) => Promise<boolean>
  attach: (f: File) => Promise<FileRef | null>; fileUrl: (id: string) => Promise<string>; sample: boolean; setSample: (b: boolean) => void
}
const C = createContext<Team>(null!)
export const useTeam = () => useContext(C)
const dm = (a: string, b: string) => `dm~${[a, b].sort().join('~')}`
export const dmWith = (ch: string, me: string) => (ch.startsWith('dm~') ? ch.slice(3).split('~').find(x => x !== me) || me : '')
export const dmOf = dm

/* What Personal view gets: an empty space that never opens the store. */
const no = async () => false, NONE: Team = { shared: false, state: 'closed', canWrite: false, canFile: false, me: '', name: () => '', people: [], channels: [], msgs: [], logs: [], centres: [], ch: '', open: () => undefined, unread: () => 0, waiting: 0, post: no, unsend: no, share: no, report: async () => null, addLog: no, addCentre: no, remove: no, addChannel: no, attach: async () => null, fileUrl: async () => '', sample: false, setSample: () => undefined }

export function TeamProvider({ children }: { children: ReactNode }) {
  const { ws, box } = useAuth(), on = ws === 'ngo', a = useApp(), [store, setStore] = useState<Store | null>(null), [shared, setShared] = useState(false), [me, setMe] = useState('me'), [state, setState] = useState<Team['state']>('loading'), [canWrite, setCan] = useState(true), [raw, setRaw] = useState<Partial<Record<Col, Record<string, Rec>>>>({}), [names, setNames] = useState<Record<string, string>>({}), user = useRef<User | null>(null), chain = useRef<Promise<unknown>>(Promise.resolve()), latest = useRef(raw), dev = useRef(''), may = useRef(true); latest.current = raw; may.current = canWrite
  const get = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(at(box, k)) || 'null') ?? d } catch { return d } }, keep = (k: string, v: unknown) => { try { localStorage.setItem(at(box, k), JSON.stringify(v)) } catch { return } }
  if (!dev.current) { dev.current = get('dev', '') || fresh().slice(-5) + '-'; keep('dev', dev.current) }
  const [ch, setCh] = useState<string>(() => get('at', 'weekly-sync')), [seen, setSeen] = useState<Record<string, number>>(() => get('seen', {})), [sample, setSample] = useState<boolean>(() => get('sample', false))
  /* The page may run with or without Claude around it. Fall back to this browser when there is no shared space. */
  useEffect(() => { if (!on) { setStore(null); setRaw({}); setNames({}); setState('loading'); return } let live = true; (async () => {
    const use = cap()?.use, ask = async <T,>(n: string) => { try { return use ? ((await Promise.race([use(n), new Promise(r => setTimeout(() => r(null), 65000))])) as T | null) : null } catch { return null } }
    if (!use) { if (live) { setStore(local(box)); setState('ready') } return }
    const [db, u, files] = await Promise.all([ask<Db>('db'), ask<User>('user'), ask<Assets>('assets')]); if (!live) return
    if (!db) { setStore(local(box)); setState('ready'); return }
    user.current = u; const id = (await u?.id()) || get('guest', '') || `guest-${fresh()}`; keep('guest', id); const may = await u?.can('data.write'); if (!live) return
    /* The page's own rules hide team records from people who were not invited, so there is nothing to wait for. */
    if (may === false) { setMe(id); setCan(false); setShared(true); setState('closed'); return }
    setMe(id); setCan(true); setShared(true); setStore(remote(db, files))
  })(); return () => { live = false } }, [on])
  useEffect(() => { if (!store) return; const late = setTimeout(() => setState(s => (s === 'loading' ? 'late' : s)), 10000), off = LIVE.map(c => store.watch(c, (d, sure) => { if (sure && c === 'chat') { clearTimeout(late); setState(s => (s === 'lost' ? s : 'ready')) } setRaw(r => ({ ...r, [c]: d })) }, () => { clearTimeout(late); setState(may.current ? 'lost' : 'closed') })); return () => { clearTimeout(late); off.forEach(f => f()) } }, [store])
  useEffect(() => keep('at', ch), [ch]); useEffect(() => keep('seen', seen), [seen]); useEffect(() => keep('sample', sample), [sample])

  /* Every record came from someone else's page, so each field is checked before it is shown. */
  const own = useMemo(() => {
    const msgs = Object.values(raw.chat || {}).flatMap(d => (Array.isArray(d.msgs) ? (d.msgs as Rec[]) : []).map((m): Msg => { const k = m.card as Rec | undefined; return { id: str(m.id, 40), ch: str(d.ch, 200), by: str(d.by, 90), at: num(m.at), text: str(m.text), card: k ? { id: str(k.id, 40), title: str(k.title, 200), format: str(k.format, 80) } : undefined, files: (Array.isArray(m.files) ? (m.files as Rec[]) : []).map(f => ({ id: str(f.id, 64), name: str(f.name, 120), type: str(f.type, 60), size: num(f.size) })).filter(f => /^[\w-]+$/.test(f.id)) } })).filter(m => m.id && m.at)
    const logs = Object.entries(raw.logs || {}).map(([id, d]): Log => ({ id, st: str(d.st, 2), place: str(d.place, 60), kind: one(d.kind, ['police', 'hospital', 'pressure'] as const), at: num(d.at), note: str(d.note, 400), by: str(d.by, 90), xy: pair(d.xy) }))
    const centres = Object.entries(raw.centres || {}).map(([id, d]): Centre => ({ id, st: str(d.st, 2), place: str(d.place, 60), kind: one(d.kind, ['osc', 'court', 'ahtu', 'shelter'] as const), status: one(d.status, ['active', 'short', 'silent'] as const), at: num(d.at), by: str(d.by, 90), xy: pair(d.xy) }))
    const channels = [...CHANNELS, ...Object.entries(raw.channels || {}).filter(([id]) => !CHANNELS.some(c => c.id === id)).map(([id, d]) => ({ id, name: str(d.name, 30) || id, about: str(d.about, 120) }))]
    return { msgs, logs, centres, channels }
  }, [raw])
  const ids = useMemo(() => [...new Set([me, ...own.msgs.map(m => m.by), ...own.logs.map(l => l.by), ...own.centres.map(c => c.by)])].filter(Boolean), [own, me])
  useEffect(() => { if (!user.current) return; let live = true; user.current.profiles(ids).then(p => { if (live) setNames(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.name]))) }, () => undefined); return () => { live = false } }, [ids.join()])

  const msgs = useMemo(() => [...own.msgs, ...(sample ? SAMPLE.msgs : [])].sort((x, y) => x.at - y.at), [own, sample]), logs = useMemo(() => [...own.logs, ...(sample ? SAMPLE.logs : [])].sort((x, y) => y.at - x.at), [own, sample]), centres = useMemo(() => [...own.centres, ...(sample ? SAMPLE.centres : [])].sort((x, y) => y.at - x.at), [own, sample])
  const mine = (m: Msg) => !m.ch.startsWith('dm~') || m.ch.slice(3).split('~').includes(me) || !!m.sample, unread = (c: string) => msgs.filter(m => m.ch === c && m.by !== me && !m.sample && m.at > (seen[c] || 0)).length
  const waiting = [...new Set(msgs.filter(mine).map(m => m.ch))].reduce((n, c) => n + unread(c), 0)
  const last = msgs.filter(m => m.ch === ch).at(-1)?.at || 0
  useEffect(() => { if (a.view === 'team' && last > (seen[ch] || 0)) setSeen(s => ({ ...s, [ch]: last })) }, [a.view, ch, last])

  /* One write at a time. A failed one says why and keeps the text on screen. */
  const safe = (f: () => Promise<void>, what: string) => { const run = chain.current.then(f).then(() => true, e => { const c = (e as { code?: string })?.code; if (c === 'invalid_argument') setCan(false); a.toast(c === 'quota_exceeded' ? 'The shared space is full. Delete old messages or files first' : c === 'invalid_argument' ? 'You can read this space but not change it. Ask its owner to make you an Editor' : `${what} was not saved. Try again`); return false }); chain.current = run; return run }
  /* A person's messages in one channel share a record for the week, so the space does not fill up. */
  const bucket = async (c: string, by: string, at: number, size: number) => { for (let n = 0; ; n++) { const id = `${week(at)}.${c}.${by}.${dev.current}${n}`, d = await store!.get('chat', id); if (!d || JSON.stringify(d).length + size < 180000) return { id, msgs: (Array.isArray(d?.msgs) ? d!.msgs : []) as Rec[] } } }
  const v: Team = {
    shared, state, canWrite, canFile: !!store?.blob && canWrite, me, people: ids.filter(x => x !== me), channels: own.channels, msgs: msgs.filter(mine), logs, centres, ch, open: c => setCh(c), unread, waiting, sample, setSample,
    name: id => SAMPLE.names[id] || (id === me ? (shared ? names[id] : '') || a.me.name || 'You' : names[id] || 'Someone'),
    post: (c, text, o) => safe(async () => { const at = Date.now(), m = JSON.parse(JSON.stringify({ id: fresh(), at, text: text.trim(), ...o })) as Rec, b = await bucket(c, me, at, JSON.stringify(m).length), d = { ch: c, by: me, week: week(at), msgs: [...b.msgs, m] }; await store!.put('chat', b.id, d) }, 'Your message'),
    unsend: m => safe(async () => { const hit = Object.entries(latest.current.chat || {}).find(([, d]) => d.by === me && Array.isArray(d.msgs) && (d.msgs as Rec[]).some(x => x.id === m.id)); if (!hit) return; const now = (await store!.get('chat', hit[0])) || hit[1], rest = (now.msgs as Rec[]).filter(x => x.id !== m.id); if (rest.length) await store!.put('chat', hit[0], { ...now, msgs: rest }); else await store!.del('chat', hit[0]); for (const f of m.files || []) await store!.blob?.del(f.id).catch(() => a.toast(`${f.name} is no longer in the chat, but its file could not be deleted`)) }, 'The change'),
    share: async (c, r) => { const id = fresh(); if (!(await safe(() => store!.put('reports', id, JSON.parse(JSON.stringify({ ...r, by: me }))), 'The report'))) return false; return v.post(c, '', { card: { id, title: r.title, format: r.format } }) },
    report: async id => { if (SAMPLE.reports[id]) return SAMPLE.reports[id]; const d = await store?.get('reports', id).catch(() => null); if (!d) return null; const s = (d.secs || {}) as Rec, sp = d.split as Split | undefined; return { title: str(d.title, 200), format: str(d.format, 80), tone: d.tone as Tone, at: str(d.at, 40), secs: Object.fromEntries((['context', 'chains', 'people', 'law', 'plan'] as SecId[]).map(k => [k, str(s[k], 40000)])) as Record<SecId, string>, sources: Array.isArray(d.sources) ? d.sources.map(x => str(x, 300)) : [], split: sp && Array.isArray(sp.rows) ? { total: num(sp.total), rows: sp.rows.map(r => ({ code: str(r.code, 2), share: num(r.share) })) } : undefined } },
    addLog: l => safe(() => store!.put('logs', fresh(), JSON.parse(JSON.stringify({ ...l, at: Date.now(), by: me }))), 'The log'), addCentre: c => safe(() => store!.put('centres', fresh(), JSON.parse(JSON.stringify({ ...c, at: Date.now(), by: me }))), 'The centre'),
    remove: (c, id) => safe(() => store!.del(c, id), 'The change'), addChannel: async n => { const id = n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30); if (!id || own.channels.some(c => c.id === id)) return false; const ok = await safe(() => store!.put('channels', id, { name: id, about: '', by: me }), 'The channel'); if (ok) setCh(id); return ok },
    attach: async f => { const type = TYPES[f.name.split('.').pop()!.toLowerCase()]; if (!type) { a.toast('That kind of file cannot be shared here. Use a photo, video, PDF, CSV or text file'); return null } if (f.size > (shared ? 32 : 10) * 1048576) { a.toast(`That file is over ${shared ? 32 : 10} MB`); return null } try { return { id: await store!.blob!.save(f, type), name: f.name.slice(0, 120), type, size: f.size } } catch (e) { a.toast((e as { code?: string }).code === 'unsupported_type' ? (e as { message: string }).message : (e as { code?: string }).code === 'quota_or_state' ? 'The shared space for files is full' : 'The file was not saved. Try again'); return null } },
    fileUrl: async id => (await store?.blob?.url(id).catch(() => '')) || (shared ? `/_blob/${id}` : ''),
  }
  return <C.Provider value={on ? v : NONE}>{children}</C.Provider>
}
