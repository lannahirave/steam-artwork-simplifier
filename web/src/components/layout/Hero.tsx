import { useIntl } from 'react-intl'
import { Button } from '../ui/Button'
import './Hero.css'

interface HeroProps {
  onOpenConvert: () => void
}

export function Hero({ onOpenConvert }: HeroProps) {
  const intl = useIntl()

  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>{intl.formatMessage({ id: 'app.brand' })}</h1>
        <p className="hero-summary">{intl.formatMessage({ id: 'app.hero.summary' })}</p>
        <div className="hero-actions">
          <Button variant="primary" className="hero-primary" onClick={onOpenConvert}>
            {intl.formatMessage({ id: 'app.hero.openConvert' })}
          </Button>
          <a
            className="hero-link hero-link-pill hero-link-guide"
            href="https://steamcommunity.com/sharedfiles/filedetails/?id=3813335509"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg className="hero-link-star" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M10 1.8l2.47 5.2 5.7.68-4.2 3.92 1.1 5.63L10 14.42l-5.07 2.81 1.1-5.63-4.2-3.92 5.7-.68z" />
            </svg>
            {intl.formatMessage({ id: 'app.hero.openGuide' })}
          </a>
          <a className="hero-link" href="https://github.com/lannahirave/steam-artwork-simplifier">
            {intl.formatMessage({ id: 'app.hero.sourceCode' })}
          </a>
        </div>
      </div>
    </section>
  )
}
