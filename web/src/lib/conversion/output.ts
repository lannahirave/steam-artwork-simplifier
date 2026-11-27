import { patchGifHeaderBytes, patchLastByteBytes } from '../patch'
import { outputMimeType } from '../stillImage'
import { outputKeepsAlpha } from '../transparency'
import type {
  ConversionArtifact,
  ConversionConfig,
  ConvertPayloadBase,
  MemoryDebugEventData,
  WorkerArtifactData,
} from '../types'
import type { ConversionRun } from './runContext'

/**
 * Tracks what a preset strategy has produced so far, so "finish current" can keep the best set
 * available when it interrupts a run.
 */
export interface OutputTracker {
  readonly expected: number
  /** The strategy's current result. */
  readonly latest: WorkerArtifactData[]
  /** The newest set that had every expected output. */
  readonly lastComplete: WorkerArtifactData[] | null
  /** Makes `items` the current result; a full set also becomes `lastComplete`. */
  accept: (items: WorkerArtifactData[]) => void
  /** Records an intermediate set as `lastComplete` (if full) without making it the result. */
  checkpoint: (items: WorkerArtifactData[]) => void
}

export function createOutputTracker(expected: number): OutputTracker {
  let latest: WorkerArtifactData[] = []
  let lastComplete: WorkerArtifactData[] | null = null
  const checkpoint = (items: WorkerArtifactData[]): void => {
    if (items.length === expected) {
      lastComplete = items
    }
  }

  return {
    expected,
    get latest() {
      return latest
    },
    get lastComplete() {
      return lastComplete
    },
    accept: (items) => {
      checkpoint(items)
      latest = items
    },
    checkpoint,
  }
}

function toBytes(blob: Blob): Promise<Uint8Array> {
  return blob.arrayBuffer().then((buffer) => new Uint8Array(buffer))
}

function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const buffer: ArrayBuffer = copy.buffer
  return new Blob([buffer], { type })
}

function toArtifact(
  data: WorkerArtifactData,
  emitMemory?: (event: MemoryDebugEventData) => void,
): ConversionArtifact {
  const blob = bytesToBlob(data.fileBytes, outputMimeType(data.name))
  emitMemory?.({
    bucket: 'output-blob',
    label: 'Output bytes copied into Blob',
    bytes: data.fileBytes.byteLength,
    kind: 'retained',
    stage: 'output',
    retainedKey: `output-blob:${data.name}`,
    detail: data.name,
  })

  return {
    name: data.name,
    blob,
    sizeKb: data.sizeKb,
    width: data.width,
    height: data.height,
    status: data.status,
    finalFps: data.finalFps,
    finalQuality: data.finalQuality,
  }
}

async function applyPostPatches(
  artifacts: ConversionArtifact[],
  config: ConversionConfig,
  emitMemory?: (event: MemoryDebugEventData) => void,
): Promise<ConversionArtifact[]> {
  const out: ConversionArtifact[] = []

  for (const artifact of artifacts) {
    let bytes = await toBytes(artifact.blob)
    // The header patch rewrites GIF screen dimensions, so it only applies to GIF outputs.
    const headerPatch = config.headerPatchEnabled && artifact.blob.type === 'image/gif'
    if (headerPatch || config.eofPatchEnabled) {
      emitMemory?.({
        bucket: 'patch-copy',
        label: 'Output GIF bytes copied for post-patching',
        bytes: bytes.byteLength,
        kind: 'estimate',
        stage: 'patch',
        detail: artifact.name,
      })
    }

    if (headerPatch) {
      const headerPatched = patchGifHeaderBytes(
        bytes,
        config.headerWidth,
        config.headerHeight,
        false,
        config.eofByte,
      )
      bytes = headerPatched.bytes
    }

    if (config.eofPatchEnabled) {
      const eofPatched = patchLastByteBytes(bytes, config.eofByte)
      bytes = eofPatched.bytes
    }

    const patched = headerPatch || config.eofPatchEnabled
    out.push({
      ...artifact,
      blob: patched ? bytesToBlob(bytes, artifact.blob.type) : artifact.blob,
      sizeKb: bytes.byteLength / 1024,
      ...(patched ? { previewBlob: artifact.blob } : {}),
    })
  }

  return out
}

/**
 * Turns worker outputs into sorted, post-patched artifacts and warns about any that are still
 * over the max size.
 */
export async function finalizeOutputs(
  items: WorkerArtifactData[],
  alpha: ConvertPayloadBase['alpha'],
  config: ConversionConfig,
  run: ConversionRun,
): Promise<ConversionArtifact[]> {
  const sorted = items
    .map((data) => toArtifact(data, run.emitMemory))
    .map((artifact) => (outputKeepsAlpha(alpha, artifact.name) ? { ...artifact, transparent: true } : artifact))
    .sort((a, b) => a.name.localeCompare(b.name))

  const patched = await applyPostPatches(sorted, config, run.emitMemory)

  if (!config.disableOptimizations) {
    const oversize = patched.filter((artifact) => artifact.sizeKb > config.maxGifKb)
    if (oversize.length > 0) {
      const details = oversize
        .map((artifact) => `${artifact.name} (${artifact.sizeKb.toFixed(1)}KB)`)
        .join(', ')
      run.warn('warn', run.formatMessage('convert.runtime.oversizeOutputs', {
        maxGifKb: config.maxGifKb,
        details,
      }))
    }
  }

  return patched
}
