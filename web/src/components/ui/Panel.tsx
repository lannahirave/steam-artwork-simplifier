import type { ReactNode } from 'react'

interface PanelProps {
  /** Added after `panel`, for the tab's own styles (`panel-convert`, `panel-library`, ...). */
  className?: string
  title: ReactNode
  /** The lead paragraph under the title. */
  intro?: ReactNode
  introClassName?: string
  /** Where the onboarding tour points (`data-onboarding-target`). */
  onboardingTarget?: string
  children?: ReactNode
}

/** The white card that holds a tab's content: a title, an optional intro and the tab's sections (panel.css). */
export function Panel({ className, title, intro, introClassName, onboardingTarget, children }: PanelProps) {
  return (
    <section className={className ? `panel ${className}` : 'panel'} data-onboarding-target={onboardingTarget}>
      <h2>{title}</h2>
      {intro !== undefined && <p className={introClassName ? `panel-intro ${introClassName}` : 'panel-intro'}>{intro}</p>}
      {children}
    </section>
  )
}
