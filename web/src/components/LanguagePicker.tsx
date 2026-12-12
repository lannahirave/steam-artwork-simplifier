import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useIntl } from 'react-intl'
import { filterLanguages } from '../lib/languageSearch'
import { SUPPORTED_LOCALES, localeEnglishNames, localeLabels, type AppLocale } from '../i18n/messages'
import './LanguagePicker.css'

type LanguagePickerProps = {
  locale: AppLocale
  onChange: (locale: AppLocale) => void
}

type LanguageEntry = {
  code: AppLocale
  native: string
  english: string
  /** Search-only: the name in the current UI language, e.g. "англійська" while the UI is Ukrainian. */
  localized: string
}

function localizedName(code: AppLocale, uiLocale: AppLocale): string {
  try {
    return new Intl.DisplayNames([uiLocale], { type: 'language' }).of(code === 'zh' ? 'zh-Hans' : code) ?? ''
  } catch {
    return ''
  }
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.8 3.8 5.8 3.8 9s-1.3 6.2-3.8 9c-2.5-2.8-3.8-5.8-3.8-9S9.5 5.8 12 3z" />
    </svg>
  )
}

export function LanguagePicker({ locale, onChange }: LanguagePickerProps) {
  const intl = useIntl()
  const baseId = useId()
  const listId = `${baseId}-list`
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const entries = useMemo<LanguageEntry[]>(
    () =>
      SUPPORTED_LOCALES.map((code) => ({
        code,
        native: localeLabels[code],
        english: localeEnglishNames[code],
        localized: localizedName(code, locale),
      })),
    [locale],
  )
  const results = useMemo(() => filterLanguages(entries, query), [entries, query])
  const active = results[Math.min(activeIndex, results.length - 1)]

  useEffect(() => {
    if (!open) {
      return
    }
    if (!window.matchMedia?.('(max-width: 820px), (pointer: coarse)').matches) {
      inputRef.current?.focus()
    }
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (open && active) {
      document.getElementById(`${baseId}-${active.code}`)?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [open, active, baseId])

  function openPicker() {
    setQuery('')
    setActiveIndex(Math.max(0, entries.findIndex((entry) => entry.code === locale)))
    setOpen(true)
  }

  function close(returnFocus: boolean) {
    setOpen(false)
    if (returnFocus) {
      triggerRef.current?.focus()
    }
  }

  function choose(code: AppLocale) {
    close(true)
    if (code !== locale) {
      onChange(code)
    }
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (results.length) {
        const step = event.key === 'ArrowDown' ? 1 : -1
        const current = Math.min(activeIndex, results.length - 1)
        setActiveIndex((current + step + results.length) % results.length)
      }
    } else if (event.key === 'Home' || event.key === 'End') {
      if (results.length && !query) {
        event.preventDefault()
        setActiveIndex(event.key === 'Home' ? 0 : results.length - 1)
      }
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (active) {
        choose(active.code)
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
    } else if (event.key === 'Tab') {
      close(false)
    }
  }

  const label = intl.formatMessage({ id: 'app.nav.language' })

  return (
    <div ref={rootRef} className={open ? 'nav-language open' : 'nav-language'}>
      <button
        ref={triggerRef}
        type="button"
        className="nav-language-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${localeLabels[locale]}`}
        onClick={() => (open ? close(false) : openPicker())}
      >
        <GlobeIcon />
        <span lang={locale}>{localeLabels[locale]}</span>
        <svg className="nav-language-chevron" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="nav-language-panel" role="dialog" aria-label={label}>
          <div className="nav-language-search">
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              role="combobox"
              aria-label={intl.formatMessage({ id: 'app.nav.languageSearch' })}
              placeholder={intl.formatMessage({ id: 'app.nav.languageSearch' })}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active ? `${baseId}-${active.code}` : undefined}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={onInputKeyDown}
            />
          </div>
          <div id={listId} role="listbox" aria-label={label} className="nav-language-list">
            {results.map((entry, index) => {
              const selected = entry.code === locale
              return (
                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- keyboard runs from the search box via aria-activedescendant
                <div
                  key={entry.code}
                  id={`${baseId}-${entry.code}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={selected}
                  className={entry === active ? 'nav-language-option active' : 'nav-language-option'}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => choose(entry.code)}
                >
                  <svg className="nav-language-check" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
                    {selected && <path d="M5 12.5l4.5 4.5L19 7.5" />}
                  </svg>
                  <span className="nav-language-native" lang={entry.code}>
                    {entry.native}
                  </span>
                  <span className="nav-language-english">{entry.english}</span>
                </div>
              )
            })}
          </div>
          {results.length === 0 && (
            <p className="nav-language-empty" role="status">
              {intl.formatMessage({ id: 'app.nav.languageNoResults' })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
