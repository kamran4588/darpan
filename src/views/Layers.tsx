import { useEffect, useState } from 'react'
import { Building2, LifeBuoy, MapPin, MapPinned, NotebookPen, Plus, Trash2 } from 'lucide-react'
import { INDIA, CITIES, type Region } from '../store'
import { NALSA, NALSA_SRC } from '../data/nalsa'
import { claims } from '../split'
import { dayOf } from './Team'
import { traceable, useTeam, type Centre, type Help, type Log, type Status, type Trouble } from '../team'
import { Big, Card, Meters, type Hue } from '../Cards'
import Drop from '../Drop'
import { Modal, S14 } from '../ui'

export type Layer = 'hot' | 'help' | 'logs'
export const KINDS: Record<Trouble, [string, Hue]> = { police: ['Police refusal', 'amber'], hospital: ['Hospital denial', 'red'], pressure: ['Pressure to settle', 'violet'] }
export const HELP: Record<Help, string> = { osc: 'One Stop Centre', court: 'Fast track court', ahtu: 'Anti-trafficking unit', shelter: 'Shelter home' }
export const STATUS: Record<Status, [string, Hue]> = { active: ['Active', 'green'], short: ['Understaffed', 'amber'], silent: ['Not answering', 'red'] }
export interface Pin { id: string; xy: number[]; hue: Hue; t: string; s: string }
export const logPins = (l: Log[]): Pin[] => l.filter(x => x.xy).map(x => ({ id: x.id, xy: x.xy!, hue: KINDS[x.kind][1], t: KINDS[x.kind][0], s: `${x.place}, ${dayOf(x.at).toLowerCase()}` }))
export const helpPins = (l: Centre[]): Pin[] => l.filter(x => x.xy).map(x => ({ id: x.id, xy: x.xy!, hue: STATUS[x.status][1], t: HELP[x.kind], s: `${STATUS[x.status][0]}, ${x.place}` }))
const opts = <K extends string>(o: Record<K, string | [string, Hue]>) => (Object.keys(o) as K[]).map(v => ({ v, l: Array.isArray(o[v]) ? (o[v] as [string, Hue])[0] : (o[v] as string) }))

interface FormProps { r: Region; layer: 'help' | 'logs'; xy: number[] | null; placing: boolean; setPlacing: (b: boolean) => void; setXy: (p: number[] | null) => void; done: (saved?: boolean) => void; flat?: boolean }
/* One short form for both layers. The place is a city from the list, or any name typed in, pinned by a tap on the map. */
function Entry({ r, layer, xy, placing, setPlacing, setXy, done, flat }: FormProps) {
  const t = useTeam(), cities = CITIES.filter(c => c.st === r.code), [kind, setKind] = useState<string>(layer === 'logs' ? 'police' : 'osc'), [status, setStatus] = useState<Status>('active'), [city, setCity] = useState(cities.length ? cities[0].name : 'other'), [place, setPlace] = useState(''), [note, setNote] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), other = city === 'other'
  useEffect(() => { const c = cities.find(x => x.name === city); setXy(c ? c.xy : null); if (c) setPlacing(false) }, [city])
  const save = async () => { const p = other ? place.trim() : city; if (!p) return setErr('Type the district or town'); if (traceable(p + ' ' + note)) return setErr('Take out phone numbers, IDs and emails first'); setErr(''); setBusy(true); const at = { st: r.code, place: p, xy: xy || undefined }, ok = await (layer === 'logs' ? t.addLog({ ...at, kind: kind as Trouble, note: note.trim() }) : t.addCentre({ ...at, kind: kind as Help, status })); setBusy(false); if (ok) done(true) }
  return <form className="entry" onSubmit={e => { e.preventDefault(); void save() }}>
    <Drop block label={layer === 'logs' ? 'What happened' : 'Which service'} value={kind} onChange={setKind} options={layer === 'logs' ? opts(KINDS) : opts(HELP)} />
    {layer === 'help' && <Drop block label="How it is working" value={status} onChange={v => setStatus(v as Status)} options={opts(STATUS)} />}
    <Drop block label="Where" value={city} onChange={setCity} options={[...cities.map(c => ({ v: c.name, l: c.name, group: 'c' })), { v: 'other', l: 'Another district or town', group: 'o' }]} />
    {other && <div className="pairf"><input value={place} maxLength={60} placeholder="District or town" aria-label="District or town" onChange={e => { setPlace(e.target.value); setErr('') }} />{!flat && <button type="button" className="bt" aria-pressed={placing} onClick={() => setPlacing(!placing)}><MapPinned {...S14} />{placing ? 'Tap the map' : xy ? 'Move pin' : 'Pin on map'}</button>}</div>}
    {layer === 'logs' && <textarea value={note} maxLength={400} rows={2} placeholder="What happened. Leave out names" aria-label="What happened, without names" onChange={e => { setNote(e.target.value); setErr('') }} />}
    {err && <p className="warn" role="alert">{err}</p>}{t.state === 'closed' && <p className="warn">Only people this page’s owner has invited can add to the map.</p>}
    <div className="acts"><button className="bt pri" disabled={busy || !t.canWrite || t.state !== 'ready'}>Save</button><button type="button" className="bt" onClick={() => done()}>Cancel</button></div></form>
}
/* The same log form inside the field intake drawer, where there is no map to tap. */
export function FrictionForm({ r, done }: { r: Region; done: (saved?: boolean) => void }) { const [xy, setXy] = useState<number[] | null>(null); return <Entry key={r.code} flat r={r} layer="logs" xy={xy} setXy={setXy} placing={false} setPlacing={() => undefined} done={done} /> }
const List = ({ r, layer, onClose }: { r: Region; layer: 'help' | 'logs'; onClose: () => void }) => { const t = useTeam(), l = layer === 'logs' ? t.logs.filter(x => x.st === r.code).map(x => ({ ...x, h: KINDS[x.kind][0], hue: KINDS[x.kind][1], d: x.note })) : t.centres.filter(x => x.st === r.code).map(x => ({ ...x, h: HELP[x.kind], hue: STATUS[x.status][1], d: STATUS[x.status][0] })); return <Modal title={layer === 'logs' ? `Field logs, ${r.name}` : `Support centres, ${r.name}`} onClose={onClose} foot={<button className="bt" onClick={onClose}>Close</button>}><ul className="llist">{l.map(x => <li key={x.id}><em className={`pill ${x.hue}`}>{x.h}</em><div><b>{x.place}</b>{x.d && <p>{x.d}</p>}<small>{t.name(x.by)}, {dayOf(x.at).toLowerCase()}{x.sample && ', sample'}</small></div>{x.by === t.me && !x.sample && <button className="icon" aria-label={`Delete the entry for ${x.place}`} onClick={() => void t.remove(layer === 'logs' ? 'logs' : 'centres', x.id)}><Trash2 {...S14} /></button>}</li>)}</ul></Modal> }

type CardProps = { r: Region; form: boolean; setForm: (b: boolean) => void } & Omit<FormProps, 'layer' | 'done' | 'r'>
export function LogCard({ r, form, setForm, ...f }: CardProps) {
  const t = useTeam(), [all, setAll] = useState(false), l = t.logs.filter(x => x.st === r.code), top = Math.max(1, ...(Object.keys(KINDS) as Trouble[]).map(k => l.filter(x => x.kind === k).length)), done = () => { setForm(false); f.setPlacing(false); f.setXy(null) }
  return <Card className="pa4 laycard" icon={NotebookPen} hue="amber" title={form ? 'Log a problem' : 'Your field logs'} right={!form && <>{l.length > 0 && <button className="bt sm" onClick={() => setAll(true)}>See all</button>}<button className="icon round addb" aria-label="Log a problem" title="Log a problem" onClick={() => setForm(true)}><Plus {...S14} /></button></>}>{form ? <Entry r={r} layer="logs" {...f} done={done} /> : <><Big v={String(l.length)} unit={l.length ? `logged by your team in ${r.name}` : 'No problems logged here yet'} /><Meters label="Field logs by type" rows={(Object.keys(KINDS) as Trouble[]).map(k => { const n = l.filter(x => x.kind === k).length; return { k: KINDS[k][0], hue: KINDS[k][1], p: (n / top) * 100, v: String(n) } })} /></>}{all && <List r={r} layer="logs" onClose={() => setAll(false)} />}</Card>
}
export function HelpCard({ r, form, setForm, ...f }: CardProps) {
  const t = useTeam(), [all, setAll] = useState(false), l = t.centres.filter(x => x.st === r.code), x = claims(r), y = claims(INDIA), top = Math.max(x, y), done = () => { setForm(false); f.setPlacing(false); f.setXy(null) }
  return <Card className="pa4 laycard" icon={LifeBuoy} hue="green" title={form ? 'Mark a support centre' : 'Support'} src={NALSA_SRC} note={`${NALSA[r.code][1].toLocaleString('en-IN')} claims decided in ${r.name}, for every kind of crime`} right={!form && <>{l.length > 0 && <button className="bt sm" onClick={() => setAll(true)}>See all</button>}<button className="icon round addb" aria-label="Mark a support centre" title="Mark a support centre" onClick={() => setForm(true)}><Plus {...S14} /></button></>}>{form ? <Entry r={r} layer="help" {...f} done={done} /> : <><Big v={x.toFixed(1)} unit="compensation claims decided per 1,000 cases" /><Meters label="Compensation claims decided per 1,000 cases" rows={[{ k: 'AN CH DL DN JK LA LD PY'.includes(r.code) ? 'This territory' : 'This state', hue: 'green', p: (x / top) * 100, v: x.toFixed(1), lit: true }, { k: 'India', hue: 'grey', p: (y / top) * 100, v: y.toFixed(1) }]} /><p className="fine cmark">{l.length ? `${l.length} ${l.length === 1 ? 'centre' : 'centres'} marked by your team` : 'No centres marked by your team yet'}</p></>}{all && <List r={r} layer="help" onClose={() => setAll(false)} />}</Card>
}
/* NCRB district figures are not in the app, so this says so and shows only what the team knows. */
export function DistrictCard({ r }: { r: Region }) {
  const t = useTeam(), names = CITIES.filter(c => c.st === r.code).map(c => c.name), by = new Map<string, [number, number]>(); t.logs.filter(l => l.st === r.code && !names.includes(l.place)).forEach(l => { const v = by.get(l.place) || [0, 0]; by.set(l.place, [v[0] + 1, v[1]]) }); t.centres.filter(c => c.st === r.code && !names.includes(c.place)).forEach(c => { const v = by.get(c.place) || [0, 0]; by.set(c.place, [v[0], v[1] + 1]) })
  const l = [...by].sort((p, q) => q[1][0] - p[1][0]).slice(0, 5)
  return <Card className="pa4 laycard" icon={MapPin} hue="teal" title="Districts"><Big v={String(by.size)} unit={by.size === 1 ? 'district or town marked by your team' : 'districts or towns marked by your team'} />{l.length > 0 && <ul className="dlist">{l.map(([k, [a, b]]) => <li key={k}><b>{k}</b><span className="amber"><span className="hq" />{a} {a === 1 ? 'log' : 'logs'}</span><span className="green"><span className="hq" />{b} {b === 1 ? 'centre' : 'centres'}</span></li>)}</ul>}<p className="fine nodist"><Building2 {...S14} />Official district figures are not in this app yet, so this shows only what your team has marked.</p></Card>
}
