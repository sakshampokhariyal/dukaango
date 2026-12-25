import { ChevronDown, Languages } from 'lucide-react'
import { useI18n } from '../../i18n/useI18n'
import { LANGUAGES, isLang } from '../../i18n/store'

interface LanguageSwitcherProps {
  /** "compact" is the header pill; "full" shows larger buttons (mobile menu, Speak-to-List). */
  variant?: 'compact' | 'full'
  className?: string
  /** Optional heading for the group (visually hidden in the compact variant). */
  label?: string
  /** Compact variant on a dark header (admin portal). */
  dark?: boolean
}

/**
 * English / ಕನ್ನಡ / हिन्दी selector. Changing it re-renders the interface in
 * place; vendor data, open forms and Quick Order baskets are not reset.
 */
export function LanguageSwitcher({ variant = 'compact', className = '', label, dark = false }: LanguageSwitcherProps) {
  const { t, lang, setLang } = useI18n()
  const groupLabel = label ?? t('lang.label')

  return (
    <div
      role="radiogroup"
      aria-label={groupLabel}
      className={`flex items-center ${
        variant === 'compact'
          ? `gap-0.5 rounded-full border p-0.5 ${dark ? 'border-white/20 bg-white/5' : 'border-sand-300 bg-white'}`
          : 'flex-wrap gap-2'
      } ${className}`}
    >
      {variant === 'compact' && <Languages className={`mx-1.5 size-4 shrink-0 ${dark ? 'text-[#d9d4c7]' : 'text-ink-400'}`} aria-hidden />}
      {LANGUAGES.map((l) => {
        const active = l.code === lang
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={active}
            lang={l.locale}
            title={l.englishName}
            onClick={() => setLang(l.code)}
            className={
              variant === 'compact'
                ? `rounded-full px-2.5 py-1 text-[13px] leading-5 font-semibold transition-colors ${
                    active
                      ? dark
                        ? 'bg-[#f6f0e2] text-ink-900'
                        : 'bg-brand-700 text-white'
                      : dark
                        ? 'text-[#d9d4c7] hover:bg-white/10'
                        : 'text-ink-700 hover:bg-sand-100'
                  }`
                : `rounded-full px-4 py-2 text-[15px] font-semibold ring-1 transition-colors ring-inset ${
                    active ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-ink-700 ring-sand-300 hover:bg-sand-50'
                  }`
            }
          >
            {l.nativeName}
          </button>
        )
      })}
    </div>
  )
}

/** Phone-sized language picker: a native select, still showing names in their own scripts. */
export function LanguageSelect({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  const { t, lang, setLang } = useI18n()
  return (
    <label className={`relative ${className}`}>
      <span className="sr-only">{t('lang.label')}</span>
      <select
        value={lang}
        onChange={(e) => isLang(e.target.value) && setLang(e.target.value)}
        className={`h-10 cursor-pointer appearance-none rounded-full border pr-7 pl-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand-500 ${
          dark ? 'border-white/20 bg-white/10 text-[#f6f0e2] [&>option]:text-ink-900' : 'border-sand-300 bg-white text-ink-900'
        }`}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.locale}>
            {l.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className={`pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 ${dark ? 'text-[#d9d4c7]' : 'text-ink-500'}`}
        aria-hidden
      />
    </label>
  )
}
