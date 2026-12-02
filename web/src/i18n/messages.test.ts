import { describe, expect, it } from 'vitest'
import {
  buildLocalePath,
  detectSystemLocale,
  getRouteLocale,
  getLocaleDirection,
  localeEnglishNames,
  normalizeLocale,
  SUPPORTED_LOCALES,
} from './messages'

function locationLike(pathname: string, search = '', hash = ''): Pick<Location, 'pathname' | 'search' | 'hash'> {
  return { pathname, search, hash }
}

describe('locale routing helpers', () => {
  it('normalizes supported browser language tags', () => {
    expect(normalizeLocale('uk-UA')).toBe('uk')
    expect(normalizeLocale('cs-CZ')).toBe('cs')
    expect(normalizeLocale('en-US')).toBe('en')
    expect(normalizeLocale('de-DE')).toBe('de')
    expect(normalizeLocale('zh-Hant')).toBe('zh-hant')
    expect(normalizeLocale('zh-TW')).toBe('zh-hant')
    expect(normalizeLocale('zh-HK')).toBe('zh-hant')
    expect(normalizeLocale('zh-Hans-HK')).toBe('zh')
    expect(normalizeLocale('zh-CN')).toBe('zh')
    expect(normalizeLocale('ar-SA')).toBe('ar')
    expect(normalizeLocale('ar-EG')).toBe('ar')
    expect(normalizeLocale('ru-RU')).toBe('ru')
    expect(normalizeLocale('nb-NO')).toBe('no')
    expect(normalizeLocale('nn')).toBe('no')
    expect(normalizeLocale('no')).toBe('no')
    expect(normalizeLocale('es-ES')).toBe('es')
    expect(normalizeLocale('es')).toBe('es')
    expect(normalizeLocale('es-MX')).toBe('es-419')
    expect(normalizeLocale('es-419')).toBe('es-419')
    expect(normalizeLocale('es-AR')).toBe('es-419')
    expect(normalizeLocale('pt-BR')).toBe('pt')
    expect(normalizeLocale('xh-ZA')).toBeNull()
  })

  it('detects the first supported system locale', () => {
    expect(detectSystemLocale(['xh-ZA', 'cs-CZ', 'uk-UA'])).toBe('cs')
    expect(detectSystemLocale(['xh-ZA'])).toBeNull()
  })

  it('reads exact supported locale prefixes from paths', () => {
    expect(getRouteLocale('/uk')).toBe('uk')
    expect(getRouteLocale('/uk/')).toBe('uk')
    expect(getRouteLocale('/uk/foo?x#y')).toBe('uk')
    expect(getRouteLocale('/es-419/')).toBe('es-419')
    expect(getRouteLocale('/uk-UA')).toBeNull()
    expect(getRouteLocale('/foo')).toBeNull()
  })

  it('builds locale paths while preserving suffix, search, and hash', () => {
    expect(buildLocalePath('cs', locationLike('/uk/foo', '?x=1', '#top'))).toBe('/cs/foo?x=1#top')
    expect(buildLocalePath('en', locationLike('/', '?noiso=1'))).toBe('/en?noiso=1')
    expect(buildLocalePath('uk', locationLike('/foo', '', '#a'))).toBe('/uk/foo#a')
  })
})

describe('locale direction', () => {
  it('marks Arabic and Hebrew as right-to-left', () => {
    expect(getLocaleDirection('ar')).toBe('rtl')
    expect(getLocaleDirection('he')).toBe('rtl')
    expect(getLocaleDirection('en')).toBe('ltr')
    expect(getLocaleDirection('uk')).toBe('ltr')
  })
})

describe('language order', () => {
  it('lists English first, then every other language alphabetically by English name', () => {
    const [first, ...rest] = SUPPORTED_LOCALES
    expect(first).toBe('en')
    const names = rest.map((code) => localeEnglishNames[code])
    // oxlint-disable-next-line unicorn/no-array-sort -- sorts a copy; the TS lib target predates toSorted
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')))
  })
})
