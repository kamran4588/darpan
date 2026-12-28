import { Book, Bookmark, CalendarClock, CircleSlash, Clipboard, FileChartColumn, FileText, Filter, Flag, Gavel, GitCompareArrows, House, LayoutGrid, LifeBuoy, List, LockOpen, Map as MapIcon, MessageSquare, MessagesSquare, PenLine, Scale, Table2, TrendingDown, Users, Wallet, Workflow, type LucideIcon } from 'lucide-react'
import { GROUPS, type Ctx, type Legal } from './store'
import type { Workspace } from './auth'
import { CLAUSES } from './data/content'
import type { Hue } from './Cards'
import { APP } from './ui'

export interface Sub { t: string; n?: number; alert?: boolean; on: boolean; go: () => void }
export interface Line { k: string; t: string; icon: LucideIcon; hue: Hue; n?: number; dot?: boolean; on: boolean; go: () => void; subs?: Sub[] }
export type Group = [string, Line[]]
/* The whole side menu, decided only by the workspace that is open. Every page reads this one list, so a group always shows all its links, and a group with none is never drawn. */
export function navFor(ws: Workspace, a: Ctx, signedIn: boolean, waiting: number): { groups: Group[]; ask: Line; sources: Line } {
  const at = !a.drawer, home = at && a.view === 'home', st = at && (a.view === 'state' || a.view === 'states'), odd = a.view === 'states' && a.group === 'audit', fu = at && a.view === 'funnel', no = at && a.view === 'notes', law = at && a.view === 'law'
  const ask: Line = { k: 'ask', t: `Ask ${APP} AI`, icon: MessageSquare, hue: 'violet', on: at && a.view === 'ask', go: () => a.open('ask', { attach: '' }) }
  /* A citizen gets four plain pages. The NGO workspace keeps its four groups. */
  const menu: Group[] = ws === 'personal' ? [['', [{ k: 'home', t: 'Explore data', icon: House, hue: 'blue', on: home, go: () => a.go('home') }, { k: 'states', t: 'State safety', icon: MapIcon, hue: 'teal', on: st, go: () => a.go('states', { geo: 'IN' }) }, { k: 'law', t: 'Know your rights', icon: Scale, hue: 'pink', on: law, go: () => a.go('law') }, { k: 'help', t: 'Help and compensation', icon: LifeBuoy, hue: 'green', on: at && a.view === 'help', go: () => a.go('help') },
    ...(signedIn ? [{ k: 'saved', t: 'Saved bookmarks', icon: Bookmark, hue: 'plum' as Hue, n: a.items.length || undefined, on: at && a.view === 'saved', go: () => a.go('saved') }] : [])]]] : [
    ['Explore', [{ k: 'home', t: 'Home overview', icon: House, hue: 'blue', on: home, go: () => a.go('home'), subs: [{ t: 'National snapshot', on: home && a.step === 'snapshot', go: () => a.go('home') }, { t: 'Community and watchlist', on: home && a.step === 'community', go: () => a.go('home', { step: 'community' }) }] },
      { k: 'states', t: 'States and maps', icon: MapIcon, hue: 'teal', on: st, go: () => a.go('states', { geo: 'IN' }), subs: [{ t: 'State directory', n: 36, on: st && !odd, go: () => a.go('states', { geo: 'IN' }) }, { t: 'Reporting audit', n: GROUPS.audit.list.length, alert: true, on: st && odd, go: () => a.go('states', { geo: 'IN', group: 'audit' }) }] },
      { k: 'compare', t: 'State comparison', icon: GitCompareArrows, hue: 'olive', on: at && a.view === 'compare', go: () => a.go('compare') },
      { k: 'funnel', t: 'Justice funnel', icon: Filter, hue: 'green', on: fu, go: () => a.go('funnel'), subs: [{ t: 'Attrition and gaps', on: fu && a.tab !== 'updates', go: () => a.go('funnel') }, { t: '2026 updates', on: fu && a.tab === 'updates', go: () => a.go('funnel', { tab: 'updates' }) }] }]],
    ['Law & action', [{ k: 'law', t: 'IPC to BNS', icon: Scale, hue: 'pink', on: law, go: () => a.go('law') },
      { k: 'intake', t: 'Field intake assist', icon: Clipboard, hue: 'amber', on: a.drawer === 'intake', go: () => a.open('intake') }]],
    ['Synthesize', [{ k: 'notes', t: 'Notes and report', icon: FileText, hue: 'plum', n: a.items.length || undefined, dot: true, on: no, go: () => a.go('notes') }, ask]],
    ['Collaborate', [{ k: 'team', t: 'Team sync', icon: MessagesSquare, hue: 'blue', n: waiting || undefined, dot: true, on: at && a.view === 'team', go: () => a.go('team') }]],
  ]
  return { groups: menu.filter(([, l]) => l.length), ask, sources: { k: 'sources', t: 'Sources', icon: Book, hue: 'grey', on: a.drawer === 'sources', go: () => a.open('sources') } }
}
