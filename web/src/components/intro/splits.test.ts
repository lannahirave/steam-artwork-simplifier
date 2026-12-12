import { describe, expect, it } from 'vitest'
import { cutLayout, findLayout, layoutSize, SPLIT_LAYOUTS, VIDEO_ASPECT } from './splits'

describe('Home gallery splits', () => {
  it('offers every layout Convert makes, with Workshop in 1, 2 and 3 rows', () => {
    expect(SPLIT_LAYOUTS.map((layout) => layout.id)).toEqual(['showcase', 'featured', 'workshop-1', 'workshop-2', 'workshop-3'])
    expect(findLayout('showcase')?.columns).toEqual([506, 100])
    expect(findLayout('featured')?.columns).toEqual([630])
    expect(findLayout('workshop-3')?.columns).toEqual([150, 150, 150, 150, 150])
  })

  it('cuts one slice per column and row', () => {
    for (const layout of SPLIT_LAYOUTS) {
      expect(cutLayout(layout, 600, 400)).toHaveLength(layout.columns.length * layout.rows)
    }
  })

  it('shows the whole video exactly once, with no overlap', () => {
    for (const layout of SPLIT_LAYOUTS) {
      const area = cutLayout(layout, 1000, 600).reduce((sum, { source }) => sum + source.width * source.height, 0)
      expect(area).toBeCloseTo(1, 10)
    }
  })

  it('keeps the video undistorted: every slice is the same scale as its source', () => {
    const layout = findLayout('workshop-2')!
    const size = layoutSize(layout)
    const width = size.width * 1.3
    const height = size.height * 1.3
    const videoWidth = 750 * 1.3
    const videoHeight = videoWidth / VIDEO_ASPECT
    for (const { source, target } of cutLayout(layout, width, height)) {
      expect(target.width / (source.width * videoWidth)).toBeCloseTo(1, 6)
      expect(target.height / (source.height * videoHeight)).toBeCloseTo(1, 6)
    }
  })

  it('leaves the gap between neighbouring slices and rows', () => {
    const layout = findLayout('workshop-3')!
    const size = layoutSize(layout)
    const cuts = cutLayout(layout, size.width, size.height)
    expect(cuts[1].target.x - (cuts[0].target.x + cuts[0].target.width)).toBeCloseTo(layout.gap, 6)
    expect(cuts[5].target.y - (cuts[0].target.y + cuts[0].target.height)).toBeCloseTo(layout.gap, 6)
    const last = cuts.at(-1)!
    expect(last.target.x + last.target.width).toBeCloseTo(size.width, 6)
    expect(last.target.y + last.target.height).toBeCloseTo(size.height, 6)
  })

  it('closes the gaps as the spread falls, keeping the slices their size and centred', () => {
    const layout = findLayout('workshop-3')!
    const size = layoutSize(layout)
    const open = cutLayout(layout, size.width, size.height, 1)
    const shut = cutLayout(layout, size.width, size.height, 0)
    expect(shut[1].target.x).toBeCloseTo(shut[0].target.x + shut[0].target.width, 6)
    expect(shut[5].target.y).toBeCloseTo(shut[0].target.y + shut[0].target.height, 6)
    expect(shut[0].target.width).toBeCloseTo(open[0].target.width, 6)
    const last = shut.at(-1)!
    expect(shut[0].target.x).toBeCloseTo(size.width - (last.target.x + last.target.width), 6)
    expect(shut[0].target.y).toBeCloseTo(size.height - (last.target.y + last.target.height), 6)
  })
})
