import { useState } from 'react'
import { ArrowLeftRight, Building2, ChartColumn, ChartLine, Gauge, Layers, Scale, Table2, Users, type LucideIcon } from 'lucide-react'
import { useApp, CITIES, INDIA, STATES, change, fmt, pct, regionOf, unit, yoy, type Region } from '../store'
import { versusItem } from '../items'
import { SRC, type CrimeId } from '../data/content'
import { Big, Card, Key, Move, Yr } from '../Cards'
import { Against, Lines, Pairs, Sw, type Pair } from '../Duo'
import Drop from '../Drop'
import { Pick, S14, Screen } from '../ui'
import { CHIP, Closest, CrimePicks, Export, PLACES, caseCount, caseRate, caseRateText } from './bits'

/* One figure for both states. f prints a value, g prints a difference. India is there when a national figure means the same thing. */
/* The page is drawn in one blue: bright for the first state, deep for the second. So a measure has no colour of its own. */
interface Fig { k: string; x: number | null; y: number | null; f: (n: number) => string; g?: (n: number) => string; w?: (d: number) => string; dp: number; india?: number; on?: boolean; flat?: boolean }
const p1 = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`, pts = (n: number) => `${n.toFixed(1)} pts`, r2 = (n: number) => n.toFixed(2), part = (n: number, d: number) => (d ? (n / d) * 100 : null)
/* Taken from the rounded figures, so the difference always agrees with the two numbers beside it. */
const gapOf = (q: Fig) => { if (q.x == null || q.y == null) return 'n/a'; const m = 10 ** q.dp, d = (Math.round(q.x * m) - Math.round(q.y * m)) / m; return !d ? 'Same' : q.w ? q.w(d) : `${d > 0 ? '+' : '−'}${(q.g || q.f)(Math.abs(d))}` }
const WORDS = (c: CrimeId) => (c === 'marital' ? 'Cruelty cases' : `${CHIP[c]} cases`)
const rank = (r: Region, by: (s: Region) => number) => [...STATES].sort((p, q) => by(q) - by(p)).indexOf(r) + 1
const known = (r: Region) => { const t = Object.values(r.prox).reduce((p, q) => p + q, 0); return part(t - r.prox.unknown, t) }
const citiesOf = (r: Region) => CITIES.filter(c => c.st === r.code).sort((p, q) => q.rate - p.rate)

export function figures(A: Region, B: Region, c: CrimeId): [string, Fig[]][] {
  const both = (k: string, v: (r: Region) => number | null, f: (n: number) => string, o: Partial<Fig> = {}): Fig => ({ k, x: v(A), y: v(B), f, dp: f === fmt || f === String ? 0 : f === r2 ? 2 : 1, ...o }), of36 = (n: number) => `${n} of 36`, places = { dp: 0, flat: true, w: (d: number) => `${Math.abs(d)} ${Math.abs(d) === 1 ? 'place' : 'places'} ${d < 0 ? 'higher' : 'lower'}` }, move = (n: number) => (Math.abs(n) < 0.05 ? 'No change' : pct(n, true)), dec = (n: number) => n.toFixed(c === 'all' || c === 'acid' ? 1 : 2)
  const type = (k: string, v: (r: Region) => number, on = false) => both(k, r => v(r) / r.pop, r2, { india: v(INDIA) / INDIA.pop, on })
  return [
    ['Cases', [both(c === 'all' ? 'Cases in 2024' : `${WORDS(c)} in 2024`, r => caseCount(r, c), fmt), both(`Per ${unit(c)} women`, r => caseRate(r, c), dec, { dp: c === 'all' || c === 'acid' ? 1 : 2, india: caseRate(INDIA, c) }), both('Share of India', r => part(caseCount(r, c), caseCount(INDIA, c)), p1, { g: pts }), both('Rank by cases', r => rank(r, s => caseCount(s, c)), of36, places), both('Rank by rate', r => rank(r, s => caseRate(s, c)), of36, places), both(c === 'all' ? 'Since 2022' : 'All crimes, since 2022', change, move, { g: pts, flat: true }), both(c === 'all' ? 'Since 2023' : 'All crimes, since 2023', yoy, move, { g: pts, flat: true })]],
    ['Police and courts, all crimes', [both('Chargesheeted', r => r.cs, p1, { g: pts, india: INDIA.cs }), both('Trials finished', r => part(r.done, r.court), p1, { g: pts, india: part(INDIA.done, INDIA.court)! }), both('Convicted', r => r.conv, p1, { g: pts, india: INDIA.conv! }), both('Pending', r => r.pend, p1, { g: pts, india: INDIA.pend }), both('Cases waiting', r => r.pendN, fmt)]],
    ['Crime types, per lakh women', [type('Cruelty by husband', r => r.cruelty, c === 'dowry' || c === 'marital'), type('Dowry deaths', r => r.dowryDeaths, c === 'dowry'), type('Rape', r => r.crime.rape, c === 'rape'), type('Girls, POCSO', r => r.pocso), type('Cyber', r => r.crime.cyber, c === 'cyber'), type('Trafficking', r => r.crime.trafficking, c === 'trafficking'), type('Acid', r => r.crime.acid, c === 'acid')]],
    ['Rape survivors', [both('Knew the accused', known, p1, { g: pts, india: known(INDIA)! }), both('SC (Dalit)', r => part(r.sc.rapeW, r.rapeW), p1, { g: pts, india: part(INDIA.sc.rapeW, INDIA.rapeW)! }), both('ST (Adivasi)', r => part(r.st.rapeW, r.rapeW), p1, { g: pts, india: part(INDIA.st.rapeW, INDIA.rapeW)! })]],
    ['Cities above 1 million', [both('Cities counted', r => citiesOf(r).length, String), both('Highest rate per lakh', r => citiesOf(r)[0]?.rate ?? null, n => n.toFixed(1))]],
  ]
}
const GROUP: LucideIcon[] = [ChartColumn, Scale, Layers, Users, Building2]
/* Both states on one bar, so the bigger share shows at a glance. Ranks and falls have no share to draw. */
const Split = ({ q }: { q: Fig }) => q.flat || q.x == null || q.y == null || q.x + q.y <= 0 ? null : <i className="split" aria-hidden="true"><s className="a" style={{ flexGrow: q.x }} /><s className="b" style={{ flexGrow: q.y }} /></i>
const toPair = (q: Fig): Pair => ({ k: q.k, a: q.x, b: q.y, va: q.x == null ? 'n/a' : q.f(q.x), vb: q.y == null ? 'n/a' : q.f(q.y), d: gapOf(q), india: q.india, vi: q.india == null ? undefined : q.f(q.india), on: q.on })
const top = (l: Fig[]) => Math.max(...l.flatMap(q => [q.x ?? 0, q.y ?? 0, q.india ?? 0]), 0.01)
function verdict(A: Region, B: Region, c: CrimeId) {
  const x = caseCount(A, c), y = caseCount(B, c), p = caseRate(A, c), q = caseRate(B, c), what = c === 'all' ? 'cases' : WORDS(c).toLowerCase()
  if (x === y) return `Both recorded ${fmt(x)} ${what}${p === q ? '' : `, but ${p > q ? A.name : B.name} has the higher rate`}`
  const more = x > y ? A : B, same = p === q, high = x > y ? p > q : q > p
  return `${more.name} has ${fmt(Math.abs(x - y))} more ${what}${same ? ', at the same rate' : high ? ' and a higher rate' : ', but a lower rate'}`
}

export default function Compare() {
  const a = useApp(), [x, y] = a.duo, A = regionOf(x), B = regionOf(y), c: CrimeId = a.crime, [mode, setMode] = useState<'n' | 'i'>('n'), names: [string, string] = [A.name, B.name]
  const all = figures(A, B, c), get = (t: string) => all.find(([k]) => k.startsWith(t))![1], court = get('Police').filter(q => q.k !== 'Cases waiting'), types = get('Crime types'), rape = get('Rape'), rx = caseRate(A, c), ry = caseRate(B, c), high = rx >= ry ? A : B, ca = citiesOf(A).slice(0, 3), cb = citiesOf(B).slice(0, 3), most = Math.max(0.01, ...[...ca, ...cb].map(t => t.rate))
  const key: [string, string][] = [['k-tick', 'India']], pick = (i: 0 | 1) => (g: string) => a.setDuo(i ? x : g, i ? g : y)
  return <Screen v="compare" here="State comparison" title="State comparison" sub={c === 'marital' ? 'Marital rape, excluded by law' : `${c === 'all' ? 'Crimes against women' : CHIP[c]}, 2024`} filters={<><CrimePicks /><Export list={[A, B]} name="comparison" /></>}>
    <div className="stick"><div className="duobar" role="group" aria-label="States to compare"><span><Sw /><Drop bare label="First state" value={x} onChange={pick(0)} options={PLACES.filter(p => p.v !== y)} /></span><button className="icon" aria-label="Swap the two states" title="Swap" onClick={() => a.setDuo(y, x)}><ArrowLeftRight {...S14} /></button><span><Sw b /><Drop bare label="Second state" value={y} onChange={pick(1)} options={PLACES.filter(p => p.v !== x)} /></span><p aria-live="polite">{verdict(A, B, c)}</p></div></div>
    <Closest /><div className="g12">
      <Card className="c8 lined yearsc" icon={ChartLine} hue="blue" title={c === 'all' ? 'Three years' : 'Three years, all crimes'} src={SRC.caw} note="The BNS replaced the IPC on 1 July 2024, so the dashed part is not fully comparable" item={versusItem(A, B)} right={<Pick label="Scale" value={mode} set={setMode} items={[['n', 'Cases'], ['i', 'Growth', undefined, 'Both states start at 100 in 2022']]} />}>
        <dl className="facts"><div><dt><Sw />{A.name}</dt><dd>{fmt(A.y[2])}<Move v={change(A)} /></dd></div><div><dt><Sw b />{B.name}</dt><dd>{fmt(B.y[2])}<Move v={change(B)} /></dd></div><div><dt>Difference</dt><dd>{fmt(Math.abs(A.y[2] - B.y[2]))}</dd></div></dl>
        <Lines a={A.y} b={B.y} names={names} index={mode === 'i'} /></Card>
      <Card className="c4 lined" icon={Gauge} hue="blue" title="Rate" src={SRC.heads} note={`Cases per ${unit(c)} women. A rate allows for population, so it is the fair way to compare two states`}><Big v={Math.abs(rx - ry).toFixed(c === 'all' || c === 'acid' ? 1 : 2)} unit={rx === ry ? `Same rate per ${unit(c)} women` : `more per ${unit(c)} women in ${high.name}`} /><Against rows={[{ name: A.name, n: rx, v: caseRateText(A, c) }, { name: B.name, n: ry, v: caseRateText(B, c) }]} india={caseRate(INDIA, c)} vi={caseRateText(INDIA, c)} /></Card>
      <Card className="c6 lined" icon={Scale} hue="blue" title="Police and courts" src={SRC.court} note="All crimes. Chargesheets are a share of cases police finished. Convictions are a share of finished trials" right={<Key items={key} />}><Pairs label="Police and courts" rows={court.map(toPair)} max={100} names={names} /></Card>
      <Card className="c6 lined" icon={Users} hue="blue" title="Rape survivors" src={SRC.caste} note="Women over 18. NCRB prints no OBC or General split" right={<Key items={key} />}><Pairs label="Rape survivors" rows={rape.map(toPair)} max={100} names={names} /></Card>
      <Card className="c12 lined" icon={Layers} hue="blue" title="Crime types" src={SRC.heads} note="Cases per lakh women" right={<Key items={key} />}><Pairs two label="Crime types, per lakh women" rows={types.map(toPair)} max={top(types)} names={names} /></Card>
      <Card className="c12 lined" icon={Building2} hue="blue" title="Cities" src={SRC.metro} note="Cases per lakh women, up to three cities a state. Cities of 1 to 2 million use the 2022 table, the latest found"><div className="twins">{([[A, ca], [B, cb]] as const).map(([r, l], i) => <section key={r.code}><h3><Sw b={i === 1} />{r.name}</h3>{l.length ? <Pairs label={`Cities in ${r.name}, cases per lakh women`} rows={l.map(t => ({ k: t.name, [i ? 'b' : 'a']: t.rate, [i ? 'vb' : 'va']: t.rate.toFixed(1), d: <Yr y={t.year} /> }))} max={most} names={names} /> : <p className="none">NCRB prints no city figures for {r.name}.</p>}</section>)}</div></Card>
      <Card className="c12 lined vs" icon={Table2} title="Every figure" src={SRC.caw} note={`Difference is ${A.name} minus ${B.name}. The square shows which state is higher`} item={versusItem(A, B)}><table className="tab"><thead><tr><th>Measure</th><th><Sw />{A.name}</th><th><Sw b />{B.name}</th><th className="c-split"><span className="sr">Side by side</span></th><th title={`${A.name} minus ${B.name}`}>Difference</th></tr></thead>{all.map(([t, l], g) => { const Ic = GROUP[g]; return <tbody key={t}><tr className="gr"><th colSpan={5} scope="rowgroup"><i className="ico blue"><Ic size={14} strokeWidth={1.75} /></i>{t}</th></tr>{l.map(q => <tr key={q.k}><td>{q.k}</td><td>{q.x == null ? 'n/a' : q.f(q.x)}</td><td>{q.y == null ? 'n/a' : q.f(q.y)}</td><td className="c-split"><Split q={q} /></td><td>{q.x != null && q.y != null && gapOf(q) !== 'Same' && <Sw b={q.w ? q.x > q.y : q.y > q.x} />}{gapOf(q)}</td></tr>)}</tbody> })}</table></Card></div></Screen>
}
