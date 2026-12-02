import { useLayoutEffect, useRef, type RefObject } from 'react'

export type NavLayout = 'full' | 'compact' | 'menu'

/** A header layout to try: which items show, and whether the header may run wider than the page. */
export interface NavLayoutChoice {
  layout: NavLayout
  wide: boolean
}

/** At or below this width the header always uses the menu, whatever would fit. */
export const NAV_MENU_MAX_WIDTH = 980

/**
 * Tried in order. The header keeps the page's content width as long as it can, so it lines up with
 * the page; only text that does not fit lets it grow wider (on screens with room to spare) before
 * it folds into the menu.
 */
const CANDIDATES: NavLayoutChoice[] = [
  { layout: 'full', wide: false },
  { layout: 'compact', wide: false },
  { layout: 'full', wide: true },
  { layout: 'compact', wide: true },
]

const MENU: NavLayoutChoice = { layout: 'menu', wide: false }

/** The first candidate whose content fits on one line; the menu when none does. */
export function pickNavLayout(viewportWidth: number, fits: (choice: NavLayoutChoice) => boolean): NavLayoutChoice {
  if (viewportWidth <= NAV_MENU_MAX_WIDTH) {
    return MENU
  }
  return CANDIDATES.find((choice) => fits(choice)) ?? MENU
}

/**
 * Sets `data-layout` (and `data-wide`) on the header to the first layout that fits, measured in
 * the browser, so long translations widen the header or fold into the menu instead of wrapping. The attribute is set directly (React
 * does not render it) so trying each layout and settling on one happens before the next paint.
 *
 * `contentKey` changes whenever the header's text can change width (language, the Changelog dot).
 */
export function useNavLayout(
  headerRef: RefObject<HTMLElement | null>,
  contentKey: string,
  onLeaveMenu: () => void,
): void {
  const onLeaveMenuRef = useRef(onLeaveMenu)
  useLayoutEffect(() => {
    onLeaveMenuRef.current = onLeaveMenu
  })

  useLayoutEffect(() => {
    // Measured again whenever the header's text changes; the value itself is not needed.
    void contentKey
    const header = headerRef.current
    const inner = header?.querySelector<HTMLElement>('.global-nav-inner')
    if (!header || !inner) {
      return
    }

    const apply = ({ layout, wide }: NavLayoutChoice): void => {
      header.dataset.layout = layout
      header.toggleAttribute('data-wide', wide)
    }

    const update = (): void => {
      const previous = header.dataset.layout
      const next = pickNavLayout(window.innerWidth, (choice) => {
        apply(choice)
        return inner.scrollWidth <= inner.clientWidth
      })
      apply(next)
      if (previous === 'menu' && next.layout !== 'menu') {
        onLeaveMenuRef.current()
      }
    }

    const pending = { frame: 0 }
    const schedule = (): void => {
      cancelAnimationFrame(pending.frame)
      pending.frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('resize', schedule)
    // Text is measured in the fallback font until the web fonts arrive.
    document.fonts?.ready.then(schedule).catch(() => {})
    document.fonts?.addEventListener?.('loadingdone', schedule)
    return () => {
      cancelAnimationFrame(pending.frame)
      window.removeEventListener('resize', schedule)
      document.fonts?.removeEventListener?.('loadingdone', schedule)
    }
  }, [headerRef, contentKey])
}
