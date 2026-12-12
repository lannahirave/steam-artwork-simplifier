/**
 * The toolkit the Home tab's generated videos are drawn with: the scene and video type contracts,
 * seeded random numbers, and random palettes. Each video type lives in its own file in videos/.
 */

export type Rgb = [number, number, number]

/** One animation, drawn in CSS pixels. The caller has already scaled the context for the screen. */
export interface ArtScene {
  draw(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void
}

/** What a video type gets to build one video: its own random numbers and its colors. */
export interface VideoContext {
  /** Seeded, so the same seed draws the same video. */
  rng: () => number
  /** Five colors picked at random for this video (see randomPalette). */
  palette: Rgb[]
}

/**
 * One kind of generated video. To add one, write a file in videos/ that exports a VideoType and
 * list it in videos/index.ts. The gallery cuts whatever it draws into every Steam layout.
 */
export interface VideoType {
  /** Stable name. `?video=<id>` on the Home tab shows only this type, for working on it. */
  readonly id: string
  /** Frames per second; lower it for types that compute every pixel. Defaults to 60. */
  readonly fps?: number
  /** Draws over its own last frame (trails), so a still frame needs the frames before it. */
  readonly stateful?: boolean
  create(context: VideoContext): ArtScene
}

export const TAU = Math.PI * 2

/** Small, fast, seedable random numbers (mulberry32). */
export function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** Hue offsets, in degrees, for five colors that sit well together. */
const HARMONIES: ReadonlyArray<readonly number[]> = [
  [0, 24, 48, -24, 190], // analogous, with one opposite accent
  [0, 120, 240, 30, 150], // triad
  [0, 150, 210, 25, 335], // split complementary
  [0, 90, 180, 270, 45], // tetrad
  [0, 14, -14, 34, -34], // nearly one hue
]

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const h = (((hue % 360) + 360) % 360) / 60
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const x = chroma * (1 - Math.abs((h % 2) - 1))
  const [r, g, b] =
    h < 1 ? [chroma, x, 0] : h < 2 ? [x, chroma, 0] : h < 3 ? [0, chroma, x] : h < 4 ? [0, x, chroma] : h < 5 ? [x, 0, chroma] : [chroma, 0, x]
  const m = lightness - chroma / 2
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
}

/** Five bright colors around a random hue, in a random harmony and order. */
export function randomPalette(rng: () => number): Rgb[] {
  const base = rng() * 360
  const harmony = HARMONIES[Math.floor(rng() * HARMONIES.length)]
  const colors = harmony.map((offset) =>
    hslToRgb(base + offset + (rng() - 0.5) * 12, 0.72 + rng() * 0.26, 0.52 + rng() * 0.16),
  )
  for (let index = colors.length - 1; index > 0; index -= 1) {
    const other = Math.floor(rng() * (index + 1))
    ;[colors[index], colors[other]] = [colors[other], colors[index]]
  }
  return colors
}

export function rgba([r, g, b]: Rgb, alpha = 1): string {
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`
}

export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/** A smooth color from a palette that wraps around: 0 and 1 are the same color. */
export function samplePalette(palette: Rgb[], t: number): Rgb {
  const wrapped = ((t % 1) + 1) % 1
  const position = wrapped * palette.length
  const index = Math.floor(position)
  const local = position - index
  const eased = local * local * (3 - 2 * local)
  return mix(palette[index], palette[(index + 1) % palette.length], eased)
}

/** A near-black tinted toward a color, for backgrounds that belong to the palette. */
export function night(color: Rgb, amount = 0.14): Rgb {
  return mix([5, 5, 12], color, amount)
}

export function makeBuffer(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}
