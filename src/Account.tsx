import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, Check, ChevronsUpDown, Eye, EyeOff, LogOut, Settings2, UserRound } from 'lucide-react'
import Drop from './Drop'
import { useApp } from './store'
import { REG, gstOk, mailOk, regText, tidy, useAuth, type OrgForm, type RegType } from './auth'
import { PLACES } from './Place'
import { APP, Modal, S14, Seg } from './ui'

export const initials = (s: string) => s.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
interface FieldProps { l: string; v: string; set: (s: string) => void; type?: string; hint?: string; err?: string; auto?: string; max?: number; place?: string; children?: ReactNode }
const Field = ({ l, v, set, type = 'text', hint, err, auto, max = 80, place, children }: FieldProps) => <label className={err ? 'bad' : ''}><span>{l}</span><div className="inw"><input type={type} value={v} maxLength={max} placeholder={place} autoComplete={auto} aria-invalid={!!err} onChange={e => set(e.target.value)} />{children}</div>{(err || hint) && <small role={err ? 'alert' : undefined}>{err || hint}</small>}</label>
function Pass({ v, set, err, fresh }: { v: string; set: (s: string) => void; err?: string; fresh?: boolean }) { const [see, setSee] = useState(false); return <Field l="Password" v={v} set={set} type={see ? 'text' : 'password'} err={err} hint={fresh ? 'At least 8 characters. Use one you don’t use anywhere else' : undefined} auto={fresh ? 'new-password' : 'current-password'} max={128}><button type="button" className="icon" aria-label={see ? 'Hide password' : 'Show password'} onClick={e => { e.preventDefault(); setSee(!see) }}>{see ? <EyeOff {...S14} /> : <Eye {...S14} />}</button></Field> }
const LOCAL = 'Kept in this browser only. It keeps people who share a computer apart, but it is not encrypted.'

type Err = Record<string, string>
/* Sign in, create an account, or change its details. A new NGO account asks about the organisation, then for a password. It never asks for a person's name or role. */
export function AccountSheet() {
  const h = useAuth(), a = useApp(), s = h.sheet!, u = h.user, up = s.kind === 'ngo' && u?.type === 'personal' && !u.demo, edit = s.tab === 'edit' && !!u, org0 = u?.type === 'ngo' && edit ? u : null
  const old = (() => { try { return JSON.parse(localStorage.getItem('wji2.me') || 'null') as { ngo?: string } | null } catch { return null } })()
  const [tab, setTab] = useState<'in' | 'new'>(s.tab === 'in' ? 'in' : 'new'), [kind, setKind] = useState<'personal' | 'ngo'>(s.kind || 'personal'), [step, setStep] = useState<'kind' | 'me' | 'org' | 'pass'>(s.kind === 'ngo' ? 'org' : s.kind ? 'me' : 'kind'), [busy, setBusy] = useState(false), [err, setErr] = useState<Err>({}), [sure, setSure] = useState(false)
  const [name, setName] = useState(edit && !org0 ? u!.name : ''), [email, setEmail] = useState(edit || up ? u!.email : ''), [pass, setPass] = useState(''), [home, setHome] = useState(edit && u?.type === 'personal' ? u.home || '' : ''), [org, setOrg] = useState<OrgForm>({ orgName: org0?.orgName || old?.ngo || '', regType: org0?.regType || 'darpan', regId: org0?.regId || '', gstin: org0?.gstin || '' }), g = (p: Partial<OrgForm>) => setOrg({ ...org, ...p })
  useEffect(() => setErr({}), [tab, step])
  const mail = (): Err => (mailOk(email) ? {} : { email: 'Type an email, such as name@example.org' }), key = (): Err => (pass.length >= 8 ? {} : { pass: 'Use at least 8 characters' }), who = (): Err => ({ ...(name.trim() ? {} : { name: 'Type your name' }), ...mail(), ...key() })
  const what = (): Err => { const id = tidy(org.regId), gst = tidy(org.gstin || '').replace(/ /g, ''); return { ...(org.orgName.trim() ? {} : { orgName: 'Type the organisation’s name' }), ...(REG[org.regType].ok(id) ? {} : { regId: `This does not look like a ${REG[org.regType].short} number. Example: ${REG[org.regType].hint}` }), ...(!gst || gstOk(gst) ? {} : { gstin: 'This is not a valid GSTIN. Leave it blank if you are exempt' }) } }
  const clean = (): OrgForm => ({ ...org, orgName: org.orgName.trim(), regId: tidy(org.regId), gstin: tidy(org.gstin || '').replace(/ /g, '') || undefined })
  const stop = (e: Err) => { setErr(e); return Object.keys(e).length > 0 }, run = async (f: () => Promise<string> | string) => { setBusy(true); const m = await f(); if (m) { setErr({ all: m }); setBusy(false) } }
  const go = (e?: FormEvent) => {
    e?.preventDefault(); if (busy) return
    if (edit) { if (stop(org0 ? what() : name.trim() ? {} : { name: 'Type your name' })) return; const o = clean(); return h.edit(org0 ? { ...o, name: o.orgName } : { name: name.trim(), home: home || undefined }) }
    if (tab === 'in') { if (stop({ ...(mailOk(email) ? {} : { email: 'Type the email you signed up with' }), ...(pass ? {} : { pass: 'Type your password' }) })) return; return void run(() => h.signIn(email, pass)) }
    if (step === 'kind') return setStep(kind === 'ngo' ? 'org' : 'me')
    if (step === 'me') { if (stop(who())) return; if (home && a.geo === 'IN') a.setGeo(home); return void run(() => h.create({ name, email, home }, pass)) }
    if (step === 'org') { if (stop({ ...what(), ...(up ? {} : mail()) })) return; return up ? void run(() => h.upgrade(clean())) : setStep('pass') }
    if (!stop(key())) void run(() => h.create({ name: '', email }, pass, clean()))
  }
  const title = edit ? (org0 ? 'Organisation details' : 'Your details') : tab === 'in' ? 'Sign in' : step === 'org' ? 'Your organisation' : step === 'pass' ? 'Choose a password' : step === 'me' ? 'Personal account' : 'Create an account', next = edit ? 'Save' : tab === 'in' ? 'Sign in' : step === 'kind' || (step === 'org' && !up) ? 'Continue' : step === 'me' ? 'Create personal account' : 'Open the NGO workspace', back = !edit && tab === 'new' && step !== 'kind' && !(up && step === 'org')
  const mailField = <Field l={step === 'org' ? 'Work email' : 'Email'} v={email} set={setEmail} type="email" err={err.email} auto="email" />
  const orgFields = <><Field l="Organisation name" v={org.orgName} set={orgName => g({ orgName })} err={err.orgName} auto="organization" />
    <div className="fld"><span>Registration</span><Drop block label="Registration type" value={org.regType} onChange={v => g({ regType: v as RegType })} options={(Object.keys(REG) as RegType[]).map(v => ({ v, l: REG[v].l }))} /></div>
    <Field l="Registration number" v={org.regId} set={regId => g({ regId })} err={err.regId} place={REG[org.regType].hint} hint={`${APP} checks the format only. It is separate from the government’s NGO Darpan portal`} max={40} />
    <Field l="GSTIN, optional" v={org.gstin || ''} set={gstin => g({ gstin })} err={err.gstin} hint="Leave blank if you are tax-exempt" max={20} />
    {!up && !org0 && mailField}</>
  return <Modal title={title} mark={!edit} onClose={h.shutSheet} foot={<>{back && <button className="icon round" aria-label="Back" title="Back" onClick={() => setStep(step === 'pass' ? 'org' : 'kind')}><ArrowLeft size={16} strokeWidth={1.5} /></button>}{edit && <button className={'bt' + (sure ? ' del1' : '')} onClick={() => (sure ? h.remove() : setSure(true))}>{sure ? 'Delete it and its notes' : 'Remove account'}</button>}{!edit && tab === 'new' && kind === 'ngo' && step !== 'kind' && <button className="demo1" onClick={() => h.demo('demo-ngo')}>Demo: NGO account</button>}<span className="gap" /><button className="bt pri" disabled={busy || (tab === 'new' && !edit && !h.can)} onClick={() => go()}>{busy ? 'One moment' : next}{(step === 'kind' || (step === 'org' && !up)) && tab === 'new' && !edit && <ArrowRight {...S14} />}</button></>}>
    <form className="orgf acctf" onSubmit={go} noValidate>
      {!edit && !up && (tab === 'in' || step === 'kind') && <Seg label="Sign in or create an account" value={tab} set={setTab} items={[['in', 'Sign in'], ['new', 'Create account']]} />}
      {edit ? (org0 ? orgFields : <><Field l="Your name" v={name} set={setName} err={err.name} auto="name" max={40} /><HomePick v={home} set={setHome} /></>)
        : tab === 'in' ? <><Field l="Email" v={email} set={setEmail} type="email" err={err.email} auto="email" /><Pass v={pass} set={setPass} err={err.pass} /><div className="demos"><span>Or look around without an account</span><button type="button" onClick={() => h.demo('demo-ngo')}><Building2 {...S14} />Demo: NGO account</button><button type="button" onClick={() => h.demo('demo-citizen')}><UserRound {...S14} />Demo: Personal view</button></div></>
          : step === 'kind' ? <div className="kinds" role="radiogroup" aria-label="Kind of account">{([['personal', UserRound, 'Personal', 'Explore the figures, know your rights and find help. Save what matters to you. No registration needed.'], ['ngo', Building2, 'NGO organisation', 'Field maps and logs, case intake, a report and budget builder, and team chat.']] as const).map(([k, Ic, t, d]) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}><i className={`ico ${k === 'ngo' ? 'violet' : 'blue'}`}><Ic {...S14} /></i><span><b>{t}</b>{d}</span><em>{kind === k && <Check size={12} strokeWidth={2.5} />}</em></button>)}</div>
            : step === 'org' ? orgFields
              : step === 'pass' ? <Pass v={pass} set={setPass} err={err.pass} fresh />
                : <><Field l="Your name" v={name} set={setName} err={err.name} auto="name" max={40} />{mailField}<Pass v={pass} set={setPass} err={err.pass} fresh /><HomePick v={home} set={setHome} /></>}
      {err.all && <p className="warn" role="alert">{err.all}</p>}{!h.can && tab === 'new' && !edit && <p className="warn">This browser cannot protect a password, so accounts are off here. The demos still work.</p>}
      {(tab === 'in' || edit || step === 'me' || step === 'pass') && <p className="fine">{LOCAL}</p>}<button type="submit" hidden /></form></Modal>
}
const HomePick = ({ v, set }: { v: string; set: (s: string) => void }) => <div className="fld"><span>Home state, optional</span><Drop block label="Home state" holder="Choose a state" value={v} onChange={set} options={[{ v: '', l: 'No home state' }, ...PLACES]} /></div>

/* The switcher at the foot of the side panel. It names the workspace, never a person: the NGO's name in the NGO workspace, and "Personal view" for everyone else. */
export function AccountMenu() {
  const h = useAuth(), u = h.user, ngo = u?.type === 'ngo' ? u : null, btn = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), [at, setAt] = useState<{ x: number; y: number } | null>(null), shut = () => { setAt(null); btn.current?.focus() }, act = (f: () => void) => () => { setAt(null); f() }
  const open = () => { const r = btn.current!.getBoundingClientRect(); setAt(at ? null : { x: Math.max(12, Math.min(r.left, innerWidth - 300)), y: innerHeight - r.top + 8 }) }
  useEffect(() => { if (!at) return; box.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); shut() } }, d = (e: PointerEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !btn.current?.contains(t)) setAt(null) }, s = () => setAt(null); addEventListener('keydown', k, true); addEventListener('pointerdown', d, true); addEventListener('resize', s); return () => { removeEventListener('keydown', k, true); removeEventListener('pointerdown', d, true); removeEventListener('resize', s) } }, [!!at])
  const org = h.ws === 'ngo' && ngo ? ngo.orgName : '', title = org || 'Personal view'
  return <><button ref={btn} className="acct" aria-haspopup="dialog" aria-expanded={!!at} aria-label={`${title}. Account and workspace`} onClick={open}><i>{org ? initials(org) : <UserRound size={18} strokeWidth={1.5} />}</i><span><b>{title}</b><small className={`mode1 ${h.ws === 'ngo' ? 'violet' : 'grey'}`}>{org ? 'NGO workspace' : 'Public access'}</small></span><ChevronsUpDown size={16} strokeWidth={1.5} /></button>
    {at && createPortal(<div ref={box} className="acctpop" role="dialog" aria-label="Account and workspace" tabIndex={-1} style={{ left: at.x, bottom: at.y }}>
      <header><b>{ngo ? ngo.orgName : u?.name || 'Guest'}</b>{!ngo && <span>{u ? u.email : 'You can browse without an account'}</span>}{u && <em className={`pill ${ngo ? 'violet' : 'grey'}`}>{ngo ? <><BadgeCheck size={12} strokeWidth={2} />{regText(ngo)}</> : u.demo ? 'Demo account' : 'Personal account'}</em>}</header>
      {ngo ? <><section><Seg label="Workspace" value={h.ws} set={w => { setAt(null); h.setWs(w) }} items={[['ngo', 'NGO workspace'], ['personal', 'Personal view']]} /><p className="fine">Personal view shows what citizens see.</p></section></>
        : <section><p className="on1"><Check {...S14} />Personal view</p><button className="row1" onClick={act(() => h.setWs('ngo'))}><Building2 {...S14} />Switch to the NGO workspace<ArrowRight {...S14} /></button></section>}
      <footer>{u ? <>{!u.demo && <button className="row1" onClick={act(() => h.openSheet({ tab: 'edit' }))}><Settings2 {...S14} />Edit details</button>}<button className="row1" onClick={act(h.signOut)}><LogOut {...S14} />Sign out</button></> : <div className="two1"><button className="bt" onClick={act(() => h.openSheet({ tab: 'new' }))}>Create account</button><button className="bt pri" onClick={act(() => h.openSheet({ tab: 'in' }))}>Sign in</button></div>}</footer></div>, document.body)}</>
}
/* A quiet card above the switcher in Personal view. */
export function WorkspaceCard({ slim }: { slim?: boolean }) {
  const h = useAuth(); if (h.ws === 'ngo') return null
  if (slim) return <button className="solo" aria-label={h.user?.type === 'ngo' ? 'Back to the NGO workspace' : 'Upgrade to NGO workspace'} onClick={() => h.setWs('ngo')}><Building2 size={18} strokeWidth={1.5} /></button>
  return h.user?.type === 'ngo' ? <div className="upcard"><b>You are seeing the personal view</b><button className="bt" onClick={() => h.setWs('ngo')}>Back to the NGO workspace</button></div> : <div className="upcard"><b>Work with an NGO?</b><p>Field maps, reports and team chat.</p><button className="bt" onClick={() => h.setWs('ngo')}>Upgrade to NGO workspace</button></div>
}
