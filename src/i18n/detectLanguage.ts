import type { Locale } from '../types'

export const MANUAL_LOCALE_KEY = 'kontur-locale-manual'

const SUPPORTED: Locale[] = ['ru', 'fr', 'en', 'mg']

/** ISO 3166-1 alpha-2 → interface language. Unlisted countries fall back to English. */
export const COUNTRY_LANGUAGE: Record<string, Locale> = {
  MG: 'mg',
  CM: 'fr',
  SN: 'fr',
  CI: 'fr',
  CD: 'fr',
  CG: 'fr',
  ML: 'fr',
  BF: 'fr',
  GN: 'fr',
  TD: 'fr',
  BJ: 'fr',
  TG: 'fr',
  NE: 'fr',
  GA: 'fr',
  CF: 'fr',
  RU: 'ru',
  BY: 'ru',
  KZ: 'ru',
  KG: 'ru',
  TJ: 'ru',
  UZ: 'ru',
  AM: 'ru',
  AZ: 'ru',
  MD: 'ru',
}

export const COUNTRY_LANGUAGE_GROUPS: { language: Locale; countries: string[]; note: string }[] = [
  { language: 'mg', countries: ['MG'], note: 'Мадагаскар. Если браузер явно французский, остаётся французский.' },
  {
    language: 'fr',
    countries: ['CM', 'SN', 'CI', 'CD', 'CG', 'ML', 'BF', 'GN', 'TD', 'BJ', 'TG', 'NE', 'GA', 'CF'],
    note: 'Франкоязычные страны.',
  },
  {
    language: 'ru',
    countries: ['RU', 'BY', 'KZ', 'KG', 'TJ', 'UZ', 'AM', 'AZ', 'MD'],
    note: 'Русскоязычный контур.',
  },
  { language: 'en', countries: ['NP', 'IN', 'NG', 'GH', 'KE'], note: 'Остальные страны, включая Непал, Индию, Нигерию, Гану и Кению.' },
]

const TIMEZONE_COUNTRY: Record<string, string> = {
  'Indian/Antananarivo': 'MG',
  'Africa/Douala': 'CM',
  'Africa/Dakar': 'SN',
  'Africa/Abidjan': 'CI',
  'Africa/Kinshasa': 'CD',
  'Africa/Lubumbashi': 'CD',
  'Africa/Brazzaville': 'CG',
  'Africa/Bamako': 'ML',
  'Africa/Ouagadougou': 'BF',
  'Africa/Conakry': 'GN',
  'Africa/Ndjamena': 'TD',
  'Africa/Porto-Novo': 'BJ',
  'Africa/Lome': 'TG',
  'Africa/Niamey': 'NE',
  'Africa/Libreville': 'GA',
  'Africa/Bangui': 'CF',
  'Europe/Moscow': 'RU',
  'Europe/Kaliningrad': 'RU',
  'Europe/Samara': 'RU',
  'Europe/Volgograd': 'RU',
  'Europe/Saratov': 'RU',
  'Europe/Astrakhan': 'RU',
  'Europe/Ulyanovsk': 'RU',
  'Europe/Kirov': 'RU',
  'Asia/Yekaterinburg': 'RU',
  'Asia/Omsk': 'RU',
  'Asia/Novosibirsk': 'RU',
  'Asia/Barnaul': 'RU',
  'Asia/Tomsk': 'RU',
  'Asia/Novokuznetsk': 'RU',
  'Asia/Krasnoyarsk': 'RU',
  'Asia/Irkutsk': 'RU',
  'Asia/Chita': 'RU',
  'Asia/Yakutsk': 'RU',
  'Asia/Vladivostok': 'RU',
  'Asia/Magadan': 'RU',
  'Asia/Sakhalin': 'RU',
  'Asia/Kamchatka': 'RU',
  'Asia/Anadyr': 'RU',
  'Europe/Minsk': 'BY',
  'Asia/Almaty': 'KZ',
  'Asia/Qyzylorda': 'KZ',
  'Asia/Aqtobe': 'KZ',
  'Asia/Aqtau': 'KZ',
  'Asia/Atyrau': 'KZ',
  'Asia/Oral': 'KZ',
  'Asia/Bishkek': 'KG',
  'Asia/Dushanbe': 'TJ',
  'Asia/Tashkent': 'UZ',
  'Asia/Samarkand': 'UZ',
  'Asia/Yerevan': 'AM',
  'Asia/Baku': 'AZ',
  'Europe/Chisinau': 'MD',
  'Asia/Kathmandu': 'NP',
  'Asia/Kolkata': 'IN',
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Africa/Nairobi': 'KE',
}

export const DIAL_COUNTRY: Record<string, string> = {
  '+261': 'MG',
  '+237': 'CM',
  '+221': 'SN',
  '+977': 'NP',
  '+7': 'RU',
  '+33': 'FR',
}

export type DetectSource = 'manual' | 'server' | 'timezone' | 'browser' | 'fallback'

export interface DetectInput {
  manualLocale?: Locale | null
  serverCountry?: string | null
  timeZone?: string | null
  browserLanguages?: string[]
}

export interface DetectResult {
  locale: Locale
  source: DetectSource
  country: string | null
}

export function isLocale(value: string | null | undefined): value is Locale {
  return SUPPORTED.includes(value as Locale)
}

export function languageForCountry(country: string, browserLanguages: string[] = []): Locale {
  const code = country.trim().toUpperCase()
  if (code === 'MG' && prefersFrench(browserLanguages)) return 'fr'
  return COUNTRY_LANGUAGE[code] ?? 'en'
}

export function countryFromTimeZone(timeZone: string | null | undefined): string | null {
  if (!timeZone) return null
  return TIMEZONE_COUNTRY[timeZone] ?? null
}

export function countryFromDial(dial: string): string | null {
  return DIAL_COUNTRY[dial] ?? null
}

export function languageFromDial(dial: string, browserLanguages: string[] = []): Locale | null {
  const country = countryFromDial(dial)
  if (!country) return null
  if (country === 'FR') return 'fr'
  return languageForCountry(country, browserLanguages)
}

/**
 * Priority: manual choice → server country → time zone → browser language → English.
 * Server country is an ISO code from `?country=MG` in the prototype, or from
 * `window.__KONTUR_COUNTRY__` once Timeweb Cloud fills it from a local GeoIP
 * database. The browser never calls a foreign GeoIP service.
 */
export function detectLanguage(input: DetectInput): DetectResult {
  const languages = input.browserLanguages ?? []
  if (input.manualLocale && isLocale(input.manualLocale)) {
    return { locale: input.manualLocale, source: 'manual', country: null }
  }
  const serverCountry = normalizeCountry(input.serverCountry)
  if (serverCountry) {
    return { locale: languageForCountry(serverCountry, languages), source: 'server', country: serverCountry }
  }
  const zoneCountry = countryFromTimeZone(input.timeZone)
  if (zoneCountry) {
    return { locale: languageForCountry(zoneCountry, languages), source: 'timezone', country: zoneCountry }
  }
  const browserLocale = localeFromBrowser(languages)
  if (browserLocale) return { locale: browserLocale, source: 'browser', country: null }
  return { locale: 'en', source: 'fallback', country: null }
}

export function readManualLocale(): Locale | null {
  try {
    const value = localStorage.getItem(MANUAL_LOCALE_KEY)
    return isLocale(value) ? value : null
  } catch {
    return null
  }
}

export function saveManualLocale(locale: Locale): void {
  localStorage.setItem(MANUAL_LOCALE_KEY, locale)
}

export function clearManualLocale(): void {
  localStorage.removeItem(MANUAL_LOCALE_KEY)
}

export function readServerCountry(search = typeof window === 'undefined' ? '' : window.location.search): string | null {
  const query = new URLSearchParams(search).get('country')
  const fromQuery = normalizeCountry(query)
  if (fromQuery) return fromQuery
  if (typeof window === 'undefined') return null
  // Timeweb Cloud: the app server resolves the visitor country from a local
  // GeoIP database and injects the ISO code here. No request leaves Russia.
  const injected = (window as Window & { __KONTUR_COUNTRY__?: string }).__KONTUR_COUNTRY__
  return normalizeCountry(injected)
}

export function detectFromBrowser(): DetectResult {
  const languages = typeof navigator === 'undefined' ? [] : [...(navigator.languages ?? []), navigator.language].filter(Boolean)
  const timeZone = typeof Intl === 'undefined' ? null : Intl.DateTimeFormat().resolvedOptions().timeZone
  return detectLanguage({
    manualLocale: readManualLocale(),
    serverCountry: readServerCountry(),
    timeZone,
    browserLanguages: languages,
  })
}

function normalizeCountry(value: string | null | undefined): string | null {
  if (!value) return null
  const code = value.trim().toUpperCase()
  return /^[A-Z]{2}$/.test(code) ? code : null
}

function prefersFrench(languages: string[]): boolean {
  const first = languages[0]?.toLowerCase() ?? ''
  return first === 'fr' || first.startsWith('fr-')
}

function localeFromBrowser(languages: string[]): Locale | null {
  for (const item of languages) {
    const base = item.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return null
}
