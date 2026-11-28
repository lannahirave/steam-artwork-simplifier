import { useIntl } from 'react-intl'
import { useConvertContext } from '../../../contexts/convertContext'
import './BrowserSupportWarning.css'

/** Explains what this browser is missing when it can't run the converter; renders nothing otherwise. */
export function BrowserSupportWarning() {
  const intl = useIntl()
  const { browserSupport } = useConvertContext().meta
  if (browserSupport.supported) {
    return null
  }
  const diagnosticText = browserSupport.diagnosticLog.join('\n')

  return (
    <section className="browser-support-warning" aria-live="polite">
      <div className="browser-support-head">
        <div>
          <p className="browser-support-kicker">
            {intl.formatMessage({ id: 'convert.browserSupport.kicker' })}
          </p>
          <h3>{intl.formatMessage({ id: 'convert.browserSupport.title' })}</h3>
        </div>
      </div>
      <p>{browserSupport.summary}</p>
      <ul>
        {browserSupport.reasons.map((reason) => (
          <li key={reason.code}>
            <strong>{reason.label}</strong>
            <span>{reason.detail}</span>
          </li>
        ))}
      </ul>
      <details className="browser-support-details">
        <summary>{intl.formatMessage({ id: 'convert.browserSupport.details' })}</summary>
        <pre>{diagnosticText}</pre>
      </details>
    </section>
  )
}
