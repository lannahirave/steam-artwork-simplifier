import { describe, expect, it } from 'vitest'
import { NAV_MENU_MAX_WIDTH, pickNavLayout } from './useNavLayout'

describe('pickNavLayout', () => {
  it('keeps the full header when it fits', () => {
    expect(pickNavLayout(1440, () => true)).toBe('full')
  })

  it('drops the version label before folding into the menu', () => {
    expect(pickNavLayout(1440, (layout) => layout === 'compact')).toBe('compact')
  })

  it('folds into the menu when neither header layout fits', () => {
    expect(pickNavLayout(1440, () => false)).toBe('menu')
  })

  it('always uses the menu at narrow widths, without measuring', () => {
    const tried: string[] = []
    const layout = pickNavLayout(NAV_MENU_MAX_WIDTH, (candidate) => {
      tried.push(candidate)
      return true
    })
    expect(layout).toBe('menu')
    expect(tried).toEqual([])
  })
})
