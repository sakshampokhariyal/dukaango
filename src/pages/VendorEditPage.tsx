import { ArrowLeft, CircleCheck, Eye, ImagePlus, Mic, Save, SearchX, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, Link, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router'
import { Badge } from '../components/ui/Badge'
import { PortalChip } from '../components/portal/PortalHeader'
import { buttonClasses } from '../components/ui/buttonStyles'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DemoNotice } from '../components/ui/DemoNotice'
import { EmptyState } from '../components/ui/EmptyState'
import { describedBy } from '../components/ui/describedBy'
import { FormField } from '../components/ui/FormField'
import { HoursEditor } from '../components/vendors/HoursEditor'
import { ServiceRowsEditor } from '../components/vendors/ServiceRowsEditor'
import { SpeakToList } from '../components/vendors/SpeakToList'
import { TrustPanel } from '../components/vendors/TrustPanel'
import { VendorCard } from '../components/vendors/VendorCard'
import { VendorProfile } from '../components/vendors/VendorProfile'
import { CATEGORIES, getCategory } from '../data/categories'
import { useOwnVendor } from '../hooks/useOwnVendor'
import { useVendors } from '../hooks/useVendors'
import {
  LIMITS,
  emptyFormValues,
  emptyServiceRow,
  slotToRow,
  formValuesToVendor,
  validateVendorForm,
  vendorToFormValues,
  type VendorFormValues,
} from '../lib/vendorForm'
import type { ParsedListing } from '../lib/speechParser'
import { compressImage } from '../lib/reviews'
import type { Vendor } from '../types/vendor'
import type { DashboardFlash } from './vendor/VendorHomePage'
import { attachVendor, useSession } from '../auth/session'
import type { TranslationKey } from '../i18n/en'
import { useI18n } from '../i18n/useI18n'
import { isSupabaseConfigured } from '../lib/supabase'

/**
 * Vendor portal: the signed-in vendor's own listing (profile, services, hours,
 * availability), or a new listing during onboarding. A vendor can only open
 * their own listing here; there is no listing id in the URL.
 */
export function VendorEditPage({ mode }: { mode: 'edit' | 'new' }) {
  const own = useOwnVendor()
  const { t } = useI18n()
  const existing = mode === 'edit' ? own : undefined
  // A live vendor account runs one shop. Checked on arrival only, so saving a new one doesn't redirect here.
  const [hadShop] = useState(isSupabaseConfigured && mode === 'new' && own !== undefined)
  if (hadShop) return <Navigate to="/vendor/profile" replace />

  if (mode === 'edit' && !existing) {
    return (
      <div className="container-page pt-16">
        <EmptyState
          icon={SearchX}
          title={t('edit.notFound')}
          description={t('edit.notFoundBody')}
          action={
            <Link to="/vendor/onboarding" className={buttonClasses('accent')}>
              {t('vdash.startForm')}
            </Link>
          }
        />
      </div>
    )
  }

  // Keying by id gives each listing a fresh form state.
  return <VendorEditor key={existing?.id ?? 'new'} existing={existing} portal="vendor" />
}

/**
 * Admin portal: add a new shop directly (published or as a draft), or edit any
 * existing shop. Uses the same editor as vendors, so both portals stay in step.
 */
export function AdminShopEditPage({ mode }: { mode: 'edit' | 'new' }) {
  const { id } = useParams()
  const { getVendor } = useVendors()
  const { t } = useI18n()
  const existing = mode === 'edit' && id ? getVendor(id) : undefined

  if (mode === 'edit' && !existing) {
    return (
      <div className="container-page pt-16">
        <EmptyState
          icon={SearchX}
          title={t('details.notFound')}
          description={t('admin.listing.gone')}
          action={
            <Link to="/admin/listings" className={buttonClasses('secondary')}>
              {t('admin.listing.back')}
            </Link>
          }
        />
      </div>
    )
  }
  return <VendorEditor key={existing?.id ?? 'new'} existing={existing} portal="admin" />
}

/** Adds a photo from the device, compressed so it fits in browser storage. */
function PhotoPicker({ value, onChange }: { value: string; onChange: (dataUrl: string) => void }) {
  const { t } = useI18n()
  const inputId = useId()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {value && (
          <img src={value} alt={t('ashop.photoPreview')} className="h-16 w-24 rounded-lg object-cover ring-1 ring-sand-300" />
        )}
        <label htmlFor={inputId} className={buttonClasses('secondary', 'sm', 'cursor-pointer')}>
          <ImagePlus className="size-4" aria-hidden />
          {busy ? t('ashop.photoWorking') : value ? t('ashop.photoReplace') : t('ashop.photoUpload')}
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setError(null)
            setBusy(true)
            try {
              onChange(await compressImage(file, 1200, 0.75))
            } catch (err) {
              setError(err instanceof Error ? err.message : String(err))
            } finally {
              setBusy(false)
            }
          }}
        />
        {value && (
          <button type="button" onClick={() => onChange('')} className={buttonClasses('ghost', 'sm', 'text-red-700')}>
            <X className="size-4" aria-hidden />
            {t('ashop.photoRemove')}
          </button>
        )}
      </div>
      <p className="text-sm text-ink-500">{t('ashop.photoHint')}</p>
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  )
}

function Section({ id, title, description, children }: { id?: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-24 p-5 sm:p-7">
      <h2 className="font-sans text-lg font-bold">{title}</h2>
      {description && <p className="mt-1 text-[15px] text-ink-500">{description}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  )
}

function VendorEditor({ existing, portal }: { existing?: Vendor; portal: 'vendor' | 'admin' }) {
  const { saveVendor } = useVendors()
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const session = useSession('vendor')
  const isNew = !existing
  const isAdmin = portal === 'admin'
  const backTo = isAdmin ? (existing ? `/admin/listings/${existing.id}` : '/admin/listings') : '/vendor/dashboard'
  // Admins choose at creation whether a new shop goes live now or stays a draft.
  const [publishNow, setPublishNow] = useState(true)

  const initialValues = useMemo(() => (existing ? vendorToFormValues(existing) : emptyFormValues()), [existing])
  const [values, setValues] = useState<VendorFormValues>(initialValues)
  const [submitted, setSubmitted] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const [voiceOpen, setVoiceOpen] = useState(() => searchParams.get('voice') === '1')
  // Which fields Speak-to-List filled, kept as keys so the message follows language changes.
  const [applied, setApplied] = useState<{ fields: TranslationKey[]; prices: number } | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const previewRef = useRef<HTMLDialogElement>(null)
  const savingRef = useRef(false)
  const [saving, setSaving] = useState(false)
  // Kept across attempts, so retrying after a failed save can't create a second shop.
  const newIdRef = useRef<string | null>(null)

  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValues)
  // Re-validate on language change so error messages appear in the selected language.
  const validation = useMemo(() => validateVendorForm(values), [values, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  // Errors appear after the first save attempt, then update live as the user fixes them.
  const errors = submitted ? validation.fields : {}
  const serviceErrors = submitted ? validation.services : {}
  const hoursErrors = submitted ? validation.hours : {}

  const draft = useMemo(() => formValuesToVendor(values, existing), [values, existing])

  // Guard against losing unsaved edits on in-app navigation and on tab close/refresh.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !savingRef.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    const dialog = previewRef.current
    if (!dialog) return
    if (previewOpen && !dialog.open) dialog.showModal()
    if (!previewOpen && dialog.open) dialog.close()
  }, [previewOpen])

  function set<K extends keyof VendorFormValues>(key: K, value: VendorFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  /**
   * Speak-to-List: merge what was understood into the form for review. Nothing
   * is saved yet. Computed from the current values (not inside a state updater,
   * which React may run twice), so the "filled in" summary is listed once.
   */
  function applyParsed(parsed: ParsedListing) {
    const filled: TranslationKey[] = []
    let priceCount = 0
    const next = { ...values }
    if (parsed.name) {
      next.name = parsed.name.slice(0, LIMITS.name)
      filled.push('edit.f.name')
    }
    if (parsed.category) {
      next.category = parsed.category
      filled.push('edit.f.category')
    }
    if (parsed.location) {
      next.location = parsed.location.slice(0, LIMITS.location)
      filled.push('edit.f.location')
    }
    if (parsed.hours) {
      next.hours = [slotToRow(parsed.hours)]
      filled.push('edit.f.hours')
    }
    if (parsed.services.length) {
      const kept = values.services.filter((r) => r.name.trim() || r.price.trim())
      const known = new Set(kept.map((r) => r.name.trim().toLowerCase()))
      const added = parsed.services
        .filter((s) => !known.has(s.name.toLowerCase()))
        .map((s) => ({ ...emptyServiceRow(), name: s.name, price: String(s.price), unit: s.unit ?? '' }))
      next.services = [...kept, ...added]
      priceCount = added.length
    }
    if (!values.shortDescription.trim() && parsed.services.length) {
      next.shortDescription = t('edit.autoSummary', {
        items: parsed.services
          .slice(0, 3)
          .map((s) => s.name)
          .join(', '),
      }).slice(0, LIMITS.shortDescription)
      filled.push('edit.f.summary')
    }
    setValues(next)
    setApplied({ fields: filled, prices: priceCount })
    setVoiceOpen(false)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    setSubmitted(true)
    if (!validation.isValid) {
      // Wait for error attributes to render, then move focus to the first problem.
      window.setTimeout(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    const form = formValuesToVendor(values, existing)
    if (isNew) form.id = newIdRef.current ??= form.id
    const save = async (vendor: Vendor) => {
      setSaving(true)
      const saved = await saveVendor(vendor)
      setSaving(false)
      // Lets the navigation that follows past the unsaved-changes guard.
      savingRef.current = saved
      // The error message is at the top of the page.
      if (!saved) window.scrollTo({ top: 0, behavior: 'smooth' })
      return saved
    }

    if (isAdmin) {
      // Admin-added shops have no owner yet; a vendor account can claim them later.
      const vendor: Vendor = isNew
        ? { ...form, createdBy: 'admin', listingStatus: publishNow ? 'approved' : 'draft', isDemo: false }
        : form
      if (!(await save(vendor))) return
      const state: DashboardFlash = {
        flash: {
          key: !isNew ? 'dash.msg.saved' : publishNow ? 'ashop.msg.published' : 'ashop.msg.draft',
          vars: { name: vendor.name },
        },
      }
      navigate('/admin/listings', { state })
      return
    }

    // New listings, and rejected ones being fixed, go to the admin team for review.
    const resubmit = !existing || existing.listingStatus === 'rejected'
    const reviewed: Vendor = resubmit ? { ...form, listingStatus: 'pending', statusNote: undefined } : form
    const vendor: Vendor = isNew ? { ...reviewed, createdBy: 'vendor', ownerId: session?.userId } : reviewed
    if (!(await save(vendor))) return
    if (isNew) attachVendor(vendor.id, vendor.name)
    const state: DashboardFlash = {
      flash: {
        key: isNew ? 'vdash.msg.submitted' : resubmit ? 'vdash.msg.resubmitted' : 'dash.msg.saved',
        vars: { name: vendor.name },
      },
    }
    navigate('/vendor/dashboard', { state })
  }

  const errorCount =
    Object.keys(errors).length + Object.keys(serviceErrors).length + Object.keys(hoursErrors).length
  const category = values.category ? getCategory(values.category) : undefined

  return (
    <div className="container-page pt-6 sm:pt-8">
      <Link
        to={backTo}
        className="mb-5 inline-flex items-center gap-1.5 rounded-full py-1 pr-2 text-[15px] font-semibold text-ink-700 hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {isAdmin ? t('admin.listing.back') : t('edit.back')}
      </Link>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <PortalChip role={portal} />
            <p className={`text-sm font-semibold tracking-wide uppercase ${isAdmin ? 'text-ink-700' : 'text-accent-700'}`}>
              {isAdmin ? (isNew ? t('ashop.newEyebrow') : t('ashop.editEyebrow')) : isNew ? t('edit.newEyebrow') : t('edit.editEyebrow')}
            </p>
            {existing?.isDemo && <Badge tone="muted">{t('edit.demoVendor')}</Badge>}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold break-words sm:text-4xl">
            {isNew ? (isAdmin ? t('ashop.createTitle') : t('edit.createTitle')) : existing.name}
          </h1>
        </div>
      </div>

      <DemoNotice className="mt-5">
        {t('edit.notice1')} <span className="text-red-600">*</span> {t('edit.notice2')}
      </DemoNotice>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <form ref={formRef} noValidate onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6" aria-label={t('edit.formLabel')}>
          {voiceOpen ? (
            <div>
              <SpeakToList onApply={applyParsed} autoFocus={searchParams.get('voice') === '1'} />
              <button type="button" onClick={() => setVoiceOpen(false)} className={buttonClasses('ghost', 'sm', 'mt-2')}>
                {t('edit.skipVoice')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setVoiceOpen(true)
                setApplied(null)
              }}
              className="flex items-center gap-4 rounded-[var(--radius-card)] border border-dashed border-brand-300 bg-brand-50/60 p-4 text-left transition-colors hover:bg-brand-50"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-700 text-white">
                <Mic className="size-6" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold text-ink-900">{t('edit.voiceTitle')}</span>
                <span className="block text-sm text-ink-500">{t('edit.voiceBody')}</span>
              </span>
            </button>
          )}
          {applied && (
            <p role="status" className="flex items-start gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-[15px] font-medium text-brand-800 ring-1 ring-brand-200 ring-inset">
              <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
              {t('edit.filled', {
                list: [
                  ...applied.fields.map((k) => t(k)),
                  ...(applied.prices ? [t('edit.f.prices', { count: applied.prices })] : []),
                ].join(', '),
              })}
            </p>
          )}

          {submitted && errorCount > 0 && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-800">
              {t('edit.fixErrors', { count: errorCount })}
            </div>
          )}

          <Section title={t('edit.sec.business')} description={t('edit.sec.businessDesc')}>
            <FormField
              id="name"
              label={t('edit.name')}
              required
              error={errors.name}
              aside={<span className="text-xs text-ink-400">{values.name.length}/{LIMITS.name}</span>}
            >
              <input
                id="name"
                className="field-input"
                value={values.name}
                onChange={(e) => set('name', e.target.value)}
                maxLength={LIMITS.name}
                autoComplete="organization"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy('name', errors.name)}
                aria-required
              />
            </FormField>

            <FormField id="category" label={t('filters.category')} required error={errors.category}>
              <select
                id="category"
                className="field-input cursor-pointer"
                value={values.category}
                onChange={(e) => set('category', e.target.value as VendorFormValues['category'])}
                aria-invalid={errors.category ? true : undefined}
                aria-describedby={describedBy('category', errors.category)}
                aria-required
              >
                <option value="">{t('edit.chooseCategory')}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="shortDescription"
              label={t('edit.summary')}
              required
              error={errors.shortDescription}
              hint={t('edit.summaryHint')}
              aside={
                <span className="text-xs text-ink-400">
                  {values.shortDescription.length}/{LIMITS.shortDescription}
                </span>
              }
            >
              <input
                id="shortDescription"
                className="field-input"
                value={values.shortDescription}
                onChange={(e) => set('shortDescription', e.target.value)}
                maxLength={LIMITS.shortDescription}
                placeholder={t('edit.summaryPlaceholder')}
                aria-invalid={errors.shortDescription ? true : undefined}
                aria-describedby={describedBy('shortDescription', errors.shortDescription, true)}
                aria-required
              />
            </FormField>

            <FormField
              id="description"
              label={t('edit.description')}
              required
              error={errors.description}
              hint={t('edit.descriptionHint')}
            >
              <textarea
                id="description"
                className="field-input min-h-32 resize-y"
                value={values.description}
                onChange={(e) => set('description', e.target.value)}
                maxLength={LIMITS.description}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={describedBy('description', errors.description, true)}
                aria-required
              />
            </FormField>
          </Section>

          <Section
            title={t('edit.sec.services')}
            description={t('edit.sec.servicesDesc')}
          >
            <ServiceRowsEditor
              rows={values.services}
              errors={serviceErrors}
              listError={errors.services}
              onChange={(rows) => set('services', rows)}
            />
          </Section>

          <Section id="hours" title={t('edit.sec.location')}>
            <FormField
              id="location"
              label={t('edit.area')}
              required
              error={errors.location}
              hint={t('edit.areaHint')}
            >
              <input
                id="location"
                className="field-input"
                value={values.location}
                onChange={(e) => set('location', e.target.value)}
                maxLength={LIMITS.location}
                aria-invalid={errors.location ? true : undefined}
                aria-describedby={describedBy('location', errors.location, true)}
                aria-required
              />
            </FormField>

            <div>
              <p className="field-label">{t('contact.hours')}</p>
              <p className="field-hint mb-3">{t('edit.hoursHint')}</p>
              <HoursEditor rows={values.hours} errors={hoursErrors} onChange={(rows) => set('hours', rows)} />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FormField
                id="contactNumber"
                label={t('edit.phone')}
                error={errors.contactNumber}
                hint={t('edit.phoneHint')}
              >
                <input
                  id="contactNumber"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="field-input"
                  value={values.contactNumber}
                  onChange={(e) => set('contactNumber', e.target.value)}
                  placeholder="98xxx xxxxx"
                  aria-invalid={errors.contactNumber ? true : undefined}
                  aria-describedby={describedBy('contactNumber', errors.contactNumber, true)}
                />
              </FormField>
              <FormField
                id="whatsappNumber"
                label={t('edit.whatsapp')}
                error={errors.whatsappNumber}
                hint={t('edit.whatsappHint')}
              >
                <input
                  id="whatsappNumber"
                  type="tel"
                  inputMode="tel"
                  className="field-input"
                  value={values.whatsappNumber}
                  onChange={(e) => set('whatsappNumber', e.target.value)}
                  placeholder="98xxx xxxxx"
                  aria-invalid={errors.whatsappNumber ? true : undefined}
                  aria-describedby={describedBy('whatsappNumber', errors.whatsappNumber, true)}
                />
              </FormField>
            </div>
          </Section>

          <Section title={t('edit.sec.availability')}>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sand-200 p-4 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50/60">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-brand-600"
                checked={values.isAvailable}
                onChange={(e) => set('isAvailable', e.target.checked)}
              />
              <span>
                <span className="block font-semibold text-ink-900">{t('edit.openForBusiness')}</span>
                <span className="block text-sm text-ink-500">{t('edit.openForBusinessHint')}</span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sand-200 p-4 has-[:checked]:border-accent-300 has-[:checked]:bg-accent-50">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-brand-600"
                checked={values.isStudentFriendly}
                onChange={(e) => set('isStudentFriendly', e.target.checked)}
              />
              <span>
                <span className="block font-semibold text-ink-900">{t('edit.studentPricing')}</span>
                <span className="block text-sm text-ink-500">
                  {category
                    ? t('edit.studentHintCat', { max: category.studentFriendlyMaxPrice, category: category.label })
                    : t('edit.studentHint')}
                </span>
              </span>
            </label>

            {values.isStudentFriendly && (
              <FormField
                id="studentOffer"
                label={t('edit.studentOffer')}
                error={errors.studentOffer}
                hint={t('edit.studentOfferHint')}
              >
                <input
                  id="studentOffer"
                  className="field-input"
                  value={values.studentOffer}
                  onChange={(e) => set('studentOffer', e.target.value)}
                  maxLength={120}
                  aria-invalid={errors.studentOffer ? true : undefined}
                  aria-describedby={describedBy('studentOffer', errors.studentOffer, true)}
                />
              </FormField>
            )}
          </Section>

          <Section title={t('edit.sec.extras')}>
            <FormField
              id="tags"
              label={t('edit.keywords')}
              hint={t('edit.keywordsHint')}
            >
              <input
                id="tags"
                className="field-input"
                value={values.tags}
                onChange={(e) => set('tags', e.target.value)}
                maxLength={200}
                aria-describedby="tags-hint"
              />
            </FormField>
            <FormField
              id="image"
              label={t('edit.photo')}
              error={errors.image}
              hint={t('edit.photoHint')}
            >
              {values.image.startsWith('data:image/') ? (
                <p id="image" className="text-sm font-medium text-ink-700">{t('ashop.photoUploaded')}</p>
              ) : (
                <input
                  id="image"
                  type="url"
                  className="field-input"
                  value={values.image}
                  onChange={(e) => set('image', e.target.value)}
                  placeholder="https://"
                  aria-invalid={errors.image ? true : undefined}
                  aria-describedby={describedBy('image', errors.image, true)}
                />
              )}
            </FormField>
            <PhotoPicker value={values.image.startsWith('data:image/') ? values.image : ''} onChange={(v) => set('image', v)} />
          </Section>

          {isAdmin && isNew && (
            <Section title={t('ashop.publish.title')} description={t('ashop.publish.body')}>
              <fieldset className="flex flex-col gap-2.5">
                <legend className="sr-only">{t('ashop.publish.title')}</legend>
                {(
                  [
                    [true, t('ashop.publish.now'), t('ashop.publish.nowBody')],
                    [false, t('ashop.publish.draft'), t('ashop.publish.draftBody')],
                  ] as const
                ).map(([value, label, body]) => (
                  <label
                    key={label}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
                      publishNow === value ? 'border-ink-900 bg-sand-50 ring-1 ring-ink-900' : 'border-sand-300 hover:bg-sand-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="publish"
                      checked={publishNow === value}
                      onChange={() => setPublishNow(value)}
                      className="mt-1 size-4 accent-ink-900"
                    />
                    <span>
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-sm text-ink-500">{body}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            </Section>
          )}

          {/* Action bar */}
          <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-2 border-t border-sand-200 bg-sand-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:justify-end sm:rounded-2xl sm:border sm:px-5 sm:py-4">
            <span className="mr-auto hidden text-sm text-ink-500 sm:block" aria-live="polite">
              {isDirty ? t('edit.unsaved') : t('edit.noChanges')}
            </span>
            <Link to={backTo} className={buttonClasses('ghost', 'md', 'px-3 sm:px-5')}>
              {t('common.cancel')}
            </Link>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className={buttonClasses('secondary', 'md', 'px-3.5 sm:px-5')}
            >
              <Eye className="size-4" aria-hidden />
              <span className="max-[359px]:sr-only sm:hidden">{t('common.preview')}</span>
              <span className="hidden sm:inline">{t('edit.previewListing')}</span>
            </button>
            <button type="submit" disabled={saving} className={buttonClasses('primary', 'md', 'flex-1 px-4 sm:flex-none sm:px-5')}>
              <Save className="size-4" aria-hidden />
              <span className="sm:hidden">{isAdmin && isNew && !publishNow ? t('ashop.saveDraft') : isNew ? t('edit.publish') : t('edit.save')}</span>
              <span className="hidden sm:inline">
                {isAdmin && isNew ? (publishNow ? t('ashop.createPublish') : t('ashop.saveDraft')) : isNew ? t('edit.publishListing') : t('edit.saveChanges')}
              </span>
            </button>
          </div>
        </form>

        <aside aria-label={t('edit.livePreview')} className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-2">
            <p className="mb-3 text-sm font-semibold tracking-wide text-ink-500 uppercase">{t('edit.livePreview')}</p>
            <VendorCard vendor={draft} linkTo={null} />
            <p className="mt-3 text-sm text-ink-500">{t('edit.livePreviewHint')}</p>
            <div className="mt-6">
              <TrustPanel vendor={draft} audience="vendor" />
            </div>
          </div>
        </aside>
      </div>

      <dialog
        ref={previewRef}
        aria-label={t('edit.previewListing')}
        onCancel={(e) => {
          e.preventDefault()
          setPreviewOpen(false)
        }}
        onClose={() => setPreviewOpen(false)}
        className="m-auto h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-6xl overflow-y-auto rounded-3xl border border-sand-200 bg-sand-50 p-0 text-ink-900 shadow-lift"
      >
        {previewOpen && (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-sand-200 bg-sand-50/95 px-5 py-3 backdrop-blur">
              <p className="text-sm font-semibold text-ink-700">
                {isDirty ? t('edit.previewBannerDirty') : t('edit.previewBanner')}
              </p>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className={buttonClasses('secondary', 'sm', 'shrink-0')}
                autoFocus
              >
                <X className="size-4" aria-hidden />
                {t('common.close')}
              </button>
            </div>
            <div className="p-4 sm:p-8">
              <VendorProfile
                preview
                vendor={{
                  ...draft,
                  name: draft.name || t('card.namePlaceholder'),
                  shortDescription: draft.shortDescription || t('card.summaryPlaceholder'),
                  description: draft.description || t('edit.descriptionPlaceholder'),
                  location: draft.location || t('card.locationPlaceholder'),
                }}
              />
            </div>
          </>
        )}
      </dialog>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title={t('edit.discard.title')}
        description={t('edit.discard.body')}
        confirmLabel={t('edit.discard.confirm')}
        cancelLabel={t('edit.discard.cancel')}
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  )
}
