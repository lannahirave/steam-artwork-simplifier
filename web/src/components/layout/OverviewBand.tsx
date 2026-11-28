import { useIntl } from 'react-intl'
import type { TabKey } from '../../agents/appAgents'
import { TAB_DETAILS } from '../../appShellCatalog'
import './OverviewBand.css'

interface OverviewBandProps {
  tab: TabKey
}

/** The current tab's name, summary and key points, between the hero and the workspace. */
export function OverviewBand({ tab }: OverviewBandProps) {
  const intl = useIntl()
  const activeTab = TAB_DETAILS[tab]

  return (
    <section className="overview-band" aria-label={intl.formatMessage({ id: 'app.overview.label' })}>
      <div className="overview-copy">
        <h2>{intl.formatMessage({ id: activeTab.label })}</h2>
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
