import { useEffect } from 'react'
import { useApp, regionOf, type View } from './store'
import { Intake, Sources } from './Drawers'
import JumpTo from './Jump'
import { AccountSheet } from './Account'
import Panel from './Panel'
import { useAuth } from './auth'
import { APP } from './ui'
import Home from './views/Home'
import States from './views/States'
import StatePage from './views/StatePage'
import Compare from './views/Compare'
import Funnel from './views/Funnel'
import Law from './views/Law'
import Notes from './views/Notes'
import Ask from './views/Ask'
import Team from './views/Team'
import { AskPublic, Help, Rights, Saved } from './views/Citizen'

const NAME: Record<View, string> = { home: 'Home overview', states: 'State directory', state: 'State directory', compare: 'State comparison', funnel: 'Justice funnel', law: 'IPC to BNS', notes: 'Notes and report', ask: `Ask ${APP} AI`, team: 'Team sync', help: 'Help and compensation', saved: 'Saved bookmarks' }
/* The plain names a citizen sees for the same pages. */
const PLAIN: Partial<Record<View, string>> = { home: 'Explore data', states: 'State safety', law: 'Know your rights' }
export default function App() {
  const a = useApp(), auth = useAuth(), Page = { home: Home, states: States, state: StatePage, compare: Compare, funnel: Funnel, law: a.per ? Rights : Law, notes: Notes, ask: a.per ? AskPublic : Ask, team: Team, help: Help, saved: Saved }[a.view]
  useEffect(() => { document.title = `${a.view === 'state' ? regionOf(a.geo).name : (a.per && PLAIN[a.view]) || NAME[a.view]} | ${APP}` }, [a.view, a.geo, a.per])
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); a.setJump(!a.jump) } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [a.jump])
  return <div className={'app' + (a.rail ? '' : ' norail')}>
    <Panel />
    <Page />
    {a.drawer === 'intake' && !a.per && <Intake />}{a.drawer === 'sources' && <Sources />}
    {a.jump && <JumpTo />}{auth.sheet && <AccountSheet key={auth.sheet.tab + auth.sheet.kind} />}
    <div className="toasts" role="status">{a.toasts.map(t => <div key={t.id}>{t.text}{t.undo && <button onClick={() => { t.undo!(); a.dismiss(t.id) }}>{t.label || 'Undo'}</button>}</div>)}</div></div>
}
