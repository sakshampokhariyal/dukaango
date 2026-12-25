import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import type { TranslationKey } from '../../i18n/en'
import { useI18n } from '../../i18n/useI18n'

/** Popular searches: shown in the reader's language, searched with words that match the listings. */
const POPULAR: { key: TranslationKey; q: string }[] = [
  { key: 'search.popular.tiffin', q: 'tiffin' },
  { key: 'search.popular.xerox', q: 'xerox' },
  { key: 'search.popular.ironing', q: 'ironing' },
  { key: 'search.popular.shoe', q: 'shoe repair' },
  { key: 'search.popular.laptop', q: 'laptop' },
]

export function HeroSearch() {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function go(q: string) {
    const trimmed = q.trim()
    navigate(trimmed ? `/student/vendors?q=${encodeURIComponent(trimmed)}` : '/student/vendors')
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    go(query)
  }

  return (
    <div>
      <form role="search" onSubmit={onSubmit} className="flex w-full max-w-xl items-center gap-2 rounded-full border border-sand-300 bg-white p-1.5 pl-5 shadow-card focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100">
        <Search className="size-5 shrink-0 text-ink-400" aria-hidden />
        <label htmlFor="hero-search" className="sr-only">
          {t('search.label')}
        </label>
        <input
          id="hero-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('search.heroPlaceholder')}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-ink-900 placeholder:text-ink-400 focus:outline-none"
          autoComplete="off"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-700 px-5 font-semibold text-white transition-colors hover:bg-brand-800"
        >
          <span className="hidden sm:inline">{t('search.button')}</span>
          <Search className="size-4 sm:hidden" aria-hidden />
          <span className="sr-only sm:hidden">{t('search.button')}</span>
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-500">{t('search.popular')}</span>
        {POPULAR.map((p) => (
          <button
            key={p.q}
            type="button"
            onClick={() => go(p.q)}
            className="rounded-full border border-sand-300 bg-white/70 px-3 py-1 font-medium text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
          >
            {t(p.key)}
          </button>
        ))}
      </div>
    </div>
  )
}
