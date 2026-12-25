import { BadgeCheck, Check, CircleCheck, EyeOff, Eye, FilePen, Hourglass, Pencil, Send, Trash2, X, XCircle } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { PortalChip } from '../../components/portal/PortalHeader'
import { PORTAL_THEMES } from '../../components/portal/portalTheme'
import { Badge } from '../../components/ui/Badge'
import { buttonClasses } from '../../components/ui/buttonStyles'
import { getCategory, isCategoryId } from '../../data/categories'
import { useNow } from '../../hooks/useNow'
import { useVendors } from '../../hooks/useVendors'
import type { TranslationKey } from '../../i18n/en'
import { t as translate } from '../../i18n/store'
import { useI18n } from '../../i18n/useI18n'
import { statusOf } from './adminData'
import type { ActivityEvent } from '../../types/activity'
import type { Vendor } from '../../types/vendor'

export function ListingStatusBadge({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const status = statusOf(vendor)
  if (status === 'approved')
    return <Badge tone="success" icon={<CircleCheck className="size-3.5" aria-hidden />}>{t('admin.status.approved')}</Badge>
  if (status === 'pending')
    return <Badge tone="accent" icon={<Hourglass className="size-3.5" aria-hidden />}>{t('admin.status.pending')}</Badge>
  if (status === 'draft')
    return <Badge tone="muted" icon={<FilePen className="size-3.5" aria-hidden />}>{t('admin.status.draft')}</Badge>
  return (
    <Badge tone="neutral" className="text-red-800 ring-red-200" icon={<XCircle className="size-3.5" aria-hidden />}>
      {t('admin.status.rejected')}
    </Badge>
  )
}

/** Who created the listing, so admin-added shops are told apart from vendor submissions. */
export function ListingSourceBadge({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const source = vendor.createdBy ?? (vendor.isDemo ? 'seed' : 'vendor')
  if (source === 'admin') return <Badge tone="neutral">{t('ashop.source.admin')}</Badge>
  if (source === 'vendor') return <Badge tone="info">{t('admin.listings.newVendor')}</Badge>
  return <Badge tone="muted">{t('common.demo')}</Badge>
}

export function AdminHeading({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <PortalChip role="admin" />
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {body && <p className="mt-2 max-w-2xl text-lg text-ink-500">{body}</p>}
      </div>
      {action}
    </div>
  )
}

function timeAgo(iso: string, now: Date): string {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return translate('time.justNow')
  if (mins < 60) return translate('time.minAgo', { n: mins })
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return translate('time.hoursAgo', { n: hrs })
  return translate('time.daysAgo', { n: Math.round(hrs / 24) })
}

export function ActivityList({ events }: { events: ActivityEvent[] }) {
  const { t } = useI18n()
  const now = useNow()
  if (events.length === 0) return <p className="card px-5 py-8 text-center text-ink-500">{t('admin.act.none')}</p>
  return (
    <ol className="card divide-y divide-sand-200">
      {events.map((e) => (
        <li key={e.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] text-ink-900">
              {t(`act.${e.type}` as TranslationKey, {
                // Category events store the category id, so the name follows the language.
                subject: e.type.startsWith('category-') && isCategoryId(e.subject) ? getCategory(e.subject).label : e.subject,
              })}
            </span>
            {e.detail && <span className="block truncate text-sm text-ink-500">{e.detail}</span>}
          </span>
          <span className="flex shrink-0 flex-wrap items-center gap-2 text-sm text-ink-500">
            <Badge tone="muted">{t(PORTAL_THEMES[e.actor].nameKey)}</Badge>
            {e.isSample && <Badge tone="muted">{t('common.sample')}</Badge>}
            <span className="tabular-nums">{timeAgo(e.at, now)}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Asks for a short reason before rejecting; the vendor sees it on their dashboard. */
export function RejectDialog({ vendor, onClose }: { vendor: Vendor | null; onClose: () => void }) {
  const { t } = useI18n()
  const { saveVendor } = useVendors()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const noteId = useId()
  const [note, setNote] = useState('')

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (vendor && !dialog.open) dialog.showModal()
    if (!vendor && dialog.open) dialog.close()
  }, [vendor])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-sand-200 bg-white p-6 text-ink-900 shadow-lift backdrop:bg-ink-900/40"
    >
      {vendor && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            saveVendor({ ...vendor, listingStatus: 'rejected', statusNote: note.trim() || t('admin.reject.defaultNote') })
            setNote('')
            onClose()
          }}
        >
          <h2 id={titleId} className="text-xl font-bold">
            {t('admin.reject.title', { name: vendor.name })}
          </h2>
          <label htmlFor={noteId} className="field-label mt-4 block">
            {t('admin.reject.label')}
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={240}
            rows={3}
            placeholder={t('admin.reject.placeholder')}
            className="mt-1.5 w-full rounded-xl border border-sand-300 px-3 py-2 text-[15px] focus-visible:outline-2 focus-visible:outline-ink-700"
          />
          <p className="mt-1 text-sm text-ink-500">{t('admin.reject.hint')}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onClose} className={buttonClasses('ghost')}>
              {t('common.cancel')}
            </button>
            <button type="submit" className={buttonClasses('danger')}>
              <X className="size-4" aria-hidden />
              {t('admin.reject')}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}

/** Approve / reject / verify / view / delete for one listing. */
export function ListingActions({
  vendor,
  onReject,
  onDelete,
  showView = true,
}: {
  vendor: Vendor
  onReject: (v: Vendor) => void
  onDelete: (v: Vendor) => void
  showView?: boolean
}) {
  const { t } = useI18n()
  const { saveVendor } = useVendors()
  const status = statusOf(vendor)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status !== 'approved' && (
        <button
          type="button"
          onClick={() => saveVendor({ ...vendor, listingStatus: 'approved', statusNote: undefined })}
          className={buttonClasses('primary', 'sm')}
        >
          {status === 'draft' ? <Send className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}
          {status === 'draft' ? t('ashop.publish') : t('admin.approve')}
          <span className="sr-only"> {vendor.name}</span>
        </button>
      )}
      {status === 'approved' && (
        <button
          type="button"
          onClick={() => saveVendor({ ...vendor, listingStatus: 'draft' })}
          className={buttonClasses('secondary', 'sm')}
        >
          <EyeOff className="size-4" aria-hidden />
          {t('ashop.unpublish')}
          <span className="sr-only"> {vendor.name}</span>
        </button>
      )}
      {/* Rejecting is for vendor submissions awaiting review. */}
      {status === 'pending' && (
        <button type="button" onClick={() => onReject(vendor)} className={buttonClasses('secondary', 'sm', 'text-red-800')}>
          <X className="size-4" aria-hidden />
          {t('admin.reject')}
          <span className="sr-only"> {vendor.name}</span>
        </button>
      )}
      <button
        type="button"
        aria-pressed={Boolean(vendor.verification)}
        title={t('dash.simulateTitle')}
        onClick={() =>
          saveVendor({ ...vendor, verification: vendor.verification ? undefined : { date: new Date().toISOString(), simulated: true } })
        }
        className={buttonClasses('ghost', 'sm', vendor.verification ? 'text-brand-700' : '')}
      >
        <BadgeCheck className="size-4" aria-hidden />
        {vendor.verification ? t('dash.unverify') : t('dash.simulate')}
        <span className="sr-only"> — {vendor.name}</span>
      </button>
      <Link to={`/admin/listings/${vendor.id}/edit`} className={buttonClasses('ghost', 'sm')}>
        <Pencil className="size-4" aria-hidden />
        {t('common.edit')}
        <span className="sr-only"> {vendor.name}</span>
      </Link>
      {showView && (
        <Link to={`/admin/listings/${vendor.id}`} className={buttonClasses('ghost', 'sm')}>
          <Eye className="size-4" aria-hidden />
          {t('common.preview')}
          <span className="sr-only"> {vendor.name}</span>
        </Link>
      )}
      <button
        type="button"
        onClick={() => onDelete(vendor)}
        className={buttonClasses('ghost', 'sm', 'text-red-700 hover:bg-red-50 hover:text-red-800')}
      >
        <Trash2 className="size-4" aria-hidden />
        {t('common.delete')}
        <span className="sr-only"> {vendor.name}</span>
      </button>
    </div>
  )
}
