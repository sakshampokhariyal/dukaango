import { ArrowDownWideNarrow, ArrowUpNarrowWide, Info, Scale, Search, Trophy } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PortalChip } from '../../components/portal/PortalHeader'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { OpenStatusBadge, TrustBadge } from '../../components/vendors/VendorBadges'
import { getCategory } from '../../data/categories'
import { usePublicVendors } from '../../hooks/usePublicVendors'
import type { TranslationKey } from '../../i18n/en'
import { useI18n } from '../../i18n/useI18n'
import {
  COMPARE_SERVICES,
  cheapestOffers,
  hasMixedUnits,
  offersForQuery,
  offersForService,
  sortOffers,
  type Offer,
  type PriceSort,
} from '../../lib/compare'
import { isStartingPrice } from '../../lib/orders'
import { formatPrice, formatUnit } from '../../lib/vendorUtils'

/**
 * Student price comparison: the same service across vendors, sortable by
 * price, with the cheapest highlighted. Reads the shared vendor data, so a
 * price a vendor saves shows up here immediately.
 */
export function ComparePage() {
  const { t } = useI18n()
  const vendors = usePublicVendors()
  const [params, setParams] = useSearchParams()
  const serviceKey = params.get('service') ?? ''
  const query = params.get('q') ?? ''
  const sort: PriceSort = params.get('sort') === 'price-desc' ? 'price-desc' : 'price-asc'
  const [draft, setDraft] = useState(query)

  const groups = useMemo(
    () =>
      COMPARE_SERVICES.map((g) => {
        const offers = offersForService(g, vendors)
        return { ...g, offers, vendorCount: new Set(offers.map((o) => o.vendor.id)).size }
      }).filter((g) => g.offers.length > 0),
    [vendors],
  )

  // Default to the first service that more than one vendor offers.
  const active = query ? undefined : (groups.find((g) => g.key === serviceKey) ?? groups.find((g) => g.vendorCount > 1) ?? groups[0])
  const offers: Offer[] = useMemo(
    () => (query ? offersForQuery(query, vendors) : (active?.offers ?? [])),
    [query, vendors, active],
  )
  const sorted = sortOffers(offers, sort)
  const cheapest = cheapestOffers(offers)
  const mixed = hasMixedUnits(offers)
  const vendorCount = new Set(offers.map((o) => o.vendor.id)).size
  const title = query ? t('cmp.resultsFor', { q: query }) : active ? t(`cmp.svc.${active.key}` as TranslationKey) : ''

  function update(next: Record<string, string | null>) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setParams(p, { replace: true })
  }

  function onSearch(e: FormEvent) {
    e.preventDefault()
    update({ q: draft.trim() || null, service: null })
  }

  return (
    <div className="container-page pt-8 sm:pt-12">
      <PortalChip role="student" />
      <h1 className="mt-3 flex items-center gap-3 text-3xl font-extrabold sm:text-4xl">
        <Scale className="size-8 text-brand-600" aria-hidden />
        {t('cmp.title')}
      </h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-500">{t('cmp.intro')}</p>

      <form onSubmit={onSearch} role="search" className="mt-6 flex max-w-xl gap-2">
        <label htmlFor="cmp-search" className="sr-only">
          {t('cmp.searchLabel')}
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            id="cmp-search"
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('cmp.searchPlaceholder')}
            className="h-11 w-full rounded-full border border-sand-300 bg-white pr-4 pl-10 text-[15px] focus-visible:outline-2 focus-visible:outline-brand-500"
          />
        </div>
        <button type="submit" className="h-11 rounded-full bg-brand-700 px-5 text-[15px] font-semibold text-white hover:bg-brand-800">
          {t('cmp.search')}
        </button>
      </form>

      <div className="mt-6">
        <h2 className="font-sans text-sm font-semibold tracking-wide text-ink-500 uppercase">{t('cmp.pick')}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {groups.map((g) => {
            const selected = !query && active?.key === g.key
            return (
              <li key={g.key}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setDraft('')
                    update({ service: g.key, q: null })
                  }}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-colors ring-inset ${
                    selected ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-ink-700 ring-sand-300 hover:bg-brand-50'
                  }`}
                >
                  {t(`cmp.svc.${g.key}` as TranslationKey)}
                  <span className={`ml-1.5 tabular-nums ${selected ? 'text-brand-100' : 'text-ink-400'}`}>{g.vendorCount}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <section aria-labelledby="cmp-results" className="mt-8">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="cmp-results" className="text-2xl font-bold">
              {title}
            </h2>
            {offers.length > 0 && <p className="text-ink-500">{t('cmp.count', { offers: offers.length, count: vendorCount })}</p>}
          </div>
          {offers.length > 1 && (
            <div role="group" aria-label={t('cmp.sortLabel')} className="inline-flex self-start rounded-full bg-sand-100 p-1">
              {(
                [
                  ['price-asc', t('cmp.sortLow'), ArrowUpNarrowWide],
                  ['price-desc', t('cmp.sortHigh'), ArrowDownWideNarrow],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={sort === key}
                  onClick={() => update({ sort: key === 'price-asc' ? null : key })}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                    sort === key ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {mixed && (
          <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('cmp.mixedUnits')}
          </p>
        )}

        {offers.length === 0 ? (
          <EmptyState icon={Scale} title={t('cmp.none')} description={t('cmp.noneBody')} />
        ) : (
          <ol className="flex flex-col gap-2.5">
            {sorted.map((o) => {
              const best = cheapest.has(o)
              const category = getCategory(o.vendor.category)
              return (
                <li
                  key={`${o.vendor.id}-${o.service.id}`}
                  className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 ${best ? 'border-brand-300 ring-1 ring-brand-300' : ''}`}
                >
                  <div className="flex shrink-0 items-baseline gap-1.5 sm:w-36 sm:flex-col sm:items-start sm:gap-0">
                    <span className="font-display text-3xl font-extrabold text-ink-900 tabular-nums">{formatPrice(o.service.price)}</span>
                    <span className="text-sm text-ink-500">
                      {formatUnit(o.service.unit)}
                      {isStartingPrice(o.service) && ` · ${t('cmp.starting')}`}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/student/vendors/${o.vendor.id}`} className="font-bold text-ink-900 hover:text-brand-700 hover:underline">
                        {o.vendor.name}
                      </Link>
                      {best && (
                        <Badge tone="brand" icon={<Trophy className="size-3.5" aria-hidden />}>
                          {t('cmp.cheapest')}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-ink-500">
                      {t('cmp.listedAs', { name: o.service.name })} · {category.label}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <OpenStatusBadge vendor={o.vendor}/>
                      <TrustBadge vendor={o.vendor} />
                    </div>
                  </div>
                  <Link
                    to={`/student/vendors/${o.vendor.id}#quick-order`}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-sand-300 bg-white px-4 text-sm font-semibold text-ink-900 hover:border-brand-300 hover:bg-brand-50"
                  >
                    {t('cmp.viewOrder')}
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-4 text-sm text-ink-500">{t('cmp.note')}</p>
      </section>
    </div>
  )
}
