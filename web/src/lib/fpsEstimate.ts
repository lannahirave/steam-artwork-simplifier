import { estimateFpsForTargetKb, estimateGifKb } from './precheck'
import { computePresetTargetHeight, type PresetPlan } from './presetPlan'
import type { ConversionConfig, SourceProbe } from './types'
import { distributeEvenly } from './workshopRows'

export interface AutoFpsEstimate {
  /** The FPS to apply; also the new ceiling for min FPS. */
  fps: number
  /** One-line explanation for the Convert tab, including every cap that applied. */
  info: string
}

/**
 * The highest GIF FPS whose estimated size fits the target (and max) size for one output,
 * capped at 60 FPS and at the source's own frame rate.
 */
export function estimateAutoFps(
  config: ConversionConfig,
  plan: PresetPlan,
  probe: Pick<SourceProbe, 'width' | 'height' | 'duration' | 'fps'>,
): AutoFpsEstimate {
  const perGifWidth = plan.sampleGifWidth
  const totalTargetHeight = computePresetTargetHeight(config, probe.width, probe.height)
  const targetHeight = plan.splitRows > 1
    ? Math.max(...distributeEvenly(totalTargetHeight, plan.splitRows))
    : totalTargetHeight
  const duration = Math.max(0.1, probe.duration)
  const estimateBppf = plan.estimateBppf

  const estimatedFromTarget = estimateFpsForTargetKb(
    perGifWidth,
    targetHeight,
    duration,
    config.targetGifKb,
    estimateBppf,
  )
  const estimatedFromMax = estimateFpsForTargetKb(
    perGifWidth,
    targetHeight,
    duration,
    config.maxGifKb,
    estimateBppf,
  )

  const cappedByLimit = Math.max(1, Math.min(estimatedFromTarget, estimatedFromMax))
  const sourceFpsCap = probe.fps > 0 ? Math.max(1, Math.floor(probe.fps)) : 60
  const safetyLimitedFps = Math.max(1, Math.min(60, cappedByLimit))
  const autoFps = Math.max(1, Math.min(sourceFpsCap, safetyLimitedFps))
  const minWasReduced = config.minGifFps > autoFps
  const estimatedSizeAtAuto = estimateGifKb(
    perGifWidth,
    targetHeight,
    autoFps,
    duration,
    estimateBppf,
  )

  const sizeCapNote =
    cappedByLimit !== estimatedFromTarget
      ? ` Capped by max GIF limit (${config.maxGifKb}KB).`
      : ''
  const safetyCapNote = safetyLimitedFps < cappedByLimit ? ' Capped to 60 FPS safety limit.' : ''
  const sourceCapNote =
    probe.fps > 0 && autoFps === sourceFpsCap
      ? ` Capped by source video FPS (${probe.fps.toFixed(2)}).`
      : ''
  const sourceLimitWarning =
    probe.fps > 0 && cappedByLimit > sourceFpsCap
      ? ' Source FPS is a hard upper bound; output size may still need optimization retries.'
      : ''
  const minNote = minWasReduced ? ' Min GIF FPS was lowered to match.' : ''
  const bppfNote = ` Using estimate BPPF ${estimateBppf.toFixed(3)} (~${estimatedSizeAtAuto.toFixed(0)}KB).`

  return {
    fps: autoFps,
    info: `Auto-set GIF FPS to ${autoFps} using ${perGifWidth}x${targetHeight} @ ${duration.toFixed(2)}s for ~${config.targetGifKb}KB target.${sizeCapNote}${safetyCapNote}${sourceCapNote}${sourceLimitWarning}${minNote}${bppfNote}`,
  }
}
