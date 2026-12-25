import { expandSynonyms } from '../i18n/searchSynonyms'
import type { ServiceItem, Vendor } from '../types/vendor'
import { formatUnit } from './vendorUtils'

/**
 * Student price comparison. Vendors name services freely ("B&W print /
 * photocopy", "B&W photocopy"), so equivalent services are grouped by a
 * matcher on the service name. Only like-for-like services share a group
 * (a clothing zip and a bag zip are different jobs).
 *
 * This is a student-portal feature only. The vendor portal never imports it.
 */
export interface CompareService {
  /** Also the i18n key suffix: `cmp.svc.<key>`. */
  key: string
  match: RegExp
}

export const COMPARE_SERVICES: CompareService[] = [
  { key: 'bwPrint', match: /photocopy|xerox|b\s*&\s*w|black.{0,7}white/i },
  { key: 'colourPrint', match: /colou?r print/i },
  { key: 'spiralBinding', match: /spiral|ಸ್ಪೈರಲ್|स्पाइरल/i },
  { key: 'scanning', match: /scan/i },
  { key: 'vegMeal', match: /veg meal|chapati meal|mini thali|^meals?$/i },
  { key: 'coffeeTea', match: /coffee|\btea\b|chai/i },
  { key: 'washFold', match: /wash\s*(&|and)\s*fold/i },
  { key: 'ironing', match: /(shirt|trouser).*iron|steam iron|^iron(ing)?$/i },
  { key: 'hemming', match: /hemming/i },
  { key: 'clothZip', match: /zip replacement/i },
  { key: 'bagZip', match: /bag zip/i },
  { key: 'solePasting', match: /sole/i },
  { key: 'polish', match: /polish/i },
  { key: 'puncture', match: /puncture/i },
  { key: 'notebook', match: /notebook/i },
]

export interface Offer {
  vendor: Vendor
  service: ServiceItem
}

export type PriceSort = 'price-asc' | 'price-desc'

export function sortOffers(offers: Offer[], sort: PriceSort): Offer[] {
  const dir = sort === 'price-asc' ? 1 : -1
  return [...offers].sort((a, b) => dir * (a.service.price - b.service.price) || a.vendor.name.localeCompare(b.vendor.name))
}

/** Matches service names written in English, or in Kannada/Hindi words we can map ("ಜೆರಾಕ್ಸ್" → xerox). */
function matchesGroup(group: CompareService, name: string): boolean {
  return group.match.test(name) || group.match.test(expandSynonyms(name).trim())
}

export function offersForService(group: CompareService, vendors: Vendor[]): Offer[] {
  const result: Offer[] = []
  for (const vendor of vendors) {
    for (const service of vendor.services) {
      if (matchesGroup(group, service.name)) result.push({ vendor, service })
    }
  }
  return result
}

/** Free-text search over service names (Kannada/Hindi words map to English ones). */
export function offersForQuery(query: string, vendors: Vendor[]): Offer[] {
  const toTerms = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean)
  const typed = toTerms(query)
  if (typed.length === 0) return []
  const expandedText = expandSynonyms(query).trim().toLowerCase().replace(/\s+/g, ' ')
  const expanded = toTerms(expandedText)
  // A search word can also name a whole comparison group ("xerox" → B&W print / photocopy).
  const groups = COMPARE_SERVICES.filter((g) => g.match.test(expandedText))
  const result: Offer[] = []
  for (const vendor of vendors) {
    for (const service of vendor.services) {
      const name = service.name.toLowerCase()
      if (
        typed.every((t) => name.includes(t)) ||
        (expanded.length > 0 && expanded.every((t) => name.includes(t))) ||
        groups.some((g) => matchesGroup(g, service.name))
      ) {
        result.push({ vendor, service })
      }
    }
  }
  return result
}

/**
 * The cheapest offers. Free items (₹0, e.g. "free diagnosis") are ignored, and
 * so are offers priced in a different unit from the most common one, so a
 * per-kg price is never called cheaper than a per-piece price.
 */
export function cheapestOffers(offers: Offer[]): Set<Offer> {
  const unitOf = (o: Offer) => formatUnit(o.service.unit)
  const counts = new Map<string, number>()
  for (const o of offers) counts.set(unitOf(o), (counts.get(unitOf(o)) ?? 0) + 1)
  const mainUnit = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  const comparable = offers.filter((o) => unitOf(o) === mainUnit && o.service.price > 0)
  if (comparable.length < 2) return new Set()
  const min = Math.min(...comparable.map((o) => o.service.price))
  return new Set(comparable.filter((o) => o.service.price === min))
}

export function hasMixedUnits(offers: Offer[]): boolean {
  return new Set(offers.map((o) => formatUnit(o.service.unit))).size > 1
}
