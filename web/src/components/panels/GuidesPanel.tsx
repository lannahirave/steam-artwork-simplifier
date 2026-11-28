import { useIntl } from 'react-intl'
import type { GuideSection } from '../../agents/appAgents'
import { Panel } from '../ui/Panel'
import { Card } from '../ui/Card'
import './GuidesPanel.css'

interface GuidesPanelProps {
  guides: GuideSection[]
  onboardingTarget?: string
}

const URL_PARTS_PATTERN = /(https?:\/\/[^\s]+)/g
const URL_WHOLE_PATTERN = /^https?:\/\/[^\s]+$/

function renderTextWithLinks(text: string) {
  return text.split(URL_PARTS_PATTERN).map((part, index) =>
    URL_WHOLE_PATTERN.test(part) ? (
      <a key={`${part}-${index}`} href={part} target="_blank" rel="noreferrer">
        {part}
      </a>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    ),
  )
}

export function GuidesPanel(props: GuidesPanelProps) {
  const intl = useIntl()
  const { guides, onboardingTarget } = props

  return (
    <Panel
      className="panel-guides"
      title={intl.formatMessage({ id: 'guides.title' })}
      intro={intl.formatMessage({ id: 'guides.intro' })}
      introClassName="guides-intro"
      onboardingTarget={onboardingTarget}
    >
      <div className="guides-grid">
        {guides.map((guide) => (
          <Card as="article" key={guide.key} className="guide-card">
            <div className="guide-head">
              <span className="guide-badge">{intl.formatMessage({ id: guide.badge })}</span>
              <h3 className="card-title">{intl.formatMessage({ id: guide.title })}</h3>
            </div>
            <ol className="guide-steps">
              {guide.steps.map((step) => (
                <li key={step}>{renderTextWithLinks(intl.formatMessage({ id: step }))}</li>
              ))}
            </ol>
            {guide.tip && <p className="guide-tip">{renderTextWithLinks(intl.formatMessage({ id: guide.tip }))}</p>}
          </Card>
        ))}
      </div>
    </Panel>
  )
}

