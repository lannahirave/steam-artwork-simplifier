import { createRng, randomPalette, type ArtScene, type VideoType } from '../art'
import { chase } from './chase'
import { vanish } from './vanish'
import { echoes, fisherman, midnight, surfer, whale } from './sketches'

export const VIDEO_TYPES: readonly VideoType[] = [chase, vanish, fisherman, whale, surfer, echoes, midnight]

export interface VideoChoice {
  type: VideoType
  seed: number
}

export function pickVideo(previous?: VideoChoice, only?: string | null, random: () => number = Math.random): VideoChoice {
  const pinned = VIDEO_TYPES.find(type => type.id === only)
  const index = previous ? (VIDEO_TYPES.indexOf(previous.type) + 1) % VIDEO_TYPES.length : 0
  return { type: pinned ?? VIDEO_TYPES[index], seed: Math.floor(random() * 0x100000000) }
}

export function createVideo({ type, seed }: VideoChoice): ArtScene {
  const rng = createRng(seed)
  const palette = randomPalette(rng)
  return type.create({ rng, palette })
}
