import { ArrowLeft, ArrowRight, SearchX } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { buttonClasses } from '../components/ui/buttonStyles'
import { EmptyState } from '../components/ui/EmptyState'
import { VendorCard } from '../components/vendors/VendorCard'
import { VendorProfile } from '../components/vendors/VendorProfile'
import { usePublicVendors } from '../hooks/usePublicVendors'
import { useI18n } from '../i18n/useI18n'
import { sortVendors } from '../lib/filters'
import { isStudentFriendly } from '../lib/vendorUtils'

export function VendorDetailsPage() {
  const { id = '' } = useParams()
  const vendors = usePublicVendors()
  const { t } = useI18n()
  const vendor = vendors.find((v) => v.id === id)

  const related = useMemo(() => {
    if (!vendor) return []
    const others = vendors.filter((v) => v.id !== vendor.id)
    const sameCategory = sortVendors(others.filter((v) => v.category === vendor.category), 'recommended')
    const fillers = sortVendors(
      others.filter((v) => v.category !== vendor.category && isStudentFriendly(v)),
      'recommended',
    )
    return [...sameCategory, ...fillers].slice(0, 3)
  }, [vendors, vendor])

  useEffect(() => {
    document.title = vendor ? `${vendor.name} — Dukaango` : t('details.notFoundTitle')
    return () => {
      document.title = t('app.title')
    }
  }, [vendor, t])

  if (!vendor) {
    return (
      <div className="container-page pt-16">
        <EmptyState
          icon={SearchX}
          title={t('details.notFound')}
          description={t('details.notFoundBody')}
          action={
            <>
              <Link to="/student/vendors" className={buttonClasses('primary')}>
                {t('details.browseAll')}
              </Link>
              <Link to="/" className={buttonClasses('secondary')}>
                {t('details.goHome')}
              </Link>
            </>
          }
        />
      </div>
    )
  }

  return (
    <div className="container-page pt-6 sm:pt-8">
      <Link
        to="/student/vendors"
        className="mb-5 inline-flex items-center gap-1.5 rounded-full py-1 pr-2 text-[15px] font-semibold text-ink-700 hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t('details.back')}
      </Link>

      {/* Keyed so each vendor starts with an empty Quick Order (service ids repeat across vendors). */}
      <VendorProfile key={vendor.id} vendor={vendor} />

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-20">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 id="related-title" className="text-2xl font-bold sm:text-3xl">
              {t('details.related')}
            </h2>
            <Link
              to={`/student/vendors?category=${vendor.category}`}
              className="hidden items-center gap-1 text-[15px] font-semibold text-brand-700 hover:underline sm:inline-flex"
            >
              {t('details.moreInCategory')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((v) => (
              <li key={v.id}>
                <VendorCard vendor={v} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
