import type { Doc } from './store'
/* Reads attachments in the browser. Nothing is uploaded. */
export const ACCEPT = '.docx,.txt,.md,.html,.htm,.csv'
const MAX = 40000, text = (b: Uint8Array) => new TextDecoder().decode(b)
async function docx(buf: ArrayBuffer) {
  const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('not a Word file')
  let p = v.getUint32(e + 16, true)
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true)
    if (text(u.subarray(p + 46, p + 46 + n)) === 'word/document.xml') {
      const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u.slice(s, s + size), xml = how ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : text(raw), d = new DOMParser().parseFromString(xml, 'application/xml'), all = (x: Element | Document, t: string) => [...x.getElementsByTagNameNS('*', t)]
      return all(d, 'p').map(q => { const t = all(q, 't').map(x => x.textContent).join('').trim(), style = all(q, 'pStyle')[0]?.getAttribute('w:val') || ''; return !t ? '' : /^(heading|title)/i.test(style) ? `# ${t}` : all(q, 'numPr').length ? `- ${t}` : t }).filter(Boolean).join('\n')
    }
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  throw new Error('no text in this Word file')
}
export async function readDoc(f: File): Promise<Doc | string> {
  const kind = f.name.split('.').pop()!.toLowerCase()
  if (kind === 'pdf') return 'PDF files cannot be read here. Save it as Word or text first'
  if (!ACCEPT.split(',').includes(`.${kind}`)) return `This file type is not supported. Use ${ACCEPT.replace(/,/g, ', ')}`
  if (f.size > 3e6) return 'That file is too large. Use one under 3 MB'
  try {
    const t = kind === 'docx' ? await docx(await f.arrayBuffer()) : /^html?$/.test(kind) ? new DOMParser().parseFromString(await f.text(), 'text/html').body.innerText || '' : await f.text()
    return t.trim() ? { id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, name: f.name, text: t.slice(0, MAX), size: f.size } : 'That file has no text in it'
  } catch { return 'That file could not be read. Try saving it as text' }
}
export const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`)
