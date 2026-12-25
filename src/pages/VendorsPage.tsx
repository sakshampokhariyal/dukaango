import { ArrowUpDown, ChevronDown, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Badge } from '../components/ui/Badge'
import { buttonClasses } from '../components/ui/buttonStyles'
import { EmptyState } from '../components/ui/EmptyState'
import { FilterPanel } from '../components/vendors/FilterPanel'
import { VendorCard } from '../components/vendors/VendorCard'
import { getCategory } from '../data/categories'
import { usePublicVendors } from '../hooks/usePublicVendors'
import { useI18n } from '../i18n/useI18n'
import {
  DEFAULT_FILTERS,
  SORT_KEYS,
  countActiveFilters,
  filterVendors,
  filtersFromParams,
  filtersToParams,
} from '../lib/filters'
import type { CategoryId, SortOption, VendorFilters } from '../types/vendor'

export function VendorsPage() {
  const vendors = usePublicVendors()
  const { t, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  // The URL is the single source of truth, so results are shareable and survive refresh.
  const filters = useMemo(() => filtersFromParams(params), [params])
  // `lang` is a dependency because search also matches category names in the current language.
  const results = useMemo(() => filterVendors(vendors, filters), [vendors, filters, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const activeCount = countActiveFilters(filters)

  // Category counts respect every filter except the category itself.
  const categoryCounts = useMemo(() => {
    const pool = filterVendors(vendors, { ...filters, category: 'all' })
    const counts: Partial<Record<CategoryId | 'all', number>> = { all: pool.length }
    for (const v of pool) counts[v.category] = (counts[v.category] ?? 0) + 1
    return counts
  }, [vendors, filters])

  function update(patch: Partial<VendorFilters>) {
    setParams(filtersToParams({ ...filters, ...patch }), { replace: true, preventScrollReset: true })
  }

  function resetAll() {
    setParams(filtersToParams(DEFAULT_FILTERS), { replace: true, preventScrollReset: true })
  }

  const chips: { key: string; label: string; clear: Partial<VendorFilters> }[] = []
  if (filters.category !== 'all')
    chips.push({ key: 'category', label: getCategory(filters.category).label, clear: { category: 'all' } })
  if (filters.maxPrice !== undefined)
    chips.push({ key: 'price', label: t('filters.upTo', { price: filters.maxPrice }), clear: { maxPrice: undefined } })
  if (filters.minRating !== undefined)
    chips.push({ key: 'rating', label: t('filters.ratingChip', { rating: filters.minRating }), clear: { minRating: undefined } })
  if (filters.availableOnly) chips.push({ key: 'open', label: t('status.open'), clear: { availableOnly: false } })
  if (filters.trustedOnly) chips.push({ key: 'trusted', label: t('filters.trusted'), clear: { trustedOnly: false } })
  if (filters.studentFriendlyOnly)
    chips.push({ key: 'student', label: t('badge.studentFriendly'), clear: { studentFriendlyOnly: false } })

  const heading = filters.category !== 'all' ? getCategory(filters.category).label : t('dir.allVendors')

  return (
    <div className="container-page pt-8 sm:pt-12">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase">{t('dir.eyebrow')}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{heading}</h1>
        <p className="mt-3 text-lg text-ink-500">{t('dir.intro')}</p>
      </header>

      {/* Search + sort bar */}
      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="relative flex-1"
        >
          <label htmlFor="directory-search" className="sr-only">
            {t('dir.searchLabel')}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            id="directory-search"
            type="search"
            value={filters.query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder={t('dir.searchPlaceholder')}
            className="field-input h-12 rounded-full pr-12 pl-12 text-base [&::-webkit-search-cancel-button]:hidden"
            autoComplete="off"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => update({ query: '' })}
              className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-500 hover:bg-sand-100 hover:text-ink-900"
              aria-label={t('dir.clearSearch')}
            >
              <X className="size-4" />
            </button>
          )}
        </form>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls="filter-panel"
            className={buttonClasses('secondary', 'md', 'h-12 flex-1 lg:hidden')}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {t('filters.title')}
            {activeCount > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-brand-600 text-xs text-white">
                {activeCount}
              </span>
            )}
          </button>
          <div className="relative flex-1 md:w-60 md:flex-none">
            <label htmlFor="sort" className="sr-only">
              {t('dir.sortLabel')}
            </label>
            <ArrowUpDown className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
            <select
              id="sort"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as SortOption })}
              className="field-input h-12 cursor-pointer appearance-none rounded-full pr-10 pl-11"
            >
              {(Object.keys(SORT_KEYS) as SortOption[]).map((key) => (
                <option key={key} value={key}>
                  {t(SORT_KEYS[key])}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <aside
          id="filter-panel"
          aria-label={t('filters.title')}
          className={`${filtersOpen ? 'block' : 'hidden'} card self-start p-5 lg:sticky lg:top-24 lg:block`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-sans text-base font-bold">{t('filters.title')}</h2>
            {activeCount > 0 && (
              <button type="button" onClick={resetAll} className="text-sm font-semibold text-brand-700 hover:underline">
                {t('filters.resetAll')}
              </button>
            )}
          </div>
          <FilterPanel filters={filters} counts={categoryCounts} onChange={update} />
          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            className={buttonClasses('primary', 'md', 'mt-5 w-full lg:hidden')}
          >
            {t('dir.showResults', { count: results.length })}
          </button>
        </aside>

        <section aria-labelledby="results-heading" className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <h2 id="results-heading" className="mr-2 font-sans text-[15px] font-semibold text-ink-700" aria-live="polite">
              {t('dir.found', { count: results.length })}
              {filters.query.trim() && (
                <span className="font-normal text-ink-500"> {t('dir.forQuery', { query: filters.query.trim() })}</span>
              )}
            </h2>
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => update(chip.clear)}
                className="group rounded-full"
                aria-label={t('dir.removeFilter', { label: chip.label })}
              >
                <Badge tone="brand" className="group-hover:bg-brand-100">
                  {chip.label}
                  <X className="size-3.5" aria-hidden />
                </Badge>
              </button>
            ))}
          </div>

          {results.length > 0 ? (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((v) => (
                <li key={v.id}>
                  <VendorCard vendor={v} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={SearchX}
              title={t('dir.emptyTitle')}
              description={
                vendors.length === 0
                  ? t('dir.emptyNoListings')
                  : t('dir.emptyBody')
              }
              action={
                <>
                  {filters.query && (
                    <button type="button" className={buttonClasses('secondary')} onClick={() => update({ query: '' })}>
                      {t('dir.clearSearch')}
                    </button>
                  )}
                  <button type="button" className={buttonClasses('primary')} onClick={resetAll}>
                    {t('dir.resetFilters')}
                  </button>
                </>
              }
            />
          )}
        </section>
      </div>
    </div>
  )
}
