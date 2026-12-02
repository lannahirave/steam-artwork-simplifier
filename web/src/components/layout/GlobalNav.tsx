import { useEffect, useRef } from 'react'
import { useIntl } from 'react-intl'
import type { TabKey } from '../../agents/appAgents'
import { TAB_DETAILS } from '../../appShellCatalog'
import type { AppLocale } from '../../i18n/messages'
import type { AppTheme } from '../../theme'
// Before LanguagePicker so its styles keep coming after the nav's, as they did in App.css.
import './GlobalNav.css'
import { DISCORD_URL, DiscordIcon } from '../DiscordIcon'
import { LanguagePicker } from '../LanguagePicker'
import { ThemeIcon } from '../ThemeIcon'
import { useNavLayout } from './useNavLayout'

const APP_VERSION = __APP_VERSION__

interface GlobalNavProps {
  tab: TabKey
  onSelectTab: (tab: TabKey) => void
  /** The folded header menu. App owns it because actions outside the header close it too. */
  menuOpen: boolean
  onMenuOpenChange: (open: boolean) => void
  locale: AppLocale
  onLocaleChange: (locale: AppLocale) => void
  theme: AppTheme
  onThemeToggle: () => void
  onBrandClick: () => void
  onHelp: () => void
  changelogUnseen: boolean
  onOpenChangelog: () => void
}

export function GlobalNav({
  tab,
  onSelectTab,
  menuOpen,
  onMenuOpenChange,
  locale,
  onLocaleChange,
  theme,
  onThemeToggle,
  onBrandClick,
  onHelp,
  changelogUnseen,
  onOpenChangelog,
}: GlobalNavProps) {
  const intl = useIntl()
  const headerRef = useRef<HTMLElement | null>(null)
  const menuToggleRef = useRef<HTMLButtonElement | null>(null)
  const activeTab = TAB_DETAILS[tab]

  // Full header, compact (no version label), either one wider than the page, or the menu:
  // the first that fits on one line.
  useNavLayout(headerRef, `${locale}:${changelogUnseen}`, () => onMenuOpenChange(false))

  // The narrow-screen menu closes on Escape or on a tap anywhere outside the header.
  useEffect(() => {
    if (!menuOpen) {
      return
    }

    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        // Focus was inside the panel that is about to hide; hand it back to the button.
        if (document.getElementById('global-nav-menu')?.contains(document.activeElement)) {
          menuToggleRef.current?.focus()
        }
        onMenuOpenChange(false)
      }
    }
    const closeOnOutsidePointer = (event: PointerEvent): void => {
      if (!headerRef.current?.contains(event.target as Node)) {
        onMenuOpenChange(false)
      }
    }

    window.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
    }
  }, [menuOpen, onMenuOpenChange])

  const themeLabel = intl.formatMessage({
    id: theme === 'dark' ? 'app.nav.theme.toLight' : 'app.nav.theme.toDark',
  })

  return (
    <header ref={headerRef} className="global-nav">
      <div className="global-nav-inner">
        <button type="button" className="global-nav-brand" onClick={onBrandClick}>
          {intl.formatMessage({ id: 'app.brand' })}
        </button>
        {/* Shown in the menu layout: at 980px and below, or wherever the full header does not fit. */}
        <button
          ref={menuToggleRef}
          type="button"
          className="nav-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="global-nav-menu"
          aria-label={intl.formatMessage({ id: menuOpen ? 'app.nav.menuClose' : 'app.nav.menu' })}
          data-onboarding-target="nav-menu"
          onClick={() => onMenuOpenChange(!menuOpen)}
        >
          <span className="nav-menu-current">{intl.formatMessage({ id: activeTab.label })}</span>
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
            {menuOpen ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
          </svg>
        </button>
        <div id="global-nav-menu" className={menuOpen ? 'global-nav-menu open' : 'global-nav-menu'}>
          <nav className="global-nav-links" aria-label={intl.formatMessage({ id: 'app.nav.primary' })}>
            {Object.entries(TAB_DETAILS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                className={tab === key ? 'global-nav-link active' : 'global-nav-link'}
                aria-pressed={tab === key}
                data-onboarding-target={`nav-${key}`}
                onClick={() => onSelectTab(key as TabKey)}
              >
                {intl.formatMessage({ id: item.label })}
              </button>
            ))}
          </nav>
          <div className="global-nav-actions">
            <span className="nav-version">V{APP_VERSION}</span>
            <LanguagePicker locale={locale} onChange={onLocaleChange} />
            <button type="button" className="nav-theme" aria-label={themeLabel} title={themeLabel} onClick={onThemeToggle}>
              <ThemeIcon theme={theme} />
            </button>
            <button type="button" className="nav-help" onClick={onHelp}>
              {intl.formatMessage({ id: 'app.nav.help' })}
            </button>
            <button type="button" className="nav-help nav-changelog" aria-haspopup="dialog" onClick={onOpenChangelog}>
              {intl.formatMessage({ id: 'app.nav.changelog' })}
              {changelogUnseen && (
                <>
                  <span className="nav-changelog-dot" aria-hidden="true" />
                  <span className="visually-hidden">{intl.formatMessage({ id: 'app.nav.changelogNew' })}</span>
                </>
              )}
            </button>
            {/* Icon only: the header has no room for another word at common laptop widths. */}
            <a
              className="nav-discord"
              href={DISCORD_URL}
              target="_blank"
              rel="noreferrer"
              title={intl.formatMessage({ id: 'app.nav.discord' })}
            >
              <DiscordIcon />
              <span className="visually-hidden">{intl.formatMessage({ id: 'app.nav.discord' })}</span>
            </a>
            <a className="nav-source" href="https://github.com/lannahirave/steam-artwork-simplifier">
              {intl.formatMessage({ id: 'app.nav.github' })}
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
