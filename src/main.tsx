import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './styles.css'
import { Provider } from './store'
import { TeamProvider } from './team'
import { AuthProvider, useAuth } from './auth'
import App from './App'
/* A different account starts from a clean slate, so nothing of the last person's stays in memory. */
const Root = () => { const { box } = useAuth(); return <Provider key={box}><TeamProvider><App /></TeamProvider></Provider> }
createRoot(document.getElementById('root')!).render(<AuthProvider><Root /></AuthProvider>)
