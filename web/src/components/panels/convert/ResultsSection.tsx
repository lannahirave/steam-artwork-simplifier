import type { CSSProperties } from 'react'
import { useIntl } from 'react-intl'
import { formatElapsed, type ArtifactView } from '../../../agents/appAgents'
import { useConvertContext } from '../../../contexts/convertContext'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import './ResultsSection.css'

interface ResultsSectionProps {
  /** Switches to the Library tab. */
  onOpenLibrary?: () => void
}

/** The finished GIFs: timing, library save status, ZIP / profile preview, FPS headroom tip and the grid. */
export function ResultsSection({ onOpenLibrary }: ResultsSectionProps) {
  const intl = useIntl()
  const { state, actions, meta } = useConvertContext()
  const { config, lastElapsedMs, artifactViews, profilePreviewError, librarySave, fpsHeadroom } = state
  const { onConvertAtSuggestedFps, onDownloadZip, onOpenProfilePreview } = actions
  const { resultsGridClassName, profilePreviewAvailable } = meta
  if (artifactViews.length === 0) {
    return null
  }
  const resultsGridStyle = resultsGridClassName.includes('workshop-grid')
    ? ({ '--workshop-columns': config.parts } as CSSProperties)
    : undefined

  return (
    <>
      {lastElapsedMs !== null && (
        <p className="result-timing">
          {intl.formatMessage({ id: 'convert.outputReady' }, { time: formatElapsed(lastElapsedMs) })}
        </p>
      )}
      {(librarySave.status === 'saving' || librarySave.status === 'saved') && (
        <div className="library-saved-callout" role="status">
          <span className="library-saved-icon" aria-hidden="true">
            {librarySave.status === 'saved' ? '✓' : '…'}
          </span>
          <div className="library-saved-text">
            <p>
              {intl.formatMessage({
                id: librarySave.status === 'saved' ? 'convert.library.saved' : 'convert.library.saving',
              })}{' '}
              {librarySave.status === 'saved' && onOpenLibrary && (
                <button type="button" className="inline-link" onClick={onOpenLibrary}>
                  {intl.formatMessage({ id: 'convert.library.open' })}
                </button>
              )}
            </p>
            {librarySave.status === 'saved' && librarySave.evictedCount > 0 && (
              <p className="library-saved-note">
                {intl.formatMessage(
                  { id: 'convert.library.evicted' },
                  { count: librarySave.evictedCount },
                )}
              </p>
            )}
          </div>
        </div>
      )}
      <div className="results-actions-row">
        <button onClick={onDownloadZip}>
          {intl.formatMessage({ id: 'convert.downloadZip' })}
        </button>
        {profilePreviewAvailable && (
          <button
            type="button"
            title={intl.formatMessage({ id: 'convert.profilePreview.hint' })}
            onClick={onOpenProfilePreview}
          >
            {intl.formatMessage({ id: 'convert.profilePreview.open' })}
          </button>
        )}
      </div>
      {librarySave.status === 'failed' && (
        <p className="library-save-status is-failed" role="alert">
          {intl.formatMessage({ id: 'convert.library.saveFailed' }, { detail: librarySave.detail })}
        </p>
      )}
      {profilePreviewError && (
        <p className="profile-preview-error" role="alert">{profilePreviewError}</p>
      )}
      {fpsHeadroom && (
        <div className="fps-headroom">
          <p>
            {intl.formatMessage(
              { id: 'convert.fpsHeadroom.message' },
              {
                largestKb: Math.round(fpsHeadroom.largestKb),
                targetKb: fpsHeadroom.targetKb,
                currentFps: fpsHeadroom.currentFps,
                suggestedFps: fpsHeadroom.suggestedFps,
              },
            )}
          </p>
          <Button size="small" onClick={onConvertAtSuggestedFps}>
            {intl.formatMessage({ id: 'convert.fpsHeadroom.action' }, { fps: fpsHeadroom.suggestedFps })}
          </Button>
        </div>
      )}
      <section className={resultsGridClassName} style={resultsGridStyle}>
        {artifactViews.map((item) => (
          <ResultCard key={item.artifact.name} item={item} />
        ))}
      </section>
    </>
  )
}

function ResultCard({ item }: { item: ArtifactView }) {
  const intl = useIntl()
  const { isCompactStrip, getQualityReductionPercent, downloadBlob: onDownloadBlob } = useConvertContext().meta

  return (
    <Card
      as="article"
      className="result-card"
      style={isCompactStrip ? { width: `${item.artifact.width}px` } : undefined}
    >
      {!isCompactStrip && (
        <>
          <h3 className="card-title">{item.artifact.name}</h3>
          <p>
            {item.artifact.width}x{item.artifact.height} | {item.artifact.status}
          </p>
        </>
      )}
      {isCompactStrip && (
        <p className="compact-caption">
          {item.artifact.name} | {item.artifact.width}x{item.artifact.height}
        </p>
      )}
      <img
        src={item.url}
        alt={item.artifact.name}
        className={item.artifact.transparent ? 'is-transparent' : undefined}
        loading="lazy"
        style={
          isCompactStrip
            ? {
                width: `${item.artifact.width}px`,
                height: `${item.artifact.height}px`,
              }
            : {
                // Show the GIF at its real output size (e.g. 195x195 for guides)
                // instead of stretching it to the card width.
                width: `${item.artifact.width}px`,
                maxWidth: '100%',
                height: 'auto',
              }
        }
      />
      <div className={isCompactStrip ? 'gif-meta compact' : 'gif-meta'}>
        {item.artifact.finalFps > 0 && (
          <span>{intl.formatMessage({ id: 'convert.fpsMeta' }, { fps: item.artifact.finalFps })}</span>
        )}
        <span>
          {intl.formatMessage(
            { id: 'convert.qualityReductionMeta' },
            { percent: getQualityReductionPercent(item.artifact.finalQuality) },
          )}
        </span>
      </div>
      <div className={isCompactStrip ? 'download-row compact' : 'download-row'}>
        <span className="gif-size">{item.artifact.sizeKb.toFixed(1)}KB</span>
        <button
          className={isCompactStrip ? 'compact-download' : ''}
          onClick={() => onDownloadBlob(item.artifact.name, item.artifact.blob)}
        >
          {intl.formatMessage({ id: isCompactStrip ? 'convert.downloadShort' : 'convert.download' })}
        </button>
      </div>
    </Card>
  )
}
