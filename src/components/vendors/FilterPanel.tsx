import { Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { CATEGORIES } from '../../data/categories'
import { useHiddenCategories } from '../../hooks/usePublicVendors'
import { useI18n } from '../../i18n/useI18n'
import { PRICE_OPTIONS, RATING_OPTIONS } from '../../lib/filters'
import type { CategoryId, VendorFilters } from '../../types/vendor'

interface FilterPanelProps {
  filters: VendorFilters
  counts: Partial<Record<CategoryId | 'all', number>>
  onChange: (patch: Partial<VendorFilters>) => void
}

function FilterGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-sand-200 py-5 first:pt-0 last:border-b-0 last:pb-0">
      <legend className="mb-3 text-sm font-semibold tracking-wide text-ink-900 uppercase">{legend}</legend>
      {children}
    </fieldset>
  )
}

const optionClass = (active: boolean) =>
  `flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-[15px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500 ${
    active ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-700 hover:bg-sand-100'
  }`

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 py-1.5">
      <span>
        <span className="block text-[15px] font-medium text-ink-900">{label}</span>
        <span className="block text-sm text-ink-500">{description}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-6 w-11 rounded-full bg-sand-300 transition-colors peer-checked:bg-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-500" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

export function FilterPanel({ filters, counts, onChange }: FilterPanelProps) {
  const { t } = useI18n()
  const hidden = useHiddenCategories()
  const options: { id: CategoryId | 'all'; label: string }[] = [
    { id: 'all', label: t('filters.allCategories') },
    ...CATEGORIES.filter((c) => !hidden.includes(c.id)).map((c) => ({ id: c.id, label: c.label })),
  ]
  return (
    <div>
      <FilterGroup legend={t('filters.category')}>
        <div className="flex flex-col gap-0.5">
          {options.map((c) => {
            const active = filters.category === c.id
            return (
              <label key={c.id} className={optionClass(active)}>
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="category"
                    value={c.id}
                    checked={active}
                    onChange={() => onChange({ category: c.id })}
                    className="sr-only"
                  />
                  {c.label}
                </span>
                <span className="text-sm text-ink-400 tabular-nums">{counts[c.id] ?? 0}</span>
              </label>
            )
          })}
        </div>
      </FilterGroup>

      <FilterGroup legend={t('filters.startingPrice')}>
        <div className="flex flex-wrap gap-2">
          {[undefined, ...PRICE_OPTIONS].map((price) => {
            const active = filters.maxPrice === price
            return (
              <label
                key={price ?? 'any'}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500 ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-sand-300 bg-white text-ink-700 hover:border-brand-300'
                }`}
              >
                <input
                  type="radio"
                  name="maxPrice"
                  className="sr-only"
                  checked={active}
                  onChange={() => onChange({ maxPrice: price })}
                />
                {price === undefined ? t('filters.any') : t('filters.upTo', { price })}
              </label>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-ink-400">{t('filters.priceHint')}</p>
      </FilterGroup>

      <FilterGroup legend={t('filters.sampleRating')}>
        <div className="flex flex-col gap-0.5">
          {[undefined, ...RATING_OPTIONS].map((rating) => {
            const active = filters.minRating === rating
            return (
              <label key={rating ?? 'any'} className={optionClass(active)}>
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="minRating"
                    className="sr-only"
                    checked={active}
                    onChange={() => onChange({ minRating: rating })}
                  />
                  {rating === undefined ? (
                    t('filters.anyRating')
                  ) : (
                    <>
                      <Star className="size-4 fill-accent-400 text-accent-400" aria-hidden />
                      {rating}+
                    </>
                  )}
                </span>
              </label>
            )
          })}
        </div>
      </FilterGroup>

      <FilterGroup legend={t('filters.showOnly')}>
        <Toggle
          label={t('status.open')}
          description={t('filters.openHint')}
          checked={filters.availableOnly}
          onChange={(availableOnly) => onChange({ availableOnly })}
        />
        <Toggle
          label={t('badge.studentFriendly')}
          description={t('filters.studentHint')}
          checked={filters.studentFriendlyOnly}
          onChange={(studentFriendlyOnly) => onChange({ studentFriendlyOnly })}
        />
        <Toggle
          label={t('filters.trusted')}
          description={t('filters.trustedHint')}
          checked={filters.trustedOnly}
          onChange={(trustedOnly) => onChange({ trustedOnly })}
        />
      </FilterGroup>
    </div>
  )
}
