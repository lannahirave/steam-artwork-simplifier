import { useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import type { BackgroundMode, ConversionConfig } from '../../../lib/types'
import { MAX_OUTPUT_HEIGHT, clampOutputHeight } from '../../../lib/frameFit'
import { BACKGROUND_MODES } from '../../../lib/transparency'
import { useConvertContext } from '../../../contexts/convertContext'
import { CutPreview } from '../../CutPreview'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import './SourceSettings.css'

/** A 6-second clip made for this app (a disc crossing a dusk sky, with a running clock to trim against). */
const SAMPLE_SOURCE_URL = '/samples/sample-clip.mp4'
const SAMPLE_SOURCE_NAME = 'sample-clip.mp4'

interface SourceSettingsProps {
  /** True while the onboarding tour runs; Use sample clip is only offered then. */
  sampleAvailable: boolean
}

/** Source & layout group: preset, layout sizes, output height, background and the source file. */
export function SourceSettings({ sampleAvailable }: SourceSettingsProps) {
  const intl = useIntl()
  const { state, actions, meta } = useConvertContext()
  const { config, sourceFile, sourceEdit, busy } = state
  const { setConfig, onUpdatePreset, onSourceFileChange, onSourceEditChange, onUpdateWorkshopParts, onUpdateWorkshopRows } =
    actions
  const { presetPlan, showLongMp4Memo, showWorkshopMemoryMemo } = meta
  const sourceInputRef = useRef<HTMLInputElement | null>(null)
  const [sampleState, setSampleState] = useState<'idle' | 'loading' | 'error'>('idle')

  /**
   * Puts the bundled sample into the real file input and fires its change event, so it takes exactly
   * the path a picked file does and the input shows its name.
   */
  async function loadSampleSource(): Promise<void> {
    const input = sourceInputRef.current
    if (!input) {
      return
    }
    setSampleState('loading')
    try {
      const response = await fetch(SAMPLE_SOURCE_URL)
      if (!response.ok) {
        throw new Error(`Sample request failed with ${response.status}`)
      }
      const blob = await response.blob()
      const transfer = new DataTransfer()
      transfer.items.add(new File([blob], SAMPLE_SOURCE_NAME, { type: 'video/mp4' }))
      input.files = transfer.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
      setSampleState('idle')
    } catch {
      setSampleState('error')
    }
  }

  return (
    <Card as="section" tone="muted" className="config-group">
      <h3 className="card-title">{intl.formatMessage({ id: 'convert.sourceLayout' })}</h3>
      <div className="form-grid form-grid-source">
        <label
          className="field-preset"
          data-onboarding-target="preset"
          title="Select output mode: workshop splits into 5 equal slices, showcase splits into 506px + 100px, featured creates one wide GIF."
        >
          {intl.formatMessage({ id: 'convert.preset' })}
          <select value={config.preset} onChange={(event) => onUpdatePreset(event.target.value as ConversionConfig['preset'])}>
            <option value="workshop">{intl.formatMessage({ id: 'convert.option.workshop' })}</option>
            <option value="showcase">{intl.formatMessage({ id: 'convert.option.showcase' })}</option>
            <option value="featured">{intl.formatMessage({ id: 'convert.option.featured' })}</option>
            <option value="guide">{intl.formatMessage({ id: 'convert.option.guide' })}</option>
          </select>
        </label>

        {presetPlan.preset === 'workshop' && (
          <div className="workshop-fields">
            <label className="field-layout" title="Number of output slices for workshop preset.">
              {intl.formatMessage({ id: 'convert.parts' })}
              <input
                type="number"
                min={1}
                max={12}
                value={config.parts}
                onChange={(event) =>
                  onUpdateWorkshopParts(Number.parseInt(event.target.value, 10) || 1)
                }
              />
            </label>
            <label className="field-layout" title="Width in pixels of each workshop slice.">
              {intl.formatMessage({ id: 'convert.partWidth' })}
              <input
                type="number"
                min={1}
                value={config.partWidth}
                onChange={(event) =>
                  setConfig((prev) => ({ ...prev, partWidth: Number.parseInt(event.target.value, 10) || 1 }))
                }
              />
            </label>
            <label
              className="field-layout"
              title="Split the Workshop layout vertically. 1 row is the fastest, lowest-RAM default; 2-3 rows create a taller showcase grid, but multiply GIF count, conversion time, and memory use."
            >
              {intl.formatMessage({ id: 'convert.workshopRows' })}
              <select
                value={config.workshopRows}
                onChange={(event) =>
                  onUpdateWorkshopRows(Number.parseInt(event.target.value, 10) as ConversionConfig['workshopRows'])
                }
              >
                <option value={1}>{intl.formatMessage({ id: 'convert.option.rows1' })}</option>
                <option value={2}>{intl.formatMessage({ id: 'convert.option.rows2' })}</option>
                <option value={3}>{intl.formatMessage({ id: 'convert.option.rows3' })}</option>
              </select>
            </label>
          </div>
        )}

        {showWorkshopMemoryMemo && (
          <Card className="advisory-memo memory high-memory-advisory">
            <strong>{intl.formatMessage({ id: 'convert.memoryMemo.title' })}</strong>
            <p>{intl.formatMessage({ id: 'convert.memoryMemo.body' })}</p>
          </Card>
        )}

        {presetPlan.preset === 'featured' && (
          <label className="field-layout" title="Width in pixels of the featured output GIF.">
            {intl.formatMessage({ id: 'convert.featuredWidth' })}
            <input
              type="number"
              min={1}
              value={config.featuredWidth}
              onChange={(event) =>
                setConfig((prev) => ({ ...prev, featuredWidth: Number.parseInt(event.target.value, 10) || 1 }))
              }
            />
          </label>
        )}

        {presetPlan.preset === 'guide' && (
          <label className="field-layout" title="Guide preset outputs a centered square GIF at 195x195.">
            {intl.formatMessage({ id: 'convert.guideSize' })}
            <input value={intl.formatMessage({ id: 'convert.fixed.guideSize' })} disabled />
          </label>
        )}

        {presetPlan.preset === 'showcase' && (
          <>
            <label className="field-layout-wide" title="Artwork showcase preset uses a fixed two-part split from a total width of 606 pixels.">
              {intl.formatMessage({ id: 'convert.showcaseSplit' })}
              <input value={intl.formatMessage({ id: 'convert.fixed.showcaseSplit' })} disabled />
            </label>
            <label className="field-layout-wide" title="Total target width used before splitting the showcase output.">
              {intl.formatMessage({ id: 'convert.showcaseTotalWidth' })}
              <input value={intl.formatMessage({ id: 'convert.fixed.showcaseWidth' })} disabled />
            </label>
          </>
        )}

        {presetPlan.preset !== 'guide' && (
          <div className="height-fields">
            <label className="field-layout" title="Output height in pixels. Leave empty to follow the source's shape.">
              {intl.formatMessage({ id: 'convert.outputHeight' })}
              <input
                type="number"
                min={1}
                max={MAX_OUTPUT_HEIGHT}
                inputMode="numeric"
                placeholder={intl.formatMessage({ id: 'convert.outputHeight.auto' })}
                value={config.outputHeight > 0 ? config.outputHeight : ''}
                aria-describedby="output-height-note"
                onChange={(event) =>
                  setConfig((prev) => ({
                    ...prev,
                    outputHeight: clampOutputHeight(Number.parseInt(event.target.value, 10)),
                  }))
                }
              />
            </label>
            <label className="field-layout" title="How the source fills a custom height: crop the overflow, or keep everything and add black bars.">
              {intl.formatMessage({ id: 'convert.heightFit' })}
              <select
                value={config.heightFit}
                disabled={config.outputHeight <= 0}
                onChange={(event) =>
                  setConfig((prev) => ({ ...prev, heightFit: event.target.value as ConversionConfig['heightFit'] }))
                }
              >
                <option value="crop">{intl.formatMessage({ id: 'convert.option.fitCrop' })}</option>
                <option value="letterbox">{intl.formatMessage({ id: 'convert.option.fitLetterbox' })}</option>
              </select>
            </label>
            <p id="output-height-note" className="field-note height-fields-note">
              {intl.formatMessage({ id: 'convert.outputHeight.note' })}
            </p>
          </div>
        )}

        <div className="background-fields">
          <label
            className="field-layout"
            title="Auto keeps transparency only when the source has it (transparent PNG, GIF, WebP or WebM). Transparent also makes letterbox bars see-through. Black flattens everything onto black."
          >
            {intl.formatMessage({ id: 'convert.background' })}
            <select
              value={config.background}
              aria-describedby="background-note"
              onChange={(event) =>
                setConfig((prev) => ({ ...prev, background: event.target.value as BackgroundMode }))
              }
            >
              {BACKGROUND_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {intl.formatMessage({ id: `convert.background.${mode}` })}
                </option>
              ))}
            </select>
          </label>
          <p id="background-note" className="field-note background-fields-note">
            {intl.formatMessage({ id: 'convert.background.note' })}
            {presetPlan.preset === 'guide' && config.background !== 'black' && (
              <> {intl.formatMessage({ id: 'convert.background.guideNote' })}</>
            )}
          </p>
        </div>

        <label className="field-source" data-onboarding-target="source" title="Choose a source video or image file (GIF/PNG/WEBP/JPG/BMP) to convert to GIF output.">
          {intl.formatMessage({ id: 'convert.sourceFile' })}
          <div className="field-input-row source-input-row">
            <input
              ref={sourceInputRef}
              type="file"
              // The label also wraps the sample button; keep its text out of the input's name.
              aria-label={intl.formatMessage({ id: 'convert.sourceFile' })}
              accept="video/*,.gif,image/gif,.png,image/png,.webp,image/webp,.jpg,.jpeg,image/jpeg,.bmp,image/bmp"
              onChange={(event) => {
                setSampleState('idle')
                onSourceFileChange(event)
              }}
            />
            {sampleAvailable && !sourceFile && (
              <Button
                size="small"
                disabled={busy || sampleState === 'loading'}
                onClick={() => void loadSampleSource()}
              >
                {intl.formatMessage({
                  id: sampleState === 'loading' ? 'convert.sample.loading' : 'convert.sample.use',
                })}
              </Button>
            )}
          </div>
          {sampleAvailable && sampleState === 'error' && (
            <small className="field-note" role="alert">
              {intl.formatMessage({ id: 'convert.sample.error' })}
            </small>
          )}
        </label>

        {sourceFile && (
          <CutPreview
            file={sourceFile}
            config={config}
            edit={sourceEdit}
            onEditChange={onSourceEditChange}
            disabled={busy}
          />
        )}

        {showLongMp4Memo && (
          <Card className="advisory-memo source-advisory">
            <strong>{intl.formatMessage({ id: 'convert.longMp4Memo.title' })}</strong>
            <p>{intl.formatMessage({ id: 'convert.longMp4Memo.body' })}</p>
          </Card>
        )}
      </div>
    </Card>
  )
}
