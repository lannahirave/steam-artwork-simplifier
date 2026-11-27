import { describe, expect, it } from 'vitest'
import { getDefaultConfig } from './defaults'
import { convertVideo } from './conversion'
import { FinishCurrentConversionError } from './conversionWorkerPool'
import type {
  ConvertPartPayload,
  ProbePayload,
  WorkerCommand,
  WorkerRequestPayloadMap,
  WorkerResultDataMap,
} from './types'

class FakeConversionPool {
  readonly partPayloads: ConvertPartPayload[] = []
  clearFrameCacheCalls = 0
  finishAfterConvertParts: number | null = null
  sharedFpsRecoveryFixture = false

  async warmup(): Promise<void> {
    return undefined
  }

  async clearFrameCaches(): Promise<void> {
    this.clearFrameCacheCalls += 1
    return undefined
  }

  async runTask<T extends WorkerCommand>(
    command: T,
    payload: WorkerRequestPayloadMap[T],
  ): Promise<WorkerResultDataMap[T]> {
    if (command === 'probe') {
      const probePayload = payload as ProbePayload
      // oxlint-disable-next-line vitest/no-standalone-expect -- the fake worker is only called from inside tests
      expect(probePayload.fileName).toBe('clip.mp4')
      return {
        width: 600,
        height: 300,
        duration: 2,
        fps: 30,
        startOffsetSec: 0,
      } as WorkerResultDataMap[T]
    }

    if (command !== 'convertPart') {
      throw new Error(`Unexpected command ${command}`)
    }

    const partPayload = payload as ConvertPartPayload
    this.partPayloads.push(partPayload)
    if (
      this.finishAfterConvertParts !== null &&
      this.partPayloads.length > this.finishAfterConvertParts
    ) {
      throw new FinishCurrentConversionError()
    }
    const rowIndex = Math.floor(partPayload.partIndex / (partPayload.splitColumns ?? 1))
    const columnIndex = partPayload.partIndex % (partPayload.splitColumns ?? 1)
    const heights = partPayload.splitRowHeights?.join('/')
    const isBalanced = heights === '60/30/60'
    const sizingSize =
      rowIndex === 1
        ? 1000
        : isBalanced
          ? 700
          : 100

    return {
      name: `clip_row_${String(rowIndex + 1).padStart(2, '0')}_part_${String(columnIndex + 1).padStart(2, '0')}.gif`,
      fileBytes: this.sharedFpsRecoveryFixture
        ? new Uint8Array([partPayload.gifFps, partPayload.disableOptimizations ? 1 : 0, partPayload.fixedQuality ?? 0])
        : new Uint8Array([partPayload.partIndex]),
      sizeKb: this.sharedFpsRecoveryFixture
        ? partPayload.disableOptimizations
          ? partPayload.fixedQuality !== undefined || partPayload.fixedQualityCandidates !== undefined
            ? partPayload.gifFps === 10
              ? 3000
              : 3200
            : 6000
          : partPayload.gifFps === 10
            ? 3000
            : 3200
        : partPayload.disableOptimizations
          ? sizingSize
          : 900,
      width: partPayload.partWidth,
      height: partPayload.splitRowHeights?.[rowIndex] ?? 50,
      status: 'recompressed',
      finalFps: partPayload.gifFps,
      finalQuality: partPayload.disableOptimizations ? 100 : 80,
    } as WorkerResultDataMap[T]
  }
}

describe('conversion orchestration', () => {
  it('omits the heap tag when the browser has no performance.memory (Firefox, Safari)', async () => {
    const pool = new FakeConversionPool()
    const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', { type: 'video/mp4' })
    expect('memory' in performance).toBe(false)

    const result = await convertVideo({ file }, getDefaultConfig('workshop'), pool as never)

    expect(result.logs.length).toBeGreaterThan(0)
    expect(result.logs.some((line) => line.includes('[heap'))).toBe(false)
  })

  it('tags every log line with heap usage when performance.memory exists (Chromium)', async () => {
    Object.defineProperty(performance, 'memory', {
      configurable: true,
      value: { usedJSHeapSize: 64 * 1024 * 1024, jsHeapSizeLimit: 4096 * 1024 * 1024 },
    })
    try {
      const pool = new FakeConversionPool()
      const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', { type: 'video/mp4' })

      const result = await convertVideo({ file }, getDefaultConfig('workshop'), pool as never)

      expect(result.logs.length).toBeGreaterThan(0)
      expect(result.logs.every((line) => line.endsWith('[heap 64.0MB/4096.0MB]'))).toBe(true)
    } finally {
      delete (performance as { memory?: unknown }).memory
    }
  })

  it('applies balanced row heights to workshop multi-row final passes', async () => {
    const pool = new FakeConversionPool()
    const config = {
      ...getDefaultConfig('workshop'),
      parts: 2,
      workshopRows: 3 as const,
      partWidth: 150,
      gifFps: 10,
      minGifFps: 10,
      workerCount: 3,
    }
    const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', { type: 'video/mp4' })

    const result = await convertVideo({ file }, config, pool as never)

    expect(result.artifacts).toHaveLength(6)
    expect(result.logs.length).toBeGreaterThan(0)
    expect(pool.partPayloads.some((payload) => payload.splitRowHeights?.join('/') === '60/30/60')).toBe(true)
    expect(
      pool.partPayloads
        .filter((payload) => !payload.disableOptimizations)
        .every((payload) => payload.splitRowHeights?.join('/') === '60/30/60'),
    ).toBe(true)
    expect(result.completionStatus).toBe('complete')
    expect(result.completedOutputs).toBe(6)
    expect(result.expectedOutputs).toBe(6)
    expect(pool.clearFrameCacheCalls).toBe(1)
  })

  it('returns completed outputs when finishing before a full output set exists', async () => {
    const pool = new FakeConversionPool()
    pool.finishAfterConvertParts = 1
    const config = {
      ...getDefaultConfig('workshop'),
      parts: 2,
      workshopRows: 1 as const,
      workerCount: 2,
    }
    const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', { type: 'video/mp4' })

    const result = await convertVideo({ file }, config, pool as never)

    expect(result.completionStatus).toBe('finished-incomplete')
    expect(result.artifacts).toHaveLength(1)
    expect(result.completedOutputs).toBe(1)
    expect(result.expectedOutputs).toBe(2)
    expect(result.warnings).toContain(
      'Finished early with 1/2 output(s). Keeping completed outputs even if they exceed the target size.',
    )
    expect(pool.clearFrameCacheCalls).toBe(1)
  })

  it('keeps the newest accepted shared FPS output when finishing after recovery checkpoint', async () => {
    const pool = new FakeConversionPool()
    pool.sharedFpsRecoveryFixture = true
    const config = {
      ...getDefaultConfig('workshop'),
      parts: 2,
      workshopRows: 1 as const,
      partWidth: 150,
      gifFps: 13,
      minGifFps: 10,
      targetGifKb: 3500,
      maxGifKb: 4500,
      retryAllowQualityDrop: true,
      workerCount: 2,
    }
    const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', { type: 'video/mp4' })

    const result = await convertVideo({ file }, config, pool as never, {
      shouldFinishCurrent: () =>
        pool.partPayloads.filter((payload) => payload.disableOptimizations && payload.gifFps === 13 && payload.fixedQuality !== undefined).length >= 2,
    })

    expect(result.completionStatus).toBe('finished-incomplete')
    expect(result.artifacts).toHaveLength(2)
    expect(result.artifacts.every((artifact) => artifact.finalFps === 13)).toBe(true)
    const outputBytes = await Promise.all(result.artifacts.map(async (artifact) => Array.from(new Uint8Array(await artifact.blob.arrayBuffer()))))
    expect(outputBytes.map(([fps, raw]) => [fps, raw])).toEqual([[13, 1], [13, 1]])
    expect(result.completedOutputs).toBe(2)
    expect(result.expectedOutputs).toBe(2)
  })
  it('keeps the last complete output set when finishing before quality recovery', async () => {
    const pool = new FakeConversionPool()
    const config = {
      ...getDefaultConfig('workshop'),
      parts: 2,
      workshopRows: 1 as const,
      partWidth: 150,
      gifFps: 10,
      minGifFps: 10,
      workerCount: 2,
    }
    const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', { type: 'video/mp4' })

    const result = await convertVideo({ file }, config, pool as never, {
      shouldFinishCurrent: () =>
        pool.partPayloads.filter((payload) => !payload.disableOptimizations).length >= 2,
    })

    expect(result.completionStatus).toBe('finished-incomplete')
    expect(result.artifacts).toHaveLength(2)
    expect(result.completedOutputs).toBe(2)
    expect(result.expectedOutputs).toBe(2)
    expect(result.warnings.some((warning) => warning.includes('Keeping completed outputs'))).toBe(true)
    expect(pool.clearFrameCacheCalls).toBe(1)
  })
})

function stillImagePool(probeDuration: number) {
  const partPayloads: ConvertPartPayload[] = []
  const pool = {
    warmup: async () => undefined,
    clearFrameCaches: async () => undefined,
    runTask: async (command: WorkerCommand, payload: unknown) => {
      if (command === 'probe') {
        return { width: 1000, height: 500, duration: probeDuration, fps: 0, startOffsetSec: 0 }
      }
      const part = payload as ConvertPartPayload
      partPayloads.push(part)
      return {
        name: `art_part_${String(part.partIndex + 1).padStart(2, '0')}.${part.stillFormat ?? 'gif'}`,
        fileBytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00]),
        sizeKb: 1,
        width: part.partWidth,
        height: 50,
        status: 'original',
        finalFps: 0,
        finalQuality: 100,
      }
    },
  }
  return { pool, partPayloads }
}

describe('still image sources', () => {
  it('treats a JPEG as still even when ffmpeg reports a one-frame duration', async () => {
    const { pool, partPayloads } = stillImagePool(0.04)
    const file = new File([new Uint8Array([1])], 'art.jpg', { type: 'image/jpeg' })

    const result = await convertVideo({ file }, getDefaultConfig('workshop'), pool as never)

    expect(partPayloads.every((payload) => payload.isStillImage && payload.stillFormat === 'jpg')).toBe(true)
    expect(result.artifacts.every((artifact) => artifact.blob.type === 'image/jpeg')).toBe(true)
  })

  it('keeps PNG sources as PNG and skips the GIF-only header patch', async () => {
    const { pool, partPayloads } = stillImagePool(0)
    const config = { ...getDefaultConfig('workshop'), headerPatchEnabled: true, eofPatchEnabled: true, eofByte: 0x21 }
    const file = new File([new Uint8Array([1])], 'art.png', { type: 'image/png' })

    const result = await convertVideo({ file }, config, pool as never)

    expect(partPayloads.every((payload) => payload.isStillImage && payload.stillFormat === 'png')).toBe(true)
    expect(result.artifacts.every((artifact) => artifact.blob.type === 'image/png')).toBe(true)
    const bytes = new Uint8Array(await result.artifacts[0].blob.arrayBuffer())
    expect([...bytes]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x21])
  })
})

function singleOutputPool() {
  const calls: { command: WorkerCommand; payload: Record<string, unknown> }[] = []
  const pool = {
    warmup: async () => undefined,
    clearFrameCaches: async () => undefined,
    runTask: async (command: WorkerCommand, payload: Record<string, unknown>) => {
      if (command === 'probe') {
        return { width: 1280, height: 720, duration: 2, fps: 30, startOffsetSec: 0 }
      }
      calls.push({ command, payload })
      return {
        name: 'clip.gif',
        fileBytes: new Uint8Array([1, 2, 3]),
        sizeKb: 1,
        width: 630,
        height: 300,
        status: 'original',
        finalFps: 15,
        finalQuality: 100,
      }
    },
  }
  return { pool, calls }
}

describe('single-output presets', () => {
  it('sends the featured width and a custom height to the featured worker', async () => {
    const { pool, calls } = singleOutputPool()
    const config = { ...getDefaultConfig('featured'), outputHeight: 400, heightFit: 'letterbox' as const }
    const file = new File([new Uint8Array([1])], 'clip.mp4', { type: 'video/mp4' })

    const result = await convertVideo({ file }, config, pool as never)

    expect(calls.map((call) => call.command)).toEqual(['convertFeatured'])
    expect(calls[0].payload).toMatchObject({
      featuredWidth: config.featuredWidth,
      outputHeight: 400,
      heightFit: 'letterbox',
      gifFps: config.gifFps,
      enableQualityRecovery: true,
    })
    // Fixed-quality settings belong to split-part re-encodes only.
    expect(calls[0].payload).not.toHaveProperty('fixedQuality')
    expect(calls[0].payload).not.toHaveProperty('partIndex')
    expect(result.artifacts).toHaveLength(1)
    expect(result.expectedOutputs).toBe(1)
  })

  it('sends the guide size and never a custom height to the guide worker', async () => {
    const { pool, calls } = singleOutputPool()
    const config = { ...getDefaultConfig('guide'), outputHeight: 400 }
    const file = new File([new Uint8Array([1])], 'clip.mp4', { type: 'video/mp4' })

    await convertVideo({ file }, config, pool as never)

    expect(calls.map((call) => call.command)).toEqual(['convertGuide'])
    expect(calls[0].payload).toHaveProperty('guideSize')
    expect(calls[0].payload).not.toHaveProperty('outputHeight')
    expect(calls[0].payload).not.toHaveProperty('heightFit')
    expect(calls[0].payload).not.toHaveProperty('featuredWidth')
  })

  it('reports each worker payload copy to the memory debugger under its preset', async () => {
    const labels: string[] = []
    for (const preset of ['featured', 'guide'] as const) {
      const { pool } = singleOutputPool()
      const file = new File([new Uint8Array([1])], 'clip.mp4', { type: 'video/mp4' })
      await convertVideo({ file }, getDefaultConfig(preset), pool as never, {
        memoryDebugEnabled: true,
        onMemoryDebug: (event) => {
          if (event.stage === 'convert') labels.push(`${event.label} (${event.detail})`)
        },
      })
    }

    expect(labels).toEqual([
      'Source bytes copied into featured worker payload (featured output)',
      'Source bytes copied into guide worker payload (guide output)',
    ])
  })
})
