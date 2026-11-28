import { useIntl } from 'react-intl'
import type { OptimizationMode } from '../../../lib/types'
import { useConvertContext } from '../../../contexts/convertContext'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'

/** Frame & size group: size budget, starting FPS (with Estimate) and optimization mode. */
export function BudgetSettings() {
  const intl = useIntl()
  const { state, actions, meta } = useConvertContext()
  const { config, sourceFile, busy, estimatingFps, fpsEstimateInfo } = state
  const { setConfig, onEstimateAndApplyFps } = actions
  const { optimizationDisabled } = meta

  return (
    <Card as="section" tone="muted" className="config-group">
      <h3 className="card-title">{intl.formatMessage({ id: 'convert.frameSize' })}</h3>
      <div className="form-grid form-grid-budget">
        <label title="Hard output size limit per GIF in kilobytes. Ignored when Disable Optimizations is enabled.">
          {intl.formatMessage({ id: 'convert.maxGifKb' })}
          <input
            type="number"
            min={1}
            disabled={optimizationDisabled}
            value={config.maxGifKb}
            onChange={(event) => setConfig((prev) => ({ ...prev, maxGifKb: Number.parseInt(event.target.value, 10) || 1 }))}
          />
        </label>

        <label title="Preferred output size target used by recompression attempts. Ignored when Disable Optimizations is enabled.">
          {intl.formatMessage({ id: 'convert.targetGifKb' })}
          <input
            type="number"
            min={1}
            disabled={optimizationDisabled}
            value={config.targetGifKb}
            onChange={(event) =>
              setConfig((prev) => ({ ...prev, targetGifKb: Number.parseInt(event.target.value, 10) || 1 }))
            }
          />
        </label>

        <label className="field-fps" title="Starting frame rate for the first encode pass.">
          {intl.formatMessage({ id: 'convert.gifFps' })}
          <div className="field-input-row">
            <input
              type="number"
              min={1}
              value={config.gifFps}
              onChange={(event) => setConfig((prev) => ({ ...prev, gifFps: Number.parseInt(event.target.value, 10) || 1 }))}
            />
            <Button
              size="small"
              title="Estimate and apply a practical GIF FPS from source resolution, duration, and current size target."
              disabled={!sourceFile || busy || estimatingFps}
              onClick={onEstimateAndApplyFps}
            >
              {intl.formatMessage({ id: estimatingFps ? 'convert.estimating' : 'convert.estimate' })}
            </Button>
          </div>
          {fpsEstimateInfo && <small className="field-note">{fpsEstimateInfo}</small>}
        </label>

        <label title="Choose how the optimizer balances speed, size, and quality.">
          {intl.formatMessage({ id: 'convert.optimizationMode' })}
          <select
            disabled={optimizationDisabled}
            value={config.optimizationMode}
            onChange={(event) =>
              setConfig((prev) => ({
                ...prev,
                optimizationMode: event.target.value as OptimizationMode,
              }))
            }
          >
            <option value="hybrid">{intl.formatMessage({ id: 'convert.optimizationMode.hybrid' })}</option>
            <option value="quality-first">{intl.formatMessage({ id: 'convert.optimizationMode.qualityFirst' })}</option>
            <option value="fast-fit">{intl.formatMessage({ id: 'convert.optimizationMode.fastFit' })}</option>
          </select>
        </label>

        {optimizationDisabled && (
          <p className="config-note budget-note">
            {intl.formatMessage({ id: 'convert.rawModeActive' })}
          </p>
        )}
      </div>
    </Card>
  )
}
