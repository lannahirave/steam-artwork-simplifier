import { describe, expect, it } from 'vitest'
import en from './en.json'
import { SUPPORTED_LOCALES } from './messages'

const files = import.meta.glob<Record<string, string>>('./*.json', { eager: true, import: 'default' })
const translations = Object.entries(files).map(([path, messages]) => ({
  locale: path.slice(2, -5),
  messages,
}))
const englishKeys = Object.keys(en).sort()

describe('translation files', () => {
  it.each(translations)('$locale has exactly the English message keys', ({ messages }) => {
    expect(Object.keys(messages).sort()).toEqual(englishKeys)
  })

  it('registers every translation file', () => {
    expect(translations.map(({ locale }) => locale).sort()).toEqual([...SUPPORTED_LOCALES].sort())
  })
})
