import { describe, expect, it } from 'vitest'
import { getDefaultConfig } from './defaults'
import { estimateAutoFps } from './fpsEstimate'
import { estimateFpsForTargetKb } from './precheck'
import { resolvePresetPlan } from './presetPlan'

const probe = { width: 1280, height: 720, duration: 4, fps: 30 }

describe('estimateAutoFps', () => {
  it('never goes above the source frame rate and says so', () => {
    const config = { ...getDefaultConfig('workshop'), targetGifKb: 1_000_000, maxGifKb: 1_000_000 }

    const estimate = estimateAutoFps(config, resolvePresetPlan(config), probe)

    expect(estimate.fps).toBe(30)
    expect(estimate.info).toContain('Capped by source video FPS (30.00).')
    expect(estimate.info).toContain('Source FPS is a hard upper bound')
  })

  it('caps at 60 FPS when the source frame rate is unknown', () => {
    const config = { ...getDefaultConfig('workshop'), targetGifKb: 1_000_000, maxGifKb: 1_000_000 }

    const estimate = estimateAutoFps(config, resolvePresetPlan(config), { ...probe, fps: 0 })

    expect(estimate.fps).toBe(60)
    expect(estimate.info).toContain('Capped to 60 FPS safety limit.')
    expect(estimate.info).not.toContain('source video FPS')
  })

  it('uses the max size when it is tighter than the target', () => {
    const base = getDefaultConfig('workshop')
    const config = { ...base, targetGifKb: base.maxGifKb * 4 }
    const plan = resolvePresetPlan(config)

    const estimate = estimateAutoFps(config, plan, { ...probe, fps: 0, duration: 60 })

    expect(estimate.info).toContain(`Capped by max GIF limit (${config.maxGifKb}KB).`)
    expect(estimate.fps).toBeLessThan(estimateFpsForTargetKb(
      plan.sampleGifWidth,
      720,
      60,
      config.targetGifKb,
      plan.estimateBppf,
    ))
  })

  it('notes when min FPS has to come down to the new FPS', () => {
    const config = { ...getDefaultConfig('workshop'), minGifFps: 25, targetGifKb: 50, maxGifKb: 50 }

    const estimate = estimateAutoFps(config, resolvePresetPlan(config), { ...probe, duration: 30 })

    expect(estimate.fps).toBeLessThan(25)
    expect(estimate.info).toContain('Min GIF FPS was lowered to match.')
  })
})
