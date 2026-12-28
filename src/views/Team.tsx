import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUp, Bold, Building2, FileText, Film, Hash, Image as ImageIcon, Italic, Link as LinkIcon, List, MapPin, Paperclip, Plus, Trash2, Underline, X } from 'lucide-react'
import { useApp, regionOf } from '../store'
import { FILES, dmOf, dmWith, traceable, useTeam, type FileRef, type Msg, type Shared } from '../team'
import { SECS, formatName, lines, sourcesOf } from '../report'
import { KINDS, HELP, STATUS } from './Layers'
import { SplitTable } from './Budget'
import type { Hue } from '../Cards'
import Drop from '../Drop'
import { Modal, S14, Screen, Side } from '../ui'

const HUES: Hue[] = ['blue', 'violet', 'teal', 'green', 'plum', 'pink', 'olive']
const hueOf = (id: string) => HUES[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length]
const letters = (n: string) => n.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase()
export const Face = ({ id, name }: { id: string; name: string }) => <i className={`face ${hueOf(id)}`} aria-hidden="true">{letters(name)}</i>
const clock = (t: number) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const dayOf = (t: number) => { const d = new Date(t), n = new Date(), gap = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5); return gap === 0 ? 'Today' : gap === 1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }) }
const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/* Bold, italic, underline, links and lists. Text is built as elements, never as HTML, because other people wrote it. */
const INLINE = /(\*\*[^*\n]+\*\*|__[^_\n]+__|(?<![\w])_[^_\n]+_(?![\w])|\[[^\]\n]+\]\(https:\/\/[^)\s]+\)|https:\/\/[^\s<]+)/g
const inline = (t: string): ReactNode[] => t.split(INLINE).map((x, i) => { if (i % 2 === 0) return x; if (x.startsWith('**')) return <b key={i}>{x.slice(2, -2)}</b>; if (x.startsWith('__')) return <u key={i}>{x.slice(2, -2)}</u>; if (x.startsWith('_')) return <em key={i}>{x.slice(1, -1)}</em>; const m = x.match(/^\[([^\]]+)\]\((.+)\)$/); return <a key={i} href={m ? m[2] : x} target="_blank" rel="noopener noreferrer">{m ? m[1] : x}</a> })
function Rich({ t }: { t: string }) { const out: ReactNode[] = []; let ul: string[] = []; const flush = () => { if (ul.length) out.push(<ul key={out.length}>{ul.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>); ul = [] }; t.split('\n').forEach(l => { if (/^- /.test(l)) ul.push(l.slice(2)); else { flush(); if (l.trim()) out.push(<p key={out.length}>{inline(l)}</p>) } }); flush(); return <>{out}</> }

function Shown({ f, big }: { f: FileRef; big?: boolean }) {
  const t = useTeam(), [url, setUrl] = useState(''), pic = f.type.startsWith('image/'), film = f.type.startsWith('video/')
  useEffect(() => { let live = true, made = ''; t.fileUrl(f.id).then(u => { made = u; if (live) setUrl(u) }); return () => { live = false; if (made.startsWith('blob:')) URL.revokeObjectURL(made) } }, [f.id])
  if (pic) return <a className={'pic' + (big ? ' lg' : '')} href={url || undefined} target="_blank" rel="noopener noreferrer" title={f.name}>{url && <img src={url} alt={f.name} />}</a>
  if (film && big) return <video className="film" src={url || undefined} controls preload="metadata" aria-label={f.name} />
  return <a className="doc" href={url || undefined} target="_blank" rel="noopener noreferrer" download={url.startsWith('blob:') ? f.name : undefined}><i className={`ico ${film ? 'plum' : 'blue'}`}>{film ? <Film {...S14} /> : <FileText {...S14} />}</i><span><b>{f.name}</b><small>{size(f.size)}</small></span></a>
}
/* A shared report, read only. */
export function ReportView({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useTeam(), [r, setR] = useState<Shared | null | undefined>(undefined)
  useEffect(() => { let live = true; t.report(id).then(x => live && setR(x)); return () => { live = false } }, [id])
  return <Modal title={r?.title || 'Shared report'} onClose={onClose} foot={<button className="bt" onClick={onClose}>Close</button>}><div className="rv">{r === undefined ? <p>Opening…</p> : !r ? <p>This report is no longer in the shared space.</p> : <><p className="meta">{r.format}, prepared {r.at}</p>
    {SECS.map(([k, n]) => <section key={k}><h3>{n}</h3>{lines(r.secs[k]).map((l, i) => <p key={i} className={/^- /.test(l) ? 'dash1' : ''}>{l.replace(/^- /, '')}</p>)}{k === 'plan' && r.split && r.split.rows.length > 0 && <SplitTable s={r.split} />}</section>)}
    <section><h3>Citations</h3><ol>{r.sources.map((s, i) => <li key={i}>{s}</li>)}</ol></section></>}</div></Modal>
}

const MARKS: [string, typeof Bold, string, string][] = [['Bold', Bold, '**', '**'], ['Italic', Italic, '_', '_'], ['Underline', Underline, '__', '__'], ['Link', LinkIcon, '[', '](https://)'], ['List', List, '- ', '']]
function Composer({ ch, title }: { ch: string; title: string }) {
  const a = useApp(), t = useTeam(), box = useRef<HTMLTextAreaElement>(null), up = useRef<HTMLInputElement>(null), [text, setText] = useState(''), [files, setFiles] = useState<FileRef[]>([]), [busy, setBusy] = useState(false), risky = traceable(text), r = a.note.report, ready = t.state === 'ready' && t.canWrite
  useEffect(() => { setText(''); setFiles([]) }, [ch])
  const wrap = (x: string, y: string) => { const e = box.current!, s = e.selectionStart, n = e.selectionEnd, list = x === '- ', from = list ? text.lastIndexOf('\n', s - 1) + 1 : s, mid = text.slice(from, n), next = text.slice(0, from) + (list ? (mid || '').split('\n').map(l => x + l).join('\n') : x + mid + y) + text.slice(n); setText(next); setTimeout(() => { e.focus(); const at = list ? next.length - (text.length - n) : n + x.length; e.setSelectionRange(list ? at : s + x.length, at) }, 0) }
  const send = async () => { if (busy || !ready || (!text.trim() && !files.length)) return; setBusy(true); if (await t.post(ch, text, { files: files.length ? files : undefined })) { setText(''); setFiles([]) } setBusy(false); box.current?.focus() }
  const take = async (l: FileList | null) => { setBusy(true); for (const f of [...(l || [])].slice(0, 6)) { const x = await t.attach(f); if (x) setFiles(q => [...q, x]) } setBusy(false) }
  const card = async () => { if (!r) return; setBusy(true); await t.share(ch, { title: r.title, format: formatName(r.format), tone: r.tone, at: r.at, secs: r.secs, sources: sourcesOf(r), split: a.note.split }); setBusy(false) }
  if (t.state === 'closed') return null
  if (!t.canWrite) return <p className="say2">You can read this space. To write here, ask its owner to add you as an Editor.</p>
  return <form className="composer" onSubmit={e => { e.preventDefault(); void send() }}>
    {files.length > 0 && <div className="atts">{files.map(f => <p key={f.id} className="att"><Paperclip {...S14} /><span>{f.name}</span><button type="button" className="icon" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter(x => x.id !== f.id))}><X {...S14} /></button></p>)}</div>}
    <textarea ref={box} value={text} rows={1} maxLength={4000} placeholder={`Write to ${title}`} aria-label={`Write to ${title}`} disabled={t.state !== 'ready'} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }} />
    {risky && <p className="warn" role="alert">This looks like a phone number, ID or email. Remove it if it could identify a survivor.</p>}
    <div className="ctools"><div role="toolbar" aria-label="Format">{MARKS.map(([n, Ic, x, y]) => <button key={n} type="button" className="icon" aria-label={n} title={n} onMouseDown={e => e.preventDefault()} onClick={() => wrap(x, y)}><Ic {...S14} /></button>)}</div>
      <Drop bare label="Attach" icon={<Paperclip {...S14} />} wide={220} acts={[{ l: 'Photo or file', icon: <ImageIcon {...S14} />, off: !t.canFile, run: () => up.current?.click() }, { l: r ? 'My report' : 'My report, not built yet', icon: <FileText {...S14} />, off: !r, run: () => void card() }]} /><input ref={up} type="file" hidden multiple accept={FILES} onChange={e => { void take(e.target.files); e.target.value = '' }} />
      <span className="gap" /><button className="icon round send" aria-label="Send" disabled={busy || !ready || (!text.trim() && !files.length)}><ArrowUp size={16} strokeWidth={2} /></button></div></form>
}

export default function Team() {
  const a = useApp(), t = useTeam(), [tab, setTab] = useState<'info' | 'work'>('info'), [open, setOpen] = useState(''), [adding, setAdding] = useState(false), [name, setName] = useState(''), [all, setAll] = useState(''), end = useRef<HTMLDivElement>(null), who = dmWith(t.ch, t.me), chan = t.channels.find(c => c.id === t.ch), title = who ? t.name(who) : `#${chan?.name || t.ch}`, list = t.msgs.filter(m => m.ch === t.ch), folk = [...t.people, ...(t.sample ? ['sample-program', 'sample-field', 'sample-legal', 'sample-paralegal'] : [])]
  useEffect(() => { const e = end.current?.parentElement; if (e) e.scrollTop = e.scrollHeight }, [t.ch, list.length])
  const media = list.flatMap(m => m.files || []), pics = media.filter(f => /^(image|video)\//.test(f.type)).reverse(), docs = media.filter(f => !/^(image|video)\//.test(f.type)), cards = list.filter(m => m.card), kinds: [string, Hue, FileRef[] | Msg[]][] = [['Reports', 'violet', cards], ['Documents', 'blue', docs], ['Photos', 'teal', media.filter(f => f.type.startsWith('image/'))], ['Videos', 'plum', media.filter(f => f.type.startsWith('video/'))]]
  const work = [...t.msgs.filter(m => m.card).map(m => ({ id: m.id, at: m.at, by: m.by, hue: 'violet' as Hue, Ic: FileText, t: `shared “${m.card!.title}”`, go: () => t.open(m.ch) })), ...t.logs.map(l => ({ id: l.id, at: l.at, by: l.by, hue: KINDS[l.kind][1], Ic: MapPin, t: `logged ${KINDS[l.kind][0].toLowerCase()} in ${l.place}, ${regionOf(l.st)?.name || ''}`, go: () => a.go('state', { geo: l.st }) })), ...t.centres.map(c => ({ id: c.id, at: c.at, by: c.by, hue: STATUS[c.status][1], Ic: Building2, t: `marked a ${HELP[c.kind].toLowerCase()} in ${c.place} as ${STATUS[c.status][0].toLowerCase()}`, go: () => a.go('state', { geo: c.st }) }))].sort((x, y) => y.at - x.at).slice(0, 40)
  const Chan = ({ id, n, icon }: { id: string; n: string; icon: ReactNode }) => { const u = t.unread(id); return <li><button aria-current={t.ch === id ? 'true' : undefined} onClick={() => t.open(id)}>{icon}<span>{n}</span>{u > 0 && <em aria-label={`${u} unread`}>{u}</em>}</button></li> }
  const side = <Side title={title} className="tray tmside" tab={tab} setTab={setTab} tabs={[['info', 'Details'], ['work', 'Activity']]}>
    {tab === 'info' ? <><section><h3>About</h3><p>{who ? 'Messages between the two of you.' : chan?.about || 'A channel your team added.'}</p></section>
      <section><h3>Members</h3><ul className="folk"><li><Face id={t.me} name={t.name(t.me)} /><span>{t.name(t.me)}{t.name(t.me) !== 'You' && ' (you)'}</span></li>{folk.map(p => <li key={p}><Face id={p} name={t.name(p)} /><span>{t.name(p)}</span>{p.startsWith('sample-') && <em className="pill grey">Sample</em>}</li>)}</ul><p className="fine">{t.state === 'loading' ? '' : t.shared ? 'To add someone, use Share at the top of this Claude page and invite them as an Editor.' : 'This offline copy keeps the chat on this computer. Open the Claude page to work with your team.'}</p></section>
      <section><h3>Shared media</h3>{pics.length ? <><div className="grid4">{(all === 'media' ? pics : pics.slice(0, 4)).map(f => <Shown key={f.id} f={f} />)}</div>{pics.length > 4 && <button className="textb" onClick={() => setAll(all === 'media' ? '' : 'media')}>{all === 'media' ? 'Show less' : `View all ${pics.length}`}</button>}</> : <p className="fine">Photos and videos sent here collect in this space.</p>}</section>
      <section><h3>File types</h3><ul className="ftypes">{kinds.map(([k, hue, l]) => <li key={k} className={hue}><button disabled={!l.length} aria-expanded={all === k} onClick={() => setAll(all === k ? '' : k)}><span className="hq" /><span>{k}</span><em>{l.length}</em></button>{all === k && (k === 'Reports' ? cards.map(m => <button key={m.id} className="doc" onClick={() => setOpen(m.card!.id)}><i className="ico violet"><FileText {...S14} /></i><span><b>{m.card!.title}</b><small>{m.card!.format}</small></span></button>) : (l as FileRef[]).map(f => <Shown key={f.id} f={f} />))}</li>)}</ul></section></>
      : <section>{work.length ? <ul className="acts2">{work.map(w => <li key={w.id}><button onClick={w.go}><i className={`ico ${w.hue}`}><w.Ic {...S14} /></i><span><b>{t.name(w.by)}</b> {w.t}<small>{dayOf(w.at)}, {clock(w.at)}</small></span></button></li>)}</ul> : <p>Shared reports, field logs and support centres show up here.</p>}</section>}</Side>
  return <Screen v="team" here="Team sync" title="Team sync" sub="Weekly program chat" side={side} filters={<button className="bt" aria-pressed={t.sample} onClick={() => t.setSample(!t.sample)}>{t.sample ? 'Remove the sample' : 'Load a sample'}</button>}>
    <section className="card flush tm" aria-label="Team chat">
      <div className="rail3"><div className="pickch"><Drop block label="Channel" value={t.ch} onChange={t.open} options={[...t.channels.map(c => ({ v: c.id, l: `#${c.name}`, group: 'c' })), ...folk.map(p => ({ v: dmOf(t.me, p), l: t.name(p), group: 'p' }))]} /></div>
        <h3>Channels{t.canWrite && <button className="icon" aria-label="Add a channel" title="Add a channel" aria-expanded={adding} onClick={() => setAdding(!adding)}><Plus {...S14} /></button>}</h3>{adding && <form className="addch" onSubmit={async e => { e.preventDefault(); if (await t.addChannel(name)) { setName(''); setAdding(false) } }}><input autoFocus value={name} maxLength={30} placeholder="new-channel" aria-label="Channel name" onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setAdding(false) } }} /></form>}
        <ul>{t.channels.map(c => <Chan key={c.id} id={c.id} n={c.name} icon={<Hash {...S14} />} />)}</ul>
        <h3>People</h3>{folk.length ? <ul>{folk.map(p => <Chan key={p} id={dmOf(t.me, p)} n={t.name(p)} icon={<Face id={p} name={t.name(p)} />} />)}</ul> : <p className="fine">People appear here once they write.</p>}</div>
      <div className="room"><header><b>{title}</b>{who && <span>Direct message</span>}</header>
        {t.sample && <p className="strip1">Sample conversation, only on your screen. Names, places and events in it are made up.</p>}{who && !t.sample && <p className="strip1 warn1">Not fully private: this page’s owner and Editors could read it. Leave out survivor details.</p>}
        {t.state === 'closed' && <p className="strip1 warn1">This team space is for invited people. Ask the page’s owner to add you as an Editor.</p>}{t.state === 'late' && <p className="strip1 warn1">Can’t reach the shared space yet. Still trying.</p>}{t.state === 'lost' && <p className="strip1 warn1">The shared space stopped answering. Reload the page to try again.</p>}
        <div className="flow2">{t.state === 'loading' ? <p className="none">Opening the team space…</p> : t.state !== 'closed' && !list.length && <div className="empty2"><i className="ico blue"><Hash size={20} strokeWidth={1.5} /></i><h2>Nothing in {title} yet</h2><p>Write the first message below, or load a sample to see how it looks.</p></div>}
          {list.map((m, i) => { const p = list[i - 1], fresh = !p || dayOf(p.at) !== dayOf(m.at), same = !fresh && p.by === m.by && m.at - p.at < 3e5; return <Fragment key={m.id}>{fresh && <p className="day"><span>{dayOf(m.at)}</span></p>}<article className={'msg' + (same ? ' same' : '')}>{same ? <i className="face" /> : <Face id={m.by} name={t.name(m.by)} />}<div>{!same && <p className="by"><b>{t.name(m.by)}</b><time>{clock(m.at)}{m.sample && ', sample'}</time></p>}{m.text && <div className="txt"><Rich t={m.text} /></div>}
            {m.card && <button className="rcard" onClick={() => setOpen(m.card!.id)}><i className="ico violet"><FileText size={16} strokeWidth={1.5} /></i><span><b>{m.card.title}</b><small>{m.card.format}</small></span><em>Open</em></button>}{m.files && m.files.length > 0 && <div className="mfiles">{m.files.map(f => <Shown key={f.id} f={f} big />)}</div>}</div>
            {m.by === t.me && !m.sample && <button className="icon del" aria-label={m.files?.length ? 'Delete this message and its files' : 'Delete this message'} title={m.files?.length ? 'Delete this message and its files' : 'Delete this message'} onClick={() => void t.unsend(m)}><Trash2 {...S14} /></button>}</article></Fragment> })}<div ref={end} /></div>
        <Composer ch={t.ch} title={title} /></div></section>
    {open && <ReportView id={open} onClose={() => setOpen('')} />}</Screen>
}
