import { useIntl } from 'react-intl'
import type { MessageId } from '../../i18n/messages'
import { Button } from '../ui/Button'

export interface IntroPanelProps {
  /** Opens the Convert tab at its workspace. */
  onStart: () => void
  /** Starts the guided tour, which runs on the Convert tab. */
  onTour: () => void
}

interface IntroActionsProps extends IntroPanelProps {
  className?: string
}

export function IntroActions({ onStart, onTour, className }: IntroActionsProps) {
  const intl = useIntl()
  return (
    <div className={className ? `intro-actions ${className}` : 'intro-actions'}>
      <Button variant="primary" className="intro-start" onClick={onStart}>
        {intl.formatMessage({ id: 'intro.start' })}
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" className="intro-arrow">
          <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Button>
      <button type="button" className="intro-tour" onClick={onTour}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6.6 5.4l3.8 2.6-3.8 2.6z" fill="currentColor" />
        </svg>
        {intl.formatMessage({ id: 'intro.tour' })}
      </button>
      <a
        className="intro-guide"
        href="https://steamcommunity.com/sharedfiles/filedetails/?id=3813335509"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 20 20" width="16" height="16" fill="#ffc928" aria-hidden="true">
          <path d="M10 1.8l2.47 5.2 5.7.68-4.2 3.92 1.1 5.63L10 14.42l-5.07 2.81 1.1-5.63-4.2-3.92 5.7-.68z" />
        </svg>
        {intl.formatMessage({ id: 'app.hero.openGuide' })}
      </a>
    </div>
  )
}

interface ShuffleButtonProps {
  onShuffle: () => void
  className?: string
}

export function ShuffleButton({ onShuffle, className }: ShuffleButtonProps) {
  const intl = useIntl()
  return (
    <button type="button" className={className ? `intro-shuffle ${className}` : 'intro-shuffle'} onClick={onShuffle}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
        <path
          d="M2 4.5h2.2c1.4 0 2.3.6 3 1.7l1.6 2.6c.7 1.1 1.6 1.7 3 1.7H14M11.8 8.3L14 10.5l-2.2 2.2M2 10.5h2.2c.9 0 1.6-.3 2.1-.8M9.7 5.3c.5-.5 1.2-.8 2.1-.8H14M11.8 2.3L14 4.5l-2.2 2.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {intl.formatMessage({ id: 'intro.shuffle' })}
    </button>
  )
}

const INTRO_STEPS: Array<{ title: MessageId; body: MessageId }> = [
  { title: 'intro.step1.title', body: 'intro.step1.body' },
  { title: 'intro.step2.title', body: 'intro.step2.body' },
  { title: 'intro.step3.title', body: 'intro.step3.body' },
]

interface IntroStepsProps {
  className?: string
}

/** Add a clip, fit Steam's limits, preview and upload: the job in three steps. */
export function IntroSteps({ className }: IntroStepsProps) {
  const intl = useIntl()
  return (
    <ol className={className ? `intro-steps ${className}` : 'intro-steps'}>
      {INTRO_STEPS.map((step, index) => (
        <li key={step.title}>
          <span className="intro-step-number" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <h2>{intl.formatMessage({ id: step.title })}</h2>
          <p>{intl.formatMessage({ id: step.body })}</p>
        </li>
      ))}
    </ol>
  )
}
