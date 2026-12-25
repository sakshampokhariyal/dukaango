import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { CATEGORIES } from '../../data/categories'
import { useHiddenCategories } from '../../hooks/usePublicVendors'
import { useI18n } from '../../i18n/useI18n'
import type { CategoryId } from '../../types/vendor'

interface CategoryGridProps {
  counts: Partial<Record<CategoryId, number>>
}

export function CategoryGrid({ counts }: CategoryGridProps) {
  const { t } = useI18n()
  const hidden = useHiddenCategories()
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
      {CATEGORIES.filter((c) => !hidden.includes(c.id)).map((category) => {
        const Icon = category.icon
        const count = counts[category.id] ?? 0
        return (
          <li key={category.id}>
            <Link
              to={`/student/vendors?category=${category.id}`}
              className="group card flex h-full flex-col p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift sm:p-5"
            >
              <span
                className={`grid size-12 place-items-center rounded-2xl ring-1 ring-inset ${category.tone.soft} ${category.tone.icon} ${category.tone.ring}`}
              >
                <Icon className="size-6" aria-hidden />
              </span>
              <span className="mt-4 font-display text-[17px] leading-tight font-bold text-ink-900">
                {category.label}
              </span>
              <span className="mt-1 hidden text-sm text-ink-500 sm:block">{category.blurb}</span>
              <span className="mt-auto flex items-center justify-between pt-4 text-sm font-medium text-ink-500">
                {count === 0 ? t('cat.noListings') : t('cat.listings', { count })}
                <ArrowRight
                  className="size-4 text-brand-600 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
