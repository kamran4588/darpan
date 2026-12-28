import { INDIA, isAudit, change, pct, regionOf, type Nod } from './store'
import { CLAUSES, TICKER, type CrimeId } from './data/content'
import { clauseItem, communityItem, funnelItem, sheetItem, updateItem, type Item } from './items'
import type { SecId } from './report'

export interface Hole { id: string; title: string; why: string; sec: SecId; item: Item }
const LINKED: Partial<Record<CrimeId, number>> = { acid: 5, cyber: 5, rape: 4, trafficking: 8, marital: 1 }
/* Looks at what was saved and names what a reader would ask for next. Rules only, so it works offline and never guesses. */
export function holes(nodes: Nod[]): Hole[] {
  const items = nodes.flatMap(n => (n.item ? [n.item] : [])), has = (id: string) => items.some(i => i.id === id), text = items.map(i => i.text).join(' '), geos = [...new Set(items.map(i => i.geo).filter((g): g is string => !!g && g !== 'IN'))].map(regionOf), crimes = [...new Set(items.map(i => i.crime).filter((c): c is CrimeId => !!c && c !== 'all'))], out: Hole[] = [], add = (h: Hole) => { if (!has(h.item.id) && !out.some(x => x.item.id === h.item.id)) out.push(h) }
  if (!items.length) return []
  for (const r of geos) if (isAudit(r) && !text.includes(`${r.cs.toFixed(1)}%`)) add({ id: `cs-${r.code}`, title: 'Chargesheet rate missing', why: `You cite ${r.name}, where FIRs fell ${pct(-change(r))}, but not its ${pct(r.cs)} chargesheet rate against ${pct(INDIA.cs)} for India.`, sec: 'chains', item: sheetItem(r) })
  if ((crimes.includes('marital') || items.some(i => i.clause === 1)) && !has('clause-1')) add({ id: 'law-1', title: 'The clause is missing', why: 'You saved marital rape data without the exception that keeps it out of the law.', sec: 'law', item: clauseItem(CLAUSES[0]) })
  if (has('clause-1') && !text.includes('12 January 2027') && !text.includes('Supreme Court opens final hearings')) add({ id: 'date', title: 'Hearing date missing', why: 'You saved BNS 63, Exception 2. Add the 12 January 2027 Supreme Court hearing.', sec: 'law', item: updateItem(TICKER[0]) })
  if (!items.some(i => /^community/.test(i.id))) { const r = geos.find(g => g.rapeW > 0) || (geos.length ? null : INDIA); if (r) add({ id: 'people', title: 'No community data', why: `Section 3 is empty. Add the SC and ST figures for ${r.code === 'IN' ? 'India' : r.name}.`, sec: 'people', item: communityItem(r) }) }
  for (const c of crimes) { const n = LINKED[c], cl = n && CLAUSES.find(x => x.n === n); if (cl && !items.some(i => i.clause === n)) add({ id: `law-${n}`, title: 'No legal barrier linked', why: `${cl.title}. This clause is linked to the crime you saved.`, sec: 'law', item: clauseItem(cl) }) }
  for (const r of geos) if (!items.some(i => i.id === `funnel-${r.code}-all`)) add({ id: `courts-${r.code}`, title: 'Court record missing', why: `Say what happens after the FIR in ${r.name}: ${pct(r.pend)} of its cases are pending in court.`, sec: 'chains', item: funnelItem(r, 'all') })
  return out.slice(0, 3)
}
