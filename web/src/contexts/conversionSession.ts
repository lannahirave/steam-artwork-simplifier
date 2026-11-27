import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { useIntl } from 'react-intl'
import { convertVideo, type ConversionProgress } from '../lib/conversion'
import type { ConversionConfig, MemoryDebugSession } from '../lib/types'
import { createZip } from '../lib/zip'
import type { SourceEdit } from '../lib/sourceEdit'
import { trackConversionComplete } from '../lib/trackConversion'
import { resolvePresetPlan } from '../lib/presetPlan'
import type { PresetPlan } from '../lib/presetPlan'
import { inspectBrowserSupport, type BrowserSupportReport } from '../lib/browserSupport'
import { canPreviewOnProfile, profilePreviewUrl } from '../lib/profileHandoff'
import type { ConversionLayout } from '../lib/artworkLibrary'
import { shouldShowLongMp4Memo, type SourceMediaMetadata } from '../lib/sourceAdvisories'
import { formatLogTime } from '../lib/logTime'
import {
  cleanupArtifactViews,
  downloadBlob,
  formatElapsed,
  getQualityReductionPercent,
  toArtifactViews,
  type ArtifactView,
} from '../agents/appAgents'
import type { MessageId } from '../i18n/messages'
import { useFeedbackPrompt } from './useFeedbackPrompt'
import type { FpsHeadroom } from '../lib/sizeStrategy'
import { useConversionProgress } from './conversion/useConversionProgress'
import { useConvertConfig } from './conversion/useConvertConfig'
import { useFpsEstimate } from './conversion/useFpsEstimate'
import { useLibrarySave, type LibrarySaveState } from './conversion/useLibrarySave'
import { MEMORY_DEBUG_ENABLED, useMemoryDebugSession } from './conversion/useMemoryDebugSession'
import { useSourceFile } from './conversion/useSourceFile'
import { useWorkerPool } from './conversion/useWorkerPool'

export type { LibrarySaveState } from './conversion/useLibrarySave'

export interface ConvertState {
  config: ConversionConfig
  sourceFile: File | null
  /** Crop/trim from the Cut Preview editor; reset whenever the source changes. */
  sourceEdit: SourceEdit | null
  sourceMetadata: SourceMediaMetadata | null
  busy: boolean
  finishingCurrent: boolean
  progress: ConversionProgress[]
  logs: string[]
  warnings: string[]
  error: string
  artifactViews: ArtifactView[]
  progressPercent: number
  progressLabel: string
  elapsedMs: number
  lastElapsedMs: number | null
  estimatingFps: boolean
  fpsEstimateInfo: string
  memoryDebug: MemoryDebugSession
  feedbackPromptOpen: boolean
  /** Set when the results could not be saved for the Steam profile preview. */
  profilePreviewError: string
  /** Whether the latest results are saved in the Library. */
  librarySave: LibrarySaveState
  /** Set when the latest results left room for a higher FPS and the settings are unchanged. */
  fpsHeadroom: FpsHeadroom | null
}

export interface ConvertActions {
  setConfig: Dispatch<SetStateAction<ConversionConfig>>
  onUpdatePreset: (preset: ConversionConfig['preset']) => void
  onSourceFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onSourceEditChange: (edit: SourceEdit | null) => void
  onEstimateAndApplyFps: () => void
  onRunConversion: () => void
  /** Converts again at the FPS suggested by `fpsHeadroom`. */
  onConvertAtSuggestedFps: () => void
  onCancelConversion: () => void
  onFinishCurrentConversion: () => void
  onDownloadZip: () => void
  onResetConvertState: () => void
  onUpdateWorkshopParts: (parts: number) => void
  onUpdateWorkshopRows: (rows: ConversionConfig['workshopRows']) => void
  onDismissFeedbackPrompt: () => void
  /** Opens the saved results on a Steam profile in SteamCanvas. */
  onOpenProfilePreview: () => void
}

export interface ConvertMeta {
  convertDisabled: boolean
  optimizationDisabled: boolean
  standardRetriesEffective: boolean
  retryControlsDisabled: boolean
  precheckEffective: boolean
  retryFpsEffective: boolean
  retryQualityEffective: boolean
  lossyEffective: boolean
  isCompactStrip: boolean
  resultsGridClassName: string
  getQualityReductionPercent: (finalQuality: number) => number
  downloadBlob: (name: string, blob: Blob) => void
  presetPlan: PresetPlan
  showLongMp4Memo: boolean
  showWorkshopMemoryMemo: boolean
  browserSupport: BrowserSupportReport
  /** The results fit a Workshop, Artwork or Featured Artwork Showcase on a profile. */
  profilePreviewAvailable: boolean
}

export interface ConvertContextValue {
  state: ConvertState
  actions: ConvertActions
  meta: ConvertMeta
}

export function toArchiveBaseName(fileName: string): string {
  const trimmed = fileName.trim()
  if (!trimmed) {
    return 'steam-artwork-output'
  }
  const dotIndex = trimmed.lastIndexOf('.')
  if (dotIndex <= 0) {
    return trimmed
  }
  return trimmed.slice(0, dotIndex)
}

export function getArtifactLayoutClassName(artifactViews: ArtifactView[]): {
  isCompactStrip: boolean
  resultsGridClassName: string
} {
  const isPartNamedOutput = (name: string): boolean => /_part_\d{2}\.(?:gif|png|jpg|webp)$/i.test(name)
  const isWorkshopGridOutput = (name: string): boolean => /_row_\d{2}_part_\d{2}\.(?:gif|png|jpg|webp)$/i.test(name)
  const isWorkshopStrip =
    artifactViews.length === 5 &&
    artifactViews.every((item) => isPartNamedOutput(item.artifact.name))
  const isWorkshopGrid =
    artifactViews.length > 0 &&
    artifactViews.every((item) => isWorkshopGridOutput(item.artifact.name))
  const isShowcaseStrip =
    artifactViews.length === 2 &&
    artifactViews.every((item) => isPartNamedOutput(item.artifact.name))

  return {
    isCompactStrip: isWorkshopStrip || isWorkshopGrid || isShowcaseStrip,
    resultsGridClassName: isWorkshopStrip
      ? 'results-grid workshop-strip'
      : isWorkshopGrid
        ? 'results-grid workshop-grid'
        : isShowcaseStrip
        ? 'results-grid showcase-strip'
        : 'results-grid',
  }
}

/**
 * The Convert tab's session: settings, source, one conversion run at a time, and its results.
 * Each concern lives in its own hook under `./conversion/`; this hook runs the lifecycle that ties
 * them together (start, finish current, cancel, reset) and assembles the context value.
 */
export function useConversionSession(): ConvertContextValue {
  const intl = useIntl()
  const [browserSupport] = useState<BrowserSupportReport>(() => inspectBrowserSupport())
  const settings = useConvertConfig()
  const { config, setConfig, presetPlan } = settings
  const source = useSourceFile()
  const { sourceFile, sourceEdit, sourceMetadata } = source
  const workerPool = useWorkerPool()
  const [busy, setBusy] = useState(false)
  const [finishingCurrent, setFinishingCurrent] = useState(false)
  const runProgress = useConversionProgress(busy)
  const [logs, setLogs] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [error, setError] = useState<string>('')
  const [artifactViews, setArtifactViews] = useState<ArtifactView[]>([])
  const [lastConversionSourceName, setLastConversionSourceName] = useState('')
  const [lastConversionLayout, setLastConversionLayout] = useState<ConversionLayout | null>(null)
  const [profilePreviewError, setProfilePreviewError] = useState('')
  const library = useLibrarySave()
  const fpsEstimate = useFpsEstimate({ ensurePool: workerPool.ensurePool, setConfig, setError })
  const [headroomRun, setHeadroomRun] = useState<{ config: ConversionConfig; headroom: FpsHeadroom | null } | null>(null)
  const fpsHeadroom = headroomRun?.config === config ? headroomRun.headroom : null
  const memory = useMemoryDebugSession()
  const { open: feedbackPromptOpen, arm: armFeedbackPrompt, dismiss: dismissFeedbackPrompt } = useFeedbackPrompt()
  const finishCurrentRequestedRef = useRef(false)

  useEffect(() => {
    return () => {
      cleanupArtifactViews(artifactViews)
    }
  }, [artifactViews])

  const { isCompactStrip, resultsGridClassName } = getArtifactLayoutClassName(artifactViews)
  const formatMessage = (id: MessageId, values?: Record<string, number | string>): string =>
    intl.formatMessage({ id }, values)

  function resetConvertState(): void {
    runProgress.reset()
    setLogs([])
    setWarnings([])
    setError('')
    fpsEstimate.clearInfo()
    finishCurrentRequestedRef.current = false
    setFinishingCurrent(false)
    cleanupArtifactViews(artifactViews)
    setArtifactViews([])
    setProfilePreviewError('')
    library.reset()
    setHeadroomRun(null)
    memory.reset()
  }

  function failForUnsupportedBrowser(): void {
    resetConvertState()
    const time = formatLogTime()
    const entries = browserSupport.diagnosticLog.map((message) => ({
      stage: 'browser-support',
      message,
      time,
    }))
    runProgress.showStartFailure(
      entries,
      formatMessage('convert.status.failed', { message: browserSupport.summary }),
    )
    setLogs(entries.map((entry) => `[${entry.time}] [${entry.stage}] ${entry.message}`))
    setWarnings(browserSupport.reasons.map((reason) => `${reason.label}: ${reason.detail}`))
    setError(browserSupport.summary)
  }

  function convertAtSuggestedFps(): void {
    if (!fpsHeadroom || busy) {
      return
    }
    const nextConfig = { ...config, gifFps: fpsHeadroom.suggestedFps }
    setConfig(nextConfig)
    void runConversion(nextConfig)
  }

  async function runConversion(activeConfig: ConversionConfig = config): Promise<void> {
    if (!sourceFile) {
      return
    }

    if (!browserSupport.supported) {
      failForUnsupportedBrowser()
      return
    }

    const plan = resolvePresetPlan(activeConfig)
    const runtimeConfig: ConversionConfig = {
      ...activeConfig,
      workerCount: plan.effectiveWorkerCount,
    }
    const extraWarnings: string[] = []
    const conversionSourceName = sourceFile.name
    const conversionLayout: ConversionLayout = {
      preset: activeConfig.preset,
      workshopParts: activeConfig.parts,
      workshopRows: activeConfig.workshopRows,
    }
    setLastConversionSourceName(conversionSourceName)
    setLastConversionLayout(conversionLayout)

    finishCurrentRequestedRef.current = false
    setFinishingCurrent(false)
    resetConvertState()
    const startedAt = runProgress.start(plan.jobCount, formatMessage('convert.status.starting'))
    setBusy(true)
    const stopMemorySampling = memory.startSampling()

    try {
      const pool = workerPool.ensurePool(runtimeConfig.workerCount)
      if (runtimeConfig.workerCount !== activeConfig.workerCount) {
        extraWarnings.push(
          formatMessage('convert.runtime.workerCountCapped', { count: runtimeConfig.workerCount }),
        )
        runProgress.setLabel(
          formatMessage('convert.status.startingWithWorkers', { count: runtimeConfig.workerCount }),
        )
      }
      const result = await convertVideo(
        { file: sourceFile, edit: sourceEdit },
        runtimeConfig,
        pool,
        {
          onProgress: runProgress.append,
          onMemoryDebug: memory.appendEvent,
          memoryDebugEnabled: MEMORY_DEBUG_ENABLED,
          shouldFinishCurrent: () => finishCurrentRequestedRef.current,
          formatMessage,
        },
      )

      setLogs(result.logs)
      setWarnings([...extraWarnings, ...result.warnings])
      const nextArtifactViews = toArtifactViews(result.artifacts)
      memory.recordPreviewUrls(nextArtifactViews)
      setArtifactViews(nextArtifactViews)
      setHeadroomRun({ config: activeConfig, headroom: result.fpsHeadroom })
      if (result.artifacts.length > 0) {
        library.save(
          conversionLayout,
          result.artifacts,
          conversionSourceName,
          result.completionStatus === 'complete',
        )
        trackConversionComplete()
      }
      const totalMs = Date.now() - startedAt
      runProgress.complete(
        totalMs,
        result.completionStatus === 'complete'
          ? formatMessage('convert.status.completeIn', { time: formatElapsed(totalMs) })
          : formatMessage('convert.status.finishedCurrentIn', { time: formatElapsed(totalMs) }),
      )
    } catch (conversionError) {
      const message = conversionError instanceof Error ? conversionError.message : String(conversionError)
      runProgress.stopClock(Date.now() - startedAt)
      setError(message)
      runProgress.setLabel(formatMessage('convert.status.failed', { message }))
    } finally {
      stopMemorySampling()
      void memory.recordBrowserSample('conversion-finished')
      setBusy(false)
      setFinishingCurrent(false)
      finishCurrentRequestedRef.current = false
      runProgress.clearStart()
    }
  }

  function finishCurrentConversion(): void {
    if (!busy || finishingCurrent) {
      return
    }
    finishCurrentRequestedRef.current = true
    setFinishingCurrent(true)
    runProgress.setLabel(formatMessage('convert.status.finishingActiveWorkers'))
    workerPool.finishCurrent()
  }

  function cancelConversion(): void {
    const elapsed = runProgress.elapsedSinceStart()
    if (elapsed !== null) {
      runProgress.stopClock(elapsed)
    }
    finishCurrentRequestedRef.current = false
    workerPool.cancelAll()
    setBusy(false)
    setFinishingCurrent(false)
    setError(formatMessage('convert.status.cancelled'))
    runProgress.setLabel(formatMessage('convert.status.cancelled'))
    runProgress.clearStart()
  }

  async function downloadZip(): Promise<void> {
    if (artifactViews.length === 0) {
      return
    }

    const sourceNameForArchive = lastConversionSourceName || sourceFile?.name || ''
    const archiveName = `${toArchiveBaseName(sourceNameForArchive)}.zip`

    const zip = await createZip(
      artifactViews.map((item) => ({
        name: item.artifact.name,
        blob: item.artifact.blob,
      })),
      archiveName,
    )
    downloadBlob(zip.name, zip.blob)
    armFeedbackPrompt()
  }

  function openProfilePreview(): void {
    const artifacts = artifactViews.map((item) => item.artifact)
    if (busy || !lastConversionLayout || !canPreviewOnProfile(lastConversionLayout, artifacts)) {
      return
    }
    const id = library.savedId()
    if (!id) {
      const detail = library.librarySave.status === 'failed' ? library.librarySave.detail : ''
      setProfilePreviewError(formatMessage('convert.profilePreview.saveFailed', { detail }))
      return
    }
    setProfilePreviewError('')
    // The entry may still be being written; the bridge retries briefly if SteamCanvas asks first.
    window.open(profilePreviewUrl(id), '_blank', 'noopener,noreferrer')
  }

  function handleSourceFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const outcome = source.selectFromInput(event)
    fpsEstimate.clearInfo()
    if (outcome === 'unsupported') {
      setError(formatMessage('convert.error.unsupportedSource'))
    } else if (outcome === 'selected') {
      setError('')
    }
  }

  async function estimateAndApplyFps(): Promise<void> {
    if (!sourceFile || busy || fpsEstimate.estimatingFps) {
      return
    }

    if (!browserSupport.supported) {
      failForUnsupportedBrowser()
      return
    }

    await fpsEstimate.estimateAndApply(sourceFile, sourceEdit, config)
  }

  return {
    state: {
      config,
      sourceFile,
      sourceEdit,
      sourceMetadata,
      busy,
      finishingCurrent,
      progress: runProgress.progress,
      logs,
      warnings,
      error,
      artifactViews,
      progressPercent: runProgress.progressPercent,
      progressLabel: runProgress.progressLabel,
      elapsedMs: runProgress.elapsedMs,
      lastElapsedMs: runProgress.lastElapsedMs,
      estimatingFps: fpsEstimate.estimatingFps,
      fpsEstimateInfo: fpsEstimate.fpsEstimateInfo,
      memoryDebug: memory.memoryDebug,
      feedbackPromptOpen,
      profilePreviewError,
      librarySave: library.librarySave,
      fpsHeadroom,
    },
    actions: {
      setConfig,
      onUpdatePreset: settings.updatePreset,
      onSourceFileChange: handleSourceFileChange,
      onSourceEditChange: source.setSourceEdit,
      onEstimateAndApplyFps: () => void estimateAndApplyFps(),
      onRunConversion: () => void runConversion(),
      onConvertAtSuggestedFps: convertAtSuggestedFps,
      onCancelConversion: cancelConversion,
      onFinishCurrentConversion: finishCurrentConversion,
      onDownloadZip: () => void downloadZip(),
      onResetConvertState: resetConvertState,
      onUpdateWorkshopParts: settings.updateWorkshopParts,
      onUpdateWorkshopRows: settings.updateWorkshopRows,
      onDismissFeedbackPrompt: dismissFeedbackPrompt,
      onOpenProfilePreview: openProfilePreview,
    },
    meta: {
      convertDisabled: busy || !sourceFile,
      ...settings.effective,
      isCompactStrip,
      resultsGridClassName,
      getQualityReductionPercent,
      downloadBlob: (name: string, blob: Blob) => {
        downloadBlob(name, blob)
        armFeedbackPrompt()
      },
      presetPlan,
      showLongMp4Memo: shouldShowLongMp4Memo(sourceMetadata),
      showWorkshopMemoryMemo: settings.showWorkshopMemoryMemo,
      browserSupport,
      profilePreviewAvailable: !busy && canPreviewOnProfile(
        lastConversionLayout,
        artifactViews.map((item) => item.artifact),
      ),
    },
  }
}

