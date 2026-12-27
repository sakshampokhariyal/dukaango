import { ArrowRight, BadgeCheck, CircleCheck, Clock, FilePen, Hourglass, Inbox, Plus, Store, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ADMIN_BUTTON } from '../../components/portal/portalTheme'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { DemoNotice } from '../../components/ui/DemoNotice'
import { buttonClasses } from '../../components/ui/buttonStyles'
import { getCategory } from '../../data/categories'
import { useNow } from '../../hooks/useNow'
import { useVendors } from '../../hooks/useVendors'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useI18n } from '../../i18n/useI18n'
import { isOpenNow } from '../../lib/hours'
import { countEnquiries } from '../../repositories/enquiryRepository'
import type { Vendor } from '../../types/vendor'
import { ActivityList, AdminHeading, ListingActions, RejectDialog } from './adminShared'
import { statusOf, useActivity } from './adminData'

/** Admin home: platform numbers (computed from the data in this browser), the review queue and recent activity. */
export function AdminOverviewPage() {
  const { t } = useI18n()
  const { vendors, deleteVendor } = useVendors()
  const activity = useActivity()
  const now = useNow()
  const [rejecting, setRejecting] = useState<Vendor | null>(null)
  const [deleting, setDeleting] = useState<Vendor | null>(null)

  const pending = vendors.filter((v) => statusOf(v) === 'pending')
  const live = vendors.filter((v) => statusOf(v) === 'approved')
  // Null while counting, or if the count could not be loaded.
  const [enquiries, setEnquiries] = useState<number | null>(null)
  useEffect(() => {
    let active = true
    countEnquiries().then(
      (n) => active && setEnquiries(n),
      (error) => console.error('Could not count Quick Orders', error),
    )
    return () => {
      active = false
    }
  }, [activity])

  const stats = [
    { label: t('admin.stat.total'), value: vendors.length, icon: Store },
    { label: t('admin.stat.live'), value: live.length, icon: CircleCheck },
    { label: t('admin.stat.pending'), value: pending.length, icon: Hourglass },
    { label: t('admin.stat.rejected'), value: vendors.filter((v) => statusOf(v) === 'rejected').length, icon: XCircle },
    { label: t('ashop.stat.drafts'), value: vendors.filter((v) => statusOf(v) === 'draft').length, icon: FilePen },
    { label: t('admin.stat.openNow'), value: live.filter((v) => isOpenNow(v, now)).length, icon: Clock },
    { label: t('admin.stat.verified'), value: vendors.filter((v) => v.verification).length, icon: BadgeCheck },
    { label: t('admin.stat.enquiries'), value: enquiries ?? '–', icon: Inbox },
  ]

  return (
    <div className="container-page pt-8 sm:pt-12">
      <AdminHeading
        title={t('admin.overview.title')}
        body={t('admin.overview.body')}
        action={
          <Link to="/admin/shops/new" className={`${ADMIN_BUTTON} h-12 shrink-0 self-start px-6 text-base sm:self-auto`}>
            <Plus className="size-5" aria-hidden />
            {t('ashop.add')}
          </Link>
        }
      />
      {!isSupabaseConfigured && <DemoNotice className="mt-6">{t('admin.demo')}</DemoNotice>}

      <section aria-label={t('admin.stats')} className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-sand-200 bg-white p-4">
            <s.icon className="size-5 text-ink-500" aria-hidden />
            <p className="mt-3 font-display text-3xl font-extrabold tabular-nums">{s.value}</p>
            <p className="text-sm leading-snug text-ink-500">{s.label}</p>
          </div>
        ))}
      </section>
      <p className="mt-2 text-sm text-ink-500">{t('admin.stats.note')}</p>

      <div className="mt-10 grid grid-cols-1 gap-8 xl:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="queue-title">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 id="queue-title" className="text-2xl font-bold">
              {t('admin.queue.title')} <span className="text-ink-400 tabular-nums">({pending.length})</span>
            </h2>
            <Link to="/admin/listings?status=pending" className="inline-flex items-center gap-1 text-[15px] font-semibold text-ink-900 hover:underline">
              {t('admin.queue.all')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="card px-5 py-8 text-center text-ink-500">{t('admin.queue.empty')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {pending.map((v) => {
                const category = getCategory(v.category)
                return (
                  <li key={v.id} className="card p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-sans text-lg font-bold break-words">{v.name}</h3>
                        <p className="text-sm text-ink-500">
                          {category.label} · {v.location} · {t('qo.items', { count: v.services.length })}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-[15px] text-ink-700">{v.shortDescription}</p>
                    <div className="mt-3">
                      <ListingActions vendor={v} onReject={setRejecting} onDelete={setDeleting} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-act-title">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 id="recent-act-title" className="text-2xl font-bold">
              {t('admin.act.recent')}
            </h2>
            <Link to="/admin/activity" className="inline-flex items-center gap-1 text-[15px] font-semibold text-ink-900 hover:underline">
              {t('admin.act.all')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ActivityList events={activity.slice(0, 6)} />
          <Link to="/admin/listings" className={buttonClasses('secondary', 'md', 'mt-6')}>
            {t('admin.manageListings')}
          </Link>
        </section>
      </div>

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
    </div>
  )
}
