import { Search } from 'lucide-react'
import Drop from './Drop'
import { useApp, STATES } from './store'

const UT = ['AN', 'CH', 'DN', 'DL', 'JK', 'LA', 'LD', 'PY']
export const PLACES = [...STATES].sort((x, y) => +UT.includes(x.code) - +UT.includes(y.code) || x.name.localeCompare(y.name)).map(s => ({ v: s.code, l: s.name, group: UT.includes(s.code) ? 'ut' : 'state' }))
/* The state search in the top bar of every screen. On pages without a state of their own it opens the state page. */
export function PlaceSearch() {
  const a = useApp(), scoped = a.view === 'home' || a.view === 'state' || a.view === 'ask' || a.view === 'help' || (a.per && a.view === 'law') || (a.view === 'funnel' && a.tab !== 'updates')
  return <div className="place"><Drop label="State" icon={<Search size={14} strokeWidth={1.5} />} holder="Search a state" wide={264} align="right" value={a.geo === 'IN' ? '' : a.geo} onChange={g => (scoped || !g ? a.setGeo(g || 'IN') : a.go('state', { geo: g }))} options={[{ v: '', l: 'All India', group: 'in' }, ...PLACES]} /></div>
}
