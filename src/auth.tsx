import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/* Who is using the app, and which of its two faces they see.
   There is no server behind this page, so an account lives in this browser only. The password is never kept: only a salted hash of it is.
   That keeps two people on one computer apart. It does not encrypt anything, and the screens say so. */
export type RegType = 'darpan' | 'csr1' | 'trust' | 'section8'
export type Workspace = 'personal' | 'ngo'
interface Base { id: string; name: string; email: string; demo?: boolean }
export interface Personal extends Base { type: 'personal'; home?: string }
/* verified: the registration number has the right shape. The app cannot look it up in the government register. */
/* An NGO account is the organisation itself, never a person in it. Its name is always the organisation's name. */
export interface Ngo extends Base { type: 'ngo'; orgName: string; regType: RegType; regId: string; gstin?: string; verified: 'format' }
export type AuthUser = Personal | Ngo
export type OrgForm = Pick<Ngo, 'orgName' | 'regType' | 'regId' | 'gstin'>
interface Kept { user: AuthUser; salt: string; hash: string }
/* The sign-in window: which tab, which kind of account, and whether it opened to turn a personal account into an NGO one. */
export interface Sheet { tab: 'in' | 'new' | 'edit'; kind?: 'personal' | 'ngo' }

export const REG: Record<RegType, { l: string; short: string; hint: string; ok: (s: string) => boolean }> = {
  darpan: { l: 'NGO Darpan ID, from NITI Aayog', short: 'NGO Darpan ID', hint: 'UP/2024/0123456', ok: s => { const m = s.match(/^[A-Z]{2}\/(\d{4})\/\d{7}$/); return !!m && +m[1] >= 2009 && +m[1] <= new Date().getFullYear() } },
  csr1: { l: 'CSR-1 registration', short: 'CSR-1', hint: 'CSR00012345', ok: s => /^CSR\d{8}$/.test(s) },
  trust: { l: '12A or 80G, trust or society', short: '12A or 80G', hint: 'AAATA1234AF20214', ok: s => /^[A-Z]{5}\d{4}[A-Z][EF]\d{5,7}$/.test(s) || (/^[A-Z0-9][A-Z0-9/.\-() ]{5,39}$/.test(s) && /\d{3}/.test(s)) },
  section8: { l: 'Section 8 company, CIN', short: 'Section 8', hint: 'U85300DL2019NPL123456', ok: s => /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(s) },
}
export const tidy = (s: string) => s.trim().toUpperCase().replace(/\s+/g, ' ')
/* The last character of a GSTIN is worked out from the other fourteen, so a typing slip shows up at once. */
export function gstOk(s: string) {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s)) return false
  const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', n = [...s.slice(0, 14)].reduce((t, c, i) => { const p = A.indexOf(c) * (i % 2 ? 2 : 1); return t + Math.floor(p / 36) + (p % 36) }, 0)
  return A[(36 - (n % 36)) % 36] === s[14]
}
export const mailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim())
export const regText = (u: Ngo) => `${REG[u.regType].short} · ${u.demo ? 'demo' : 'format checked'}`

const ORG = { orgName: 'Demo NGO', regType: 'darpan' as RegType, regId: 'UP/2024/0123456', verified: 'format' as const }
export const DEMO: Record<string, AuthUser> = {
  'demo-citizen': { id: 'demo-citizen', type: 'personal', name: 'Demo citizen', email: 'citizen@example.org', demo: true },
  'demo-ngo': { id: 'demo-ngo', type: 'ngo', name: 'Demo NGO', email: 'ngo@example.org', demo: true, ...ORG },
}
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem('wji2.' + k) || 'null') ?? d } catch { return d } }
const save = (k: string, v: unknown) => { try { localStorage.setItem('wji2.' + k, JSON.stringify(v)); return true } catch { return false } }
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('')
const digest = async (pass: string, salt: string) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 600000 }, k, 256)) }
const canHash = () => typeof crypto !== 'undefined' && !!crypto.subtle
/* Accounts made before NGOs lost their person's name and role are tidied as they are read. */
const orgOnly = (u: AuthUser & { teamRole?: unknown }): AuthUser => { if (u.type !== 'ngo') return u; const { teamRole: _, ...rest } = u; return { ...rest, name: rest.orgName } }
const kept = () => read<Kept[]>('accounts', []).filter(k => k?.user?.id && k.hash).map(k => ({ ...k, user: orgOnly(k.user) }))
/* There is one demo NGO. Any older demo login opens it. */
const demoOf = (id: string): AuthUser | undefined => DEMO[id] || (id.startsWith('demo-') ? DEMO['demo-ngo'] : undefined)
/* Everything one account saves sits behind its own prefix. Guests and the demos share the plain one, where earlier versions kept their notes. */
export const boxOf = (u: AuthUser | null) => (!u || u.demo ? '' : `${u.type === 'ngo' ? 'n' : 'p'}-${u.id}`)
export const keyIn = (box: string, k: string) => (box ? `${k}.${box}` : k)
const OURS = ['notes', 'noteId', 'watch', 'team.chat', 'team.logs', 'team.centres', 'team.channels', 'team.reports']
/* Work done before accounts existed goes to the first real NGO account made here, so nobody loses a note. */
function adopt(u: Ngo, first: boolean) { const to = boxOf(u); if (first) OURS.forEach(k => { const v = read<unknown>(k, null); if (v != null) save(keyIn(to, k), v) }); const own = read<unknown>(keyIn(`p-${u.id}`, 'saved'), null); if (own != null) save(keyIn(to, 'saved'), own) }

interface Auth {
  user: AuthUser | null; ws: Workspace; box: string; sheet: Sheet | null; openSheet: (s: Sheet) => void; shutSheet: () => void
  signIn: (email: string, pass: string) => Promise<string>; demo: (id: string) => void; create: (u: Pick<Base, 'name' | 'email'> & { home?: string }, pass: string, org?: OrgForm) => Promise<string>
  upgrade: (org: OrgForm) => string; edit: (p: Partial<Omit<Personal, 'type'>> | Partial<Omit<Ngo, 'type'>>) => void; signOut: () => void; remove: () => void; setWs: (w: Workspace) => void
  say: { n: number; t: string } | null; said: () => void; can: boolean
}
const C = createContext<Auth>(null!)
export const useAuth = () => useContext(C)
const open = (): { user: AuthUser | null; ws: Workspace } => { const s = read<{ id: string; ws: Workspace }>('session', { id: '', ws: 'personal' }), user: AuthUser | null = demoOf(s.id || '') || kept().find(k => k.user.id === s.id)?.user || null; return { user, ws: (user?.type === 'ngo' && s.ws === 'ngo' ? 'ngo' : 'personal') as Workspace } }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(open), [sheet, setSheet] = useState<Sheet | null>(null), [say, setSay] = useState<Auth['say']>(null), { user, ws } = now
  /* Signing out in one tab signs out the others. */
  useEffect(() => { const f = (e: StorageEvent) => { if (e.key === 'wji2.session') setNow(open()) }; addEventListener('storage', f); return () => removeEventListener('storage', f) }, [])
  const v = useMemo<Auth>(() => {
    const tell = (t: string) => setSay(s => ({ n: (s?.n || 0) + 1, t })), enter = (u: AuthUser | null, w: Workspace, t: string) => { save('session', { id: u?.id || '', ws: w }); setNow({ user: u, ws: w }); setSheet(null); tell(t) }
    const change = (u: AuthUser) => { save('accounts', kept().map(k => (k.user.id === u.id ? { ...k, user: u } : k))); setNow(n => ({ ...n, user: u })) }, OPENED = 'Switched to the NGO workspace. All its tools are open'
    return {
      user, ws, box: boxOf(user), sheet, openSheet: setSheet, shutSheet: () => setSheet(null), say, said: () => setSay(null), can: canHash(),
      signIn: async (email, pass) => { const k = kept().find(x => x.user.email === email.trim().toLowerCase()); if (!k) return 'There is no account with that email on this device'; if ((await digest(pass, k.salt)) !== k.hash) return 'That password is not right'; enter(k.user, k.user.type === 'ngo' ? 'ngo' : 'personal', `Signed in as ${k.user.name}`); return '' },
      demo: id => { const u = DEMO[id]; enter(u, u.type === 'ngo' ? 'ngo' : 'personal', u.type === 'ngo' ? OPENED : 'Signed in to the personal view demo') },
      create: async (p, pass, org) => {
        const email = p.email.trim().toLowerCase(), old = kept(); if (old.some(k => k.user.email === email)) return 'That email already has an account on this device. Sign in instead'
        const salt = hex(crypto.getRandomValues(new Uint8Array(16))), hash = await digest(pass, salt), base = { id: Date.now().toString(36) + hex(crypto.getRandomValues(new Uint8Array(4))), name: org ? org.orgName : p.name.trim(), email }, u: AuthUser = org ? { ...base, type: 'ngo', verified: 'format', ...org } : { ...base, type: 'personal', home: p.home || undefined }
        if (!save('accounts', [...old, { user: u, salt, hash }])) return 'This browser is not letting the page save, so an account cannot be made here'
        if (u.type === 'ngo') adopt(u, !old.some(k => k.user.type === 'ngo')); enter(u, org ? 'ngo' : 'personal', org ? OPENED : 'Personal account created'); return ''
      },
      upgrade: org => { if (!user || user.demo || user.type === 'ngo') return ''; const old = kept(), u: Ngo = { id: user.id, name: org.orgName, email: user.email, type: 'ngo', verified: 'format', ...org }; if (!save('accounts', old.map(k => (k.user.id === u.id ? { ...k, user: u } : k)))) return 'This browser is not letting the page save'; adopt(u, !old.some(k => k.user.type === 'ngo')); enter(u, 'ngo', OPENED); return '' },
      edit: p => { if (user && !user.demo) { change({ ...(user as object), ...(p as object) } as AuthUser); setSheet(null); tell('Details saved') } },
      signOut: () => enter(null, 'personal', 'Signed out'),
      remove: () => { if (!user || user.demo) return; save('accounts', kept().filter(k => k.user.id !== user.id)); const b = boxOf(user); [...OURS, 'saved', 'team.at', 'team.seen', 'team.sample'].forEach(k => { try { localStorage.removeItem('wji2.' + keyIn(b, k)) } catch { return } }); enter(null, 'personal', 'Account removed from this device') },
      setWs: w => { if (w === 'ngo' && user?.type !== 'ngo') return setSheet({ tab: 'new', kind: 'ngo' }); if (w === ws) return; enter(user, w, w === 'ngo' ? OPENED : 'Switched to the personal view. NGO tools are hidden') },
    }
  }, [now, sheet, say])
  return <C.Provider value={v}>{children}</C.Provider>
}
