import { ArrowLeft, Eye, Hourglass } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { useSession } from '../../auth/session'
import { VendorProfile } from '../../components/vendors/VendorProfile'
import { useVendors } from '../../hooks/useVendors'
import { useI18n } from '../../i18n/useI18n'

/** "Student view" of the vendor's own listing. Preview mode shows nothing about other shops. */
export function VendorPreviewPage() {
  const { t } = useI18n()
  const session = useSession('vendor')
  const { getVendor } = useVendors()
  const vendor = session?.vendorId ? getVendor(session.vendorId) : undefined
  if (!vendor) return <Navigate to="/vendor/dashboard" replace />
  const live = (vendor.listingStatus ?? 'approved') === 'approved'

  return (
    <div className="container-page pt-6 sm:pt-8">
      <Link
        to="/vendor/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 rounded-full py-1 pr-2 text-[15px] font-semibold text-ink-700 hover:text-accent-700"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t('edit.back')}
      </Link>
      <p className="mb-6 flex items-start gap-2.5 rounded-2xl border border-accent-300 bg-accent-50 px-4 py-3 text-[15px] text-ink-900">
        {live ? <Eye className="mt-0.5 size-5 shrink-0 text-accent-600" aria-hidden /> : <Hourglass className="mt-0.5 size-5 shrink-0 text-accent-600" aria-hidden />}
        {live ? t('vprev.live') : t('vprev.notLive')}
      </p>
      <VendorProfile key={vendor.id} vendor={vendor} preview />
    </div>
  )
}
