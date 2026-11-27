import { FinishCurrentConversionError } from '../conversionWorkerPool'
import { formatLogTime } from '../logTime'
import { createMemoryDebugEvent } from '../memoryDebug'
import type { MemoryDebugEvent, MemoryDebugEventData } from '../types'
import type { MessageId } from '../../i18n/messages'

export interface ConversionProgress {
  stage: string
  message: string
  time: string
}

export interface ConversionOptions {
  onProgress?: (progress: ConversionProgress) => void
  onMemoryDebug?: (event: MemoryDebugEvent) => void
  memoryDebugEnabled?: boolean
  shouldFinishCurrent?: () => boolean
  formatMessage?: (id: MessageId, values?: Record<string, number | string>) => string
}

export type FormatMessage = (id: MessageId, values?: Record<string, number | string>) => string

/**
 * Per-run logging, warnings, memory-debug reporting and "finish current" checks, shared by every
 * step of `convertVideo`.
 */
export interface ConversionRun {
  readonly logs: string[]
  readonly warnings: string[]
  readonly memoryDebugEnabled: boolean
  formatMessage: FormatMessage
  emit: (stage: string, message: string) => void
  /** Records a user-facing warning and logs it under `stage`. */
  warn: (stage: string, message: string) => void
  emitMemory: (event: MemoryDebugEventData) => void
  workerMemory: (event: MemoryDebugEventData, workerSlot: number) => void
  /** Progress callback for a worker task, prefixing each line with `target`. */
  workerProgress: (target: string) => (message: string, stage: string, workerSlot: number) => void
  finishRequested: () => boolean
  ensureNotFinishing: () => void
}

interface BrowserHeapMemory {
  usedJSHeapSize?: number
  totalJSHeapSize?: number
  jsHeapSizeLimit?: number
}

interface BrowserPerformanceWithMemory extends Performance {
  memory?: BrowserHeapMemory
}

function formatHeapMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}

/**
 * Heap usage tag for log lines. performance.memory is a non-standard, Chromium-only API that
 * returns values the engine already tracks, so reading it per log line is cheap. Other
 * browsers (Firefox, Safari) have no equivalent; they get no tag at all.
 */
function formatHeapSnapshot(): string | null {
  if (typeof performance === 'undefined') {
    return null
  }

  const memory = (performance as BrowserPerformanceWithMemory).memory
  if (!memory || typeof memory.usedJSHeapSize !== 'number') {
    return null
  }

  const used = formatHeapMb(memory.usedJSHeapSize)
  if (typeof memory.jsHeapSizeLimit === 'number' && memory.jsHeapSizeLimit > 0) {
    return `heap ${used}/${formatHeapMb(memory.jsHeapSizeLimit)}`
  }
  if (typeof memory.totalJSHeapSize === 'number' && memory.totalJSHeapSize > 0) {
    return `heap ${used}/${formatHeapMb(memory.totalJSHeapSize)}`
  }
  return `heap ${used}`
}

const fallbackRuntimeMessages: Partial<Record<MessageId, string>> = {
  'convert.runtime.optimizationsDisabled':
    'Optimizations disabled: max-size checks and retry ladders are bypassed (raw encode mode).',
  'convert.runtime.precheckEstimate':
    'Precheck estimate: {estimatedKb}KB per GIF at {minGifFps}fps (allow {allowedKb}KB with margin).',
  'convert.runtime.precheckBlocked':
    'Precheck blocked conversion: estimated {estimatedKb}KB exceeds allowed {allowedKb}KB. Adjust limits/FPS or disable precheck.',
  'convert.runtime.finishedEarlyWithOutputs':
    'Finished early with {available}/{expected} output(s). Keeping completed outputs even if they exceed the target size.',
  'convert.runtime.finishedEarlyWithoutOutputs':
    'Finished early before a complete output set was produced (0/{expected} output(s) available).',
  'convert.runtime.oversizeOutputs':
    'Some outputs still exceed max size ({maxGifKb}KB): {details}. Keeping outputs so you can preview/download anyway.',
  'convert.runtime.doneComplete': 'Conversion completed successfully.',
  'convert.runtime.doneFinishedEarly': 'Conversion finished early.',
}

function formatFallbackMessage(id: MessageId, values: Record<string, number | string> = {}): string {
  const template = fallbackRuntimeMessages[id] ?? id
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`))
}

export function createConversionRun(options: ConversionOptions): ConversionRun {
  const logs: string[] = []
  const warnings: string[] = []
  const memoryDebugEnabled = options.memoryDebugEnabled === true

  const emit = (stage: string, message: string): void => {
    const time = formatLogTime()
    const heap = formatHeapSnapshot()
    const messageWithHeap = heap ? `${message} [${heap}]` : message
    const line = `[${time}] [${stage}] ${messageWithHeap}`
    logs.push(line)
    options.onProgress?.({ stage, message: messageWithHeap, time })
  }

  const finishRequested = (): boolean => options.shouldFinishCurrent?.() === true

  return {
    logs,
    warnings,
    memoryDebugEnabled,
    formatMessage: options.formatMessage ?? formatFallbackMessage,
    emit,
    warn: (stage, message) => {
      warnings.push(message)
      emit(stage, message)
    },
    emitMemory: (event) => {
      if (!memoryDebugEnabled) {
        return
      }
      options.onMemoryDebug?.(createMemoryDebugEvent(event, 'main'))
    },
    workerMemory: (event, workerSlot) => {
      if (!memoryDebugEnabled) {
        return
      }
      options.onMemoryDebug?.(createMemoryDebugEvent(event, 'worker', workerSlot + 1))
    },
    workerProgress: (target) => (message, stage, workerSlot) => {
      emit(`worker-${workerSlot + 1}:${stage}`, `${target}: ${message}`)
    },
    finishRequested,
    ensureNotFinishing: () => {
      if (finishRequested()) {
        throw new FinishCurrentConversionError()
      }
    },
  }
}
