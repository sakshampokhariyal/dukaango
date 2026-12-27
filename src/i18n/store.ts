import { en, type TranslationKey } from './en'
import { hi } from './hi'
import { kn } from './kn'
import { isSupabaseConfigured } from '../lib/supabase'
import { LIVE_TEXTS } from './portal/live'

/**
 * Central i18n store for Dukaango (English, Kannada, Hindi).
 *
 * A tiny external store instead of a context-only solution, so that plain
 * library code (Open-Now labels, Trust Score checks, WhatsApp messages,
 * validation errors) can translate too. Components subscribe through
 * `useI18n()`, which re-renders them when the language changes without
 * remounting anything — vendor data, carts and unsaved forms are untouched.
 */
export type Lang = 'en' | 'kn' | 'hi'

export interface LanguageInfo {
  code: Lang
  /** Name in its own script, as shown in the selector. */
  nativeName: string
  /** English name, for screen readers and documentation. */
  englishName: string
  /** BCP-47 tag used for Intl formatting and speech recognition. */
  locale: 'en-IN' | 'kn-IN' | 'hi-IN'
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', locale: 'en-IN' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', locale: 'kn-IN' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', locale: 'hi-IN' },
]

export const LANG_STORAGE_KEY = 'nearrvce:lang'

const DICTIONARIES: Record<Lang, Record<TranslationKey, string>> = isSupabaseConfigured
  ? { en: { ...en, ...LIVE_TEXTS.en }, kn: { ...kn, ...LIVE_TEXTS.kn }, hi: { ...hi, ...LIVE_TEXTS.hi } }
  : { en, kn, hi }

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'kn' || value === 'hi'
}

function readStoredLang(): Lang {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY)
    if (isLang(stored)) return stored
  } catch {
    /* storage unavailable: default to English */
  }
  return 'en'
}

let current: Lang = typeof window === 'undefined' ? 'en' : readStoredLang()
const listeners = new Set<() => void>()

function applyDocumentLang(lang: Lang) {
  if (typeof document !== 'undefined') document.documentElement.lang = getLanguage(lang).locale
}
applyDocumentLang(current)

export function getLang(): Lang {
  return current
}

export function getLanguage(lang: Lang = current): LanguageInfo {
  return LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0]
}

/** Locale for Intl formatting and the speech-recognition `lang` setting. */
export function getLocale(lang: Lang = current): LanguageInfo['locale'] {
  return getLanguage(lang).locale
}

export function setLang(lang: Lang): void {
  if (lang === current) return
  current = lang
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang)
  } catch {
    /* the choice still applies for this visit */
  }
  applyDocumentLang(lang)
  listeners.forEach((l) => l())
}

// One shared listener keeps tabs in sync when the language changes in another tab.
// (A listener per subscriber would let the first one update `current` and the rest
// skip re-rendering, leaving a half-translated page.)
function onStorage(e: StorageEvent) {
  if (e.key === LANG_STORAGE_KEY && isLang(e.newValue) && e.newValue !== current) {
    current = e.newValue
    applyDocumentLang(current)
    listeners.forEach((l) => l())
  }
}

export function subscribe(listener: () => void): () => void {
  if (listeners.size === 0 && typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

export type TranslateVars = Record<string, string | number>

/**
 * Translates a key into the current language, filling {placeholders}.
 * With a numeric `count`, a `<key>_one` variant is used for exactly 1.
 * Falls back to English, then to the key itself, so the UI never shows blanks.
 */
export function t(key: TranslationKey, vars?: TranslateVars, lang: Lang = current): string {
  const dict = DICTIONARIES[lang]
  let template: string = dict[key] ?? en[key] ?? key
  if (vars && vars.count === 1) {
    const oneKey = `${key}_one` as TranslationKey
    if (oneKey in dict) template = dict[oneKey]
  }
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  )
}

/** Every language's version of a key — used so search matches labels typed in any language. */
export function allTranslations(key: TranslationKey): string[] {
  return LANGUAGES.map((l) => DICTIONARIES[l.code][key])
}

/** True when the key exists (used for optional per-value translations such as units). */
export function hasKey(key: string): key is TranslationKey {
  return key in en
}
