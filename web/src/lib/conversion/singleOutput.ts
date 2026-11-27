import type { ConversionWorkerPool } from '../conversionWorkerPool'
import type { PresetPlan } from '../presetPlan'
import type { ConversionConfig, WorkerArtifactData } from '../types'
import { buildBasePayload, CONVERT_TASK_TIMEOUT_MS } from './payload'
import type { ConversionRun } from './runContext'
import type { PreparedSource } from './source'

export interface SingleOutputStep {
  source: PreparedSource
  config: ConversionConfig
  plan: PresetPlan
  pool: ConversionWorkerPool
  run: ConversionRun
}

/** Featured Artwork: one wide GIF, encoded by a single worker with the full retry ladder. */
export async function runFeaturedPreset(step: SingleOutputStep): Promise<WorkerArtifactData> {
  const { source, config, pool, run } = step
  return pool.runTask(
    'convertFeatured',
    {
      ...buildBasePayload(source, config, run, 'featured', 'featured output'),
      featuredWidth: config.featuredWidth,
      ...source.heightPayload,
    },
    {
      onProgress: run.workerProgress('featured output'),
      onMemoryDebug: run.workerMemory,
      timeoutMs: CONVERT_TASK_TIMEOUT_MS,
    },
  )
}

/** Guide image: one fixed-size square, so a custom height does not apply. */
export async function runGuidePreset(step: SingleOutputStep): Promise<WorkerArtifactData> {
  const { source, config, plan, pool, run } = step
  return pool.runTask(
    'convertGuide',
    {
      ...buildBasePayload(source, config, run, 'guide', 'guide output'),
      guideSize: plan.guideSize,
    },
    {
      onProgress: run.workerProgress('guide output'),
      onMemoryDebug: run.workerMemory,
      timeoutMs: CONVERT_TASK_TIMEOUT_MS,
    },
  )
}
