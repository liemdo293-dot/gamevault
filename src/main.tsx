import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { applySettings } from './lib/settings'
import { loadState } from './lib/state'
import { refreshDaily } from './lib/progress'
import { toast } from './lib/toast'
import './styles/index.css'

applySettings()

// Service worker: new versions are only activated after the user agrees,
// so old and new files are never mixed within one running session.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const update = registerSW({
    onNeedRefresh() {
      toast({ kind: 'info', title: 'Update verfügbar', body: 'Eine neue Version von GAMEVAULT ist bereit.', duration: 60000, action: { label: 'Neu laden', run: () => void update(true) } })
    },
    onOfflineReady() {
      toast({ kind: 'success', title: 'Offline bereit', body: 'Alle Spiele funktionieren jetzt auch ohne Internet.' })
    },
  })
}

loadState().then(() => {
  refreshDaily()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
