import type { ConversionWorkerPool } from '../conversionWorkerPool'
import { resolveCustomHeight } from '../frameFit'
import { applySourceEditToProbe, buildSourceEditFilter, normalizeCrop, normalizeTrim } from '../sourceEdit'
import { resolveStillImageFormat } from '../stillImage'
import { resolveAlphaHandling } from '../transparency'
import type { ConversionConfig, ConversionInput, ConvertPayloadBase, SourceProbe } from '../types'
import { isLikelyImageSource } from '../validation'
import type { ConversionRun } from './runContext'

/** Everything about the source that the conversion steps after probing need. */
export interface PreparedSource {
  fileName: string
  /** Kept on the main thread; each worker payload gets its own copy. */
  bytes: Uint8Array
  cacheKey: string
  /** The probe with the user's crop/trim applied. */
  probe: SourceProbe
  isStillImage: boolean
  stillFormat: ConvertPayloadBase['stillFormat']
  sourceFilter: ConvertPayloadBase['sourceFilter']
  alpha: ConvertPayloadBase['alpha']
  alphaPayload: Pick<ConvertPayloadBase, 'alpha' | 'inputDecoder'>
  customHeight: number | null
  heightPayload: Pick<ConvertPayloadBase, 'outputHeight' | 'heightFit'>
}

export async function prepareSource(
  input: ConversionInput,
  config: ConversionConfig,
  pool: ConversionWorkerPool,
  run: ConversionRun,
): Promise<PreparedSource> {
  const { emit, emitMemory } = run

  emit('input', `Loading file ${input.file.name}.`)
  const sourceBytes = new Uint8Array(await input.file.arrayBuffer())
  emitMemory({
    bucket: 'source-bytes',
    label: 'Source file bytes loaded on main thread',
    bytes: sourceBytes.byteLength,
    kind: 'estimate',
    stage: 'input',
    detail: input.file.name,
  })
  const sourceCacheKey = [
    input.file.name,
    input.file.size,
    input.file.lastModified,
    Date.now(),
    Math.random().toString(16).slice(2),
  ].join(':')
  const imageLikeSource = isLikelyImageSource(input.file)

  emit('probe', 'Probing source dimensions and duration.')
  const probeFileBytes = sourceBytes.slice()
  emitMemory({
    bucket: 'worker-payload-copy',
    label: 'Source bytes copied into probe worker payload',
    bytes: probeFileBytes.byteLength,
    kind: 'estimate',
    stage: 'probe',
    detail: input.file.name,
  })
  const rawProbe = await pool.runTask('probe', {
    fileName: input.file.name,
    fileBytes: probeFileBytes,
  }, {
    timeoutMs: 45_000,
  })
  if (rawProbe.startOffsetSec > 0 && !input.edit?.trim) {
    emit('probe', `Detected dark intro; encoding starts at ${rawProbe.startOffsetSec.toFixed(2)}s.`)
  }
  // ffmpeg reports a one-frame duration (e.g. 0.04s) for JPEGs, so only GIFs, which can be
  // animated, are judged by duration. PNG/JPG/WEBP/BMP decode to a single frame.
  const sourceImageFormat = imageLikeSource ? resolveStillImageFormat(input.file) : undefined
  const isStillImage =
    sourceImageFormat !== undefined && (sourceImageFormat !== 'gif' || rawProbe.duration <= 0.001)
  // The editor measured the source in the browser; clamp the edit to what ffmpeg decodes.
  const sourceEdit = input.edit
    ? {
        crop: input.edit.crop ? normalizeCrop(input.edit.crop, rawProbe.width, rawProbe.height) : null,
        trim: input.edit.trim && !isStillImage ? normalizeTrim(input.edit.trim, rawProbe.duration) : null,
      }
    : null
  const probe = applySourceEditToProbe(rawProbe, sourceEdit, isStillImage)
  const sourceFilter = buildSourceEditFilter(sourceEdit, isStillImage)
  if (sourceEdit?.crop) {
    const { x, y, width, height } = sourceEdit.crop
    emit('probe', `Using edited source: crop ${width}x${height} at ${x},${y}.`)
  }
  if (sourceEdit?.trim) {
    emit('probe', `Using edited source: trim ${sourceEdit.trim.startSec.toFixed(2)}s-${sourceEdit.trim.endSec.toFixed(2)}s.`)
  }
  const stillFormat = isStillImage ? sourceImageFormat : undefined
  if (stillFormat && stillFormat !== 'gif') {
    emit('probe', `Static image source: outputs stay ${stillFormat.toUpperCase()}, resized and cropped only.`)
  }

  const alpha = resolveAlphaHandling(config.background, rawProbe.hasAlpha)
  // libvpx is needed for WebM alpha both to keep it and to flatten it onto black correctly.
  const alphaPayload = {
    ...(alpha ? { alpha } : {}),
    ...(rawProbe.alphaDecoder ? { inputDecoder: rawProbe.alphaDecoder } : {}),
  }
  if (alpha === 'keep') {
    emit(
      'probe',
      rawProbe.hasAlpha
        ? 'Source has transparency; keeping it in the output (1-bit, GIF has no partial transparency).'
        : 'Transparent background selected; letterbox bars will be transparent.',
    )
  } else if (alpha === 'flatten') {
    emit('probe', 'Source has transparency; flattening it onto black (Background: Black).')
  }

  const customHeight = resolveCustomHeight(config)
  // Sent to the workers only when the user set a height; otherwise they derive it from the source.
  const heightPayload = customHeight !== null ? { outputHeight: customHeight, heightFit: config.heightFit } : {}
  if (customHeight !== null) {
    emit('probe', `Using custom height ${customHeight}px (${config.heightFit === 'crop' ? 'crop to fill' : 'letterbox'}).`)
  }

  return {
    fileName: input.file.name,
    bytes: sourceBytes,
    cacheKey: sourceCacheKey,
    probe,
    isStillImage,
    stillFormat,
    sourceFilter,
    alpha,
    alphaPayload,
    customHeight,
    heightPayload,
  }
}
