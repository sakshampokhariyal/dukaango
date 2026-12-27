import {
  CircleCheck,
  Clock,
  Eye,
  Hourglass,
  Inbox,
  Mic,
  Pencil,
  Plus,
  ReceiptText,
  Save,
  Store,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useSession } from '../../auth/session'
import { PortalChip } from '../../components/portal/PortalHeader'
import { Badge } from '../../components/ui/Badge'
import { buttonClasses } from '../../components/ui/buttonStyles'
import { DemoNotice } from '../../components/ui/DemoNotice'
import { EmptyState } from '../../components/ui/EmptyState'
import { OpenStatusBadge, TrustBadge } from '../../components/vendors/VendorBadges'
import { getCategory } from '../../data/categories'
import { useNow } from '../../hooks/useNow'
import { useOwnVendor } from '../../hooks/useOwnVendor'
import { useVendors } from '../../hooks/useVendors'
import type { TranslationKey } from '../../i18n/en'
import { t as translate, type TranslateVars } from '../../i18n/store'
import { useI18n } from '../../i18n/useI18n'
import { dayLong, weeklySchedule } from '../../lib/hours'
import { isSupabaseConfigured } from '../../lib/supabase'
import { parsePrice } from '../../lib/vendorForm'
import { createId, formatPrice } from '../../lib/vendorUtils'
import { clearLocalEnquiries, getEnquiriesForVendor } from '../../repositories/enquiryRepository'
import type { OrderEnquiry, Vendor } from '../../types/vendor'

/** A translatable status message, so it follows language changes after it is shown. */
export interface FlashMessage {
  key: TranslationKey
  vars?: TranslateVars
}

export interface DashboardFlash {
  flash?: FlashMessage
}

function timeAgo(iso: string, now: Date): string {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return translate('time.justNow')
  if (mins < 60) return translate('time.minAgo', { n: mins })
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return translate('time.hoursAgo', { n: hrs })
  return translate('time.daysAgo', { n: Math.round(hrs / 24) })
}

/** Where the listing stands with the admin team. */
function ListingStatusBanner({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const status = vendor.listingStatus ?? 'approved'
  if (status === 'approved') {
    return (
      <p className="flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-[15px] text-brand-800">
        <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
        {t('vdash.status.live')}
      </p>
    )
  }
  if (status === 'draft') {
    return (
      <p className="flex items-start gap-2.5 rounded-2xl border border-sand-300 bg-sand-100 px-4 py-3 text-[15px] text-ink-900">
        <Hourglass className="mt-0.5 size-5 shrink-0 text-ink-500" aria-hidden />
        {t('ashop.vendorDraft')}
      </p>
    )
  }
  if (status === 'pending') {
    return (
      <p className="flex items-start gap-2.5 rounded-2xl border border-accent-300 bg-accent-50 px-4 py-3 text-[15px] text-ink-900">
        <Hourglass className="mt-0.5 size-5 shrink-0 text-accent-600" aria-hidden />
        {t('vdash.status.pending')}
      </p>
    )
  }
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-900">
      <p className="flex items-start gap-2.5 font-semibold">
        <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
        {t('vdash.status.rejected')}
      </p>
      {vendor.statusNote && <p className="mt-1 pl-7.5">“{vendor.statusNote}”</p>}
      <Link to="/vendor/profile" className={buttonClasses('secondary', 'sm', 'mt-3 ml-7.5')}>
        <Pencil className="size-4" aria-hidden />
        {t('vdash.status.fix')}
      </Link>
    </div>
  )
}

interface Row {
  id: string
  name: string
  price: string
  unit: string
}

const toRows = (vendor: Vendor): Row[] =>
  vendor.services.map((s) => ({ id: s.id, name: s.name, price: String(s.price), unit: s.unit ?? '' }))

/**
 * The vendor's own services and prices, editable in place. Saving writes to
 * the shared vendor data, so students see the new prices straight away.
 * Shows only this vendor's prices: no other shop's data is ever loaded here.
 */
function ServicesEditor({ vendor, onSaved }: { vendor: Vendor; onSaved: (count: number) => void }) {
  const { t } = useI18n()
  const { saveVendor } = useVendors()
  const [rows, setRows] = useState<Row[]>(() => toRows(vendor))
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const errors = useMemo(() => {
    const result: Record<string, { name?: string; price?: string }> = {}
    for (const r of rows) {
      const e: { name?: string; price?: string } = {}
      if (!r.name.trim()) e.name = t('vdash.svc.nameRequired')
      if (parsePrice(r.price) === null) e.price = t('val.itemPriceFormat')
      if (e.name || e.price) result[r.id] = e
    }
    return result
  }, [rows, t])
  const dirty = JSON.stringify(rows) !== JSON.stringify(toRows(vendor))
  const shown = submitted ? errors : {}

  function update(id: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (saving || Object.keys(errors).length > 0) return
    const services = rows.map((r) => ({
      id: r.id,
      name: r.name.trim(),
      price: parsePrice(r.price) ?? 0,
      ...(r.unit.trim() ? { unit: r.unit.trim() } : {}),
    }))
    setSaving(true)
    const saved = await saveVendor({ ...vendor, services, priceFrom: undefined, pricesUpdatedAt: new Date().toISOString() })
    setSaving(false)
    if (!saved) return
    setSubmitted(false)
    onSaved(services.length)
  }

  const input =
    'h-10 w-full rounded-lg border bg-white px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-accent-500 aria-invalid:border-red-400'

  return (
    <form onSubmit={onSubmit} noValidate className="card overflow-hidden" aria-labelledby="svc-title">
      <header className="flex flex-col gap-2 border-b border-sand-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 id="svc-title" className="flex items-center gap-2 text-xl font-bold">
            <ReceiptText className="size-5 text-accent-600" aria-hidden />
            {t('vdash.svc.title')}
          </h2>
          <p className="text-sm text-ink-500">{t('vdash.svc.body')}</p>
        </div>
        <Link to="/vendor/profile?voice=1" className={buttonClasses('ghost', 'sm', 'self-start')}>
          <Mic className="size-4" aria-hidden />
          {t('vdash.svc.speak')}
        </Link>
      </header>

      {rows.length === 0 && <p className="px-6 py-6 text-center text-ink-500">{t('pb.noPrices')}</p>}
      <ul className="divide-y divide-sand-200">
        {rows.map((r, i) => (
          <li key={r.id} className="grid grid-cols-[1fr_auto] gap-2 px-5 py-3 sm:grid-cols-[1fr_8rem_9rem_auto] sm:items-start sm:px-6">
            <div className="col-span-2 sm:col-span-1">
              <label className="sr-only" htmlFor={`svc-name-${r.id}`}>
                {t('vdash.svc.name', { n: i + 1 })}
              </label>
              <input
                id={`svc-name-${r.id}`}
                value={r.name}
                maxLength={80}
                onChange={(e) => update(r.id, { name: e.target.value })}
                aria-invalid={Boolean(shown[r.id]?.name)}
                placeholder={t('vdash.svc.namePh')}
                className={`${input} border-sand-300`}
              />
              {shown[r.id]?.name && <p className="mt-1 text-sm text-red-700">{shown[r.id]?.name}</p>}
            </div>
            <div>
              <label className="sr-only" htmlFor={`svc-price-${r.id}`}>
                {t('vdash.svc.price', { name: r.name || i + 1 })}
              </label>
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-500">
                  ₹
                </span>
                <input
                  id={`svc-price-${r.id}`}
                  value={r.price}
                  inputMode="decimal"
                  onChange={(e) => update(r.id, { price: e.target.value })}
                  aria-invalid={Boolean(shown[r.id]?.price)}
                  className={`${input} border-sand-300 pl-7 tabular-nums`}
                />
              </div>
              {shown[r.id]?.price && <p className="mt-1 text-sm text-red-700">{shown[r.id]?.price}</p>}
            </div>
            <div className="hidden sm:block">
              <label className="sr-only" htmlFor={`svc-unit-${r.id}`}>
                {t('vdash.svc.unit', { name: r.name || i + 1 })}
              </label>
              <input
                id={`svc-unit-${r.id}`}
                value={r.unit}
                maxLength={30}
                onChange={(e) => update(r.id, { unit: e.target.value })}
                placeholder={t('vdash.svc.unitPh')}
                className={`${input} border-sand-300`}
              />
            </div>
            <button
              type="button"
              onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
              className="grid size-10 place-items-center rounded-full text-ink-500 hover:bg-red-50 hover:text-red-700"
              aria-label={t('vdash.svc.remove', { name: r.name || i + 1 })}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <footer className="flex flex-col gap-3 border-t border-sand-200 bg-sand-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, { id: createId('svc'), name: '', price: '', unit: '' }])}
          className={buttonClasses('secondary', 'sm', 'self-start')}
        >
          <Plus className="size-4" aria-hidden />
          {t('vdash.svc.add')}
        </button>
        <div className="flex items-center gap-2">
          {dirty && (
            <button type="button" onClick={() => { setRows(toRows(vendor)); setSubmitted(false) }} className={buttonClasses('ghost', 'sm')}>
              {t('vdash.svc.discard')}
            </button>
          )}
          <button type="submit" disabled={!dirty || saving} className={buttonClasses('accent', 'md')}>
            <Save className="size-4" aria-hidden />
            {t('vdash.svc.save')}
          </button>
        </div>
      </footer>
    </form>
  )
}

function EnquiriesPanel({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const now = useNow()
  const [enquiries, setEnquiries] = useState<OrderEnquiry[]>(() => getEnquiriesForVendor(vendor.id))
  const localCount = enquiries.filter((e) => !e.isSample).length

  useEffect(() => {
    const refresh = () => setEnquiries(getEnquiriesForVendor(vendor.id))
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [vendor.id])

  return (
    <section aria-labelledby="enquiries-title">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="enquiries-title" className="flex items-center gap-2 text-2xl font-bold">
            <Inbox className="size-6 text-accent-600" aria-hidden />
            {t('vdash.enq.title')}
          </h2>
          <p className="mt-1 max-w-2xl text-[15px] text-ink-500">{t('vdash.enq.body')}</p>
        </div>
        {localCount > 0 && (
          <button
            type="button"
            className={buttonClasses('ghost', 'sm', 'shrink-0')}
            onClick={() => {
              clearLocalEnquiries(vendor.id)
              setEnquiries(getEnquiriesForVendor(vendor.id))
            }}
          >
            {t('dash.enq.clear')}
          </button>
        )}
      </div>
      {enquiries.length === 0 ? (
        <p className="card px-5 py-8 text-center text-ink-500">{t('vdash.enq.none')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {enquiries.slice(0, 8).map((e) => (
            <li key={e.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm text-ink-500">{timeAgo(e.createdAt, now)}</p>
                {e.isSample ? <Badge tone="muted">{t('common.sample')}</Badge> : <Badge tone="info">{t('dash.enq.thisBrowser')}</Badge>}
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {e.items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="text-ink-700">
                      {it.quantity} × {it.name}
                    </span>
                    <span className="tabular-nums">{formatPrice(it.price * it.quantity)}</span>
                  </li>
                ))}
              </ul>
              {e.note && <p className="mt-2 text-sm text-ink-500 italic">“{e.note}”</p>}
              <p className="mt-auto flex justify-between border-t border-sand-200 pt-2 text-sm font-semibold">
                <span>{t('msg.total')}</span>
                <span className="tabular-nums">{formatPrice(e.total)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Live mode: Quick Orders reach the vendor on WhatsApp; the recorded copies are for the student and admins. */
function OrdersNote() {
  const { t } = useI18n()
  return (
    <section aria-labelledby="orders-title" className="card p-5 sm:p-6">
      <h2 id="orders-title" className="flex items-center gap-2 text-xl font-bold">
        <Inbox className="size-5 text-accent-600" aria-hidden />
        {t('vdash.enq.title')}
      </h2>
      <p className="mt-1 text-[15px] text-ink-500">{t('live.vendorOrders')}</p>
    </section>
  )
}

function HoursCard({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const schedule = vendor.hours?.length ? weeklySchedule(vendor.hours) : []
  return (
    <section aria-labelledby="hours-title" className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="hours-title" className="flex items-center gap-2 text-xl font-bold">
          <Clock className="size-5 text-accent-600" aria-hidden />
          {t('vdash.hours.title')}
        </h2>
        <Link to="/vendor/profile#hours" className={buttonClasses('ghost', 'sm')}>
          <Pencil className="size-4" aria-hidden />
          {t('common.edit')}
        </Link>
      </div>
      {schedule.length === 0 ? (
        <p className="mt-3 text-ink-500">{t('vdash.hours.none')}</p>
      ) : (
        <dl className="mt-3 divide-y divide-sand-200 text-[15px]">
          {schedule.map(({ day, windows }) => (
            <div key={day} className="flex justify-between gap-3 py-1.5">
              <dt className="text-ink-700">{dayLong(day)}</dt>
              <dd className={`text-right ${windows.length ? 'font-medium tabular-nums' : 'text-ink-400'}`}>
                {windows.length
                  ? windows.map((w) => (
                      <span key={w} className="block whitespace-nowrap">
                        {w}
                      </span>
                    ))
                  : t('vdash.hours.closed')}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

/** Vendor portal home: one business only — its status, prices, hours and enquiries. */
export function VendorHomePage() {
  const { t } = useI18n()
  const session = useSession('vendor')
  const { saveVendor } = useVendors()
  const location = useLocation()
  const navigate = useNavigate()
  const vendor = useOwnVendor()
  const [message, setMessage] = useState<FlashMessage | null>(
    () => (location.state as DashboardFlash | null)?.flash ?? null,
  )

  // Once read into state, drop the flash from history so it doesn't reappear on refresh.
  useEffect(() => {
    if ((location.state as DashboardFlash | null)?.flash) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  if (!vendor) {
    return (
      <div className="container-page pt-10 sm:pt-14">
        <PortalChip role="vendor" />
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{t('vdash.welcomeNew')}</h1>
        <div className="mt-8">
          <EmptyState
            icon={Store}
            title={session?.vendorId ? t('vdash.missing') : t('vdash.noListing')}
            description={t('vdash.noListingBody')}
            action={
              <>
                <Link to="/vendor/onboarding?voice=1" className={buttonClasses('accent', 'lg')}>
                  <Mic className="size-5" aria-hidden />
                  {t('vdash.startVoice')}
                </Link>
                <Link to="/vendor/onboarding" className={buttonClasses('secondary', 'lg')}>
                  {t('vdash.startForm')}
                </Link>
              </>
            }
          />
        </div>
      </div>
    )
  }

  const category = getCategory(vendor.category)

  return (
    <div className="container-page pt-8 sm:pt-12">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <PortalChip role="vendor" />
          <h1 className="mt-3 text-3xl font-extrabold break-words sm:text-4xl">{vendor.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-ink-500">
            <category.icon className="size-4" aria-hidden />
            {category.label}
            <span aria-hidden>·</span>
            {vendor.location}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <OpenStatusBadge vendor={vendor} showDetail />
            <TrustBadge vendor={vendor} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/vendor/preview" className={buttonClasses('secondary', 'md')}>
            <Eye className="size-4" aria-hidden />
            {t('vnav.preview')}
          </Link>
          <Link to="/vendor/profile" className={buttonClasses('accent', 'md')}>
            <Pencil className="size-4" aria-hidden />
            {t('vdash.editProfile')}
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <ListingStatusBanner vendor={vendor} />
        {message && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-white px-4 py-3 text-[15px] font-medium text-brand-800"
          >
            <span className="flex items-center gap-2">
              <CircleCheck className="size-5 shrink-0 text-brand-600" aria-hidden />
              {t(message.key, message.vars)}
            </span>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-brand-50"
              aria-label={t('dash.dismiss')}
            >
              <X className="size-4" />
            </button>
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Keyed by the last save so the editor resets to the saved values. */}
          <ServicesEditor
            key={vendor.pricesUpdatedAt ?? vendor.updatedAt ?? 'initial'}
            vendor={vendor}
            onSaved={(count) => setMessage({ key: 'vdash.svc.saved', vars: { count } })}
          />
          {isSupabaseConfigured ? <OrdersNote /> : <EnquiriesPanel vendor={vendor} />}
        </div>
        <aside className="flex flex-col gap-6" aria-label={t('vdash.aside')}>
          <section aria-labelledby="avail-title" className="card p-5 sm:p-6">
            <h2 id="avail-title" className="text-xl font-bold">
              {t('vdash.avail.title')}
            </h2>
            <p className="mt-1 text-sm text-ink-500">{t('vdash.avail.body')}</p>
            <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-sand-50 px-4 py-3 font-semibold">
              {vendor.isAvailable ? t('dash.open') : t('dash.paused')}
              <span className="relative inline-flex">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={vendor.isAvailable}
                  onChange={async () => {
                    if (await saveVendor({ ...vendor, isAvailable: !vendor.isAvailable }))
                      setMessage({ key: vendor.isAvailable ? 'dash.msg.paused' : 'dash.msg.reopened', vars: { name: vendor.name } })
                  }}
                />
                <span className="h-6 w-11 rounded-full bg-sand-300 transition-colors peer-checked:bg-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-500" />
                <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                <span className="sr-only">{t('dash.toggleAria', { name: vendor.name })}</span>
              </span>
            </label>
          </section>
          <HoursCard vendor={vendor} />
          <Link
            to="/vendor/profile?voice=1"
            className="group flex flex-col gap-3 rounded-[var(--radius-card)] bg-accent-100 p-5 ring-1 ring-accent-200 transition-shadow ring-inset hover:shadow-lift"
          >
            <span className="grid size-11 place-items-center rounded-full bg-accent-400 text-ink-900">
              <Mic className="size-5" aria-hidden />
            </span>
            <span className="text-lg font-bold">{t('dash.speak.title')}</span>
            <span className="text-sm text-ink-700">{t('vdash.speak.body')}</span>
          </Link>
          {!isSupabaseConfigured && <DemoNotice>{t('vdash.demo')}</DemoNotice>}
        </aside>
      </div>
    </div>
  )
}
