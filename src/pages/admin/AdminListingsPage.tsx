import { CircleCheck, Plus, RotateCcw, Search, Store, TriangleAlert, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { buttonClasses } from '../../components/ui/buttonStyles'
import { OpenStatusBadge, TrustBadge } from '../../components/vendors/VendorBadges'
import { getCategory } from '../../data/categories'
import { useVendors } from '../../hooks/useVendors'
import { useI18n } from '../../i18n/useI18n'
import { isSupabaseConfigured } from '../../lib/supabase'
import { matchesQuery } from '../../lib/filters'
import type { ListingStatus, Vendor } from '../../types/vendor'
import { ADMIN_BUTTON } from '../../components/portal/portalTheme'
import type { DashboardFlash, FlashMessage } from '../vendor/VendorHomePage'
import { AdminHeading, ListingActions, ListingSourceBadge, ListingStatusBadge, RejectDialog } from './adminShared'
import { statusOf } from './adminData'

type Tab = 'all' | ListingStatus

/** Every listing on the platform, with review, verification and removal controls. */
export function AdminListingsPage() {
  const { t } = useI18n()
  const { vendors, status: storageStatus, deleteVendor, resetDemoData } = useVendors()
  const [params, setParams] = useSearchParams()
  const tabParam = params.get('status')
  const tab: Tab = tabParam === 'pending' || tabParam === 'approved' || tabParam === 'rejected' || tabParam === 'draft' ? tabParam : 'all'
  const [query, setQuery] = useState('')
  const [rejecting, setRejecting] = useState<Vendor | null>(null)
  const [deleting, setDeleting] = useState<Vendor | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [restored, setRestored] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState<FlashMessage | null>(() => (location.state as DashboardFlash | null)?.flash ?? null)

  // Read the "shop saved" message once, then drop it from history so a refresh doesn't repeat it.
  useEffect(() => {
    if ((location.state as DashboardFlash | null)?.flash) navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location, navigate])

  const count = (s: Tab) => (s === 'all' ? vendors.length : vendors.filter((v) => statusOf(v) === s).length)
  const shown = vendors.filter((v) => (tab === 'all' || statusOf(v) === tab) && matchesQuery(v, query))

  const tabs: [Tab, string][] = [
    ['all', t('dash.tab.all')],
    ['pending', t('admin.status.pending')],
    ['approved', t('admin.status.approved')],
    ['rejected', t('admin.status.rejected')],
    ['draft', t('admin.status.draft')],
  ]

  return (
    <div className="container-page pt-8 sm:pt-12">
      <AdminHeading
        title={t('admin.listings.title')}
        body={t('admin.listings.body')}
        action={
          <div className="flex flex-wrap items-center gap-2 self-start">
            {!isSupabaseConfigured && (
              <button type="button" onClick={() => setConfirmReset(true)} className={buttonClasses('ghost', 'sm')}>
                <RotateCcw className="size-4" aria-hidden />
                {t('dash.reset')}
              </button>
            )}
            <Link to="/admin/shops/new" className={`${ADMIN_BUTTON} h-11 px-5 text-[15px]`}>
              <Plus className="size-4" aria-hidden />
              {t('ashop.add')}
            </Link>
          </div>
        }
      />

      {storageStatus.kind === 'corrupt' && (
        <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('dash.corrupt')}
        </div>
      )}
      {flash && (
        <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-[15px] font-medium text-brand-800">
          <span className="flex items-center gap-2">
            <CircleCheck className="size-5 text-brand-600" aria-hidden />
            {t(flash.key, flash.vars)}
          </span>
          <button type="button" onClick={() => setFlash(null)} className="grid size-8 place-items-center rounded-full hover:bg-brand-100" aria-label={t('dash.dismiss')}>
            <X className="size-4" />
          </button>
        </div>
      )}
      {restored && (
        <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-[15px] font-medium text-brand-800">
          <span className="flex items-center gap-2">
            <CircleCheck className="size-5 text-brand-600" aria-hidden />
            {t('dash.msg.restored')}
          </span>
          <button type="button" onClick={() => setRestored(false)} className="grid size-8 place-items-center rounded-full hover:bg-brand-100" aria-label={t('dash.dismiss')}>
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label={t('dash.filterListings')} className="inline-flex flex-wrap self-start rounded-full bg-sand-200/70 p-1">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setParams(key === 'all' ? {} : { status: key }, { replace: true })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                tab === key ? 'bg-[#1f2421] text-[#f6f0e2]' : 'text-ink-700 hover:text-ink-900'
              }`}
            >
              {label} <span className="tabular-nums opacity-70">{count(key)}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full lg:w-80">
          <span className="sr-only">{t('admin.listings.search')}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.listings.search')}
            className="h-10 w-full rounded-full border border-sand-300 bg-white pr-4 pl-10 text-[15px] focus-visible:outline-2 focus-visible:outline-ink-700"
          />
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={Store} title={t('dash.empty.none')} description={t('admin.listings.empty')} />
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {shown.map((v) => {
            const category = getCategory(v.category)
            return (
              <li key={v.id} className="card flex flex-col gap-3 p-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${category.tone.soft} ${category.tone.icon} ${category.tone.ring}`}>
                    <category.icon className="size-6" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-sans text-base font-bold break-words text-ink-900">{v.name}</h2>
                      <ListingStatusBadge vendor={v} />
                      <ListingSourceBadge vendor={v} />
                    </div>
                    <p className="mt-0.5 text-sm text-ink-500">
                      {category.label} · {t('qo.items', { count: v.services.length })}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <OpenStatusBadge vendor={v} />
                      <TrustBadge vendor={v} />
                    </div>
                    {statusOf(v) === 'rejected' && v.statusNote && <p className="mt-1.5 text-sm text-red-800">“{v.statusNote}”</p>}
                  </div>
                </div>
                <ListingActions vendor={v} onReject={setRejecting} onDelete={setDeleting} />
              </li>
            )
          })}
        </ul>
      )}

      <RejectDialog vendor={rejecting} onClose={() => setRejecting(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title={t('dash.delete.title', { name: deleting?.name ?? '' })}
        description={t('admin.delete.body')}
        confirmLabel={t('dash.delete.confirm')}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteVendor(deleting.id)
          setDeleting(null)
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title={t('dash.resetConfirm.title')}
        description={t('admin.resetBody')}
        confirmLabel={t('dash.reset')}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData()
          setConfirmReset(false)
          setRestored(true)
        }}
      />
    </div>
  )
}
