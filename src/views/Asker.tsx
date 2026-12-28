import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUp, Library, MapPin, Paperclip, Plus, RefreshCw, Shapes, Shuffle, SquarePen, type LucideIcon } from 'lucide-react'
import { useApp } from '../store'
import { CRIMES } from '../data/content'
import { PLACES } from '../Place'
import Drop from '../Drop'
import { S14, Seg } from '../ui'
import { CHIP } from './bits'

/* A ready question. t is its topic, q the words. Questions name the state and crime you have chosen. */
export interface Tip { t: string; q: string; icon: LucideIcon }
interface Props { q: string; setQ: (s: string) => void; send: (s: string) => void; tips: Tip[]; topics: string[]; dock?: boolean; hint: string; attach?: () => void; files?: ReactNode; claude?: { on: boolean; set: (b: boolean) => void; can: boolean }; note?: string }
/* The question box. It carries the state and crime from the rest of the app, so a question starts from what you were looking at. Docked, it is the same box under a conversation. */
export function Asker({ q, setQ, send, tips, topics, dock, hint, attach, files, claude, note }: Props) {
  const a = useApp(), box = useRef<HTMLTextAreaElement>(null), last = useRef<Tip | null>(null), pick = (t: Tip) => { last.current = t; setQ(t.q); box.current?.focus() }
  useEffect(() => { if (innerWidth > 1100) box.current?.focus() }, [])
  /* A question you picked but did not change follows the state and crime. One you wrote yourself is left alone. */
  useEffect(() => { const l = last.current; if (!l || q !== l.q) return; const n = tips.find(t => t.t === l.t); if (n && n.q !== q) { last.current = n; setQ(n.q) } }, [a.geo, a.crime])
  const other = () => { const i = tips.findIndex(t => t.q === q); pick(tips[(i + 1) % tips.length]) }
  const scope = <div className="scope"><Drop label="Place" icon={<MapPin {...S14} />} wide={264} value={a.geo === 'IN' ? '' : a.geo} onChange={g => a.setGeo(g || 'IN')} options={[{ v: '', l: 'All India', group: 'in' }, ...PLACES]} /><Drop label="Crime" icon={<Shapes {...S14} />} align="right" value={a.crime} onChange={c => a.setCrime(c as typeof a.crime)} options={CRIMES.map(c => ({ v: c.id, l: CHIP[c.id] }))} /></div>
  return <><form className={'asker' + (dock ? ' dock' : '')} onSubmit={e => { e.preventDefault(); send(q) }}>
    {!dock && <header><p><SquarePen size={16} strokeWidth={1.5} />New question</p>{scope}</header>}
    <div className="abody">{files}<textarea ref={box} value={q} rows={dock ? 1 : 3} maxLength={2000} placeholder={dock ? 'Ask something else' : hint} aria-label="Your question" onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(q) } }} />{attach && <button type="button" className="icon clip" aria-label="Attach a file, note or report" title="Attach a file, note or report" onClick={attach}><Paperclip size={16} strokeWidth={1.5} /></button>}
      {!dock && <div className="topics" role="group" aria-label="Start from a topic">{topics.map(t => { const x = tips.find(y => y.t === t)!; return <button key={t} type="button" aria-pressed={q === x.q} onClick={() => pick(x)}><Plus size={12} strokeWidth={2} />{t}</button> })}</div>}</div>
    <footer>{dock ? scope : claude && <Seg label="Who answers" value={claude.on && claude.can ? 'c' : 'd'} set={v => (claude.can ? claude.set(v === 'c') : v === 'c' && a.toast('Claude works on the Claude page. This copy answers from the dataset'))} items={[['d', 'Dataset only'], ['c', 'With Claude']]} />}<span className="gap" />{!dock && <button type="button" className="bt" aria-label="Another idea" title="Another idea" onClick={other}><Shuffle {...S14} />Another idea</button>}<Drop label="Question library" icon={<Library {...S14} />} align="right" wide={384} acts={tips.map(t => ({ l: t.q, icon: <t.icon {...S14} />, run: () => pick(t) }))} /><button className="icon send" aria-label="Send" title="Send" disabled={!q.trim()}><ArrowUp size={16} strokeWidth={2} /></button></footer></form>
    {note && <p className="fine anote">{note}</p>}</>
}
/* Four questions at a time under the box. */
export function Quick({ tips, ask }: { tips: Tip[]; ask: (s: string) => void }) {
  const [at, setAt] = useState(0), list = [0, 1, 2, 3].map(i => tips[(at + i) % tips.length])
  return <section className="quick" aria-label="Quick questions"><h3>Quick questions</h3><ul>{list.map(t => <li key={t.q}><button onClick={() => ask(t.q)}>{t.q}</button></li>)}</ul><button className="more1" onClick={() => setAt((at + 4) % tips.length)}><RefreshCw {...S14} />Show others</button></section>
}
