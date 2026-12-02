import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntlProvider } from 'react-intl'
import { messagesByLocale, SUPPORTED_LOCALES } from '../i18n/messages'
import { filterLanguages } from '../lib/languageSearch'
import { LanguagePicker } from './LanguagePicker'

const entries = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'uk', native: 'Українська', english: 'Ukrainian' },
  { code: 'cs', native: 'Čeština', english: 'Czech' },
  { code: 'es', native: 'Español', english: 'Spanish' },
  { code: 'zh', native: '简体中文', english: 'Chinese (Simplified)' },
]
const codes = (query: string) => filterLanguages(entries, query).map((entry) => entry.code)

describe('filterLanguages', () => {
  it('finds languages by native name', () => {
    expect(codes('укр')).toEqual(['uk'])
    expect(codes('中文')).toEqual(['zh'])
  })

  it('finds languages by English name, ignoring case', () => {
    expect(codes('UKRAIN')).toEqual(['uk'])
    expect(codes('czech')).toEqual(['cs'])
    expect(codes('simpl')).toEqual(['zh'])
  })

  it('ignores accents', () => {
    expect(codes('cestina')).toEqual(['cs'])
    expect(codes('espanol')).toEqual(['es'])
  })

  it('ranks prefix matches before matches inside a name', () => {
    expect(codes('s')[0]).toBe('es')
  })

  it('returns everything for an empty query and nothing for no match', () => {
    expect(codes('  ')).toHaveLength(5)
    expect(codes('klingon')).toEqual([])
  })
})

describe('LanguagePicker', () => {
  function renderPicker(onChange: (locale: string) => void) {
    return render(
      <IntlProvider locale="en" messages={messagesByLocale.en}>
        <LanguagePicker locale="en" onChange={onChange} />
      </IntlProvider>,
    )
  }

  it('filters by English name and picks with Enter', async () => {
    const picked: string[] = []
    renderPicker((locale) => picked.push(locale))
    await userEvent.click(screen.getByRole('button', { name: /language/i }))
    await userEvent.keyboard('span')
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Español (Latinoamérica)Spanish (Latin America)',
      'Español (España)Spanish (Spain)',
    ])
    await userEvent.keyboard('{Enter}')
    expect(picked).toEqual(['es-419'])
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('moves with the arrow keys, shows an empty state and closes on Escape', async () => {
    const picked: string[] = []
    renderPicker((locale) => picked.push(locale))
    const trigger = screen.getByRole('button', { name: /language/i })
    await userEvent.click(trigger)
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(picked).toEqual([SUPPORTED_LOCALES[1]])

    await userEvent.click(trigger)
    await userEvent.keyboard('zzz')
    expect(screen.getByRole('status').textContent).toBe('No languages match')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})
