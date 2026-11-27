import { useState } from 'react'
import { applyPreset, getDefaultConfig, getDefaultWorkerCount } from '../../lib/defaults'
import { resolvePresetPlan } from '../../lib/presetPlan'
import { shouldShowWorkshopMemoryMemo } from '../../lib/sourceAdvisories'
import type { ConversionConfig } from '../../lib/types'

/** The Convert tab settings, what they resolve to, and the updates that keep worker counts in step. */
export function useConvertConfig() {
  const [config, setConfig] = useState<ConversionConfig>(() => getDefaultConfig('workshop'))

  const optimizationDisabled = config.disableOptimizations
  const standardRetriesEffective = !optimizationDisabled && config.standardRetriesEnabled

  function updatePreset(nextPreset: ConversionConfig['preset']): void {
    setConfig((prev) => {
      const next = applyPreset(prev, nextPreset)
      return {
        ...next,
        workerCount: getDefaultWorkerCount(resolvePresetPlan(next).jobCount),
      }
    })
  }

  function updateWorkshopParts(parts: number): void {
    setConfig((prev) => ({
      ...prev,
      parts,
      workerCount: getDefaultWorkerCount(parts * prev.workshopRows),
    }))
  }

  function updateWorkshopRows(rows: ConversionConfig['workshopRows']): void {
    setConfig((prev) => ({
      ...prev,
      workshopRows: rows,
      workerCount: getDefaultWorkerCount(prev.parts * rows),
    }))
  }

  return {
    config,
    setConfig,
    presetPlan: resolvePresetPlan(config),
    /** Which settings are in effect once raw mode and the retry toggles are applied. */
    effective: {
      optimizationDisabled,
      standardRetriesEffective,
      retryControlsDisabled: optimizationDisabled || !config.standardRetriesEnabled,
      precheckEffective: !optimizationDisabled && config.precheckEnabled,
      retryFpsEffective: standardRetriesEffective && config.retryAllowFpsDrop,
      retryQualityEffective: standardRetriesEffective && config.retryAllowQualityDrop,
      lossyEffective: !optimizationDisabled && config.lossyOversize,
    },
    showWorkshopMemoryMemo: shouldShowWorkshopMemoryMemo(config),
    updatePreset,
    updateWorkshopParts,
    updateWorkshopRows,
  }
}
