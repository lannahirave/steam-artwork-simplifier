import en from './en.json'
import uk from './uk.json'
import cs from './cs.json'
import es from './es.json'
import zh from './zh.json'
import zhHant from './zh-hant.json'
import ar from './ar.json'
import az from './az.json'
import bg from './bg.json'
import bn from './bn.json'
import bs from './bs.json'
import da from './da.json'
import de from './de.json'
import el from './el.json'
import et from './et.json'
import fi from './fi.json'
import fil from './fil.json'
import fr from './fr.json'
import ga from './ga.json'
import hi from './hi.json'
import he from './he.json'
import hr from './hr.json'
import hu from './hu.json'
import hy from './hy.json'
import id from './id.json'
import it from './it.json'
import is from './is.json'
import ja from './ja.json'
import ka from './ka.json'
import kk from './kk.json'
import km from './km.json'
import ko from './ko.json'
import lo from './lo.json'
import lt from './lt.json'
import lv from './lv.json'
import mn from './mn.json'
import mk from './mk.json'
import mr from './mr.json'
import ms from './ms.json'
import mt from './mt.json'
import my from './my.json'
import ne from './ne.json'
import nl from './nl.json'
import pl from './pl.json'
import pt from './pt.json'
import ro from './ro.json'
import si from './si.json'
import sk from './sk.json'
import sl from './sl.json'
import sr from './sr.json'
import sv from './sv.json'
import ta from './ta.json'
import te from './te.json'
import th from './th.json'
import tr from './tr.json'
import uz from './uz.json'
import vi from './vi.json'

export const SUPPORTED_LOCALES = ['en', 'uk', 'cs', 'es', 'zh', 'zh-hant', 'ar', 'az', 'bg', 'bn', 'bs', 'da', 'de', 'el', 'et', 'fi', 'fil', 'fr', 'ga', 'he', 'hi', 'hr', 'hu', 'hy', 'id', 'is', 'it', 'ja', 'ka', 'kk', 'km', 'ko', 'lo', 'lt', 'lv', 'mk', 'mn', 'mr', 'ms', 'mt', 'my', 'ne', 'nl', 'pl', 'pt', 'ro', 'si', 'sk', 'sl', 'sr', 'sv', 'ta', 'te', 'th', 'tr', 'uz', 'vi'] as const
export const DEFAULT_LOCALE = 'en'
export const LOCALE_STORAGE_KEY = 'steam-artwork-studio:locale'

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

const RTL_LOCALES: ReadonlySet<AppLocale> = new Set<AppLocale>(['ar', 'he'])

export function getLocaleDirection(locale: AppLocale): 'rtl' | 'ltr' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr'
}

export const localeLabels: Record<AppLocale, string> = {
  en: 'English',
  uk: '\u0423\u043a\u0440\u0430\u0457\u043d\u0441\u044c\u043a\u0430',
  cs: '\u010ce\u0161tina',
  es: 'Espa\u00f1ol',
  zh: '\u7b80\u4f53\u4e2d\u6587',
  'zh-hant': '繁體中文',
  ar: 'العربية',
  az: 'Azərbaycanca',
  bg: 'Български',
  bn: 'বাংলা',
  bs: 'Bosanski',
  da: 'Dansk',
  de: 'Deutsch',
  el: 'Ελληνικά',
  et: 'Eesti',
  fi: 'Suomi',
  fil: 'Filipino',
  fr: 'Français',
  ga: 'Gaeilge',
  he: 'עברית',
  hi: 'हिन्दी',
  hr: 'Hrvatski',
  hu: 'Magyar',
  hy: 'Հայերեն',
  id: 'Bahasa Indonesia',
  is: 'Íslenska',
  it: 'Italiano',
  ja: '日本語',
  ka: 'ქართული',
  kk: 'Қазақша',
  km: 'ខ្មែរ',
  ko: '한국어',
  lo: 'ລາວ',
  lt: 'Lietuvių',
  lv: 'Latviešu',
  mk: 'Македонски',
  mn: 'Монгол',
  mr: 'मराठी',
  ms: 'Bahasa Melayu',
  mt: 'Malti',
  my: 'မြန်မာဘာသာ',
  ne: 'नेपाली',
  nl: 'Nederlands',
  pl: 'Polski',
  pt: 'Português',
  ro: 'Română',
  si: 'සිංහල',
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  sr: 'Српски',
  sv: 'Svenska',
  ta: 'தமிழ்',
  te: 'తెలుగు',
  th: 'ไทย',
  tr: 'Türkçe',
  uz: 'Oʻzbekcha',
  vi: 'Tiếng Việt',
}

/** English names, so people can search for a language without typing its own script. */
export const localeEnglishNames: Record<AppLocale, string> = {
  en: 'English',
  uk: 'Ukrainian',
  cs: 'Czech',
  es: 'Spanish',
  zh: 'Chinese (Simplified)',
  'zh-hant': 'Chinese (Traditional)',
  ar: 'Arabic',
  az: 'Azerbaijani',
  bg: 'Bulgarian',
  bn: 'Bengali',
  bs: 'Bosnian',
  da: 'Danish',
  de: 'German',
  el: 'Greek',
  et: 'Estonian',
  fi: 'Finnish',
  fil: 'Filipino',
  fr: 'French',
  ga: 'Irish',
  he: 'Hebrew',
  hi: 'Hindi',
  hr: 'Croatian',
  hu: 'Hungarian',
  hy: 'Armenian',
  id: 'Indonesian',
  is: 'Icelandic',
  it: 'Italian',
  ja: 'Japanese',
  ka: 'Georgian',
  kk: 'Kazakh',
  km: 'Khmer',
  ko: 'Korean',
  lo: 'Lao',
  lt: 'Lithuanian',
  lv: 'Latvian',
  mk: 'Macedonian',
  mn: 'Mongolian',
  mr: 'Marathi',
  ms: 'Malay',
  mt: 'Maltese',
  my: 'Burmese',
  ne: 'Nepali',
  nl: 'Dutch',
  pl: 'Polish',
  pt: 'Portuguese',
  ro: 'Romanian',
  si: 'Sinhala',
  sk: 'Slovak',
  sl: 'Slovenian',
  sr: 'Serbian',
  sv: 'Swedish',
  ta: 'Tamil',
  te: 'Telugu',
  th: 'Thai',
  tr: 'Turkish',
  uz: 'Uzbek',
  vi: 'Vietnamese',
}

export const messagesByLocale: Record<AppLocale, typeof en> = {
  en,
  uk,
  cs,
  es,
  zh,
  'zh-hant': zhHant,
  ar,
  az,
  bg,
  bn,
  bs,
  da,
  de,
  el,
  et,
  fi,
  fil,
  fr,
  ga,
  he,
  hi,
  hr,
  hu,
  hy,
  id,
  is,
  it,
  ja,
  ka,
  kk,
  km,
  ko,
  lo,
  lt,
  lv,
  mk,
  mn,
  mr,
  ms,
  mt,
  my,
  ne,
  nl,
  pl,
  pt,
  ro,
  si,
  sk,
  sl,
  sr,
  sv,
  ta,
  te,
  th,
  tr,
  uz,
  vi,
}

export const messages = messagesByLocale[DEFAULT_LOCALE]
export type MessageId = keyof typeof messages

export function isAppLocale(value: string): value is AppLocale {
  return SUPPORTED_LOCALES.includes(value as AppLocale)
}

export function normalizeLocale(value: string): AppLocale | null {
  const parts = value.trim().toLowerCase().split('-')
  if (parts[0] === 'zh' && (parts.includes('hant') || (!parts.includes('hans') && parts.some((part) => ['tw', 'hk', 'mo'].includes(part))))) {
    return 'zh-hant'
  }
  const base = parts[0]
  return isAppLocale(base) ? base : null
}

export function detectSystemLocale(languages: readonly string[] = []): AppLocale | null {
  for (const language of languages) {
    const locale = normalizeLocale(language)
    if (locale) {
      return locale
    }
  }

  return null
}

export function getRouteLocale(pathname: string): AppLocale | null {
  const [maybeLocale] = pathname.replace(/^\/+/, '').split('/')
  return maybeLocale && isAppLocale(maybeLocale) ? maybeLocale : null
}

function stripLocalePrefix(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`
  const parts = normalized.split('/')

  if (parts.length > 1 && isAppLocale(parts[1])) {
    const rest = parts.slice(2).join('/')
    return rest ? `/${rest}` : ''
  }

  return normalized === '/' ? '' : normalized
}

export function buildLocalePath(
  locale: AppLocale,
  locationLike: Pick<Location, 'pathname' | 'search' | 'hash'>,
): string {
  const suffix = stripLocalePrefix(locationLike.pathname)
  return `/${locale}${suffix}${locationLike.search}${locationLike.hash}`
}
