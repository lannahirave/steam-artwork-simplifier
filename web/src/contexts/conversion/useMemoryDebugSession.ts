import { useState } from 'react'
import type { ArtifactView } from '../../agents/appAgents'
import {
  appendBrowserMemorySample,
  appendMemoryDebugEvent,
  createEmptyMemoryDebugSession,
  createMemoryDebugEvent,
  sampleBrowserMemory,
} from '../../lib/memoryDebug'
import type { MemoryDebugEvent, MemoryDebugSession } from '../../lib/types'

/** Memory debugging is a development aid; production builds record nothing. */
export const MEMORY_DEBUG_ENABLED = import.meta.env.DEV

/** The memory debugger's event log and browser memory samples for the current run. */
export function useMemoryDebugSession() {
  const [memoryDebug, setMemoryDebug] = useState<MemoryDebugSession>(() => createEmptyMemoryDebugSession())

  async function recordBrowserSample(label: string): Promise<void> {
    if (!MEMORY_DEBUG_ENABLED) {
      return
    }
    const sample = await sampleBrowserMemory(label)
    setMemoryDebug((prev) => appendBrowserMemorySample(prev, sample))
  }

  return {
    memoryDebug,
    reset: (): void => {
      setMemoryDebug(createEmptyMemoryDebugSession())
    },
    appendEvent: (entry: MemoryDebugEvent): void => {
      setMemoryDebug((prev) => appendMemoryDebugEvent(prev, entry))
    },
    recordBrowserSample,
    /** Samples now and every 2s until the returned stop function runs. */
    startSampling: (): (() => void) => {
      void recordBrowserSample('conversion-start')
      const timer = MEMORY_DEBUG_ENABLED
        ? window.setInterval(() => {
            void recordBrowserSample('conversion-interval')
          }, 2000)
        : undefined
      return () => {
        if (timer !== undefined) {
          window.clearInterval(timer)
        }
      }
    },
    /** Each preview object URL keeps its output Blob alive until the results are cleared. */
    recordPreviewUrls: (views: ArtifactView[]): void => {
      if (!MEMORY_DEBUG_ENABLED) {
        return
      }
      for (const item of views) {
        setMemoryDebug((prev) => appendMemoryDebugEvent(prev, createMemoryDebugEvent({
          bucket: 'preview-object-url',
          label: 'Preview object URL retaining output Blob',
          bytes: item.artifact.blob.size,
          kind: 'retained',
          stage: 'preview',
          retainedKey: `preview:${item.artifact.name}`,
          detail: item.artifact.name,
        }, 'main')))
      }
    },
  }
}
