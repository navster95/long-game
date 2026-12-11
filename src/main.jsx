import { createRoot } from 'react-dom/client'
import './styles.css'
import { MISSION, MISSION_DEFAULTS, applyMission } from './mission.js'

// App, derive.js and the skins read MISSION at module load, so they are imported only after the saved mission is applied.
const root = createRoot(document.getElementById('root'))
try {
  const r = await fetch('/api/settings')
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const s = await r.json()
  if (s) {
    applyMission(s)
    document.title = MISSION.name
    const { default: App } = await import('./App.jsx')
    root.render(<App />)
  } else {
    const { default: Setup } = await import('./Setup.jsx')
    root.render(<Setup initial={MISSION_DEFAULTS} />)
  }
} catch (e) {
  root.render(<p style={{ padding: 24, font: '16px system-ui' }}>Could not load your mission from the local database ({e.message}). Is the server running? Reload to try again.</p>)
}
