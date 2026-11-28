import { useEffect, useRef } from 'react'
import { useIntl } from 'react-intl'
import { Button } from './ui/Button'
import './TourInvite.css'

interface TourInviteProps {
  onStart: () => void
  onDismiss: () => void
}

/**
 * First-visit offer of the tour. A quiet note in the corner: no backdrop, no focus taken, the page stays
 * usable. Starting it or dismissing it is remembered (the caller stores it), and Help replays the tour.
 */
export function TourInvite({ onStart, onDismiss }: TourInviteProps) {
  const intl = useIntl()
  const ref = useRef<HTMLDivElement | null>(null)

  // Escape closes it only while focus is inside, so the rest of the page keeps its own Escape.
  useEffect(() => {
    const node = ref.current
    if (!node) {
      return
    }
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onDismiss()
      }
    }
    node.addEventListener('keydown', closeOnEscape)
    return () => node.removeEventListener('keydown', closeOnEscape)
  }, [onDismiss])

  const dismissLabel = intl.formatMessage({ id: 'feedback.dismiss' })

  return (
    // A polite status, so screen readers hear the offer without having focus moved to it.
    <div ref={ref} className="tour-invite" role="status">
      <p>{intl.formatMessage({ id: 'onboarding.invite.text' })}</p>
      <Button variant="primary" size="small" className="tour-invite-start" onClick={onStart}>
        {intl.formatMessage({ id: 'onboarding.invite.start' })}
      </Button>
      <button
        type="button"
        className="tour-invite-close"
        aria-label={dismissLabel}
        title={dismissLabel}
        onClick={onDismiss}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      </button>
    </div>
  )
}
