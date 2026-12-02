import en from './en.json'
import af from './af.json'
import am from './am.json'
import ar from './ar.json'
import hy from './hy.json'
import az from './az.json'
import bn from './bn.json'
import bs from './bs.json'
import bg from './bg.json'
import my from './my.json'
import zh from './zh.json'
import zhHant from './zh-hant.json'
import hr from './hr.json'
import cs from './cs.json'
import da from './da.json'
import nl from './nl.json'
import et from './et.json'
import fil from './fil.json'
import fi from './fi.json'
import fr from './fr.json'
import ka from './ka.json'
import de from './de.json'
import el from './el.json'
import gu from './gu.json'
import ha from './ha.json'
import he from './he.json'
import hi from './hi.json'
import hu from './hu.json'
import is from './is.json'
import id from './id.json'
import ga from './ga.json'
import it from './it.json'
import ja from './ja.json'
import kn from './kn.json'
import kk from './kk.json'
import km from './km.json'
import ko from './ko.json'
import ku from './ku.json'
import ky from './ky.json'
import lo from './lo.json'
import lv from './lv.json'
import lt from './lt.json'
import mk from './mk.json'
import ms from './ms.json'
import ml from './ml.json'
import mt from './mt.json'
import mr from './mr.json'
import mn from './mn.json'
import ne from './ne.json'
import no from './no.json'
import or from './or.json'
import ps from './ps.json'
import fa from './fa.json'
import pl from './pl.json'
import pt from './pt.json'
import pa from './pa.json'
import ro from './ro.json'
import ru from './ru.json'
import sr from './sr.json'
import si from './si.json'
import sk from './sk.json'
import sl from './sl.json'
import es419 from './es-419.json'
import es from './es.json'
import sw from './sw.json'
import sv from './sv.json'
import tg from './tg.json'
import ta from './ta.json'
import te from './te.json'
import th from './th.json'
import tr from './tr.json'
import tk from './tk.json'
import uk from './uk.json'
import ur from './ur.json'
import uz from './uz.json'
import vi from './vi.json'

export const SUPPORTED_LOCALES = [
  'en',
  'af',
  'am',
  'ar',
  'hy',
  'az',
  'bn',
  'bs',
  'bg',
  'my',
  'zh',
  'zh-hant',
  'hr',
  'cs',
  'da',
  'nl',
  'et',
  'fil',
  'fi',
  'fr',
  'ka',
  'de',
  'el',
  'gu',
  'ha',
  'he',
  'hi',
  'hu',
  'is',
  'id',
  'ga',
  'it',
  'ja',
  'kn',
  'kk',
  'km',
  'ko',
  'ku',
  'ky',
  'lo',
  'lv',
  'lt',
  'mk',
  'ms',
  'ml',
  'mt',
  'mr',
  'mn',
  'ne',
  'no',
  'or',
  'ps',
  'fa',
  'pl',
  'pt',
  'pa',
  'ro',
  'ru',
  'sr',
  'si',
  'sk',
  'sl',
  'es-419',
  'es',
  'sw',
  'sv',
  'tg',
  'ta',
  'te',
  'th',
  'tr',
  'tk',
  'uk',
  'ur',
  'uz',
  'vi',
] as const
export const DEFAULT_LOCALE = 'en'
export const LOCALE_STORAGE_KEY = 'steam-artwork-studio:locale'

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

const RTL_LOCALES: ReadonlySet<AppLocale> = new Set<AppLocale>(['ar', 'fa', 'he', 'ps', 'ur'])

export function getLocaleDirection(locale: AppLocale): 'rtl' | 'ltr' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr'
}

export const localeLabels: Record<AppLocale, string> = {
  en: 'English',
  af: 'Afrikaans',
  am: 'አማርኛ',
  ar: 'العربية',
  hy: 'Հայերեն',
  az: 'Azərbaycanca',
  bn: 'বাংলা',
  bs: 'Bosanski',
  bg: 'Български',
  my: 'မြန်မာဘာသာ',
  zh: '\u7b80\u4f53\u4e2d\u6587',
  'zh-hant': '繁體中文',
  hr: 'Hrvatski',
  cs: '\u010ce\u0161tina',
  da: 'Dansk',
  nl: 'Nederlands',
  et: 'Eesti',
  fil: 'Filipino',
  fi: 'Suomi',
  fr: 'Français',
  ka: 'ქართული',
  de: 'Deutsch',
  el: 'Ελληνικά',
  gu: 'ગુજરાતી',
  ha: 'Hausa',
  he: 'עברית',
  hi: 'हिन्दी',
  hu: 'Magyar',
  is: 'Íslenska',
  id: 'Bahasa Indonesia',
  ga: 'Gaeilge',
  it: 'Italiano',
  ja: '日本語',
  kn: 'ಕನ್ನಡ',
  kk: 'Қазақша',
  km: 'ខ្មែរ',
  ko: '한국어',
  ku: 'Kurdî',
  ky: 'Кыргызча',
  lo: 'ລາວ',
  lv: 'Latviešu',
  lt: 'Lietuvių',
  mk: 'Македонски',
  ms: 'Bahasa Melayu',
  ml: 'മലയാളം',
  mt: 'Malti',
  mr: 'मराठी',
  mn: 'Монгол',
  ne: 'नेपाली',
  no: 'Norsk',
  or: 'ଓଡ଼ିଆ',
  ps: 'پښتو',
  fa: 'فارسی',
  pl: 'Polski',
  pt: 'Português (Brasil)',
  pa: 'ਪੰਜਾਬੀ',
  ro: 'Română',
  ru: 'Русский',
  sr: 'Српски',
  si: 'සිංහල',
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  'es-419': 'Español (Latinoamérica)',
  es: 'Español (España)',
  sw: 'Kiswahili',
  sv: 'Svenska',
  tg: 'Тоҷикӣ',
  ta: 'தமிழ்',
  te: 'తెలుగు',
  th: 'ไทย',
  tr: 'Türkçe',
  tk: 'Türkmençe',
  uk: '\u0423\u043a\u0440\u0430\u0457\u043d\u0441\u044c\u043a\u0430',
  ur: 'اردو',
  uz: 'Oʻzbekcha',
  vi: 'Tiếng Việt',
}

/** English names, so people can search for a language without typing its own script. */
export const localeEnglishNames: Record<AppLocale, string> = {
  en: 'English',
  af: 'Afrikaans',
  am: 'Amharic',
  ar: 'Arabic',
  hy: 'Armenian',
  az: 'Azerbaijani',
  bn: 'Bengali',
  bs: 'Bosnian',
  bg: 'Bulgarian',
  my: 'Burmese',
  zh: 'Chinese (Simplified)',
  'zh-hant': 'Chinese (Traditional)',
  hr: 'Croatian',
  cs: 'Czech',
  da: 'Danish',
  nl: 'Dutch',
  et: 'Estonian',
  fil: 'Filipino',
  fi: 'Finnish',
  fr: 'French',
  ka: 'Georgian',
  de: 'German',
  el: 'Greek',
  gu: 'Gujarati',
  ha: 'Hausa',
  he: 'Hebrew',
  hi: 'Hindi',
  hu: 'Hungarian',
  is: 'Icelandic',
  id: 'Indonesian',
  ga: 'Irish',
  it: 'Italian',
  ja: 'Japanese',
  kn: 'Kannada',
  kk: 'Kazakh',
  km: 'Khmer',
  ko: 'Korean',
  ku: 'Kurdish (Kurmanji)',
  ky: 'Kyrgyz',
  lo: 'Lao',
  lv: 'Latvian',
  lt: 'Lithuanian',
  mk: 'Macedonian',
  ms: 'Malay',
  ml: 'Malayalam',
  mt: 'Maltese',
  mr: 'Marathi',
  mn: 'Mongolian',
  ne: 'Nepali',
  no: 'Norwegian',
  or: 'Odia',
  ps: 'Pashto',
  fa: 'Persian',
  pl: 'Polish',
  pt: 'Portuguese (Brazil)',
  pa: 'Punjabi',
  ro: 'Romanian',
  ru: 'Russian',
  sr: 'Serbian',
  si: 'Sinhala',
  sk: 'Slovak',
  sl: 'Slovenian',
  'es-419': 'Spanish (Latin America)',
  es: 'Spanish (Spain)',
  sw: 'Swahili',
  sv: 'Swedish',
  tg: 'Tajik',
  ta: 'Tamil',
  te: 'Telugu',
  th: 'Thai',
  tr: 'Turkish',
  tk: 'Turkmen',
  uk: 'Ukrainian',
  ur: 'Urdu',
  uz: 'Uzbek',
  vi: 'Vietnamese',
}

export const messagesByLocale: Record<AppLocale, typeof en> = {
  en,
  af,
  am,
  ar,
  hy,
  az,
  bn,
  bs,
  bg,
  my,
  zh,
  'zh-hant': zhHant,
  hr,
  cs,
  da,
  nl,
  et,
  fil,
  fi,
  fr,
  ka,
  de,
  el,
  gu,
  ha,
  he,
  hi,
  hu,
  is,
  id,
  ga,
  it,
  ja,
  kn,
  kk,
  km,
  ko,
  ku,
  ky,
  lo,
  lv,
  lt,
  mk,
  ms,
  ml,
  mt,
  mr,
  mn,
  ne,
  no,
  or,
  ps,
  fa,
  pl,
  pt,
  pa,
  ro,
  ru,
  sr,
  si,
  sk,
  sl,
  'es-419': es419,
  es,
  sw,
  sv,
  tg,
  ta,
  te,
  th,
  tr,
  tk,
  uk,
  ur,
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
  if (parts[0] === 'es' && parts.slice(1).some((part) => LATIN_AMERICAN_SPANISH_REGIONS.has(part))) {
    return 'es-419'
  }
  const base = LANGUAGE_ALIASES[parts[0]] ?? parts[0]
  return isAppLocale(base) ? base : null
}

/** Spanish from these regions gets Latin American Spanish; Spain and anything else gets Spain's. */
const LATIN_AMERICAN_SPANISH_REGIONS: ReadonlySet<string> = new Set([
  '419', 'ar', 'bo', 'cl', 'co', 'cr', 'cu', 'do', 'ec', 'gt', 'hn', 'mx', 'ni', 'pa', 'pe', 'pr', 'py', 'sv', 'us', 'uy', 've',
])

/** Browser language codes that mean one of ours: Norwegian Bokmål and Nynorsk both use our Norwegian. */
const LANGUAGE_ALIASES: Readonly<Record<string, string>> = {
  nb: 'no',
  nn: 'no',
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
