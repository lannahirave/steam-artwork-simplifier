import { useIntl } from 'react-intl'
import type { TabKey } from '../../agents/appAgents'
import { TAB_DETAILS } from '../../appShellCatalog'
import './OverviewBand.css'

interface OverviewBandProps {
  tab: TabKey
}

export function OverviewBand({ tab }: OverviewBandProps) {
  const intl = useIntl()
  const activeTab = TAB_DETAILS[tab]

  return (
    <section className="overview-band" aria-label={intl.formatMessage({ id: 'app.overview.label' })}>
      <div className="overview-copy">
        <h1>{intl.formatMessage({ id: activeTab.label })}</h1>
        <p className="spotlight-copy">{intl.formatMessage({ id: activeTab.summary })}</p>
        <ul className="spotlight-list">
          {activeTab.points.map((point) => (
            <li key={point}>{intl.formatMessage({ id: point })}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}
