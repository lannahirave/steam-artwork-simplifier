import { useIntl } from 'react-intl'
import { formatElapsed } from '../../../agents/appAgents'
import { useConvertContext } from '../../../contexts/convertContext'
import { Card } from '../../ui/Card'
import './ProgressPanel.css'

/** Progress bar and timer, shown while converting and after a run. */
export function ProgressPanel() {
  const intl = useIntl()
  const { busy, progressPercent, progressLabel, elapsedMs, lastElapsedMs } = useConvertContext().state
  if (!(busy || progressPercent > 0)) {
    return null
  }

  return (
    <Card className="progress-panel">
      <div className="progress-head">
        <span>{intl.formatMessage({ id: busy ? 'convert.converting' : 'convert.lastConversion' })}</span>
        <strong>{Math.round(progressPercent)}%</strong>
      </div>
      <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressPercent)}>
        <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>
      {progressLabel && <p className="progress-label">{progressLabel}</p>}
      {(busy || lastElapsedMs !== null) && (
        <p className="progress-time">
          {intl.formatMessage({ id: 'convert.time' })} {busy ? formatElapsed(elapsedMs) : formatElapsed(lastElapsedMs ?? 0)}
        </p>
      )}
    </Card>
  )
}
