import type { Item, Row } from './items'
import { CLAUSES, crimeOf, type Clause, type CrimeId } from './data/content'
import { regionOf, place, type Link, type LinkTag, type Nod } from './store'
import { added, rupees, splitRows, type Split } from './split'

export type Format = 'csr' | 'pil' | 'audit' | 'brief'
export const FORMATS: [Format, string][] = [['csr', 'CSR grant proposal'], ['pil', 'PIL and Law Commission dossier'], ['audit', 'Quarterly field audit memo'], ['brief', 'Executive state briefing']]
export type Tone = 'legal' | 'donor' | 'field'
export const TONES: [Tone, string][] = [['legal', 'Legal'], ['donor', 'Donor'], ['field', 'Field']]
export const formatName = (f: Format) => FORMATS.find(x => x[0] === f)![1]
export const TAGS: [LinkTag, string][] = [['causes', 'Causes'], ['barrier', 'Legal barrier'], ['target', 'Intervention target']]
export const tagName = (t?: LinkTag) => TAGS.find(x => x[0] === t)?.[1] || ''
export type SecId = 'context' | 'chains' | 'people' | 'law' | 'plan'
export const SECS: [SecId, string][] = [['context', 'Executive context'], ['chains', 'Connected evidence'], ['people', 'Affected communities'], ['law', 'Statutory barriers'], ['plan', 'Action plan and budget']]
/* cost: what each action would cost, typed by the NGO. The app never fills these in. */
export interface Report { title: string; format: Format; tone: Tone; secs: Record<SecId, string>; items: Item[]; by: 'rules' | 'claude'; warn: string[]; at: string; chains?: Step[][][]; cost: Record<string, string>; split?: Split }
export interface Step { v: string; l: string; k: 'data' | 'law' | 'note'; via?: string }
/* Reports saved by the earlier version keep their text under the new section names. */
export function upgrade(old: unknown): Report | null {
  const o = old as (Report & { audience?: string; secs: Record<string, string> }) | null
  if (!o?.secs) return null
  if (o.format) return o
  return { ...o, format: ({ donor: 'csr', pil: 'pil', field: 'audit' } as Record<string, Format>)[o.audience || ''] || 'brief', tone: ({ donor: 'donor', pil: 'legal' } as Record<string, Tone>)[o.audience || ''] || 'field', cost: {}, secs: { context: o.secs.summary || '', chains: o.secs.findings || '', people: 'Rebuild this report to fill this section.', law: o.secs.legal || '', plan: o.secs.action || '' } }
}
export interface Block { type: 'h' | 'p' | 'li'; text: string }

const OK = new Set(['P', 'DIV', 'BR', 'H2', 'UL', 'OL', 'LI', 'B', 'STRONG', 'I', 'EM'])
export function clean(html: string): DocumentFragment {
  const out = document.createDocumentFragment(), walk = (from: Node, to: Node) => from.childNodes.forEach(n => {
    if (n.nodeType === 3) to.appendChild(document.createTextNode(n.textContent || ''))
    else if (n instanceof Element || (n.nodeType === 1)) {
      const e = n as Element
      if (e.tagName === 'SPAN' && e.classList.contains('chip') && e.getAttribute('data-id')) to.appendChild(chip(e.getAttribute('data-id')!, e.textContent || ''))
      else if (OK.has(e.tagName)) { const m = document.createElement(e.tagName === 'DIV' ? 'p' : e.tagName); to.appendChild(m); walk(e, m) } else walk(e, to)
    }
  })
  walk(new DOMParser().parseFromString(html, 'text/html').body, out); return out
}
export function chip(id: string, text: string) { const s = document.createElement('span'); s.className = 'chip'; s.contentEditable = 'false'; s.setAttribute('data-id', id); s.textContent = text; return s }
export const chipText = (i: Item) => `${i.label}: ${i.value}`
export function blocks(html: string): Block[] {
  const b: Block[] = [], put = (type: Block['type'], t: string) => { const x = t.replace(/\u200b/g, '').replace(/\s+/g, ' ').trim(); if (x) b.push({ type, text: x }) }, box = document.createElement('div'); box.appendChild(clean(html)); let loose = ''
  box.childNodes.forEach(n => { const e = n as Element, tag = n.nodeType === 1 ? e.tagName : ''; if (!tag || tag === 'SPAN' || tag === 'B' || tag === 'I' || tag === 'STRONG' || tag === 'EM') { loose += n.textContent; return } if (loose) { put('p', loose); loose = '' } if (tag === 'BR') return; if (tag === 'UL' || tag === 'OL') e.querySelectorAll('li').forEach(l => put('li', l.textContent || '')); else put(tag === 'H2' ? 'h' : 'p', e.textContent || '') }); put('p', loose); return b
}
export const plain = (html: string) => blocks(html).map(b => (b.type === 'h' ? `## ${b.text}` : b.type === 'li' ? `- ${b.text}` : b.text)).join('\n\n')
export const fromText = (t: string) => t.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const d = document.createElement('div'); d.textContent = l.replace(/^#+\s*|^[-*]\s+/, '').replace(/\*\*/g, ''); return /^#/.test(l) ? `<h2>${d.innerHTML}</h2>` : /^[-*]\s/.test(l) ? `<ul><li>${d.innerHTML}</li></ul>` : `<p>${d.innerHTML}</p>` }).join('').replace(/<\/ul><ul>/g, '')

export const isAct = (t: string) => DO.test(t.trim())
const DO = /^(ask|visit|call|file|request|get|collect|compare|check|train|hire|fund|meet|send|write|follow|apply|book|share|need|plan|push|draft|contact|arrange|set up)\b/i
const art = (c: Clause) => c.arts.map(x => `Article ${x}`).join(', ').replace(/, ([^,]*)$/, ' and $1')
export const draftPara = (c: Clause) => `That ${c.bns === 'Omitted' ? `the omission of ${c.ipc} from the Bharatiya Nyaya Sanhita, 2023` : c.bns === 'Unchanged' ? c.ipc.replace('s. 8', 'Section 8') : c.bns.replace('BNS', 'Section').replace(' (new)', '').replace('Exc. 2', 'Exception 2') + ' of the Bharatiya Nyaya Sanhita, 2023'} engages ${art(c)} of the Constitution. ${c.harm} The record shows: ${c.evidence.map(e => `${e.v} ${e.l} (${e.s.label})`).join('; ')}. ${c.bench} The Petitioner therefore prays that this Hon’ble Court ${c.relief}.`
const list = (a: string[]) => a.join(', ').replace(/, ([^,]*)$/, ' and $1')
export interface Chain { order: Nod[]; paths: Nod[][]; links: Link[] }
export function chainsOf(nodes: Nod[], links: Link[]): Chain[] {
  const seen = new Set<string>(), by = (id: string) => nodes.find(n => n.id === id)!, out: Chain[] = [], good = links.filter(l => by(l.from) && by(l.to))
  for (const n of [...nodes].sort((a, b) => a.y - b.y || a.x - b.x)) {
    if (seen.has(n.id) || !good.some(l => l.from === n.id || l.to === n.id)) continue
    const set = new Set([n.id]); for (let grew = true; grew;) { grew = false; for (const l of good) if (set.has(l.from) !== set.has(l.to)) { set.add(l.from); set.add(l.to); grew = true } }
    set.forEach(x => seen.add(x)); const own = good.filter(l => set.has(l.from)), left = new Map([...set].map(x => [x, own.filter(l => l.to === x).length])), order: Nod[] = []
    while (left.size) { const next = [...left].filter(([, d]) => d === 0).map(([x]) => by(x)).sort((a, b) => a.x - b.x || a.y - b.y)[0]; if (!next) break; order.push(next); left.delete(next.id); own.filter(l => l.from === next.id).forEach(l => left.has(l.to) && left.set(l.to, left.get(l.to)! - 1)) }
    const paths: Nod[][] = [], walk = (x: string, p: Nod[]) => { if (paths.length >= 6) return; const nx = own.filter(l => l.from === x), q = [...p, by(x)]; nx.length ? nx.forEach(l => walk(l.to, q)) : paths.push(q) }; order.filter(x => !own.some(l => l.to === x.id)).forEach(x => walk(x.id, [])); out.push({ order, paths, links: own })
  }
  return out
}
const step = (n: Nod): Step => (n.item ? { v: n.item.value, l: n.item.label, k: n.item.clause ? 'law' : 'data' } : { v: 'Our note', l: (n.text || 'Empty card').slice(0, 90), k: 'note' })
export const orderedItems = (items: Item[], html: string) => { const ids = [...new Set([...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.chip')].map(e => e.getAttribute('data-id')))]; return [...items].sort((a, b) => { const x = ids.indexOf(a.id), y = ids.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) }) }

const key = (i: Item) => i.src.detail || i.src.label
export const sourceList = (items: Item[]) => [...new Set(items.map(key))]
const first = (t: string) => t.split(/(?<=[a-z0-9%)])\. (?=[A-Z])/)[0].replace(/\.$/, '') + '.'
const few = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n)
const VIA: Record<LinkTag, string> = { causes: 'Our team reads this as a result: ', barrier: 'A legal barrier follows. ', target: 'This is where the team would act. ' }
export const NONE: Record<SecId, string> = { context: '', chains: 'No data was saved to this note yet. Save any figure in the app to add it.', people: 'No community data was saved for this report.', law: 'No clause was saved to this note.', plan: 'Add an action in your note. Lines that start with a verb, such as “Ask” or “Visit”, appear here.' }
export function buildReport(title: string, html: string, nodes: Nod[], links: Link[], format: Format, tone: Tone): Report {
  const nets = chainsOf(nodes, links), inNet = nets.flatMap(c => c.order), loose = nodes.filter(n => !inNet.includes(n)), items = [...inNet.flatMap(n => (n.item ? [n.item] : [])), ...orderedItems(loose.flatMap(n => (n.item ? [n.item] : [])), html)], srcs = sourceList(items), ref = (i: Item) => `[${srcs.indexOf(key(i)) + 1}]`, notes = blocks(html).filter(b => b.type !== 'h'), chips = new Set(items.map(chipText)), page = notes.map(b => b.text).filter(t => !chips.has(t)), cards = loose.filter(n => n.text?.trim()).map(n => n.text!.trim()), own = [...page, ...cards], linked = inNet.filter(n => n.text?.trim()).map(n => n.text!.trim())
  const todo = [...linked, ...own].filter(t => DO.test(t)), seen = own.filter(t => !DO.test(t)), laws = items.filter(i => i.clause).map(i => ({ i, c: CLAUSES.find(c => c.n === i.clause)! })), people = items.filter(isPeople), facts = items.filter(i => !i.clause)
  const places = [...new Set(items.map(i => i.geo).filter((g): g is string => !!g && g !== 'IN'))].map(g => place(regionOf(g))), crimes = [...new Set(items.map(i => i.crime).filter((c): c is CrimeId => !!c && c !== 'all'))]
  const about = `${crimes.length === 1 && items.every(i => i.crime !== 'all') ? crimeOf(crimes[0]).label.toLowerCase() : 'crimes against women'} in ${places.length ? list(places.slice(0, 4)) : 'India'}`
  const lead = { csr: `This proposal asks for support to act on ${about}.`, pil: `This dossier sets out the record and the legal gaps on ${about}.`, audit: `This memo sets out what field teams should check on ${about}.`, brief: `This briefing sums up ${about}.` }[format]
  const basis = [facts.length && `${few(facts.length)} data point${facts.length > 1 ? 's' : ''} from cited sources`, laws.length && `${few(laws.length)} legal clause${laws.length > 1 ? 's' : ''}`, (own.length || linked.length) && 'our own field notes', nets.length && `${few(nets.length)} evidence chain${nets.length > 1 ? 's' : ''} our team connected`].filter(Boolean) as string[]
  const context = [`${lead}${basis.length ? ` It draws on ${list(basis)}.` : ''}`, ...(facts.length ? [facts.slice(0, 3).map(i => `${first(i.text)} ${ref(i)}`).join(' ')] : [])].join('\n')
  const say = (n: Nod, i: number, ls: Link[]) => { const via = ls.find(l => l.to === n.id && l.tag)?.tag; return n.item ? `${i === 0 ? '' : via ? VIA[via] : n.item.clause ? 'The law leaves a gap here. ' : 'Alongside this, '}${i && !via && !n.item.clause && /^(Of|In|Cases|Marital|Nationally|FIRs|Police)\b/.test(n.item.text) ? n.item.text[0].toLowerCase() + n.item.text.slice(1) : n.item.text} ${ref(n.item)}` : n.text?.trim() && !DO.test(n.text.trim()) ? `Our team noted: ${n.text.trim().replace(/[.]?$/, '.')}` : '' }
  const free = facts.filter(i => !isPeople(i) && !inNet.some(n => n.id === i.id)), chains = [...nets.map((c, k) => `- Chain ${k + 1}. ${c.order.map((n, i) => say(n, i, c.links)).filter(Boolean).join(' ')}`), ...free.map(i => `- ${nets.length ? 'Not connected: ' : ''}${i.text} ${ref(i)}`), ...seen.map(t => `- From our notes: ${t}`)].join('\n') || NONE.chains
  const related = laws.length ? [] : CLAUSES.filter(c => crimes.includes(c.crime)).slice(0, 2)
  const law = laws.length ? laws.map(({ i, c }) => (format === 'pil' || tone === 'legal' ? `${draftPara(c)} ${ref(i)}` : `- ${i.value}: ${i.text} ${ref(i)}`)).join('\n') : related.length ? [`No clause was saved to this note. ${related.length > 1 ? 'These are' : 'This is'} linked to the crimes above:`, ...related.map(c => `- ${c.bns === 'Omitted' || c.bns === 'Unchanged' ? c.ipc : c.bns}: ${c.harm}`)].join('\n') : NONE.law
  const extra = { csr: 'Fund legal aid that stays with each case after the FIR, and report progress every quarter.', pil: 'Attach certified copies of each cited table and check every section against the bare act before filing.', audit: 'Carry the case sheet from Field intake assist to each visit.', brief: '' }[format]
  const acts = [...new Set([...todo, ...items.map(i => i.act).filter((a): a is string => !!a), extra].filter(Boolean))]
  return { title: title || 'Untitled report', format, tone, secs: { context, chains, people: people.map(i => `- ${i.text} ${ref(i)}`).join('\n') || NONE.people, law, plan: acts.map(a => `- ${a}`).join('\n') || NONE.plan }, items, by: 'rules', warn: [], cost: {}, chains: nets.map(c => c.paths.map(p => p.map((n, i) => ({ ...step(n), via: i ? tagName(c.links.find(l => l.from === p[i - 1].id && l.to === n.id)?.tag) : '' })))), at: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) }
}
const isPeople = (i: Item) => /^community|^people/.test(i.id)
/* Adds one saved fact to a section, with its own citation. */
export function addTo(r: Report, sec: SecId, i: Item): Report {
  const items = r.items.some(x => x.id === i.id) ? r.items : [...r.items, i], n = sourceList(items).indexOf(key(i)) + 1, now = r.secs[sec], line = `- ${i.text} [${n}]`
  return { ...r, items, secs: { ...r.secs, [sec]: !now || now === NONE[sec] ? line : `${now}\n${line}` } }
}
export const addLine = (r: Report, sec: SecId, t: string): Report => ({ ...r, secs: { ...r.secs, [sec]: r.secs[sec] === NONE[sec] ? `- ${t}` : `${r.secs[sec]}\n- ${t}` } })
/* Keeps the first sentence of every paragraph, with its citation. Works offline. */
export const shorter = (t: string) => lines(t).map(l => { const pre = l.match(/^(- )?(Chain \d+\. |Not connected: |From our notes: )?/)![0], body = l.slice(pre.length), m = body.match(/^.*?[.!?](?:\s*\[\d+\])*(?=\s+[A-Z“]|$)/); return pre + (m ? m[0] : body) }).join('\n')
export const actionsOf = (r: Report) => lines(r.secs.plan).filter(l => l.startsWith('- ') ).map(l => l.slice(2))

const nums = (s: string) => new Set((s.replace(/\[\d+\]/g, ' ').match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => x.replace(/,/g, '')))
export const strange = (out: string, input: string) => { const have = nums(input); return [...nums(out)].filter(n => !have.has(n) && !(+n <= 5 && Number.isInteger(+n))) }
const STYLE = 'Write plain, direct English for an Indian NGO. Short sentences. No emojis, no marketing words, no headings inside a section. Say "registered cases", never imply that a falling count means less violence. Use only facts and numbers given below. If something is not given, leave it out.'
export const itemsText = (items: Item[]) => items.map(i => `[${sourceList(items).indexOf(key(i)) + 1}] ${i.text} (Source: ${i.src.detail || i.src.label})${i.rows ? ` Data: ${i.rows.map(r => `${r.label} ${r.value}`).join('; ')}` : ''}${i.act ? ` Suggested action: ${i.act}` : ''}`).join('\n')
const mapText = (nodes: Nod[], links: Link[], items: Item[]) => { const nm = (n: Nod) => (n.item ? `[${sourceList(items).indexOf(key(n.item)) + 1}] ${n.item.label}` : `Team note "${(n.text || '').trim()}"`); return chainsOf(nodes, links).map((c, i) => `Chain ${i + 1}: ${c.links.map(l => `${nm(c.order.find(n => n.id === l.from)!)} -> ${l.tag ? `(${tagName(l.tag)}) ` : ''}${nm(c.order.find(n => n.id === l.to)!)}`).join('; ')}`).join('\n') || '(no connections drawn)' }
const cardText = (nodes: Nod[]) => nodes.filter(n => n.text?.trim()).map(n => n.text!.trim()).join('\n')
const WRITE: Record<Format, string> = { csr: 'This is a grant proposal. In the plan, make clear what funding would pay for, without inventing amounts.', pil: 'This is a dossier for a court or the Law Commission. Write the law section as numbered petition-style paragraphs that name the constitutional articles given.', audit: 'This is a field audit memo. Say what each team should check, where, and against which register.', brief: 'This is a one-page briefing. Lead with what changed and what it means for the NGO.' }
const SOUND: Record<Tone, string> = { legal: 'Tone: institutional and legal, but plain.', donor: 'Tone: for a donor who is new to the subject.', field: 'Tone: direct instructions a field worker can act on.' }
const mapLine = (nodes: Nod[], links: Link[], items: Item[]) => mapText(nodes, links, items)
export const reportPrompt = (title: string, html: string, nodes: Nod[], links: Link[], items: Item[], f: Format, t: Tone, draft?: { what: string; now: string }) => `You are writing a cited report for a women's rights NGO in India. Format: ${formatName(f)}. ${WRITE[f]} ${SOUND[t]}\n${STYLE}\nThe team drew connections between data, law and notes, and named some of them (Causes, Legal barrier, Intervention target). Follow those chains: for each one, explain in two to four sentences how its cards relate and what follows for the NGO. A drawn connection is the team's view, not proof of cause, so do not claim that one thing caused another unless a note or source says so. Say where field notes support or conflict with the data. Put the matching source number, such as [2], after every claim taken from the numbered data. Mark anything from the notes as the team's own observation.\n\nNOTE TITLE: ${title || 'Untitled'}\nFIELD NOTES:\n${[plain(html), cardText(nodes)].filter(Boolean).join('\n') || '(none)'}\n\nCONNECTIONS:\n${mapLine(nodes, links, items)}\n\nNUMBERED DATA:\n${itemsText(items) || '(none)'}${draft ? `\n\nCURRENT DRAFT:\n${draft.now}\n\nREVISE THE DRAFT. Task: ${draft.what}` : ''}\n\nReturn only JSON: {"title": string, "context": string (2 to 4 sentences), "chains": string[] (one per chain, starting "Chain 1.", then anything not connected), "communities": string[], "law": string[], "plan": string[] (prioritised actions, no amounts)}`
export function fromClaude(v: unknown, base: Report, html: string, nodes: Nod[]): Report {
  const o = v as { title?: string; context?: string; chains?: string[]; communities?: string[]; law?: string[]; plan?: string[] }, bul = (a?: string[]) => (Array.isArray(a) ? a.filter(x => typeof x === 'string').map(x => `- ${x.replace(/^[-*]\s*/, '')}`).join('\n') : '')
  if (typeof o?.context !== 'string' || !Array.isArray(o.chains)) throw new Error('shape')
  const secs = { context: o.context, chains: bul(o.chains) || base.secs.chains, people: bul(o.communities) || base.secs.people, law: bul(o.law) || base.secs.law, plan: bul(o.plan) || base.secs.plan }
  return { ...base, title: typeof o.title === 'string' && o.title ? o.title : base.title, secs, by: 'claude', warn: strange(Object.values(secs).join('\n'), known(base, html, nodes)) }
}
export const known = (r: Report, html: string, nodes: Nod[]) => [itemsText(r.items), plain(html), cardText(nodes), r.title, ...(r.chains || []).map((_, i) => `Chain ${i + 1}`)].join('\n')
export const sectionPrompt = (r: Report, id: SecId, what: string) => `Edit one section of an NGO report: "${SECS.find(x => x[0] === id)![1]}". Format: ${formatName(r.format)}. ${SOUND[r.tone]} Task: ${what}\n${STYLE}\nKeep the source numbers such as [2] on every claim. Return only the section text. Start list items with "- ".\n\nSECTION:\n${r.secs[id]}\n\nNUMBERED DATA:\n${itemsText(r.items) || '(none)'}`
export const linkPrompt = (nodes: Nod[]) => `A women's rights NGO in India saved these cards. Suggest which card leads to which, so they form evidence chains: data, then the legal gap behind it, then what the team can do. Only connect cards about the same crime, place or law. Use "causes" only when a card itself says one thing led to another, "barrier" when the second card is a legal gap, "target" when the second card is something the NGO can do.\n\n${nodes.map((n, i) => `${i}: ${n.item ? n.item.text : `Team note: ${n.text}`}`).join('\n')}\n\nReturn only JSON: {"links": [{"from": number, "to": number, "tag": "causes" | "barrier" | "target"}]}`
export const linePrompt = (t: string, what: 'tight' | 'act') => `${what === 'tight' ? 'Tighten this text from an NGO note. Keep every fact and number.' : 'Turn this text from an NGO note into one action the NGO can take. One sentence, starting with a verb such as Ask, Visit, File or Train. Use only what the text says.'}\n${STYLE}\nReturn only the new text.\n\nTEXT:\n${t}`
export const refinePrompt = (what: string, note: string, items: Item[]) => `Edit this NGO note. Task: ${what}\n${STYLE}\nKeep every fact and number that is in the note. Do not add new ones except from the numbered data. Return only the edited note as plain text, with "## " before headings and "- " before list items.\n\nNOTE:\n${note}\n\nNUMBERED DATA:\n${itemsText(items) || '(none)'}`

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export const lines = (t: string) => t.split('\n').map(x => x.trim()).filter(Boolean)
export const sourcesOf = (r: Report) => sourceList(r.items)
export const figures = (r: Report) => r.items.map(i => ({ i, n: sourcesOf(r).indexOf(key(i)) + 1 })).filter((x): x is { i: Item & { rows: Row[] }; n: number } => !!x.i.rows && x.i.rows.length > 1)
const flat = (r: Report) => (r.chains || []).flatMap((c, i) => c.map((p, k) => ({ n: `${i + 1}${c.length > 1 ? 'abcdef'[k] : ''}`, p })))
const head = (r: Report, by = '') => `Prepared ${by && `by ${by}, `}${r.at}. ${formatName(r.format)}.`
const shared = (r: Report) => (r.split && r.split.total > 0 && r.split.rows.length && r.format !== 'pil' ? r.split : null)
const priced = (r: Report) => r.format !== 'pil' && actionsOf(r).length > 0
export const toMarkdown = (r: Report, by = '') => [`# ${r.title}`, head(r, by), ...SECS.flatMap(([id, t], k) => [`## ${k + 1}. ${t}`, ...(id === 'chains' && flat(r).length ? [flat(r).map(({ n, p }) => `Chain ${n}: ${p.map((s, i) => `${i ? (s.via ? ` → (${s.via}) ` : ' → ') : ''}${s.k === 'note' ? `“${s.l}”` : `${s.l} (${s.v})`}`).join('')}`).join('  \n')] : []), lines(r.secs[id]).join('\n'), ...(id === 'plan' && priced(r) ? [['| Activity | Cost |', '|---|---:|', ...actionsOf(r).map(a => `| ${a} | ${r.cost[a] || 'To be filled'} |`)].join('\n')] : []), ...(id === 'plan' && shared(r) ? [[`| Budget split, ${rupees(shared(r)!.total)} | Share | Amount | Main reason |`, '|---|---:|---:|---|', ...splitRows(shared(r)!).map(x => `| ${x.name} | ${x.share}% | ${x.amount} | ${x.why} |`)].join('\n')] : [])]), ...figures(r).flatMap(({ i, n }) => [`### ${i.label} [${n}]`, ['| | |', '|---|---:|', ...i.rows.map(x => `| ${x.label} | ${x.value} |`)].join('\n')]), `## ${SECS.length + 1}. Citations`, sourcesOf(r).map((s, i) => `${i + 1}. ${s}`).join('\n')].join('\n\n') + '\n'
export function toHtml(r: Report, by = '') {
  const sec = (t: string) => { let out = '', on = false; for (const l of lines(t)) { const b = /^- /.test(l); if (b && !on) out += '<ul>'; if (!b && on) out += '</ul>'; on = b; out += b ? `<li>${esc(l.slice(2))}</li>` : `<p>${esc(l)}</p>` } return out + (on ? '</ul>' : '') }
  const strip = flat(r).map(({ n, p }) => `<div class="ch"><small>Chain ${n}</small>${p.map((s, i) => `<div><em>${i ? `${s.via ? esc(s.via) : ''} &darr;` : ''}</em><span class="${s.k}"><b>${esc(s.v)}</b> ${esc(s.l)}</span></div>`).join('')}</div>`).join('')
  const fig = figures(r).map(({ i, n }) => { const mx = Math.max(...i.rows.map(x => x.num), 1); return `<figure><figcaption>${esc(i.label)} [${n}]</figcaption><table>${i.rows.map(x => `<tr><td>${esc(x.label)}</td><td class="b"><i class="${x.tex || 'solid'} ${x.tone || 'ink'}" style="width:${Math.max((x.num / mx) * 100, 1)}%"></i></td><td class="v">${esc(x.value)}</td></tr>`).join('')}</table></figure>` }).join('')
  const cost = priced(r) ? `<table class="cost"><tr><th>Activity</th><th>Cost</th></tr>${actionsOf(r).map(a => `<tr><td>${esc(a)}</td><td class="v">${esc(r.cost[a] || 'To be filled')}</td></tr>`).join('')}</table>` : '', s = shared(r), split = s ? `<h3>Budget split, ${esc(rupees(s.total))}</h3><table class="cost"><tr><th>Place</th><th>Share</th><th>Amount</th></tr>${splitRows(s).map(x => `<tr><td>${esc(x.name)}<br><small>${esc(x.why)}</small></td><td>${x.share}%</td><td class="v">${esc(x.amount)}</td></tr>`).join('')}<tr><td>Total</td><td>${added(s)}%</td><td class="v">${esc(rupees((s.total * added(s)) / 100))}</td></tr></table>` : ''
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.title)}</title><style>:root{--ink:#18181B;--mid:#52525B;--soft:#696970;--line:#E7E7E9;--crimson:#1D89FC;--amber:#B54708;--teal:#0F766E;--grey:#98A2B3;--violet:#BBDAFD;--wash:#F7FBFF}@page{size:A4;margin:16mm}h2,h3{break-after:avoid}p,li,tr,.ch{break-inside:avoid}body{font:14px/1.6 Inter,system-ui,sans-serif;color:var(--ink);max-width:680px;margin:48px auto;padding:0 24px}h1{font-size:24px;line-height:1.25;margin:0 0 4px}h2{font-size:16px;margin:32px 0 8px}.m,ol{color:var(--mid);font-size:12px}ul{padding-left:20px}li{margin:4px 0}figure{margin:20px 0;break-inside:avoid}figcaption{font-weight:600;font-size:13px;margin-bottom:8px}table{width:100%;border-collapse:collapse;font-size:12px}td,th{padding:8px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums;text-align:left}th{font-weight:400;color:var(--soft)}.cost{margin-top:16px}.cost td:last-child,.cost th:last-child{text-align:right;width:120px}.b{width:40%;padding:0 12px}.b i{--c:var(--ink);display:block;height:8px;box-sizing:border-box;border-radius:2px;background:var(--c)}.b .crimson{--c:var(--crimson)}.b .amber{--c:var(--amber)}.b .teal{--c:var(--teal)}.b .grey{--c:var(--grey)}.b .dash{background:none;border:1px dashed var(--c)}.b .hatch{background:linear-gradient(135deg,var(--c) 16%,transparent 16% 50%,var(--c) 50% 66%,transparent 66%) 0 0/8px 8px}.v{text-align:right;font-weight:600}.ch{margin:12px 0 20px;break-inside:avoid}.ch small{color:var(--soft)}.ch div{display:grid;grid-template-columns:124px 1fr;align-items:center;gap:12px;margin-top:4px}.ch em{text-align:right}.ch span{border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:12px;color:var(--mid);line-height:1.4}.ch b{color:var(--ink);margin-right:8px}.ch .law{border-color:var(--crimson)}.ch .note{background:var(--wash);border-color:var(--violet)}.ch em{color:var(--soft);font-style:normal;font-size:12px}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{margin:0;max-width:none;padding:0}}</style></head><body><h1>${esc(r.title)}</h1><p class="m">${esc(head(r, by))}</p>${SECS.map(([id, t], k) => `<h2>${k + 1}. ${t}</h2>${id === 'chains' ? strip : ''}${sec(r.secs[id])}${id === 'chains' ? fig : ''}${id === 'plan' ? cost + split : ''}`).join('')}<h2>${SECS.length + 1}. Citations</h2><ol>${sourcesOf(r).map(s => `<li>${esc(s)}</li>`).join('')}</ol></body></html>`
}
