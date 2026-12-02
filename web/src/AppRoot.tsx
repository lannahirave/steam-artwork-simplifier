import { useEffect, useState } from 'react'
import { IntlProvider, ReactIntlErrorCode, type IntlConfig } from 'react-intl'
import App from './App'
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  buildLocalePath,
  detectSystemLocale,
  getLocaleDirection,
  getRouteLocale,
  messagesByLocale,
  normalizeLocale,
  type AppLocale,
} from './i18n/messages'
import {
  applyTheme,
  readStoredTheme,
  readSystemTheme,
  storeTheme,
  watchSystemTheme,
  type AppTheme,
} from './theme'

// Browsers ship no number or date data for some of our languages (Hausa,
// Odia, Georgian, Sinhala and others). react-intl then formats
// those values with English conventions, which is fine, but it also reports a
// MissingDataError on every render. Other errors still log in development,
// like react-intl's default handler.
const handleIntlError: IntlConfig['onError'] = (error) => {
  if (error.code !== ReactIntlErrorCode.MISSING_DATA && import.meta.env.DEV) {
    console.error(error)
  }
}

function getNavigatorLanguages(): string[] {
  return Array.from(navigator.languages?.length ? navigator.languages : [navigator.language])
}

function readStoredLocale(): AppLocale | null {
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
  return stored ? normalizeLocale(stored) : null
}

function resolveFallbackLocale(): AppLocale {
  return readStoredLocale() ?? detectSystemLocale(getNavigatorLanguages()) ?? DEFAULT_LOCALE
}

function resolveInitialLocale(): AppLocale {
  return getRouteLocale(window.location.pathname) ?? resolveFallbackLocale()
}

function currentRoute(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

function updateLocaleRoute(locale: AppLocale, mode: 'push' | 'replace'): void {
  const nextPath = buildLocalePath(locale, window.location)
  if (currentRoute() === nextPath) {
    return
  }

  if (mode === 'replace') {
    window.history.replaceState(null, '', nextPath)
    return
  }

  window.history.pushState(null, '', nextPath)
}

export function AppRoot() {
  const [locale, setLocale] = useState<AppLocale>(resolveInitialLocale)
  const [themeChoice, setThemeChoice] = useState<AppTheme | null>(readStoredTheme)
  const [systemTheme, setSystemTheme] = useState<AppTheme>(readSystemTheme)
  const theme = themeChoice ?? systemTheme

  useEffect(() => watchSystemTheme(setSystemTheme), [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = getLocaleDirection(locale)
  }, [locale])

  useEffect(() => {
    if (!getRouteLocale(window.location.pathname)) {
      updateLocaleRoute(locale, 'replace')
    }
  }, [locale])

  useEffect(() => {
    const handlePopState = (): void => {
      const routeLocale = getRouteLocale(window.location.pathname)
      if (routeLocale) {
        setLocale(routeLocale)
        return
      }

      const fallbackLocale = resolveFallbackLocale()
      setLocale(fallbackLocale)
      updateLocaleRoute(fallbackLocale, 'replace')
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function handleLocaleChange(nextLocale: AppLocale): void {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale)
    setLocale(nextLocale)
    updateLocaleRoute(nextLocale, 'push')
  }

  function handleThemeToggle(): void {
    const nextTheme: AppTheme = theme === 'dark' ? 'light' : 'dark'
    storeTheme(nextTheme)
    setThemeChoice(nextTheme)
  }

  return (
    <IntlProvider
      locale={locale}
      messages={messagesByLocale[locale]}
      onError={handleIntlError}
    >
      <App
        locale={locale}
        onLocaleChange={handleLocaleChange}
        theme={theme}
        onThemeToggle={handleThemeToggle}
      />
    </IntlProvider>
  )
}
