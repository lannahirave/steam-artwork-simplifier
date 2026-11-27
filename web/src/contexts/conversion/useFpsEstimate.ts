import { useState, type Dispatch, type SetStateAction } from 'react'
import type { ConversionWorkerPool } from '../../lib/conversionWorkerPool'
import { estimateAutoFps } from '../../lib/fpsEstimate'
import { resolvePresetPlan } from '../../lib/presetPlan'
import { applySourceEditToProbe, type SourceEdit } from '../../lib/sourceEdit'
import type { ConversionConfig } from '../../lib/types'

interface FpsEstimateDeps {
  ensurePool: (workerCount: number) => ConversionWorkerPool
  setConfig: Dispatch<SetStateAction<ConversionConfig>>
  setError: (message: string) => void
}

/** "Auto FPS": probes the source and sets the highest GIF FPS whose estimate fits the size budget. */
export function useFpsEstimate({ ensurePool, setConfig, setError }: FpsEstimateDeps) {
  const [estimatingFps, setEstimatingFps] = useState(false)
  const [fpsEstimateInfo, setFpsEstimateInfo] = useState('')

  async function estimateAndApply(sourceFile: File, sourceEdit: SourceEdit | null, config: ConversionConfig): Promise<void> {
    setError('')
    setFpsEstimateInfo('')
    setEstimatingFps(true)
    try {
      const plan = resolvePresetPlan(config)
      const pool = ensurePool(plan.effectiveWorkerCount)
      const sourceBytes = new Uint8Array(await sourceFile.arrayBuffer())
      const rawProbe = await pool.runTask('probe', {
        fileName: sourceFile.name,
        fileBytes: sourceBytes.slice(),
      }, {
        timeoutMs: 45_000,
      })
      const probe = applySourceEditToProbe(rawProbe, sourceEdit, false)
      const estimate = estimateAutoFps(config, plan, probe)

      setConfig((prev) => ({
        ...prev,
        gifFps: estimate.fps,
        minGifFps: Math.min(prev.minGifFps, estimate.fps),
      }))
      setFpsEstimateInfo(estimate.info)
    } catch (estimateError) {
      const message = estimateError instanceof Error ? estimateError.message : String(estimateError)
      setError(message)
    } finally {
      setEstimatingFps(false)
    }
  }

  return {
    estimatingFps,
    fpsEstimateInfo,
    clearInfo: (): void => {
      setFpsEstimateInfo('')
    },
    estimateAndApply,
  }
}
