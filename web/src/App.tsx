import { Suspense, lazy, useState, type ReactNode } from 'react'
import './App.css'
import {
  GUIDE_SECTIONS,
  type TabKey,
} from './agents/appAgents'
import { OnboardingTour } from './components/OnboardingTour'
import { TourInvite } from './components/TourInvite'
import { RuntimeFailureDialog } from './components/RuntimeFailureDialog'
import { IntroPanel } from './components/intro/IntroPanel'
import { ConvertPanel } from './components/panels/ConvertPanel'
import { GuidesPanel } from './components/panels/GuidesPanel'
import { LibraryPanel } from './components/panels/LibraryPanel'
import { PatchToolsPanel } from './components/panels/PatchToolsPanel'
import { SteamHelpersPanel } from './components/panels/SteamHelpersPanel'
import { ConvertProvider } from './contexts/convertContext'
import { PatchToolsProvider } from './contexts/patchToolsContext'
import { SteamHelpersProvider } from './contexts/steamHelpersContext'
import { type AppLocale } from './i18n/messages'
import { AppFooter } from './components/layout/AppFooter'
import { GlobalNav } from './components/layout/GlobalNav'
import { Hero } from './components/layout/Hero'
import { OverviewBand } from './components/layout/OverviewBand'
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
  const [tab, setTab] = useState<TabKey>('home')
  /** A first visit is offered the tour (a quiet note); it runs only when someone asks for it. */
  const [tourInvited, setTourInvited] = useState(() => !getStoredOnboardingComplete())
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingRun, setOnboardingRun] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [changelogOpen, setChangelogOpen] = useState(false)
  const [changelogUnseen, setChangelogUnseen] = useState(hasUnseenChangelog)

  function selectTab(next: TabKey): void {
    setTab(next)
    setMenuOpen(false)
  }

  /** The tour runs on Convert, so it switches there in the same render that opens it. */
  function reopenOnboarding(): void {
    setMenuOpen(false)
    setTab('convert')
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
    // Coming from Intro, the workspace exists only after this render.
    window.requestAnimationFrame(() => {
      document.getElementById('workspace')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }

  /** The brand goes home: the Intro tab, from the top. */
  function openHome(): void {
    setMenuOpen(false)
    setTab('home')
    window.scrollTo({ top: 0, behavior: 'smooth' })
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

  const tabPanels: Record<Exclude<TabKey, 'home'>, ReactNode> = {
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
        onBrandClick={openHome}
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
        {/* Intro has its own Take the tour, so the note waits for the other tabs. */}
        {tourInvited && tab !== 'home' && <TourInvite onStart={reopenOnboarding} onDismiss={dismissTourInvite} />}

        {/* The providers stay mounted on Intro, so a conversion keeps running while it is open. */}
        <ConvertProvider>
          <PatchToolsProvider>
            <SteamHelpersProvider>
              {tab === 'home' ? (
                <IntroPanel onStart={openConvertWorkspace} onTour={reopenOnboarding} />
              ) : (
                <>
                  <Hero onOpenConvert={openConvertWorkspace} />

                  <OverviewBand tab={tab} />

                  <section id="workspace" className="workspace-frame">
                    {tabPanels[tab]}
                  </section>
                </>
              )}
            </SteamHelpersProvider>
          </PatchToolsProvider>
        </ConvertProvider>

        <AppFooter />
      </main>
    </div>
  )
}

export default App
