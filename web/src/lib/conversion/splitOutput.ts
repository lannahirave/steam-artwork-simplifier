import {
  type ConversionWorkerPool,
  FinishCurrentConversionError,
  isFinishCurrentConversionError,
} from '../conversionWorkerPool'
import type { PresetPlan } from '../presetPlan'
import {
  analyzeSplitPartWeights,
  estimateFpsForKbTarget,
  orderSplitPartIndicesByWeight,
} from '../sizeStrategy'
import { recoverSplitBatchQuality } from '../splitRecovery'
import type { ConversionConfig, ConvertPartPayload, WorkerArtifactData } from '../types'
import {
  WORKSHOP_ROW_BALANCE_PASSES,
  aggregateWorkshopRowSizes,
  balanceWorkshopRowHeights,
} from '../workshopRows'
import type { OutputTracker } from './output'
import {
  buildBasePayload,
  CONVERT_TASK_TIMEOUT_MS,
  type EncodeOverrides,
  UNCONSTRAINED_ENCODE,
} from './payload'
import type { ConversionRun } from './runContext'
import type { PreparedSource } from './source'

type PartOverrides = EncodeOverrides &
  Partial<Pick<ConvertPartPayload, 'fixedQuality' | 'fixedQualityCandidates' | 'fixedQualityMaxKb' | 'splitRowHeights'>>

/** Per-batch overrides; the batch itself sets FPS, min FPS and whether FPS may drop. */
type BatchOverrides = Omit<PartOverrides, 'gifFps' | 'minGifFps' | 'retryAllowFpsDrop'>

/** Min FPS for an encode at `fps`: never above the requested FPS itself. */
function minFpsFor(config: ConversionConfig, fps: number): number {
  return Math.min(config.minGifFps, Math.max(1, Math.floor(fps)))
}

export interface SplitPresetStep {
  source: PreparedSource
  config: ConversionConfig
  plan: PresetPlan
  pool: ConversionWorkerPool
  run: ConversionRun
  outputs: OutputTracker
  /** Even row heights for multi-row Workshop grids; rebalanced after the sizing pass. */
  initialRowHeights: number[] | undefined
}

/**
 * Workshop and Showcase: one GIF per slice, all at a shared FPS so the slices stay in sync.
 * Without FPS drops it is a single pass. Otherwise a sizing pass (plus Workshop row balancing)
 * finds the shared FPS that fits the largest slice, a second pass encodes every slice at it,
 * and hybrid mode then tries to win back quality per slice.
 */
export async function runSplitPreset(step: SplitPresetStep): Promise<void> {
  const { source, config, plan, pool, run, outputs } = step
  const { emit } = run
  if (!plan.isSplit) {
    throw new Error(`Unsupported split preset: ${config.preset}`)
  }

  let activeRowHeights = step.initialRowHeights
  const partCountLabel = String(plan.jobCount).padStart(2, '0')
  const partContext = (partIndex: number): string =>
    `part ${String(partIndex + 1).padStart(2, '0')}/${partCountLabel}`

  const buildPartPayload = (partIndex: number, overrides: PartOverrides = {}): ConvertPartPayload => ({
    ...buildBasePayload(source, config, run, 'convert', partContext(partIndex), overrides),
    ...source.heightPayload,
    fixedQuality: overrides.fixedQuality,
    fixedQualityCandidates: overrides.fixedQualityCandidates,
    fixedQualityMaxKb: overrides.fixedQualityMaxKb,
    partIndex,
    parts: plan.jobCount,
    partWidth: plan.partWidth,
    splitWidths: plan.splitWidths,
    splitColumns: plan.splitColumns,
    splitRows: plan.splitRows,
    splitRowHeights: overrides.splitRowHeights ?? activeRowHeights,
  })

  const runPart = (
    partIndex: number,
    overrides: PartOverrides,
    affinityKey?: string,
  ): Promise<WorkerArtifactData> =>
    pool.runTask('convertPart', buildPartPayload(partIndex, overrides), {
      onProgress: run.workerProgress(partContext(partIndex)),
      onMemoryDebug: run.workerMemory,
      timeoutMs: CONVERT_TASK_TIMEOUT_MS,
      ...(affinityKey ? { affinityKey } : {}),
    })

  const runSplitBatch = async (
    batchGifFps: number,
    batchRetryAllowFpsDrop: boolean,
    label: string,
    batchOverrides: BatchOverrides = {},
    partOrder?: number[],
  ): Promise<WorkerArtifactData[]> => {
    run.ensureNotFinishing()
    emit('convert', label)
    const order = partOrder ?? Array.from({ length: plan.jobCount }, (_, index) => index)
    const settled = await Promise.allSettled(
      order.map((index) =>
        runPart(index, {
          gifFps: batchGifFps,
          minGifFps: minFpsFor(config, batchGifFps),
          retryAllowFpsDrop: batchRetryAllowFpsDrop,
          ...batchOverrides,
        }),
      ),
    )
    const rejected = settled.find((item): item is PromiseRejectedResult => item.status === 'rejected')
    if (rejected) {
      if (run.finishRequested() || isFinishCurrentConversionError(rejected.reason)) {
        const completed = settled
          .filter((item): item is PromiseFulfilledResult<WorkerArtifactData> => item.status === 'fulfilled')
          .map((item) => item.value)
        throw new FinishCurrentConversionError(undefined, completed)
      }
      throw rejected.reason instanceof Error ? rejected.reason : new Error(String(rejected.reason))
    }
    return settled.map((item) => (item as PromiseFulfilledResult<WorkerArtifactData>).value)
  }

  // Fixed-setting encodes used by hybrid quality recovery: one plain encode per call.
  const runFixedSplitPart = async (
    partIndex: number,
    fps: number,
    quality: number,
    label: string,
  ): Promise<WorkerArtifactData> => {
    emit('convert', label)
    const result = await runPart(partIndex, {
      gifFps: fps,
      minGifFps: minFpsFor(config, fps),
      retryAllowFpsDrop: false,
      ...UNCONSTRAINED_ENCODE,
      fixedQuality: quality,
    })
    return {
      ...result,
      status: fps === config.gifFps && quality === 100 ? result.status : 'recompressed',
    }
  }

  const runFixedSplitPartQualityProbe = async (
    partIndex: number,
    fps: number,
    quality: number,
    budgetKb: number,
    label: string,
  ): Promise<WorkerArtifactData> => {
    emit('convert', label)
    const result = await runPart(
      partIndex,
      {
        gifFps: fps,
        minGifFps: minFpsFor(config, fps),
        retryAllowFpsDrop: false,
        ...UNCONSTRAINED_ENCODE,
        fixedQualityCandidates: [quality],
        fixedQualityMaxKb: budgetKb,
      },
      `split-quality:${partIndex}:${fps}:${budgetKb}`,
    )
    return {
      ...result,
      status: fps === config.gifFps && result.finalQuality === 100 ? result.status : 'recompressed',
    }
  }

  const presetLabel = plan.label
  const canRunSharedFpsPass =
    config.retryAllowFpsDrop &&
    !config.disableOptimizations &&
    !source.isStillImage

  if (!canRunSharedFpsPass) {
    const firstPass = await runSplitBatch(
      config.gifFps,
      config.retryAllowFpsDrop,
      `${presetLabel} single pass: running full conversion at fps=${config.gifFps}.`,
    )
    if (!config.retryAllowFpsDrop) {
      emit('convert', `${presetLabel} shared-FPS adjustment skipped: FPS reduction is disabled.`)
    }
    outputs.accept(firstPass)
    return
  }

  let sizingPass = await runSplitBatch(
    config.gifFps,
    false,
    `${presetLabel} pass 1/2: sizing run at fps=${config.gifFps} (no retries).`,
    UNCONSTRAINED_ENCODE,
  )
  if (config.preset === 'workshop' && plan.splitRows >= 2 && activeRowHeights) {
    for (let balancePass = 1; balancePass <= WORKSHOP_ROW_BALANCE_PASSES; balancePass += 1) {
      const rowSizes = aggregateWorkshopRowSizes(sizingPass, plan.splitColumns, plan.splitRows)
      const balance = balanceWorkshopRowHeights(activeRowHeights, rowSizes)
      if (!balance.changed) {
        emit(
          'convert',
          `${presetLabel} row balance stopped after pass ${balancePass - 1}: row sizes are within threshold.`,
        )
        break
      }

      activeRowHeights = balance.rowHeights
      emit(
        'convert',
        `${presetLabel} row balance pass ${balancePass}: row ${balance.largestRow + 1} is largest; light rows ${balance.lightRows.map((row) => row + 1).join(', ')} receive more height (${activeRowHeights.join('/')}).`,
      )
      sizingPass = await runSplitBatch(
        config.gifFps,
        false,
        `${presetLabel} sizing rerun ${balancePass}/${WORKSHOP_ROW_BALANCE_PASSES}: applying balanced row heights.`,
        { ...UNCONSTRAINED_ENCODE, splitRowHeights: activeRowHeights },
      )
    }
  }

  const splitWeights = analyzeSplitPartWeights(
    sizingPass.map((item, index) => ({
      index,
      name: item.name,
      sizeKb: item.sizeKb,
    })),
  )
  for (const part of splitWeights.filter((item) => item.heavy)) {
    emit(
      'convert',
      `${presetLabel} heavy part detected: ${part.name} is ${part.sizeKb.toFixed(1)}KB; average is ${part.averageSizeKb.toFixed(1)}KB.`,
    )
  }
  const prioritizedPartOrder = orderSplitPartIndicesByWeight(splitWeights)
  const heavyParts = splitWeights.filter((item) => item.heavy)
  const largestWeight = (heavyParts.length > 0 ? heavyParts : splitWeights)
    .reduce((current, item) => (item.sizeKb > current.sizeKb ? item : current))
  const largest = sizingPass[largestWeight.index]
  const fpsTargetKb = config.standardRetriesEnabled
    ? (largest.sizeKb > config.maxGifKb ? config.maxGifKb : config.targetGifKb)
    : config.maxGifKb
  const sharedFps = estimateFpsForKbTarget(
    config.gifFps,
    largest.sizeKb,
    fpsTargetKb,
    config.minGifFps,
  )

  if (
    sharedFps >= config.gifFps &&
    !config.standardRetriesEnabled &&
    largest.sizeKb <= config.maxGifKb
  ) {
    emit(
      'convert',
      `${presetLabel} pass 1 satisfied max-size limits without FPS drop; largest ${largest.name} is ${largest.sizeKb.toFixed(1)}KB.`,
    )
    outputs.accept(sizingPass)
  } else {
    const finalFps =
      sharedFps < config.gifFps && largest.sizeKb > fpsTargetKb
        ? sharedFps
        : config.gifFps
    if (finalFps < config.gifFps) {
      emit(
        'convert',
        `${presetLabel} largest slice ${largest.name} is ${largest.sizeKb.toFixed(1)}KB; re-encoding all parts at shared fps=${finalFps}.`,
      )
    } else {
      emit(
        'convert',
        `${presetLabel} pass 1 shows no required shared FPS drop; running final full pass at fps=${finalFps}.`,
      )
    }
    emit(
      'convert',
      `${presetLabel} pass 2/2: enforcing shared fps=${finalFps} for all ${plan.jobCount} parts.`,
    )
    outputs.accept(await runSplitBatch(
      finalFps,
      false,
      `${presetLabel} pass 2/2: final conversion at shared fps=${finalFps}.`,
      { enableQualityRecovery: false },
      prioritizedPartOrder,
    ))
  }

  if (config.optimizationMode === 'hybrid' && !config.disableOptimizations && !source.isStillImage) {
    run.ensureNotFinishing()
    outputs.accept(await recoverSplitBatchQuality({
      items: outputs.latest,
      partOrder: prioritizedPartOrder,
      label: presetLabel,
      targetGifKb: config.targetGifKb,
      maxGifKb: config.maxGifKb,
      originalFps: config.gifFps,
      retryAllowFpsDrop: config.retryAllowFpsDrop,
      retryAllowQualityDrop: config.retryAllowQualityDrop,
      splitColumns: plan.splitColumns,
      runFixedSplitPart,
      runFixedSplitPartQualityProbe,
      shouldFinishCurrent: run.finishRequested,
      onCheckpoint: outputs.checkpoint,
      emit,
    }))
  }
}
