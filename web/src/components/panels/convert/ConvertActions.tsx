import { useIntl } from 'react-intl'
import { useConvertContext } from '../../../contexts/convertContext'
import { Button } from '../../ui/Button'

/** Run / Cancel / Finish current / Reset results. */
export function ConvertActions() {
  const intl = useIntl()
  const { state, actions, meta } = useConvertContext()
  const {
    busy,
    finishingCurrent,
    artifactViews,
    progress,
    warnings,
    error,
    profilePreviewError,
    fpsEstimateInfo,
    lastElapsedMs,
  } = state
  const { onRunConversion, onCancelConversion, onFinishCurrentConversion, onResetConvertState } = actions
  const { convertDisabled } = meta
  // Reset Results clears the last run's output, log, warnings and errors (not the source or settings).
  const hasResults =
    artifactViews.length > 0 ||
    progress.length > 0 ||
    warnings.length > 0 ||
    error !== '' ||
    profilePreviewError !== '' ||
    fpsEstimateInfo !== '' ||
    lastElapsedMs !== null

  return (
    <div className="actions">
      <Button variant="primary" disabled={convertDisabled} data-onboarding-target="run" onClick={onRunConversion}>
        {intl.formatMessage({ id: 'convert.run' })}
      </Button>
      <Button disabled={!busy} onClick={onCancelConversion}>
        {intl.formatMessage({ id: 'convert.cancel' })}
      </Button>
      <Button disabled={!busy || finishingCurrent} onClick={onFinishCurrentConversion}>
        {intl.formatMessage({ id: finishingCurrent ? 'convert.finishingCurrent' : 'convert.finishCurrent' })}
      </Button>
      <Button
        title="Clear the last run's GIFs, progress log, warnings and errors. Your source and settings stay."
        disabled={busy || !hasResults}
        onClick={onResetConvertState}
      >
        {intl.formatMessage({ id: 'convert.reset' })}
      </Button>
    </div>
  )
}
