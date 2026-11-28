import { useIntl } from 'react-intl'
import type { ShadowDarkening } from '../../../lib/types'
import { countAdvancedConfigOverrides } from '../../../lib/defaults'
import { MAX_SAFE_WASM_WORKERS } from '../../../lib/presetPlan'
import { SHADOW_DARKENING_LEVELS } from '../../../lib/shadowDarkening'
import { parseHexByte } from '../../../lib/validation'
import { useConvertContext } from '../../../contexts/convertContext'
import { SwitchCard } from '../../SwitchCard'
import { Card } from '../../ui/Card'
import './AdvancedOptions.css'

/** Collapsed Advanced options: performance/retry tuning and output byte patching. */
export function AdvancedOptions() {
  const intl = useIntl()
  const { config } = useConvertContext().state
  const advancedOverrideCount = countAdvancedConfigOverrides(config)

  return (
    <details className="advanced-options" data-testid="advanced-options">
      <summary data-testid="advanced-options-summary">
        <span className="advanced-options-heading">
          <strong>{intl.formatMessage({ id: 'convert.advancedOptions' })}</strong>
          <small>{intl.formatMessage({ id: 'convert.advancedOptions.description' })}</small>
        </span>
        <span className="advanced-options-status">
          {advancedOverrideCount === 0
            ? intl.formatMessage({ id: 'convert.advancedOptions.defaults' })
            : intl.formatMessage(
                { id: 'convert.advancedOptions.custom' },
                { count: advancedOverrideCount },
              )}
        </span>
      </summary>

      <div className="config-groups advanced-options-groups">
        <PerformanceGroup />
        <OutputPatchingGroup />
      </div>
    </details>
  )
}

function PerformanceGroup() {
  const intl = useIntl()
  const { state, actions, meta } = useConvertContext()
  const { config } = state
  const { setConfig } = actions
  const {
    optimizationDisabled,
    standardRetriesEffective,
    retryControlsDisabled,
    precheckEffective,
    retryFpsEffective,
    retryQualityEffective,
    lossyEffective,
  } = meta

  return (
    <Card as="section" tone="muted" className="config-group">
      <h3 className="card-title">{intl.formatMessage({ id: 'convert.performance' })}</h3>
      <div className="form-grid form-grid-performance">
        <label title="Lowest FPS allowed during recompression attempts.">
          {intl.formatMessage({ id: 'convert.minGifFps' })}
          <input
            type="number"
            min={1}
            value={config.minGifFps}
            onChange={(event) =>
              setConfig((prev) => ({ ...prev, minGifFps: Number.parseInt(event.target.value, 10) || 1 }))
            }
          />
        </label>

        <label title="Crush near-black pixels to pure black to remove noise and dithering artifacts in dark areas.">
          {intl.formatMessage({ id: 'convert.shadowDarkening' })}
          <select
            value={config.shadowDarkening}
            onChange={(event) =>
              setConfig((prev) => ({
                ...prev,
                shadowDarkening: event.target.value as ShadowDarkening,
              }))
            }
          >
            {SHADOW_DARKENING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {intl.formatMessage({ id: `convert.shadowDarkening.${level}` })}
              </option>
            ))}
          </select>
          <small className="field-note">{intl.formatMessage({ id: 'convert.shadowDarkening.note' })}</small>
        </label>

        <SwitchCard
          checked={precheckEffective}
          disabled={optimizationDisabled}
          label={intl.formatMessage({ id: 'convert.enablePrecheck' })}
          title="Estimate output size before encoding and stop early if likely too large."
          onChange={(checked) => setConfig((prev) => ({ ...prev, precheckEnabled: checked }))}
        />

        <Card className="raw-mode-card" title="Raw mode skips retry ladders and ignores max/target size checks.">
          <button
            type="button"
            className={optimizationDisabled ? 'raw-mode-btn active' : 'raw-mode-btn'}
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                disableOptimizations: !prev.disableOptimizations,
              }))
            }
          >
            {intl.formatMessage({
              id: optimizationDisabled ? 'convert.enableOptimizations' : 'convert.disableOptimizations',
            })}
          </button>
          <small className="field-note">
            {intl.formatMessage({
              id: optimizationDisabled ? 'convert.rawModeActive' : 'convert.rawModeInactive',
            })}
          </small>
        </Card>

        <label title="How many conversion jobs run in parallel (higher can be faster but less stable).">
          {intl.formatMessage({ id: 'convert.workerCount' })}
          <input
            type="number"
            min={1}
            max={MAX_SAFE_WASM_WORKERS}
            value={config.workerCount}
            onChange={(event) => {
              const requestedWorkerCount = Number.parseInt(event.target.value, 10) || 1
              const workerCount = Math.max(1, Math.min(MAX_SAFE_WASM_WORKERS, requestedWorkerCount))
              setConfig((prev) => ({ ...prev, workerCount }))
            }}
          />
        </label>

        <div className="form-cluster retry-controls">
          <SwitchCard
            checked={standardRetriesEffective}
            disabled={optimizationDisabled}
            label={intl.formatMessage({ id: 'convert.standardRetries' })}
            title="Enable standard recompression retries after initial encode."
            onChange={(checked) => setConfig((prev) => ({ ...prev, standardRetriesEnabled: checked }))}
          />

          <SwitchCard
            checked={retryFpsEffective}
            disabled={retryControlsDisabled}
            label={intl.formatMessage({ id: 'convert.fpsReduction' })}
            title="Allow standard retries to reduce FPS from GIF FPS down to Min GIF FPS."
            onChange={(checked) => setConfig((prev) => ({ ...prev, retryAllowFpsDrop: checked }))}
          />

          <SwitchCard
            checked={retryQualityEffective}
            disabled={retryControlsDisabled}
            label={intl.formatMessage({ id: 'convert.qualityReduction' })}
            title="Allow standard retries to reduce gifski quality for smaller output."
            onChange={(checked) => setConfig((prev) => ({ ...prev, retryAllowQualityDrop: checked }))}
          />

          {optimizationDisabled && (
            <p className="config-note">
              {intl.formatMessage({ id: 'convert.optimizationInactive' })}
            </p>
          )}
          {!optimizationDisabled && !config.standardRetriesEnabled && (
            <p className="config-note">
              {intl.formatMessage({ id: 'convert.retriesNeedStandard' })}
            </p>
          )}
        </div>

        <Card
          className="lossy-group"
          title="Extra lossy profiles used only when output is still above max GIF size."
        >
          <SwitchCard
            className="lossy-group-toggle"
            checked={lossyEffective}
            disabled={optimizationDisabled}
            label={intl.formatMessage({ id: 'convert.lossyFallback' })}
            title="Enable extra lossy profiles when GIF is still above max size."
            onChange={(checked) => setConfig((prev) => ({ ...prev, lossyOversize: checked }))}
          />
          <small className="field-note lossy-group-note">
            {intl.formatMessage({ id: lossyEffective ? 'convert.lossyOn' : 'convert.lossyOff' })}
          </small>
          <div className="lossy-group-fields">
            <label title="Lossy fallback aggressiveness (1 mild, 2 balanced, 3 aggressive).">
              {intl.formatMessage({ id: 'convert.lossyLevel' })}
              <input
                type="number"
                min={1}
                max={3}
                disabled={optimizationDisabled || !lossyEffective}
                value={config.lossyLevel}
                onChange={(event) => setConfig((prev) => ({ ...prev, lossyLevel: Number.parseInt(event.target.value, 10) || 1 }))}
              />
            </label>

            <label title="Maximum lossy attempts when output is still above max GIF size.">
              {intl.formatMessage({ id: 'convert.lossyAttempts' })}
              <input
                type="number"
                min={1}
                disabled={optimizationDisabled || !lossyEffective}
                value={config.lossyMaxAttempts}
                onChange={(event) =>
                  setConfig((prev) => ({ ...prev, lossyMaxAttempts: Number.parseInt(event.target.value, 10) || 1 }))
                }
              />
            </label>
          </div>
        </Card>
      </div>
    </Card>
  )
}

function OutputPatchingGroup() {
  const intl = useIntl()
  const { state, actions } = useConvertContext()
  const { config } = state
  const { setConfig } = actions

  return (
    <Card as="section" tone="muted" className="config-group">
      <h3 className="card-title">{intl.formatMessage({ id: 'convert.outputPatching' })}</h3>
      <div className="form-grid">
        <label title="Hex byte value used for EOF patching (for example 21 = 0x21).">
          {intl.formatMessage({ id: 'convert.eofByte' })}
          <input
            value={config.eofByte.toString(16).toUpperCase()}
            onChange={(event) => {
              try {
                const byte = parseHexByte(event.target.value)
                setConfig((prev) => ({ ...prev, eofByte: byte }))
              } catch {
                // ignore transient invalid text
              }
            }}
          />
        </label>

        <SwitchCard
          checked={config.eofPatchEnabled}
          label={intl.formatMessage({ id: 'convert.patchOutputEof' })}
          title="Patch the last byte of each output file with the configured EOF byte."
          onChange={(checked) => setConfig((prev) => ({ ...prev, eofPatchEnabled: checked }))}
        />

        <SwitchCard
          checked={config.headerPatchEnabled}
          label={intl.formatMessage({ id: 'convert.patchHeader' })}
          title="Rewrite GIF header logical width/height metadata on outputs."
          onChange={(checked) => setConfig((prev) => ({ ...prev, headerPatchEnabled: checked }))}
        />

        {config.headerPatchEnabled && (
          <>
            <label title="Width value written to GIF header bytes 6-7.">
              {intl.formatMessage({ id: 'convert.headerWidth' })}
              <input
                type="number"
                min={1}
                max={65535}
                value={config.headerWidth}
                onChange={(event) =>
                  setConfig((prev) => ({ ...prev, headerWidth: Number.parseInt(event.target.value, 10) || 1 }))
                }
              />
            </label>
            <label title="Height value written to GIF header bytes 8-9.">
              {intl.formatMessage({ id: 'convert.headerHeight' })}
              <input
                type="number"
                min={1}
                max={65535}
                value={config.headerHeight}
                onChange={(event) =>
                  setConfig((prev) => ({ ...prev, headerHeight: Number.parseInt(event.target.value, 10) || 1 }))
                }
              />
            </label>
          </>
        )}
      </div>
    </Card>
  )
}
