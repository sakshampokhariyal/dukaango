import { getCategory } from '../data/categories'
import { hasKey, t } from '../i18n/store'
import type { Vendor } from '../types/vendor'

const rupeeFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function formatPrice(amount: number): string {
  return amount === 0 ? t('price.free') : `₹${rupeeFormatter.format(amount)}`
}

/**
 * Units are stored as entered (usually English, e.g. "per page"). Common ones
 * are shown in the reader's language; anything else is shown as typed.
 */
export function formatUnit(unit: string | undefined): string {
  if (!unit) return ''
  const key = `unit.${unit.trim().toLowerCase()}`
  return hasKey(key) ? t(key) : unit
}

/** The lowest indicative price: explicit `priceFrom`, otherwise the cheapest paid service. */
export function getStartingPrice(vendor: Vendor): number | undefined {
  if (typeof vendor.priceFrom === 'number') return vendor.priceFrom
  const paid = vendor.services.map((s) => s.price).filter((p) => p > 0)
  if (paid.length > 0) return Math.min(...paid)
  return vendor.services.length > 0 ? 0 : undefined
}

/** The unit belonging to the starting price, e.g. "per meal". */
export function getStartingPriceUnit(vendor: Vendor): string | undefined {
  const start = getStartingPrice(vendor)
  const match = vendor.services.find((s) => s.price === start)
  return match?.unit ?? vendor.priceUnit
}

/**
 * Transparent reasons a listing qualifies as student-friendly. A vendor can
 * opt in, but the badge only appears if at least one reason is true:
 * a starting price under the published category benchmark, or a stated offer.
 */
export function getStudentFriendlyReasons(vendor: Vendor): string[] {
  if (!vendor.isStudentFriendly) return []
  const reasons: string[] = []
  const start = getStartingPrice(vendor)
  const { studentFriendlyMaxPrice, label } = getCategory(vendor.category)
  if (start !== undefined && start <= studentFriendlyMaxPrice) {
    reasons.push(
      t('student.reasonPrice', {
        price: formatPrice(start),
        max: formatPrice(studentFriendlyMaxPrice),
        category: label,
      }),
    )
  }
  if (vendor.studentOffer?.trim()) {
    reasons.push(t('student.reasonOffer', { offer: vendor.studentOffer.trim() }))
  }
  return reasons
}

export function isStudentFriendly(vendor: Vendor): boolean {
  return getStudentFriendlyReasons(vendor).length > 0
}

export function hasRating(vendor: Vendor): vendor is Vendor & { rating: number } {
  return typeof vendor.rating === 'number'
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export function createId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  const base = slugify(prefix)
  return base ? `${base}-${random}` : random
}
