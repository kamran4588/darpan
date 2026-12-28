import { ArrowLeftRight, Bookmark, Download, Map as MapIcon } from 'lucide-react'
import Drop from '../Drop'
import { useApp, STATES, change, countFor, rateFor, rateText, regionOf, unit, type Region } from '../store'
import { CRIMES, crimeOf, type CrimeId } from '../data/content'
import { flag, snapshotItem } from '../items'
import { Outline } from '../Land'
import { useAuth } from '../auth'
import { TAGRULE, deficit, thin } from '../split'
import { Chip, Info, Pick, S14 } from '../ui'

export const CHIP: Record<CrimeId, string> = { all: 'All crimes', dowry: 'Dowry', cyber: 'Cyber', acid: 'Acid', rape: 'Rape', trafficking: 'Trafficking', marital: 'Marital rape' }
export { PLACES } from '../Place'
/* No state can record marital rape, so there is nothing to count. The pages that compare states show the closest charge a wife can bring instead, and say so. */
export const Closest = () => { const a = useApp(); return a.crime === 'marital' ? <p className="notice law1">No FIR can be filed for marital rape in any state. The figures here are cruelty by a husband, BNS 85, the closest charge.</p> : null }
export const caseCount = (r: Region, c: CrimeId) => (c === 'marital' ? r.cruelty : countFor(r, c)!), caseRate = (r: Region, c: CrimeId) => (c === 'marital' ? Math.round((r.cruelty / r.pop) * 100) / 100 : rateFor(r, c)!), caseRateText = (r: Region, c: CrimeId) => (c === 'marital' ? caseRate(r, c).toFixed(2) : rateText(r, c))
/* The crime switcher: the same seven choices on every page that counts crimes. */
export const CrimePicks = () => { const a = useApp(); return <Pick label="Crime" className="crimes" value={a.crime} set={a.setCrime} items={CRIMES.map(c => [c.id, CHIP[c.id], undefined, c.label])} /> }
export const On = () => { const a = useApp(); return <>{a.cmp && a.cmp !== 'IN' && <Chip off={() => a.setCmp('')}>{`Comparing ${regionOf(a.cmp).name}`}</Chip>}</> }
/* Saves the figures behind the page as a spreadsheet. */
export function Export({ list = STATES, name = 'states' }: { list?: Region[]; name?: string }) {
  const a = useApp(), c = a.crime === 'marital' ? 'all' : a.crime
  const run = () => { const q = (s: unknown) => `"${String(s ?? '').replace(/"/g, '""')}"`, L = [['State', 'Cases 2022', 'Cases 2023', 'Cases 2024', 'Per lakh women', 'Change since 2022, %', 'Chargesheeted, %', 'Pending in court, %', 'Convicted, % of trials', ...(c === 'all' ? [] : [`${crimeOf(c).label}, 2024`, `${crimeOf(c).label}, per ${unit(c)} women`]), ...(a.crime === 'marital' ? ['Cruelty by a husband, 2024', 'Cruelty by a husband, per lakh women'] : []), 'Source'], ...list.map(r => [r.name, ...r.y, r.rate, change(r).toFixed(1), r.cs, r.pend, r.conv, ...(c === 'all' ? [] : [countFor(r, c), rateText(r, c)]), ...(a.crime === 'marital' ? [r.cruelty, caseRateText(r, 'marital')] : []), 'NCRB, Crime in India 2024'])]; a.saveFile(`darpan-${name}.csv`, '\ufeff' + L.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv;charset=utf-8') }
  return <><i className="vr" aria-hidden="true" /><button className="bt xout" onClick={run} title="Save these figures as a spreadsheet"><Download {...S14} />Export</button></>
}
/* A state's outline on a small grey tile, so a row can be found by shape. It turns blue under the pointer, never before. */
export const TAGH: Record<string, string> = { 'Reporting anomaly': 'amber', Rising: 'red', Epicentre: 'violet' }
/* Where cases are many and help is thin. An NGO uses it to choose where to work, so it stays in the NGO workspace. */
export const Deficit = ({ r }: { r: Region }) => { const a = useApp(); return !a.per && deficit(r) ? <span className="tagi"><em className={'pill ' + (thin(r) ? 'red' : 'amber')}>{thin(r) ? 'High deficit, low support' : 'High deficit'}</em><Info label="What this tag means" t={TAGRULE} /></span> : null }
export const Group1 = ({ r }: { r: Region }) => { const a = useApp(), f = flag(r); return f && !(a.per && f[0] === 'Reporting anomaly') ? <em className={`pill ${TAGH[f[0]]}`}>{f[0] === 'Reporting anomaly' ? 'To check' : f[0]}</em> : null }
export const Shape = ({ code }: { code: string }) => <i className="shape" aria-hidden="true"><Outline code={code} /></i>
export const RowMenu = ({ r }: { r: Region }) => { const a = useApp(), { user } = useAuth(), i = snapshotItem(r), book = a.per ? 'bookmarks' : 'notes'; return <Drop dots label={`Actions for ${r.name}`} align="right" wide={208} acts={[{ l: 'Open state map', icon: <MapIcon {...S14} />, run: () => a.go('state', { geo: r.code }) }, ...(a.per ? [] : [{ l: a.cmp === r.code ? 'Stop comparing' : a.cmp ? `Compare with ${regionOf(a.cmp).name}` : 'Compare', icon: <ArrowLeftRight {...S14} />, run: () => a.compare(r.code) }]), ...(a.per && !user ? [] : [{ l: a.has(i.id) ? `Remove from ${book}` : `Save to ${book}`, icon: <Bookmark {...S14} />, run: () => a.toggle(i) }])]} /> }
