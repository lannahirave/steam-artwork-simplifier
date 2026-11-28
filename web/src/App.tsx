import { Suspense, lazy, useState, type ReactNode } from 'react'
import { useIntl } from 'react-intl'
import './App.css'
import {
  GUIDE_SECTIONS,
  type TabKey,
} from './agents/appAgents'
import { TAB_DETAILS } from './appShellCatalog'
import { OnboardingTour } from './components/OnboardingTour'
import { TourInvite } from './components/TourInvite'
import { RuntimeFailureDialog } from './components/RuntimeFailureDialog'
import { ConvertPanel } from './components/panels/ConvertPanel'
import { GuidesPanel } from './components/panels/GuidesPanel'
import { LibraryPanel } from './components/panels/LibraryPanel'
import { PatchToolsPanel } from './components/panels/PatchToolsPanel'
import { SteamHelpersPanel } from './components/panels/SteamHelpersPanel'
import { ConvertProvider } from './contexts/convertContext'
import { PatchToolsProvider } from './contexts/patchToolsContext'
import { SteamHelpersProvider } from './contexts/steamHelpersContext'
import { type AppLocale } from './i18n/messages'
import { GlobalNav } from './components/layout/GlobalNav'
import { Hero } from './components/layout/Hero'
import { getStoredOnboardingComplete, storeOnboardingComplete } from './onboardingStorage'
import { hasUnseenChangelog, storeChangelogSeen } from './changelogStorage'
import type { AppTheme } from './theme'

// The changelog and its text load only when someone opens it.
const ChangelogDialog = lazy(() => import('./components/ChangelogDialog'))

interface AppProps {
  locale: AppLocale
  onLocaleChange: (locale: AppLocale) => void
  theme: AppTheme
  onThemeToggle: () => void
}

function App({ locale, onLocaleChange, theme, onThemeToggle }: AppProps) {
  const intl = useIntl()
  const [tab, setTab] = useState<TabKey>('convert')
  /** A first visit is offered the tour (a quiet note); it runs only when someone asks for it. */
  const [tourInvited, setTourInvited] = useState(() => !getStoredOnboardingComplete())
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingRun, setOnboardingRun] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [changelogOpen, setChangelogOpen] = useState(false)
  const [changelogUnseen, setChangelogUnseen] = useState(hasUnseenChangelog)
  const activeTab = TAB_DETAILS[tab]

  function selectTab(next: TabKey): void {
    setTab(next)
    setMenuOpen(false)
  }

  function reopenOnboarding(): void {
    setMenuOpen(false)
    setTourInvited(false)
    setOnboardingRun((current) => current + 1)
    setShowOnboarding(true)
  }

  function dismissTourInvite(): void {
    storeOnboardingComplete()
    setTourInvited(false)
  }

  function openConvertWorkspace(): void {
    setMenuOpen(false)
    setTab('convert')
    document.getElementById('workspace')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function openChangelog(): void {
    setMenuOpen(false)
    setChangelogOpen(true)
    storeChangelogSeen()
    setChangelogUnseen(false)
  }

  function openLibrary(): void {
    setTab('library')
    document.getElementById('workspace')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const trademarkDisclaimer = (
    <footer className="app-disclaimer" role="contentinfo">
      <p>{intl.formatMessage({ id: 'app.footer.trademark1' })}</p>
      <p>{intl.formatMessage({ id: 'app.footer.trademark2' })}</p>
      <p>
        {intl.formatMessage({ id: 'app.footer.sourceCode' })}{' '}
        <a href="https://github.com/lannahirave/steam-artwork-simplifier">
          {intl.formatMessage({ id: 'app.nav.github' })}
        </a>{' '}
        | {intl.formatMessage({ id: 'app.footer.license' })}{' '}
        <a href="/LICENSE.txt">AGPL-3.0-or-later</a> | {intl.formatMessage({ id: 'app.footer.notices' })}{' '}
        <a href="/THIRD_PARTY_NOTICES.txt">{intl.formatMessage({ id: 'app.footer.view' })}</a>
      </p>
    </footer>
  )

  const tabPanels: Record<TabKey, ReactNode> = {
    convert: <ConvertPanel onboardingTarget="convert" onOpenLibrary={openLibrary} sampleAvailable={showOnboarding || tourInvited} />,
    library: <LibraryPanel onboardingTarget="library" />,
    patch: <PatchToolsPanel onboardingTarget="patch" />,
    steam: <SteamHelpersPanel onboardingTarget="steam" />,
    guides: <GuidesPanel guides={GUIDE_SECTIONS} onboardingTarget="guides" />,
  }

  return (
    <div className="apple-app">
      <GlobalNav
        tab={tab}
        onSelectTab={selectTab}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
        locale={locale}
        onLocaleChange={onLocaleChange}
        theme={theme}
        onThemeToggle={onThemeToggle}
        onBrandClick={openConvertWorkspace}
        onHelp={reopenOnboarding}
        changelogUnseen={changelogUnseen}
        onOpenChangelog={openChangelog}
      />

      <RuntimeFailureDialog />
      {changelogOpen && (
        <Suspense fallback={null}>
          <ChangelogDialog onClose={() => setChangelogOpen(false)} />
        </Suspense>
      )}

      <main className="shell">
        {/* First in <main> so the tour card is the next Tab stop after the header. */}
        <OnboardingTour
          key={onboardingRun}
          open={showOnboarding}
          onOpenChange={setShowOnboarding}
          onSelectTab={setTab}
        />
        {tourInvited && <TourInvite onStart={reopenOnboarding} onDismiss={dismissTourInvite} />}

        <Hero onOpenConvert={openConvertWorkspace} />

        <section className="overview-band" aria-label={intl.formatMessage({ id: 'app.overview.label' })}>
          <div className="overview-copy">
            <h2>{intl.formatMessage({ id: activeTab.label })}</h2>
            <p className="spotlight-copy">{intl.formatMessage({ id: activeTab.summary })}</p>
            <ul className="spotlight-list">
              {activeTab.points.map((point) => (
                <li key={point}>{intl.formatMessage({ id: point })}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="workspace" className="workspace-frame">
          <ConvertProvider>
            <PatchToolsProvider>
              <SteamHelpersProvider>{tabPanels[tab]}</SteamHelpersProvider>
            </PatchToolsProvider>
          </ConvertProvider>
        </section>

        {trademarkDisclaimer}
      </main>
    </div>
  )
}

export default App
