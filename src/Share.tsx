import { useState } from 'react'
import { Copy, ImageDown, Send } from 'lucide-react'
import { useApp } from './store'
import type { Face } from './data/rights'
import { APP, DESC, Modal, S14, Seg } from './ui'

const NAME = `${APP}, ${DESC}`
export const asText = (f: Face) => [f.head, f.say, ...(f.points.length ? ['', ...f.points.map((p, i) => `${i + 1}. ${p}`)] : []), ...(f.law ? ['', f.law] : []), ...(f.calls.length ? ['', ...f.calls.map(([n, l]) => `${n}  ${l}`)] : []), ...(f.warn ? ['', f.warn] : []), '', `${NAME}. ${f.foot}`].join('\n')
/* Draws the card as a picture, because WhatsApp shows pictures and not web pages. The height follows the text. */
export async function paint(f: Face): Promise<Blob | null> {
  await document.fonts?.ready.catch(() => undefined)
  const W = 1080, P = 88, fam = '"Inter Variable", "Nirmala UI", "Noto Sans Devanagari", "Kohinoor Devanagari", sans-serif', c = document.createElement('canvas'), g = c.getContext('2d'); if (!g) return null
  const wrap = (t: string, w: number) => { const out: string[] = []; let l = ''; t.split(/\s+/).forEach(x => { const n = l ? `${l} ${x}` : x; if (l && g.measureText(n).width > w) { out.push(l); l = x } else l = n }); if (l) out.push(l); return out }
  type Op = { t: string; x: number; y: number; font: string; fill: string }; const ops: Op[] = [], marks: { y: number; n: string }[] = [], calls: { y: number; h: number } = { y: 0, h: 0 }
  let y = P + 28; const put = (t: string, size: number, weight: number, fill: string, lead: number, x = P, w = W - P * 2) => { g.font = `${weight} ${size}px ${fam}`; wrap(t, w).forEach(l => { ops.push({ t: l, x, y, font: g.font, fill }); y += lead }) }
  put(NAME, 26, 500, '#6B6B75', 36); y += 52; put(f.head, 60, 600, '#18181B', 76); y += 8; put(f.say, 36, 400, '#3F3F46', 54); y += 28
  f.points.forEach((p, i) => { marks.push({ y, n: String(i + 1) }); put(p, 34, 400, '#18181B', 50, P + 72, W - P * 2 - 72); y += 22 })
  if (f.law) { y += 8; put(f.law, 28, 400, '#6B6B75', 42) }
  if (f.calls.length) { y += 24; calls.y = y - 24; y += 40; f.calls.forEach(([n, l]) => { const at = y; put(n, 40, 600, '#0B62C4', 0, P + 40); y = at; put(l, 32, 400, '#18181B', 60, P + 200, W - P * 2 - 240) }); calls.h = y - calls.y - 12; y += 32 }
  if (f.warn) { y += 12; put(f.warn, 30, 500, '#8F4600', 44) }
  y += 24; put(f.foot, 26, 400, '#6B6B75', 36)
  c.width = W; c.height = Math.max(1080, y + P - 28); g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#1D89FC'; g.fillRect(0, 0, W, 12)
  if (calls.h) { g.fillStyle = '#EAF3FF'; g.beginPath(); g.roundRect(P, calls.y, W - P * 2, calls.h, 28); g.fill() }
  marks.forEach(m => { g.fillStyle = '#EAF3FF'; g.beginPath(); g.arc(P + 24, m.y - 12, 24, 0, 7); g.fill(); g.fillStyle = '#0B62C4'; g.font = `600 26px ${fam}`; g.textAlign = 'center'; g.fillText(m.n, P + 24, m.y - 3); g.textAlign = 'left' })
  ops.forEach(o => { g.font = o.font; g.fillStyle = o.fill; g.fillText(o.t, o.x, o.y) })
  return new Promise(r => c.toBlob(r, 'image/png'))
}
/* The window that hands a card over: read it, change the language, then copy, save or send it. */
export function ShareCard({ title, file, faces, note, onClose }: { title: string; file: string; faces: { id: 'en' | 'hi'; l: string; f: Face }[]; note?: string; onClose: () => void }) {
  const a = useApp(), [lang, setLang] = useState(faces[0].id), f = (faces.find(x => x.id === lang) || faces[0]).f
  const image = async () => { const b = await paint(f); if (b) a.saveFile(`${file}${faces.length > 1 ? `-${lang}` : ''}.png`, b, 'image/png'); else a.toast('This browser cannot draw the picture. Copy the text instead') }
  return <Modal title={title} onClose={onClose} foot={<><button className="bt" onClick={() => a.copy(asText(f), 'card text')}><Copy {...S14} />Copy text</button><button className="bt" onClick={() => void image()}><ImageDown {...S14} />Save image</button><span className="gap" /><a className="bt pri" href={`https://wa.me/?text=${encodeURIComponent(asText(f))}`} target="_blank" rel="noopener noreferrer"><Send {...S14} />WhatsApp</a></>}>
    {faces.length > 1 && <Seg label="Card language" value={lang} set={setLang} items={faces.map(x => [x.id, x.l])} />}
    <article className="scard" lang={lang}><small>{NAME}</small><h4>{f.head}</h4><p>{f.say}</p>{f.points.length > 0 && <ol>{f.points.map(p => <li key={p}>{p}</li>)}</ol>}{f.law && <small>{f.law}</small>}{f.calls.length > 0 && <dl>{f.calls.map(([n, l]) => <div key={n}><dt>{n}</dt><dd>{l}</dd></div>)}</dl>}{f.warn && <p className="warn">{f.warn}</p>}<small>{f.foot}</small></article>{note && <p className="fine">{note}</p>}</Modal>
}
