import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Building2, CalendarDays, Check, Tag, ClipboardList, Filter, Landmark, LayoutGrid, MapPin, MessageSquareText, Minus, PenLine, Plus, Scale, Scan, Spline, TextCursorInput, Users, X } from 'lucide-react'
import { useApp, NW, tall, type Link, type Nod } from './store'
import { TAGS, tagName } from './report'
import type { Item } from './items'
import { Micro, Spark } from './Charts'
import { Jump } from './ui'

const PY = 24
const KIND: [RegExp, string, typeof MapPin][] = [[/^clause/, 'Law', Scale], [/^community/, 'Community', Users], [/^funnel/, 'Courts', Filter], [/^gap/, 'Capacity', Landmark], [/^city/, 'City', Building2], [/^case/, 'Field intake', ClipboardList], [/^ask/, 'Answer', MessageSquareText], [/^update/, 'Update', CalendarDays]]
const HUE: Record<string, string> = { Law: 'pink', Community: 'plum', Courts: 'green', Capacity: 'violet', City: 'blue', 'Field intake': 'teal', Answer: 'olive', Update: 'amber', Data: 'blue', 'Our note': 'amber' }
const kind = (n: Nod): [string, typeof MapPin] => { const k = KIND.find(x => x[0].test(n.id)); return !n.item ? ['Our note', PenLine] : k ? [k[1], k[2]] : ['Data', MapPin] }
/* What a saved figure is, with its icon and accent. */
export const kindOf = (i: Item): [string, typeof MapPin, string] => { const [k, Ic] = kind({ id: i.id, x: 0, y: 0, item: i }); return [k, Ic, HUE[k]] }
const name = (n?: Nod) => n?.item?.label || n?.text?.slice(0, 40) || 'empty note card'
const curve = (x1: number, y1: number, x2: number, y2: number) => { const d = Math.max(44, Math.abs(x2 - x1) / 2); return `M${x1} ${y1}C${x1 + d} ${y1} ${x2 - d} ${y2} ${x2} ${y2}` }

export default function Canvas({ onInsert, onConnect }: { onInsert: (i: Item) => void; onConnect: () => void }) {
  const a = useApp(), { nodes, links, id: noteId } = a.note, box = useRef<HTMLDivElement>(null), fresh = useRef('')
  const [v, setV] = useState({ x: 0, y: 0, k: 1 }), [pos, setPos] = useState<{ id: string; x: number; y: number } | null>(null), [wire, setWire] = useState<{ id: string; out: boolean; x: number; y: number; hit: string } | null>(null), [pick, setPick] = useState(''), [hot, setHot] = useState(''), [menu, setMenu] = useState(''), key = (l: Link) => `${l.from}>${l.to}`
  const at = (id: string) => (pos?.id === id ? pos : nodes.find(n => n.id === id))
  const fit = () => {
    const b = box.current; if (!b || !nodes.length) return setV({ x: 0, y: 0, k: 1 })
    const x0 = Math.min(...nodes.map(n => n.x)), y0 = Math.min(...nodes.map(n => n.y)), x1 = Math.max(...nodes.map(n => n.x + NW)), y1 = Math.max(...nodes.map(n => n.y + (b.querySelector<HTMLElement>(`[data-node="${n.id}"]`)?.offsetHeight || tall(n))))
    const k = Math.max(0.7, Math.min(1, (b.clientWidth - 64) / (x1 - x0), (b.clientHeight - 112) / (y1 - y0))), w = (x1 - x0) * k, tallAll = (y1 - y0) * k, roomy = b.clientHeight - 96
    setV({ k, x: w < b.clientWidth - 64 ? Math.max(32, Math.min(56, (b.clientWidth - w) / 2)) - x0 * k : 32 - x0 * k, y: Math.max(28, (roomy - tallAll) / 2) - y0 * k })
  }
  useLayoutEffect(fit, [noteId])
  const last = useRef(0)
  useEffect(() => { const o = new ResizeObserver(() => { const w = box.current?.clientWidth || 0; if (last.current && Math.abs(w - last.current) > 120) fitNow.current(); last.current = w }); o.observe(box.current!); return () => o.disconnect() }, [])
  const fitNow = useRef(fit); fitNow.current = fit
  const zoom = (f: number, cx?: number, cy?: number) => setV(o => { const r = box.current!, k = Math.max(0.4, Math.min(1.5, o.k * f)), px = cx ?? r.clientWidth / 2, py = cy ?? r.clientHeight / 2; return { k, x: px - ((px - o.x) / o.k) * k, y: py - ((py - o.y) / o.k) * k } })
  useEffect(() => { const b = box.current!, f = (e: WheelEvent) => { if ((e.target as Element).closest('textarea')) return; e.preventDefault(); if (e.ctrlKey || e.metaKey) { const r = b.getBoundingClientRect(); zoom(Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top) } else setV(o => ({ ...o, x: o.x - (e.shiftKey ? e.deltaY : e.deltaX), y: o.y - (e.shiftKey ? 0 : e.deltaY) })) }; b.addEventListener('wheel', f, { passive: false }); return () => b.removeEventListener('wheel', f) }, [])
  const tie = (from: string, to: string) => { if (from !== to && !links.some(l => l.from === from && l.to === to)) setMenu(`${from}>${to}`); a.link(from, to) }
  useEffect(() => { if (!pick && !menu) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPick(''); setMenu('') } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [pick, menu])
  const track = (move: (e: PointerEvent) => void, up: (e: PointerEvent) => void) => { const stop = (e: PointerEvent) => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); up(e) }; addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop) }
  const world = (e: { clientX: number; clientY: number }) => { const r = box.current!.getBoundingClientRect(); return { x: (e.clientX - r.left - v.x) / v.k, y: (e.clientY - r.top - v.y) / v.k } }
  const pan = (e: React.PointerEvent) => { if (e.button || e.target !== e.currentTarget) return; setPick(''); setMenu(''); const s = { x: e.clientX, y: e.clientY }, o = v; track(m => setV({ ...o, x: o.x + m.clientX - s.x, y: o.y + m.clientY - s.y }), () => undefined) }
  const drag = (e: React.PointerEvent, n: Nod) => {
    setMenu(''); if (e.button || (e.target as Element).closest('button,textarea')) return
    if (pick && pick !== n.id) { tie(pick, n.id); setPick(''); return }
    const s = { x: e.clientX, y: e.clientY }; let to: { x: number; y: number } | null = null
    track(m => { if (!to && Math.hypot(m.clientX - s.x, m.clientY - s.y) < 4) return; to = { x: n.x + (m.clientX - s.x) / v.k, y: n.y + (m.clientY - s.y) / v.k }; setPos({ id: n.id, ...to }) }, () => { if (to) a.place(n.id, to.x, to.y); setPos(null) })
  }
  const over = (e: PointerEvent, self: string) => { const h = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-node]')?.dataset.node || ''; return h === self ? '' : h }
  const tap = (n: Nod, out: boolean) => { if (pick && pick !== n.id) { tie(pick, n.id); setPick('') } else setPick(out && pick !== n.id ? n.id : '') }
  const pull = (e: React.PointerEvent, n: Nod, out: boolean) => {
    if (e.button) return; e.stopPropagation(); e.preventDefault(); const s = { x: e.clientX, y: e.clientY }; let far = false
    track(m => { if (!far && Math.hypot(m.clientX - s.x, m.clientY - s.y) < 5) return; far = true; setWire({ id: n.id, out, ...world(m), hit: over(m, n.id) }) }, m => { setWire(null); if (!far) return tap(n, out); const h = over(m, n.id); if (h) out ? tie(n.id, h) : tie(h, n.id) })
  }
  const add = (spot?: { x: number; y: number }) => { const id = a.addText(); fresh.current = id; if (spot) a.place(id, spot.x, spot.y) }
  const keys = (e: React.KeyboardEvent, n: Nod) => { if (e.target !== e.currentTarget) return; const d = ({ ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); a.place(n.id, n.x + d[0], n.y + d[1]) } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); a.cut(n.id) } }
  const ends = (l: Link) => { const p = at(l.from), q = at(l.to); return p && q ? { x1: p.x + NW, y1: p.y + PY, x2: q.x, y2: q.y + PY } : null }
  const Wire = (l: Link) => { const e = ends(l); if (!e) return null; const d = curve(e.x1, e.y1, e.x2, e.y2), k = key(l); return <g key={k} className={'wire' + (hot === k || menu === k ? ' hot' : '')} onPointerEnter={() => setHot(k)} onPointerLeave={() => setHot('')} onClick={() => setMenu(menu === k ? '' : k)}><path d={d} className="hit" /><path d={d} className="see" /></g> }
  /* Every connection carries a tag you can change, and an × that shows on hover. */
  const Label = (l: Link) => { const e = ends(l); if (!e) return null; const k = key(l), who = `${name(nodes.find(n => n.id === l.from))} to ${name(nodes.find(n => n.id === l.to))}`, small = e.x2 - e.x1 < 112 && Math.abs(e.y2 - e.y1) < 60; return <div key={k} className={'wl' + (l.tag ? ` tag-${l.tag}` : '') + (hot === k ? ' hot' : '') + (menu === k ? ' open' : '')} style={{ left: (e.x1 + e.x2) / 2, top: (e.y1 + e.y2) / 2 }} onPointerEnter={() => setHot(k)} onPointerLeave={() => setHot('')}>
    <button className={'wt' + (l.tag ? '' : ' none') + (small ? ' small' : '')} aria-haspopup="menu" aria-expanded={menu === k} title={tagName(l.tag) || 'Name this connection'} aria-label={`${tagName(l.tag) || 'No tag'}: ${who}. Change the tag`} onClick={() => setMenu(menu === k ? '' : k)}>{l.tag && !small ? tagName(l.tag) : <Tag size={14} strokeWidth={1.5} />}</button><button className="wx" aria-label={`Disconnect ${who}`} title="Disconnect" onClick={() => a.unlink(l)}><X size={14} strokeWidth={1.5} /></button>
    {menu === k && <div className="wm" role="menu" aria-label="Name this connection">{TAGS.map(([t, n]) => <button key={t} role="menuitemradio" aria-checked={l.tag === t} onClick={() => { a.tag(l, l.tag === t ? undefined : t); setMenu('') }}><span>{n}</span>{l.tag === t && <Check size={14} strokeWidth={1.5} />}</button>)}</div>}</div> }
  const s = wire && at(wire.id)
  return <div className="cv" ref={box} onPointerDown={pan} onDoubleClick={e => { if (e.target === e.currentTarget) add(world(e)) }} style={{ backgroundPosition: `${v.x}px ${v.y}px`, backgroundSize: `${22 * v.k}px ${22 * v.k}px` }}>
    <div className="world" style={{ transform: `translate(${v.x}px,${v.y}px) scale(${v.k})` }}>
      <svg className="wires" width="1" height="1">{links.map(Wire)}{wire && s && <path className="see live" d={wire.out ? curve(s.x + NW, s.y + PY, wire.x, wire.y) : curve(wire.x, wire.y, s.x, s.y + PY)} />}</svg>
      {nodes.map(n => { const p = at(n.id)!, [k, Ic] = kind(n), i = n.item; return <div key={n.id} data-node={n.id} className={`nd ${HUE[k]}${i?.clause ? ' lawn' : i ? '' : ' own'}${pos?.id === n.id ? ' up' : ''}${wire?.hit === n.id || (pick && pick !== n.id) ? ' aim' : ''}${pick === n.id ? ' src-on' : ''}`} style={{ left: p.x, top: p.y, width: NW }} tabIndex={0} role="group" aria-label={`${k}: ${name(n)}. Arrow keys move it, Delete removes it`} onPointerDown={e => drag(e, n)} onKeyDown={e => keys(e, n)}>
        <button className="port in" aria-label={`Connect into ${name(n)}`} onPointerDown={e => pull(e, n, false)} onClick={e => e.detail === 0 && tap(n, false)} /><button className="port out" aria-label={`Connect from ${name(n)}`} onPointerDown={e => pull(e, n, true)} onClick={e => e.detail === 0 && tap(n, true)} />
        <header className={HUE[k]}><Ic size={14} strokeWidth={1.5} /><span>{k}</span>{i && <button className="icon" title="Insert into the page" aria-label={`Insert ${name(n)} into the page`} onClick={() => onInsert(i)}><TextCursorInput size={14} strokeWidth={1.5} /></button>}<button className="icon" title="Remove card" aria-label={`Remove ${name(n)}`} onClick={() => a.cut(n.id)}><X size={14} strokeWidth={1.5} /></button></header>
        {i ? <><div className="nv"><b>{i.value}</b>{i.rows && i.rows.length > 1 && (/^trend/.test(n.id) ? <Spark y={i.rows.map(r => r.num)} w={36} h={20} /> : <Micro v={i.rows.map(r => r.num)} on={Math.max(0, i.rows.findIndex(r => r.tone === 'crimson'))} w={36} h={20} title={i.rows.map(r => `${r.label} ${r.value}`).join(', ')} />)}</div><p>{i.label}</p><small title={i.src.detail}>{i.src.label}</small></>
          : <textarea value={n.text || ''} autoFocus={fresh.current === n.id} placeholder="What did your team see?" aria-label="Note card text" onChange={e => a.write(n.id, e.target.value)} />}</div> })}
      {links.map(Label)}</div>
    {!nodes.length && <div className="cempty"><h3>Your board is empty</h3><p>Save any number, map or clause. It lands here as a card you can connect.</p><div className="links"><Jump onClick={() => a.go('home')}>Go to the map</Jump><Jump onClick={() => a.go('law')}>Browse the clauses</Jump></div></div>}
    {(pick || (nodes.length > 1 && !links.length)) && <p className="ctip" role="status">{pick ? 'Select the card it leads to, or press Esc' : 'Drag from the dot on a card’s right edge to another card to connect them'}</p>}
    <div className="cbar"><button onClick={() => add()}><Plus size={14} strokeWidth={1.5} />Note card</button><button onClick={onConnect} disabled={nodes.length < 2}><Spline size={14} strokeWidth={1.5} />{a.ai ? 'Connect with AI' : 'Suggest links'}</button><button onClick={() => { a.arrange(); setTimeout(() => document.querySelector<HTMLElement>('.cfit')?.click(), 30) }} disabled={nodes.length < 2}><LayoutGrid size={14} strokeWidth={1.5} />Arrange</button><i /><button className="sq" aria-label="Zoom out" onClick={() => zoom(1 / 1.2)}><Minus size={14} strokeWidth={1.5} /></button><span>{Math.round(v.k * 100)}%</span><button className="sq" aria-label="Zoom in" onClick={() => zoom(1.2)}><Plus size={14} strokeWidth={1.5} /></button><button className="sq cfit" aria-label="Fit all cards" title="Fit all cards" onClick={fit}><Scan size={14} strokeWidth={1.5} /></button></div>
  </div>
}
