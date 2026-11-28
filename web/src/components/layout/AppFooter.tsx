import { useIntl } from 'react-intl'
import './AppFooter.css'

/** Trademark notes, the source link and the licence links. */
export function AppFooter() {
  const intl = useIntl()

  return (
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
}
