import { describe, expect, it } from 'vitest'
import { createRng, randomPalette } from '../art'
import { createVideo, pickVideo, VIDEO_TYPES } from '.'

describe('Home video types', () => {
  it('has seven sketches with unique ids', () => {
    const ids = VIDEO_TYPES.map((type) => type.id)
    expect(ids).toHaveLength(7)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('builds every type into a scene', () => {
    for (const type of VIDEO_TYPES) {
      expect(typeof createVideo({ type, seed: 42 }).draw).toBe('function')
    }
  })

  it('never picks the same type twice in a row', () => {
    const random = createRng(7)
    let choice = pickVideo(undefined, null, random)
    for (let index = 0; index < VIDEO_TYPES.length; index += 1) {
      const next = pickVideo(choice, null, random)
      expect(next.type).not.toBe(choice.type)
      choice = next
    }
  })

  it('reaches every type', () => {
    const random = createRng(11)
    const seen = new Set<string>()
    let choice = pickVideo(undefined, null, random)
    for (let index = 0; index < VIDEO_TYPES.length; index += 1) {
      choice = pickVideo(choice, null, random)
      seen.add(choice.type.id)
    }
    expect(seen.size).toBe(VIDEO_TYPES.length)
  })

  it('keeps to one type with ?video=, and ignores an unknown one', () => {
    const first = pickVideo(undefined, 'echoes')
    expect(first.type.id).toBe('echoes')
    expect(pickVideo(first, 'echoes').type.id).toBe('echoes')
    expect(VIDEO_TYPES).toContain(pickVideo(undefined, 'no-such-type').type)
  })
})

describe('random palettes', () => {
  it('gives five valid colors that differ from seed to seed', () => {
    const first = randomPalette(createRng(1))
    expect(first).toHaveLength(5)
    for (const color of first) {
      for (const channel of color) {
        expect(channel).toBeGreaterThanOrEqual(0)
        expect(channel).toBeLessThanOrEqual(255)
      }
    }
    expect(randomPalette(createRng(2))).not.toEqual(first)
  })
})
