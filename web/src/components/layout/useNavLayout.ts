import { useLayoutEffect, useRef, type RefObject } from 'react'

export type NavLayout = 'full' | 'compact' | 'menu'

/** At or below this width the header always uses the menu, whatever would fit. */
export const NAV_MENU_MAX_WIDTH = 980

/** The first layout, widest first, whose content fits on one line; the menu when none does. */
export function pickNavLayout(viewportWidth: number, fits: (layout: Exclude<NavLayout, 'menu'>) => boolean): NavLayout {
  if (viewportWidth <= NAV_MENU_MAX_WIDTH) {
    return 'menu'
  }
  if (fits('full')) {
    return 'full'
  }
  return fits('compact') ? 'compact' : 'menu'
}

/**
 * Sets `data-layout` on the header to the widest layout that fits, measured in the browser, so
 * long translations fold into the menu instead of wrapping. The attribute is set directly (React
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

    const update = (): void => {
      const previous = header.dataset.layout
      const next = pickNavLayout(window.innerWidth, (layout) => {
        header.dataset.layout = layout
        return inner.scrollWidth <= inner.clientWidth
      })
      header.dataset.layout = next
      if (previous === 'menu' && next !== 'menu') {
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
