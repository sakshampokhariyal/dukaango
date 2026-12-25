import { isCategoryId } from '../data/categories'
import type { TranslationKey } from '../i18n/en'
import { allTranslations } from '../i18n/store'
import { expandSynonyms } from '../i18n/searchSynonyms'
import type { SortOption, Vendor, VendorFilters } from '../types/vendor'
import { isOpenNow } from './hours'
import { getRatingSummary } from './reviews'
import { getTrust, isTrusted } from './trust'
import { getStartingPrice, isStudentFriendly } from './vendorUtils'

export const DEFAULT_FILTERS: VendorFilters = {
  query: '',
  category: 'all',
  maxPrice: undefined,
  minRating: undefined,
  availableOnly: false,
  studentFriendlyOnly: false,
  trustedOnly: false,
  sort: 'recommended',
}

export const PRICE_OPTIONS = [50, 100, 250, 500] as const
export const RATING_OPTIONS = [4.5, 4, 3.5] as const

export const SORT_KEYS = {
  recommended: 'sort.recommended',
  'price-asc': 'sort.priceAsc',
  'rating-desc': 'sort.ratingDesc',
} as const satisfies Record<SortOption, TranslationKey>

/**
 * Lower-cases and strips punctuation while keeping letters, combining marks and
 * digits in every script — Kannada and Hindi vowel signs are combining marks,
 * so an ASCII-only pattern would destroy Indic search terms.
 */
function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s\u200c\u200d]/gu, ' ')
}

function searchableText(vendor: Vendor): string {
  return normalize(
    [
      vendor.name,
      // Category names in all three languages, so "ಮುದ್ರಣ" or "प्रिंटिंग" finds printing shops.
      ...allTranslations(`cat.${vendor.category}` as TranslationKey),
      ...allTranslations(`cat.${vendor.category}.short` as TranslationKey),
      vendor.shortDescription,
      vendor.description,
      vendor.location,
      ...vendor.services.map((s) => s.name),
      ...vendor.tags,
    ].join(' '),
  )
}

/** Every word in the query must appear somewhere in the vendor's text. */
export function matchesQuery(vendor: Vendor, query: string): boolean {
  const toTerms = (q: string) => normalize(q).split(/\s+/).filter(Boolean)
  const terms = toTerms(query)
  if (terms.length === 0) return true
  const haystack = searchableText(vendor)
  const all = (list: string[]) => list.every((term) => haystack.includes(term))
  // Match the words as typed (listings written in Kannada/Hindi), or their English equivalents.
  return all(terms) || all(toTerms(expandSynonyms(query)))
}

export function getRating(vendor: Vendor): number | undefined {
  return getRatingSummary(vendor)?.average
}

/**
 * Deterministic "recommended" score: open now, then Trust Score, then
 * student-friendly, then rating. Ties fall back to name order in sortVendors.
 */
function recommendedScore(vendor: Vendor, now: Date): number {
  return (
    (isOpenNow(vendor, now) ? 100 : vendor.isAvailable ? 40 : 0) +
    getTrust(vendor).score / 5 +
    (isStudentFriendly(vendor) ? 10 : 0) +
    (getRating(vendor) ?? 0) * 2
  )
}

export function sortVendors(vendors: Vendor[], sort: SortOption, now: Date = new Date()): Vendor[] {
  const byName = (a: Vendor, b: Vendor) => a.name.localeCompare(b.name)
  const copy = [...vendors]
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => {
        const pa = getStartingPrice(a) ?? Number.POSITIVE_INFINITY
        const pb = getStartingPrice(b) ?? Number.POSITIVE_INFINITY
        return pa - pb || byName(a, b)
      })
    case 'rating-desc':
      // Unrated listings go last rather than being treated as zero stars.
      return copy.sort((a, b) => {
        const ra = getRating(a) ?? -1
        const rb = getRating(b) ?? -1
        return rb - ra || byName(a, b)
      })
    case 'recommended':
    default:
      return copy.sort((a, b) => recommendedScore(b, now) - recommendedScore(a, now) || byName(a, b))
  }
}

export function filterVendors(vendors: Vendor[], filters: VendorFilters, now: Date = new Date()): Vendor[] {
  const result = vendors.filter((vendor) => {
    if (filters.category !== 'all' && vendor.category !== filters.category) return false
    if (filters.availableOnly && !isOpenNow(vendor, now)) return false
    if (filters.studentFriendlyOnly && !isStudentFriendly(vendor)) return false
    if (filters.trustedOnly && !isTrusted(vendor)) return false
    if (filters.maxPrice !== undefined) {
      const start = getStartingPrice(vendor)
      if (start === undefined || start > filters.maxPrice) return false
    }
    if (filters.minRating !== undefined) {
      const rating = getRating(vendor)
      if (rating === undefined || rating < filters.minRating) return false
    }
    return matchesQuery(vendor, filters.query)
  })
  return sortVendors(result, filters.sort, now)
}

export function countActiveFilters(filters: VendorFilters): number {
  return [
    filters.category !== 'all',
    filters.maxPrice !== undefined,
    filters.minRating !== undefined,
    filters.availableOnly,
    filters.studentFriendlyOnly,
    filters.trustedOnly,
  ].filter(Boolean).length
}

/* ---------- URL <-> filter state ---------- */

function parseNumber(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export function filtersFromParams(params: URLSearchParams): VendorFilters {
  const category = params.get('category')
  const sort = params.get('sort')
  return {
    query: params.get('q') ?? '',
    category: isCategoryId(category) ? category : 'all',
    maxPrice: parseNumber(params.get('maxPrice')),
    minRating: parseNumber(params.get('minRating')),
    availableOnly: params.get('open') === '1',
    studentFriendlyOnly: params.get('student') === '1',
    trustedOnly: params.get('trusted') === '1',
    sort: sort === 'price-asc' || sort === 'rating-desc' ? sort : 'recommended',
  }
}

export function filtersToParams(filters: VendorFilters): URLSearchParams {
  const params = new URLSearchParams()
  // Keep the raw query (not trimmed) so typing a space between words isn't swallowed.
  if (filters.query.trim()) params.set('q', filters.query)
  if (filters.category !== 'all') params.set('category', filters.category)
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice))
  if (filters.minRating !== undefined) params.set('minRating', String(filters.minRating))
  if (filters.availableOnly) params.set('open', '1')
  if (filters.studentFriendlyOnly) params.set('student', '1')
  if (filters.trustedOnly) params.set('trusted', '1')
  if (filters.sort !== 'recommended') params.set('sort', filters.sort)
  return params
}
