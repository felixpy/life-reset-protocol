import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import './ui/base.css'
import './ui/chrome.css'
import './features/home/home.css'
import './features/mind/mind.css'
import './features/mind/plates.css'
import './features/protocol/protocol.css'
import './features/game/game.css'
import { App } from './app/app'
import { parseRoute } from './app/navigation'
import { getWorkspaceSnapshot } from './storage/workspace'
import { getMessages } from './i18n'
import { prepareLocaleFonts } from './i18n/fonts'

const root = document.getElementById('root')
if (root) {
  const { locale, current } = getWorkspaceSnapshot().workspace
  const route = parseRoute(location.pathname.replace(/\/$/, '') || '/')
  const app = createRoot(root)
  void prepareLocaleFonts(locale, getMessages(locale), route, current?.cursor.prompt).finally(
    () => {
      app.render(
        <StrictMode>
          <App />
        </StrictMode>,
      )
    },
  )
}
