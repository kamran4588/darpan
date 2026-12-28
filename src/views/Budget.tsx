import { useEffect, useState } from 'react'
import { Download, FileText, Plus, RotateCcw, Send, Wallet, X } from 'lucide-react'
import { useApp, INDIA, regionOf } from '../store'
import { useTeam } from '../team'
import { added, amount, byRule, parts, rupees, splitRows, type Split } from '../split'
import { formatName, sourcesOf } from '../report'
import { PLACES } from '../Place'
import Drop from '../Drop'
import { S14, Side } from '../ui'
import { Shape } from './bits'

/* The finished split, as it appears in the report and in a shared card. */
export const SplitTable = ({ s }: { s: Split }) => <table className="cost splitt"><thead><tr><th>Place</th><th>Share</th><th>Amount</th></tr></thead><tbody>{splitRows(s).map(r => <tr key={r.code}><td>{r.name}<small>{r.why}</small></td><td>{r.share}%</td><td>{r.amount}</td></tr>)}<tr className="sum1"><td>Total</td><td>{added(s)}%</td><td>{rupees((s.total * added(s)) / 100)}</td></tr></tbody></table>

/* Sends the current report, with its budget, to a channel the user picks. */
export function ShareMenu({ onReport }: { onReport?: () => void }) {
  const a = useApp(), t = useTeam(), r = a.note.report
  return <Drop label="Share to team" align="right" bare icon={<Send {...S14} />} wide={232} acts={r ? t.channels.map(c => ({ l: `#${c.name}`, icon: <Send {...S14} />, off: !t.canWrite || t.state !== 'ready', run: async () => { if (await t.share(c.id, { title: r.title, format: formatName(r.format), tone: r.tone, at: r.at, secs: r.secs, sources: sourcesOf(r), split: a.note.split })) a.toast(`Shared to #${c.name}`, () => { t.open(c.id); a.go('team') }, 'Open the chat') } })) : [{ l: 'Build the report first', icon: <FileText {...S14} />, run: () => onReport?.() }]} />
}
const fromNote = (l: { geo?: string }[]) => [...new Set(l.map(i => i.geo).filter((g): g is string => !!g && g !== 'IN'))]
export function BudgetSide() {
  const a = useApp(), s = a.note.split, codes = s?.rows.map(r => r.code) || fromNote(a.items), r = codes.length ? regionOf(codes[0]) : null
  return <Side title="How it is worked out" className="tray knows"><section><p>Each state is scored on three facts from NCRB 2024, against India. The three count the same, and a higher score gets a bigger share.</p>{r && <><h3 className="mt1">{r.name}, as an example</h3><ul>{parts(r).map(p => <li key={p.k} className={p.hue}><span className="hq" /><span>{p.k}</span><em>{p.x.toFixed(2)}</em></li>)}</ul><p className="fine">1.00 is the same as India. Above 1 is worse.</p></>}</section>
    <section><h3>What it leaves out</h3><p>Population, travel and local costs, and how much your team can take on. Change any share you disagree with.</p></section></Side>
}
export default function Budget() {
  const a = useApp(), n = a.note, codes = fromNote(a.items), s: Split = n.split || { total: 0, rows: byRule(codes) }, [text, setText] = useState(s.total ? rupees(s.total).slice(1) : ''), [bad, setBad] = useState(false), sum = added(s), put = (x: Partial<Split>) => a.edit({ split: { ...s, ...x } })
  useEffect(() => { setText(n.split?.total ? rupees(n.split.total).slice(1) : ''); setBad(false) }, [n.id])
  const type = (v: string) => { setText(v); const x = amount(v); setBad(!!v.trim() && x == null); put({ total: x || 0 }) }, codesNow = s.rows.map(r => r.code)
  const change = (l: string[]) => put(s.own ? { rows: l.map(c => s.rows.find(r => r.code === c) || { code: c, share: 0 }) } : { rows: byRule(l) })
  const csv = () => a.saveFile('budget-split.csv', '\ufeff' + [['Place', 'Share, %', 'Amount, rupees', 'Main reason'], ...splitRows(s).map((r, i) => [r.name, r.share, Math.round((s.total * s.rows[i].share) / 100), r.why])].map(l => l.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
  return <div className="budget"><div className="sheetbar"><span>{s.own ? 'Shares changed by you' : 'Shares set by the rule'}</span>{s.own && <button className="textb2" onClick={() => put({ rows: byRule(codesNow), own: false })}><RotateCcw {...S14} />Use the rule</button>}<button className="textb2" disabled={!s.rows.length || !s.total} onClick={csv}><Download {...S14} />Spreadsheet</button><ShareMenu onReport={() => a.setMode('report')} /></div>
    <div className="bbody"><label className="bfield"><span>Program budget</span><div><Wallet size={16} strokeWidth={1.5} /><i>₹</i><input value={text} inputMode="text" placeholder="50 lakh" aria-invalid={bad} aria-describedby="bh" onChange={e => type(e.target.value)} onBlur={() => { if (s.total) setText(rupees(s.total).slice(1)) }} /></div><small id="bh" className={bad ? 'warn' : ''}>{bad ? 'Type an amount, such as 50 lakh or 1.5 crore' : 'You set the amount. The app never suggests one'}</small></label>
      {s.rows.length ? <div className="brows" role="table" aria-label="Budget by place"><div role="row" className="bhead"><span role="columnheader">Place</span><span role="columnheader">Share</span><span role="columnheader">Amount</span><span role="columnheader">Main reason</span><span /></div>
        {splitRows(s).map((r, i) => <div role="row" key={r.code} className="brow"><span role="cell" className="who1"><Shape code={r.code} /><span><b>{r.name}</b><small>{r.why}</small></span></span><span role="cell" className="bshare"><i><s style={{ width: `${Math.min(100, r.share)}%` }} /></i><label><input value={String(r.share)} inputMode="numeric" aria-label={`Share for ${r.name}, percent`} onChange={e => { const v = Math.min(100, parseInt(e.target.value.replace(/\D/g, '') || '0', 10)); put({ own: true, rows: s.rows.map((x, j) => (j === i ? { ...x, share: v } : x)) }) }} />%</label></span><b role="cell">{s.total ? r.amount : 'Set a budget'}</b><span role="cell"><em className={`pill ${r.hue}`}>{r.why}</em></span><button className="icon" aria-label={`Remove ${r.name}`} onClick={() => change(codesNow.filter(c => c !== r.code))}><X {...S14} /></button></div>)}
        {sum !== 100 && <p className="warn" role="alert">The shares add up to {sum}%. {sum < 100 ? `${100 - sum}% is not given out yet.` : `Take ${sum - 100}% off to fit the budget.`}</p>}</div>
        : <div className="empty2"><i className="ico blue"><Wallet size={20} strokeWidth={1.5} /></i><h2>No places yet</h2><p>Add a state below. States you save to your notes are added for you.</p></div>}
      <div className="bfoot"><Drop label="Add a state" holder="Add a state" icon={<Plus {...S14} />} wide={264} value="" onChange={c => change([...codesNow, c])} options={[{ v: '', l: 'Add a state' }, ...PLACES.filter(p => !codesNow.includes(p.v))].slice(1)} />{s.total > 0 && s.rows.length > 0 && <button className="bt" onClick={() => { a.edit({ split: s }); a.setMode('report') }}>See it in the report</button>}</div>
      <p className="fine">A starting point for your discussion, not a recommendation on its own. India’s own figures: {INDIA.rate} cases per lakh women, {INDIA.cs}% chargesheeted, {INDIA.pend}% waiting in court.</p></div></div>
}
