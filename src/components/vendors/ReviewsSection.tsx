import { Camera, CircleAlert, ImagePlus, MessageSquareText, Star, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useVendors } from '../../hooks/useVendors'
import { getLocale } from '../../i18n/store'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useI18n } from '../../i18n/useI18n'
import { compressImage, getRatingSummary, sortedReviews } from '../../lib/reviews'
import { createId } from '../../lib/vendorUtils'
import type { Review, Vendor } from '../../types/vendor'
import { Badge } from '../ui/Badge'
import { buttonClasses } from '../ui/buttonStyles'

const MAX_PHOTOS = 2

function Stars({ value, size = 'size-4' }: { value: number; size?: string }) {
  const { t } = useI18n()
  return (
    <span className="inline-flex" aria-label={t('rev.starsAria', { value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`${size} ${n <= Math.round(value) ? 'fill-accent-400 text-accent-400' : 'fill-sand-200 text-sand-200'}`}
        />
      ))}
    </span>
  )
}

function PhotoLightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (src && !d.open) d.showModal()
    if (!src && d.open) d.close()
  }, [src])
  return (
    <dialog
      ref={ref}
      aria-label={t('rev.photo')}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl bg-white p-0 shadow-lift"
    >
      {src && (
        <div className="relative">
          <img src={src} alt={t('rev.photoEnlarged')} className="max-h-[80vh] w-full object-contain" />
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/90 text-ink-900 shadow-card hover:bg-white"
            aria-label={t('rev.closePhoto')}
          >
            <X className="size-5" />
          </button>
        </div>
      )}
    </dialog>
  )
}

function ReviewForm({ vendor, onDone }: { vendor: Vendor; onDone: () => void }) {
  const { t } = useI18n()
  const { saveVendor } = useVendors()
  const [author, setAuthor] = useState('')
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const ratingName = useId()

  async function onFiles(files: FileList | null) {
    if (!files) return
    setError(null)
    setBusy(true)
    try {
      const room = MAX_PHOTOS - photos.length
      const added = await Promise.all([...files].slice(0, room).map((f) => compressImage(f)))
      setPhotos((p) => [...p, ...added])
    } catch (err) {
      setError(err instanceof Error ? err.message : t('rev.photoError'))
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (rating === 0) return setError(t('rev.errRating'))
    if (text.trim().length < 10) return setError(t('rev.errText'))
    const review: Review = {
      id: createId('review'),
      author: author.trim() || t('rev.defaultAuthor'),
      rating,
      date: new Date().toISOString().slice(0, 10),
      text: text.trim(),
      photos: photos.length ? photos : undefined,
      isSample: false,
    }
    saveVendor({ ...vendor, reviews: [review, ...(vendor.reviews ?? [])] })
    onDone()
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200 ring-inset sm:p-5">
      <fieldset>
        <legend className="field-label">{t('rev.yourRating')}</legend>
        <div className="flex gap-1" role="radiogroup" aria-label={t('rev.starRating')}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded-lg p-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500">
              <input
                type="radio"
                name={ratingName}
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="sr-only"
              />
              <Star
                aria-hidden
                className={`size-8 transition-colors ${n <= rating ? 'fill-accent-400 text-accent-400' : 'fill-white text-sand-300 hover:text-accent-300'}`}
              />
              <span className="sr-only">{t('rev.nStars', { count: n })}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_2fr]">
        <div>
          <label htmlFor="review-author" className="field-label">
            {t('rev.name')} <span className="font-normal text-ink-400">({t('common.optional')})</span>
          </label>
          <input
            id="review-author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={40}
            placeholder={t('rev.namePlaceholder')}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="review-text" className="field-label">
            {t('rev.yourReview')}
          </label>
          <textarea
            id="review-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder={t('rev.textPlaceholder')}
            className="field-input resize-y"
          />
        </div>
      </div>

      <div className="mt-4">
        <p className="field-label">{t('rev.photoProof')} <span className="font-normal text-ink-400">({t('rev.photoLimit', { n: MAX_PHOTOS })})</span></p>
        <div className="flex flex-wrap items-center gap-3">
          {photos.map((p, i) => (
            <span key={i} className="relative">
              <img src={p} alt={t('rev.yourPhoto', { n: i + 1 })} className="size-20 rounded-xl object-cover ring-1 ring-sand-300" />
              <button
                type="button"
                onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
                className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink-900 text-white"
                aria-label={t('rev.removePhoto', { n: i + 1 })}
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-sand-300 bg-white text-xs font-medium text-ink-500 hover:border-brand-300 hover:text-brand-700 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500">
              <ImagePlus className="size-5" aria-hidden />
              {busy ? t('rev.adding') : t('rev.addPhoto')}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="sr-only"
                onChange={(e) => onFiles(e.target.files)}
              />
            </label>
          )}
        </div>
      </div>

      {error && (
        <p className="field-error" role="alert">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClasses('primary')} disabled={busy}>
          {t('rev.post')}
        </button>
        <button type="button" onClick={onDone} className={buttonClasses('ghost')}>
          {t('common.cancel')}
        </button>
        <span className="text-xs text-ink-500">{t('rev.prototypeNote')}</span>
      </div>
    </form>
  )
}

/** Solution 1D — Photo-Proof Reviews. */
export function ReviewsSection({ vendor, preview = false }: { vendor: Vendor; preview?: boolean }) {
  const { t } = useI18n()
  const [writing, setWriting] = useState(false)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [posted, setPosted] = useState(false)
  const summary = getRatingSummary(vendor)
  const reviews = sortedReviews(vendor)
  const allPhotos = reviews.flatMap((r) => r.photos ?? [])

  return (
    <section aria-labelledby="reviews-title" className="card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="reviews-title" className="flex items-center gap-2 text-xl font-bold">
            <MessageSquareText className="size-5 text-brand-600" aria-hidden />
            {t('rev.title')}
          </h2>
          {summary ? (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-500">
              <span className="font-display text-2xl font-extrabold text-ink-900">{summary.average.toFixed(1)}</span>
              <Stars value={summary.average} />
              <span>
                {summary.allSample
                  ? t('rev.fromSample', { count: summary.count })
                  : t('rev.from', { count: summary.count })}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-500">{t('rev.none')}</p>
          )}
        </div>
        {/* Reviews have no table in Supabase yet, so writing one is demo-only. */}
        {!preview && !writing && !isSupabaseConfigured && (
          <button
            type="button"
            onClick={() => {
              setWriting(true)
              setPosted(false)
            }}
            className={buttonClasses('secondary', 'md', 'shrink-0')}
          >
            <Camera className="size-4" aria-hidden />
            {t('rev.write')}
          </button>
        )}
      </div>

      {posted && (
        <p role="status" className="mt-4 rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-800">
          {t('rev.thanks')}
        </p>
      )}

      {writing && (
        <div className="mt-5">
          <ReviewForm
            vendor={vendor}
            onDone={() => {
              setWriting(false)
              setPosted(true)
            }}
          />
        </div>
      )}

      {allPhotos.length > 0 && (
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {allPhotos.map((src, i) => (
            <button
              key={`${src.slice(-24)}-${i}`}
              type="button"
              onClick={() => setLightbox(src)}
              className="shrink-0 overflow-hidden rounded-xl ring-1 ring-sand-200 transition-transform hover:scale-[1.03]"
              aria-label={t('rev.viewPhoto', { n: i + 1 })}
            >
              <img src={src} alt="" className="h-20 w-28 object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {reviews.length > 0 && (
        <ul className="mt-5 divide-y divide-sand-200">
          {reviews.map((r) => (
            <li key={r.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-800" aria-hidden>
                  {r.author.charAt(0).toUpperCase()}
                </span>
                <span className="font-semibold text-ink-900">{r.author}</span>
                <Stars value={r.rating} size="size-3.5" />
                <span className="text-xs text-ink-400">
                  {new Date(r.date).toLocaleDateString(getLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                {r.isSample ? <Badge tone="muted">{t('rev.sample')}</Badge> : <Badge tone="info">{t('rev.yourBrowser')}</Badge>}
              </div>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{r.text}</p>
              {r.photos && r.photos.length > 0 && (
                <div className="mt-3 flex gap-2">
                  {r.photos.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLightbox(src)}
                      className="overflow-hidden rounded-xl ring-1 ring-sand-200"
                      aria-label={t('rev.viewPhotoFrom', { n: i + 1, author: r.author })}
                    >
                      <img src={src} alt="" className="h-24 w-32 object-cover" loading="lazy" />
                    </button>
                  ))}
                  {r.isSample && <span className="self-end text-xs text-ink-400">{t('rev.samplePhoto')}</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {summary && summary.count > reviews.length && (
        <p className="mt-4 text-xs text-ink-400">
          {t('rev.showing', { count: reviews.length })}
        </p>
      )}
      <PhotoLightbox src={lightbox} onClose={() => setLightbox(null)} />
    </section>
  )
}
