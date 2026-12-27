import { ArrowLeft, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { VendorProfile } from '../../components/vendors/VendorProfile'
import { useVendors } from '../../hooks/useVendors'
import { useI18n } from '../../i18n/useI18n'
import type { Vendor } from '../../types/vendor'
import { ListingActions, ListingStatusBadge, RejectDialog } from './adminShared'
import { statusOf } from './adminData'

/** One listing as students would see it, with the review controls on top. */
export function AdminListingPage() {
  const { id = '' } = useParams()
  const { t } = useI18n()
  const { getVendor, deleteVendor } = useVendors()
  const navigate = useNavigate()
  const vendor = getVendor(id)
  const [rejecting, setRejecting] = useState<Vendor | null>(null)
  const [deleting, setDeleting] = useState(false)

  if (!vendor) {
    return (
      <div className="container-page pt-16">
        <EmptyState icon={SearchX} title={t('details.notFound')} description={t('admin.listing.gone')} />
      </div>
    )
  }

  return (
    <div className="container-page pt-6 sm:pt-8">
      <Link to="/admin/listings" className="mb-4 inline-flex items-center gap-1.5 rounded-full py-1 pr-2 text-[15px] font-semibold text-ink-700 hover:text-ink-900">
        <ArrowLeft className="size-4" aria-hidden />
        {t('admin.listing.back')}
      </Link>
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#1f2421]/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{t('admin.listing.review')}</span>
          <ListingStatusBadge vendor={vendor} />
          {statusOf(vendor) === 'rejected' && vendor.statusNote && <span className="text-sm text-red-800">“{vendor.statusNote}”</span>}
        </div>
        <ListingActions vendor={vendor} onReject={setRejecting} onDelete={() => setDeleting(true)} showView={false} />
      </div>
      <VendorProfile key={vendor.id} vendor={vendor} preview />

      <RejectDialog vendor={rejecting} onClose={() => setRejecting(null)} />
      <ConfirmDialog
        open={deleting}
        title={t('dash.delete.title', { name: vendor.name })}
        description={t('admin.delete.body')}
        confirmLabel={t('dash.delete.confirm')}
        onCancel={() => setDeleting(false)}
        onConfirm={async () => {
          setDeleting(false)
          if (await deleteVendor(vendor.id)) navigate('/admin/listings', { replace: true })
        }}
      />
    </div>
  )
}
