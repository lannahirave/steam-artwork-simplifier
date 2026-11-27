/** Space kept between the highlighted control and the card, and around the highlight. */
export const CARD_GAP = 12
export const SPOTLIGHT_PADDING = 8
/** At or below this width the card is pinned to the bottom of the screen by CSS. */
export const MOBILE_BREAKPOINT = 820

export function queryTarget(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-onboarding-target="${name}"]`)
}

/** On narrow screens the header tabs are folded into the menu, so their steps point at its button. */
export function findTarget(name: string): HTMLElement | null {
  const target = queryTarget(name)
  if (target && target.getClientRects().length === 0 && name.startsWith('nav-')) {
    return queryTarget('nav-menu') ?? target
  }
  return target
}

export function openEditorDialog(): HTMLDialogElement | null {
  return document.querySelector<HTMLDialogElement>('dialog.source-editor[open]')
}

export function clickAction(name: string): void {
  openEditorDialog()?.querySelector<HTMLButtonElement>(`[data-onboarding-action="${name}"]`)?.click()
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** Bottom edge of the sticky header, measured so the tour never parks a control underneath it. */
export function headerBottom(): number {
  return document.querySelector('.global-nav')?.getBoundingClientRect().bottom ?? 0
}

/** Brings a step's control into view. Header buttons stay put vertically; form fields scroll. */
export function revealTarget(target: HTMLElement, roomAbove = 0): void {
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth'
  if (target.closest('.global-nav')) {
    // The header is sticky; on narrow screens its tab row scrolls sideways.
    target.scrollIntoView({ behavior, block: 'nearest', inline: 'center' })
    return
  }

  const rect = target.getBoundingClientRect()
  const top = headerBottom()
  // On phones the card covers the bottom of the screen, so place the control just below the header.
  const lead =
    window.innerWidth <= MOBILE_BREAKPOINT
      ? 16
      : Math.max(24, roomAbove, (window.innerHeight - top) * 0.2)
  window.scrollTo({ top: Math.max(0, rect.top + window.scrollY - top - lead), behavior })
}

/**
 * Inside Edit source the card is docked to the bottom of the dialog (CSS, sticky), so the control is
 * scrolled up to the top of the dialog, clear of the card.
 */
export function revealInEditor(dialog: HTMLDialogElement, target: HTMLElement): void {
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth'
  const offset = target.getBoundingClientRect().top - dialog.getBoundingClientRect().top
  dialog.scrollTo({ top: Math.max(0, dialog.scrollTop + offset - CARD_GAP - SPOTLIGHT_PADDING), behavior })
}
