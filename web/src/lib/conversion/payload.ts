import type { ConversionConfig, ConvertPayloadBase } from '../types'
import type { ConversionRun } from './runContext'
import type { PreparedSource } from './source'

/** Worker task timeout for one convert/featured/guide encode. */
export const CONVERT_TASK_TIMEOUT_MS = 6 * 60_000

/** Settings a step may change per encode; anything unset falls back to the user's config. */
export type EncodeOverrides = Partial<
  Pick<
    ConvertPayloadBase,
    | 'gifFps'
    | 'minGifFps'
    | 'retryAllowFpsDrop'
    | 'disableOptimizations'
    | 'standardRetriesEnabled'
    | 'retryAllowQualityDrop'
    | 'lossyOversize'
    | 'lossyMaxAttempts'
    | 'maxGifKb'
    | 'targetGifKb'
    | 'optimizationMode'
    | 'enableQualityRecovery'
  >
>

/** One plain encode: no retries, no size limits, no quality recovery. */
export const UNCONSTRAINED_ENCODE = {
  disableOptimizations: true,
  standardRetriesEnabled: false,
  retryAllowQualityDrop: false,
  lossyOversize: false,
  lossyMaxAttempts: 1,
  enableQualityRecovery: false,
  maxGifKb: Number.MAX_SAFE_INTEGER,
  targetGifKb: Number.MAX_SAFE_INTEGER,
} as const satisfies EncodeOverrides

/** The worker payload kinds, as named in memory-debug labels. */
export type PayloadKind = 'convert' | 'featured' | 'guide'

/**
 * The payload fields shared by every convert command. Copies the source bytes (each worker task
 * owns its copy) and reports the copy to the memory debugger. Height fields are left to the caller,
 * since the guide preset always outputs a fixed square.
 */
export function buildBasePayload(
  source: PreparedSource,
  config: ConversionConfig,
  run: ConversionRun,
  kind: PayloadKind,
  detail: string,
  overrides: EncodeOverrides = {},
): ConvertPayloadBase {
  const fileBytes = source.bytes.slice()
  run.emitMemory({
    bucket: 'worker-payload-copy',
    label: `Source bytes copied into ${kind} worker payload`,
    bytes: fileBytes.byteLength,
    kind: 'estimate',
    stage: 'convert',
    detail,
  })

  return {
    fileName: source.fileName,
    fileBytes,
    sourceCacheKey: source.cacheKey,
    isStillImage: source.isStillImage,
    stillFormat: source.stillFormat,
    sourceFilter: source.sourceFilter,
    srcWidth: source.probe.width,
    srcHeight: source.probe.height,
    duration: source.probe.duration,
    gifFps: overrides.gifFps ?? config.gifFps,
    minGifFps: overrides.minGifFps ?? config.minGifFps,
    disableOptimizations: overrides.disableOptimizations ?? config.disableOptimizations,
    maxGifKb: overrides.maxGifKb ?? config.maxGifKb,
    targetGifKb: overrides.targetGifKb ?? config.targetGifKb,
    optimizationMode: overrides.optimizationMode ?? config.optimizationMode,
    enableQualityRecovery: overrides.enableQualityRecovery ?? true,
    standardRetriesEnabled: overrides.standardRetriesEnabled ?? config.standardRetriesEnabled,
    retryAllowFpsDrop: overrides.retryAllowFpsDrop ?? config.retryAllowFpsDrop,
    retryAllowQualityDrop: overrides.retryAllowQualityDrop ?? config.retryAllowQualityDrop,
    lossyOversize: overrides.lossyOversize ?? config.lossyOversize,
    lossyLevel: config.lossyLevel,
    lossyMaxAttempts: overrides.lossyMaxAttempts ?? config.lossyMaxAttempts,
    shadowDarkening: config.shadowDarkening,
    startOffsetSec: source.probe.startOffsetSec,
    memoryDebugEnabled: run.memoryDebugEnabled,
    ...source.alphaPayload,
  }
}
