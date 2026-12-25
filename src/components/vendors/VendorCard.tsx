import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { getCategory } from '../../data/categories'
import { useI18n } from '../../i18n/useI18n'
import { getMapsUrl } from '../../lib/maps'
import { formatPrice, formatUnit, getStartingPrice, getStartingPriceUnit } from '../../lib/vendorUtils'
import type { Vendor } from '../../types/vendor'
import { OpenStatusBadge, Rating, StudentFriendlyBadge, TrustBadge } from './VendorBadges'
import { VendorCover } from './VendorCover'

interface VendorCardProps {
  vendor: Vendor
  /** Overrides the link target, e.g. to disable linking in a live preview. */
  linkTo?: string | null
}

export function VendorCard({ vendor, linkTo }: VendorCardProps) {
  const { t } = useI18n()
  const category = getCategory(vendor.category)
  const start = getStartingPrice(vendor)
  const unit = getStartingPriceUnit(vendor)
  const mapsUrl = getMapsUrl(vendor)
  const href = linkTo === undefined ? `/student/vendors/${vendor.id}` : linkTo

  return (
    <article className="group card relative flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-within:shadow-lift">
      <div className="relative">
        <VendorCover vendor={vendor} className="aspect-[16/9]" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <StudentFriendlyBadge vendor={vendor} />
        </div>
        {vendor.isDemo && (
          <span className="absolute top-3 right-3 rounded-full bg-ink-900/70 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase backdrop-blur">
            {t('common.demo')}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`truncate text-xs font-semibold tracking-wide uppercase ${category.tone.icon}`}>
            {category.label}
          </span>
          <Rating vendor={vendor} showCount={false} />
        </div>

        <h3 className="mt-2 text-lg leading-snug font-bold text-ink-900">
          {href ? (
            <Link to={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {vendor.name}
            </Link>
          ) : (
            vendor.name || t('card.namePlaceholder')
          )}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-ink-500">
          {vendor.shortDescription || t('card.summaryPlaceholder')}
        </p>

        <div className="mt-3 flex items-start gap-1.5 text-sm text-ink-500">
          <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden />
          <div className="min-w-0">
            <p className="line-clamp-1">{vendor.location || t('card.locationPlaceholder')}</p>
            {mapsUrl && (
              // Raised above the card-wide link so it can be clicked on its own.
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 inline-block py-1 font-semibold text-brand-700 underline-offset-2 hover:underline"
              >
                {t('contact.openInMaps')}
                <span className="sr-only">
                  : {vendor.name} ({t('common.newTab')})
                </span>
              </a>
            )}
          </div>
        </div>

        {/* Mini PriceBoard: the first two prices, so cards can be compared at a glance. */}
        {vendor.services.length > 0 && (
          <ul className="mt-3 space-y-1 rounded-xl bg-sand-50 px-3 py-2 text-sm ring-1 ring-sand-200 ring-inset">
            {vendor.services.slice(0, 2).map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-ink-700">{s.name || t('card.item')}</span>
                <span className="shrink-0 font-semibold text-ink-900 tabular-nums">
                  {formatPrice(s.price)}
                  {s.unit && s.price > 0 && (
                    <span className="ml-1 text-xs font-normal text-ink-400">{formatUnit(s.unit)}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          <TrustBadge vendor={vendor} compact />
        </div>

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 border-t border-sand-200 pt-4">
            <div>
              <p className="text-xs text-ink-400">{t('card.startingFrom')}</p>
              <p className="font-display text-xl font-bold text-ink-900">
                {start !== undefined ? formatPrice(start) : '—'}
                {start !== undefined && start > 0 && unit && (
                  <span className="ml-1 font-sans text-sm font-medium text-ink-500">{formatUnit(unit)}</span>
                )}
              </p>
            </div>
            <span className="flex items-center gap-2">
              <OpenStatusBadge vendor={vendor} />
              {href && (
                <ArrowUpRight
                  aria-hidden
                  className="size-5 text-ink-400 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-700"
                />
              )}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
