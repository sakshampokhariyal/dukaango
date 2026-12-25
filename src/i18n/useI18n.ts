import { useCallback, useSyncExternalStore } from 'react'
import type { TranslationKey } from './en'
import { getLang, getLocale, setLang, subscribe, t as translate, type Lang, type TranslateVars } from './store'

/**
 * Subscribes a component to the current language. Returns a `t` bound to it,
 * plus the language code, its locale (en-IN / kn-IN / hi-IN) and a setter.
 */
export function useI18n() {
  const lang = useSyncExternalStore(subscribe, getLang, () => 'en' as Lang)
  const t = useCallback((key: TranslationKey, vars?: TranslateVars) => translate(key, vars, lang), [lang])
  return { t, lang, locale: getLocale(lang), setLang }
}
