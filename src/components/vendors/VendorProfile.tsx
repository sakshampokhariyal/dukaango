import { GraduationCap, ShoppingBag, Tag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { getCategory } from '../../data/categories'
import { usePublicVendors } from '../../hooks/usePublicVendors'
import { useI18n } from '../../i18n/useI18n'
import type { CartLine } from '../../lib/orders'
import { cartTotal } from '../../lib/orders'
import { formatPrice, getStudentFriendlyReasons } from '../../lib/vendorUtils'
import type { Vendor } from '../../types/vendor'
import { Badge } from '../ui/Badge'
import { ContactCard } from './ContactCard'
import { PriceBoard } from './PriceBoard'
import { QuickOrderPanel } from './QuickOrderPanel'
import { ReviewsSection } from './ReviewsSection'
import { TrustPanel } from './TrustPanel'
import { OpenStatusBadge, Rating, StudentFriendlyBadge, TrustBadge } from './VendorBadges'
import { VendorCover } from './VendorCover'

/**
 * The Verified Vendor Profile (Solution 1) with Quick Order (Solution 2B).
 * Shared by the student profile page and the vendor's own preview, so both
 * match. With `preview`, nothing about other vendors is shown.
 */
export function VendorProfile({ vendor, preview = false }: { vendor: Vendor; preview?: boolean }) {
  const vendors = usePublicVendors()
  const { t } = useI18n()
  const category = getCategory(vendor.category)
  const reasons = getStudentFriendlyReasons(vendor)
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  // The price comparison line is a student feature: vendor previews never show competitors.
  const peers = useMemo(
    () => (preview ? [] : vendors.filter((v) => v.category === vendor.category && v.id !== vendor.id)),
    [preview, vendors, vendor.category, vendor.id],
  )

  const lines: CartLine[] = vendor.services
    .filter((s) => (quantities[s.id] ?? 0) > 0)
    .map((s) => ({ service: s, quantity: quantities[s.id] }))
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0)

  function setQuantity(id: string, quantity: number) {
    setQuantities((q) => ({ ...q, [id]: Math.max(0, quantity) }))
  }

  return (
    <>
      <VendorCover vendor={vendor} size="hero" className="h-36 rounded-[1.75rem] sm:h-48" />

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" icon={<category.icon className="size-3.5" aria-hidden />}>
            {category.label}
          </Badge>
          <TrustBadge vendor={vendor} />
          <StudentFriendlyBadge vendor={vendor} />
          {vendor.isDemo && <Badge tone="muted">{t('profile.demoListing')}</Badge>}
        </div>
        <h1 className="mt-3 text-3xl font-extrabold break-words text-ink-900 sm:text-4xl lg:text-5xl">{vendor.name}</h1>
        <p className="mt-2 max-w-3xl text-lg text-ink-500">{vendor.shortDescription}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <OpenStatusBadge vendor={vendor} showDetail />
          <Rating vendor={vendor} />
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-6">
          <PriceBoard vendor={vendor} peers={peers} quantities={quantities} onQuantityChange={setQuantity} />

          <section aria-labelledby="about-title" className="card p-5 sm:p-6">
            <h2 id="about-title" className="text-xl font-bold">
              {t('profile.about')}
            </h2>
            <p className="mt-3 leading-relaxed whitespace-pre-line text-ink-700">{vendor.description}</p>
            {reasons.length > 0 && (
              <div className="mt-5 rounded-xl bg-accent-50 p-4 ring-1 ring-accent-200 ring-inset">
                <h3 className="flex items-center gap-2 font-sans text-sm font-bold">
                  <GraduationCap className="size-4 text-accent-600" aria-hidden />
                  {t('profile.whyStudent')}
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-6 text-sm text-ink-700">
                  {reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
            {vendor.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2" aria-label={t('profile.tags')}>
                <Tag className="size-4 text-ink-400" aria-hidden />
                {vendor.tags.map((tag) => (
                  <Badge key={tag} tone="muted">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </section>

          <TrustPanel vendor={vendor} />
          <ReviewsSection vendor={vendor} preview={preview} />
        </div>

        <aside aria-label={t('profile.asideLabel')} className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
          <QuickOrderPanel
            key={vendor.id}
            vendor={vendor}
            lines={lines}
            onQuantityChange={setQuantity}
            onClear={() => setQuantities({})}
            preview={preview}
          />
          <ContactCard vendor={vendor} />
        </aside>
      </div>

      {/* Mobile: keep the order one tap away while browsing the PriceBoard. */}
      {itemCount > 0 && !preview && <div aria-hidden className="h-20 lg:hidden" />}
      {itemCount > 0 && !preview && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-white/95 px-4 py-3 shadow-lift backdrop-blur lg:hidden">
          <a
            href="#quick-order"
            className="flex h-12 items-center justify-between gap-3 rounded-full bg-brand-700 px-5 font-semibold text-white"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="size-5" aria-hidden />
              {t('qo.items', { count: itemCount })} · {formatPrice(cartTotal(lines))}
            </span>
            <span>{t('profile.reviewOrder')} →</span>
          </a>
        </div>
      )}
    </>
  )
}
