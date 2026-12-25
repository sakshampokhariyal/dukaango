import { Minus, Plus, ReceiptText, TrendingDown } from 'lucide-react'
import { getCategory } from '../../data/categories'
import { getLocale, t } from '../../i18n/store'
import { useI18n } from '../../i18n/useI18n'
import { isStartingPrice } from '../../lib/orders'
import { FromPrice } from '../ui/FromPrice'
import { formatPrice, formatUnit, getStartingPrice } from '../../lib/vendorUtils'
import type { Vendor } from '../../types/vendor'

interface PriceBoardProps {
  vendor: Vendor
  /** Other listings in the same category, for the price comparison line. */
  peers: Vendor[]
  quantities: Record<string, number>
  onQuantityChange: (serviceId: string, quantity: number) => void
}

const MAX_QTY = 999

function formatUpdated(vendor: Vendor): string {
  if (vendor.isDemo && !vendor.pricesUpdatedAt) return t('pb.samplePrices')
  const when = vendor.pricesUpdatedAt ?? vendor.createdAt
  if (!when) return t('pb.listedByVendor')
  const date = new Date(when).toLocaleDateString(getLocale(), { day: 'numeric', month: 'short', year: 'numeric' })
  return t('pb.updatedOn', { date })
}

/** Price comparison against similar listings, using starting prices. */
function comparison(vendor: Vendor, peers: Vendor[]): string | null {
  const mine = getStartingPrice(vendor)
  const others = peers.map(getStartingPrice).filter((p): p is number => p !== undefined)
  if (mine === undefined || others.length === 0) return null
  const all = [...others, mine]
  const min = Math.min(...all)
  const max = Math.max(...all)
  const vars = {
    category: getCategory(vendor.category).label,
    count: all.length,
    min: formatPrice(min),
    max: formatPrice(max),
  }
  if (mine === min && min !== max) return t('pb.compareLowest', vars)
  return t('pb.compareRange', vars)
}

/**
 * Solution 1A — PriceBoard. Every service with its indicative price, so students
 * know the cost before visiting. Items can be added to a Quick Order.
 */
export function PriceBoard({ vendor, peers, quantities, onQuantityChange }: PriceBoardProps) {
  const { t } = useI18n()
  const compare = comparison(vendor, peers)
  const cheapest = getStartingPrice(vendor)

  return (
    <section aria-labelledby="priceboard-title" className="card overflow-hidden">
      <header className="flex flex-col gap-3 border-b border-sand-200 bg-brand-700 px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15">
            <ReceiptText className="size-5" aria-hidden />
          </span>
          <div>
            <h2 id="priceboard-title" className="text-xl font-bold">
              {t('pb.title')}
            </h2>
            <p className="text-sm text-brand-100">{formatUpdated(vendor)}</p>
          </div>
        </div>
        <p className="text-sm text-brand-100 sm:max-w-56 sm:text-right">{t('pb.tapAdd')}</p>
      </header>

      {compare && (
        <p className="flex items-start gap-2 border-b border-sand-200 bg-brand-50 px-5 py-2.5 text-sm text-brand-800 sm:px-6">
          <TrendingDown className="mt-0.5 size-4 shrink-0" aria-hidden />
          {compare}
        </p>
      )}

      {vendor.services.length === 0 ? (
        <p className="px-6 py-8 text-center text-ink-500">{t('pb.noPrices')}</p>
      ) : (
        <ul className="divide-y divide-sand-200">
          {vendor.services.map((s) => {
            const qty = quantities[s.id] ?? 0
            const starting = isStartingPrice(s)
            return (
              <li
                key={s.id}
                className={`flex items-center gap-4 px-5 py-3.5 transition-colors sm:px-6 ${qty > 0 ? 'bg-accent-50/70' : ''}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink-900">{s.name}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-ink-500">
                    {s.unit && <span>{starting ? t('pb.startingPrice') : formatUnit(s.unit)}</span>}
                    {s.price === cheapest && s.price > 0 && vendor.services.length > 1 && (
                      <span className="font-semibold text-brand-600">{t('pb.lowestHere')}</span>
                    )}
                  </p>
                </div>
                <p className="shrink-0 text-right font-display text-xl font-bold text-ink-900 tabular-nums">
                  {starting && s.price > 0 ? (
                    <FromPrice price={formatPrice(s.price)} labelClassName="font-sans text-xs font-medium text-ink-400" />
                  ) : (
                    formatPrice(s.price)
                  )}
                </p>
                <div className="w-[6.5rem] shrink-0 sm:w-[7.5rem]">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onQuantityChange(s.id, 1)}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-brand-200 bg-white text-sm font-semibold text-brand-700 transition-colors hover:border-brand-400 hover:bg-brand-50"
                      aria-label={t('pb.addAria', { name: s.name })}
                    >
                      <Plus className="size-4" aria-hidden />
                      {t('pb.add')}
                    </button>
                  ) : (
                    <div className="flex h-10 items-center justify-between rounded-full bg-brand-700 p-1 text-white">
                      <button
                        type="button"
                        onClick={() => onQuantityChange(s.id, qty - 1)}
                        className="grid size-8 place-items-center rounded-full hover:bg-white/15"
                        aria-label={t('pb.decreaseAria', { name: s.name })}
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuantityChange(s.id, Math.min(MAX_QTY, qty + 1))}
                        className="grid size-8 place-items-center rounded-full hover:bg-white/15"
                        aria-label={t('pb.increaseAria', { name: s.name })}
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="border-t border-sand-200 px-5 py-3 text-xs text-ink-500 sm:px-6">{t('pb.disclaimer')}</p>
    </section>
  )
}
