import type { MessageId } from '../../i18n/messages'
import { DEFAULTS } from '../../lib/defaults'

/** The generated video's shape. Every layout shows all of it, cut a different way. */
export const VIDEO_ASPECT = 16 / 9

/** How Convert cuts one video for a place on a Steam profile, in Steam's pixels. */
export interface SplitLayout {
  id: string
  /** Convert's own name for the layout, so it is already translated. */
  name: MessageId
  /** A second line, such as the row count. */
  detail?: MessageId
  /** Slice widths, left to right. Every row is cut the same way. */
  columns: readonly number[]
  rows: number
  /** Space between the slices where Steam shows them. */
  gap: number
}

const WORKSHOP_COLUMNS: readonly number[] = Array.from({ length: DEFAULTS.workshop.parts }, () => DEFAULTS.workshop.partWidth)

export const SPLIT_LAYOUTS: readonly SplitLayout[] = [
  { id: 'showcase', name: 'convert.option.showcase', columns: DEFAULTS.showcase.splitWidths, rows: 1, gap: 14 },
  { id: 'featured', name: 'convert.option.featured', columns: [DEFAULTS.featured.width], rows: 1, gap: 0 },
  { id: 'workshop-1', name: 'convert.option.workshop', detail: 'convert.option.rows1', columns: WORKSHOP_COLUMNS, rows: 1, gap: 10 },
  { id: 'workshop-2', name: 'convert.option.workshop', detail: 'convert.option.rows2', columns: WORKSHOP_COLUMNS, rows: 2, gap: 10 },
  { id: 'workshop-3', name: 'convert.option.workshop', detail: 'convert.option.rows3', columns: WORKSHOP_COLUMNS, rows: 3, gap: 10 },
]

export function findLayout(id: string | undefined): SplitLayout | undefined {
  return SPLIT_LAYOUTS.find((layout) => layout.id === id)
}

function frameWidth(layout: SplitLayout): number {
  return layout.columns.reduce((sum, width) => sum + width, 0)
}

/** The whole layout with its gaps, in Steam's pixels. */
export function layoutSize(layout: SplitLayout): { width: number; height: number } {
  const width = frameWidth(layout)
  return {
    width: width + layout.gap * (layout.columns.length - 1),
    height: width / VIDEO_ASPECT + layout.gap * (layout.rows - 1),
  }
}

/** How much of the layout's width is video rather than gaps. */
export function videoShare(layout: SplitLayout): number {
  return frameWidth(layout) / layoutSize(layout).width
}

export interface CutRect {
  x: number
  y: number
  width: number
  height: number
}

export interface Cut {
  /** The part of the video this slice shows, as fractions of the video (0 to 1). */
  source: CutRect
  /** Where the slice goes in a drawing `width` by `height`. */
  target: CutRect
}

/**
 * Each slice of the layout: which part of the video it shows and where it sits, row by row.
 * `spread` opens the gaps from 0 (slices flush, one seamless video) to 1 (Steam's real gaps). The
 * slices keep their size and move apart around the middle of a `width` by `height` drawing that
 * fits the fully spread layout.
 */
export function cutLayout(layout: SplitLayout, width: number, height: number, spread = 1): Cut[] {
  const total = frameWidth(layout)
  const full = layoutSize(layout)
  const scale = Math.min(width / full.width, height / full.height)
  const gap = layout.gap * spread
  const rowHeight = total / VIDEO_ASPECT / layout.rows
  const left = (width - (total + gap * (layout.columns.length - 1)) * scale) / 2
  const top = (height - (total / VIDEO_ASPECT + gap * (layout.rows - 1)) * scale) / 2
  const cuts: Cut[] = []
  for (let row = 0; row < layout.rows; row += 1) {
    let x = 0
    layout.columns.forEach((columnWidth, column) => {
      cuts.push({
        source: { x: x / total, y: row / layout.rows, width: columnWidth / total, height: 1 / layout.rows },
        target: {
          x: left + (x + column * gap) * scale,
          y: top + row * (rowHeight + gap) * scale,
          width: columnWidth * scale,
          height: rowHeight * scale,
        },
      })
      x += columnWidth
    })
  }
  return cuts
}
