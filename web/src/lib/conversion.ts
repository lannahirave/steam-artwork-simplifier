import { runPrecheck } from './precheck'
import { resolveFrameHeight } from './frameFit'
import { findFpsHeadroom, type FpsHeadroom } from './sizeStrategy'
import { type ConversionWorkerPool, isFinishCurrentConversionError } from './conversionWorkerPool'
import { type PresetPlan, resolvePresetPlan } from './presetPlan'
import { distributeEvenly } from './workshopRows'
import type {
  ConversionConfig,
  ConversionInput,
  ConversionResult,
  SourceProbe,
  WorkerArtifactData,
} from './types'
import { createOutputTracker, finalizeOutputs, type OutputTracker } from './conversion/output'
import { createConversionRun, type ConversionOptions, type ConversionRun } from './conversion/runContext'
import { runFeaturedPreset, runGuidePreset } from './conversion/singleOutput'
import { prepareSource, type PreparedSource } from './conversion/source'
import { runSplitPreset } from './conversion/splitOutput'

export type { ConversionOptions, ConversionProgress } from './conversion/runContext'

export interface ConversionExecutionResult extends ConversionResult {
  probe: SourceProbe
  /** Set when the largest GIF left room for a higher FPS. */
  fpsHeadroom: FpsHeadroom | null
}

/** Size precheck before any encode; throws when the estimate is over the allowed size. */
function runPrecheckStep(
  config: ConversionConfig,
  plan: PresetPlan,
  source: PreparedSource,
  defaultRowHeights: number[] | undefined,
  run: ConversionRun,
): void {
  if (config.disableOptimizations) {
    run.warn('precheck', run.formatMessage('convert.runtime.optimizationsDisabled'))
    return
  }
  if (!config.precheckEnabled) {
    return
  }

  const precheck = runPrecheck({
    srcWidth: source.probe.width,
    srcHeight: source.probe.height,
    duration: source.probe.duration,
    parts: plan.jobCount,
    partWidth: plan.partWidth,
    totalTargetWidth: plan.totalTargetWidth,
    sampleGifWidth: plan.sampleGifWidth,
    sampleGifHeight: defaultRowHeights
      ? Math.max(...defaultRowHeights)
      : undefined,
    targetHeight: source.customHeight ?? undefined,
    minGifFps: config.minGifFps,
    maxGifKb: config.maxGifKb,
    precheckBppf: config.precheckBppf,
    precheckMarginPct: config.precheckMarginPct,
  })
  run.warn('precheck', run.formatMessage('convert.runtime.precheckEstimate', {
    estimatedKb: precheck.estimatedKb.toFixed(1),
    minGifFps: config.minGifFps,
    allowedKb: precheck.allowedKb.toFixed(1),
  }))
  if (precheck.shouldBlock) {
    throw new Error(run.formatMessage('convert.runtime.precheckBlocked', {
      estimatedKb: precheck.estimatedKb.toFixed(1),
      allowedKb: precheck.allowedKb.toFixed(1),
    }))
  }
}

/**
 * "Finish current" stopped the run: keep the newest complete set, else whatever finished, and
 * say how many outputs that is.
 */
function recoverFinishedEarly(
  completedItems: unknown[],
  outputs: OutputTracker,
  run: ConversionRun,
): WorkerArtifactData[] {
  const completedSet = completedItems.filter((item): item is WorkerArtifactData => (
    typeof item === 'object' && item !== null && 'fileBytes' in item
  ))
  const availableSet = outputs.lastComplete ?? (completedSet.length > 0 ? completedSet : outputs.latest)
  if (availableSet.length > 0) {
    run.warn('warn', run.formatMessage('convert.runtime.finishedEarlyWithOutputs', {
      available: availableSet.length,
      expected: outputs.expected,
    }))
    return availableSet
  }
  run.warn('warn', run.formatMessage('convert.runtime.finishedEarlyWithoutOutputs', {
    expected: outputs.expected,
  }))
  return []
}

/**
 * Converts one source into the outputs for `config.preset`: load and probe the source, precheck
 * the size, run the preset's encode strategy on the worker pool, then post-process the outputs.
 */
export async function convertVideo(
  input: ConversionInput,
  config: ConversionConfig,
  pool: ConversionWorkerPool,
  options: ConversionOptions = {},
): Promise<ConversionExecutionResult> {
  const run = createConversionRun(options)
  const { emit } = run

  emit('init', `Preparing ${config.workerCount} ffmpeg worker(s).`)
  await pool.warmup()

  const source = await prepareSource(input, config, pool, run)
  const { probe } = source
  const plan = resolvePresetPlan(config)
  const defaultRowHeights =
    plan.splitRows > 1
      ? distributeEvenly(
          resolveFrameHeight(config, probe.width, probe.height, plan.totalTargetWidth),
          plan.splitRows,
        )
      : undefined

  runPrecheckStep(config, plan, source, defaultRowHeights, run)

  emit('convert', `Starting ${plan.jobCount} conversion task(s).`)

  const outputs = createOutputTracker(plan.jobCount)
  let resultData: WorkerArtifactData[]
  let completionStatus: ConversionResult['completionStatus'] = 'complete'
  try {
    const step = { source, config, plan, pool, run }
    if (config.preset === 'featured') {
      outputs.accept([await runFeaturedPreset(step)])
    } else if (config.preset === 'guide') {
      outputs.accept([await runGuidePreset(step)])
    } else {
      await runSplitPreset({ ...step, outputs, initialRowHeights: defaultRowHeights })
    }
    resultData = outputs.latest
  } catch (error) {
    if (!isFinishCurrentConversionError(error)) {
      throw error
    }
    completionStatus = 'finished-incomplete'
    resultData = recoverFinishedEarly(error.completedItems, outputs, run)
  }

  await pool.clearFrameCaches({
    memoryDebugEnabled: run.memoryDebugEnabled,
    onMemoryDebug: run.workerMemory,
  })

  const artifacts = await finalizeOutputs(resultData, source.alpha, config, run)

  if (completionStatus === 'complete') {
    emit('done', run.formatMessage('convert.runtime.doneComplete'))
  } else {
    emit('done', run.formatMessage('convert.runtime.doneFinishedEarly'))
  }

  const fpsHeadroom = completionStatus === 'complete' && !config.disableOptimizations && !source.isStillImage
    ? findFpsHeadroom({ items: artifacts, targetGifKb: config.targetGifKb, sourceFps: probe.fps })
    : null

  return {
    probe,
    fpsHeadroom,
    artifacts,
    logs: run.logs,
    warnings: run.warnings,
    completionStatus,
    completedOutputs: artifacts.length,
    expectedOutputs: outputs.expected,
  }
}
