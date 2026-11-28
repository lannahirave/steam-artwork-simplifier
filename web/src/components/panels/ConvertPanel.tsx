import { useIntl } from 'react-intl'
import { useConvertContext } from '../../contexts/convertContext'
import { FeedbackPrompt } from '../FeedbackPrompt'
import { MemoryDebugPanel } from './MemoryDebugPanel'
import { AdvancedOptions } from './convert/AdvancedOptions'
import { BrowserSupportWarning } from './convert/BrowserSupportWarning'
import { BudgetSettings } from './convert/BudgetSettings'
import { ConvertActions } from './convert/ConvertActions'
import { LogBox } from './convert/LogBox'
import { ProgressPanel } from './convert/ProgressPanel'
import { ResultsSection } from './convert/ResultsSection'
import { SourceSettings } from './convert/SourceSettings'
import { Panel } from '../ui/Panel'
import { Card } from '../ui/Card'

interface ConvertPanelProps {
  onboardingTarget?: string
  /** True while the onboarding tour runs; Use sample clip is only offered then. */
  sampleAvailable?: boolean
  /** Switches to the Library tab. */
  onOpenLibrary?: () => void
}

export function ConvertPanel(props: ConvertPanelProps) {
  const intl = useIntl()
  const { onboardingTarget, onOpenLibrary, sampleAvailable = false } = props
  const { state, actions } = useConvertContext()
  const { busy, warnings, error, memoryDebug, feedbackPromptOpen } = state
  const showMemoryDebug = import.meta.env.DEV

  return (
    <Panel
      className="panel-convert"
      title={intl.formatMessage({ id: 'convert.title' })}
      intro={intl.formatMessage({ id: 'convert.intro' })}
      onboardingTarget={onboardingTarget}
    >
      <BrowserSupportWarning />

      <div className="config-groups">
        <SourceSettings sampleAvailable={sampleAvailable} />
        <BudgetSettings />
      </div>

      <ConvertActions />

      <AdvancedOptions />

      <ProgressPanel />

      {showMemoryDebug && <MemoryDebugPanel memoryDebug={memoryDebug} busy={busy} />}

      {error && <p className="error">{error}</p>}

      {warnings.length > 0 && (
        <Card className="warn-box">
          <h3 className="card-title">{intl.formatMessage({ id: 'convert.warnings' })}</h3>
          <ul>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Card>
      )}

      <LogBox />

      <ResultsSection onOpenLibrary={onOpenLibrary} />

      <FeedbackPrompt open={feedbackPromptOpen} onDismiss={actions.onDismissFeedbackPrompt} />
    </Panel>
  )
}
