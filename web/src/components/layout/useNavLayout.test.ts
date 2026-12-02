import { describe, expect, it } from 'vitest'
import { NAV_MENU_MAX_WIDTH, pickNavLayout, type NavLayoutChoice } from './useNavLayout'

const fitsOnly =
  (...allowed: string[]) =>
  ({ layout, wide }: NavLayoutChoice): boolean =>
    allowed.includes(`${layout}${wide ? '-wide' : ''}`)

describe('pickNavLayout', () => {
  it('keeps the full header at the page width when it fits', () => {
    expect(pickNavLayout(1440, () => true)).toEqual({ layout: 'full', wide: false })
  })

  it('drops the version label before widening the header', () => {
    expect(pickNavLayout(1440, fitsOnly('compact', 'full-wide'))).toEqual({ layout: 'compact', wide: false })
  })

  it('widens the header before folding into the menu', () => {
    expect(pickNavLayout(1440, fitsOnly('full-wide', 'compact-wide'))).toEqual({ layout: 'full', wide: true })
    expect(pickNavLayout(1440, fitsOnly('compact-wide'))).toEqual({ layout: 'compact', wide: true })
  })

  it('folds into the menu when nothing fits', () => {
    expect(pickNavLayout(1440, () => false)).toEqual({ layout: 'menu', wide: false })
  })

  it('always uses the menu at narrow widths, without measuring', () => {
    const tried: NavLayoutChoice[] = []
    const choice = pickNavLayout(NAV_MENU_MAX_WIDTH, (candidate) => {
      tried.push(candidate)
      return true
    })
    expect(choice).toEqual({ layout: 'menu', wide: false })
    expect(tried).toEqual([])
  })
})
