import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n/fonts.css'
import './ui/base.css'
import './ui/chrome.css'
import './features/home/home.css'
import { App } from './app/app'
import { parseUrlLocale } from './app/navigation'
import { getWorkspaceSnapshot } from './storage/workspace'
import { ensureLocaleMessages } from './i18n'
import { warmLocaleFonts } from './i18n/fonts'
import { locales } from './i18n/locales'

const root = document.getElementById('root')
if (root) {
  const urlLocale = parseUrlLocale(location.pathname)
  const locale = urlLocale ?? getWorkspaceSnapshot().workspace.locale
  document.documentElement.lang = locales[locale].tag
  warmLocaleFonts(locale)
  const app = createRoot(root)
  const mount = () => {
    app.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  }
  if (locale === 'en') {
    mount()
  } else {
    // Only load the small JSON dictionary chunk (~8 KB gzip); never block paint on fonts
    void ensureLocaleMessages(locale)
      .catch(() => undefined)
      .finally(mount)
  }
}
