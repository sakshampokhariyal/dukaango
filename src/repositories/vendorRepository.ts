import { isCategoryId } from '../data/categories'
import { DEMO_VENDORS } from '../data/demoVendors'
import type { Coordinates, OpeningSlot, Review, ServiceItem, Vendor } from '../types/vendor'

/**
 * Vendor repository — the single place vendor records are read and written.
 * All three portals (student, vendor, admin) read the same records through
 * VendorProvider, so a price saved by a vendor shows up for students at once.
 *
 * Today this is local, browser-only persistence for the prototype. To move to
 * Supabase, replace loadVendors/saveVendors with queries on a `vendors` table
 * (and a `services` table keyed by vendor_id); components don't change.
 *
 *
 * - First visit: demo vendors are seeded and saved.
 * - Later visits: saved data is loaded as-is; the seed never overwrites edits.
 * - Malformed data: the raw value is backed up under a separate key and the
 *   demo seed is used, with a status the UI can surface.
 *
 * The record shape is versioned so a future migration (or a remote database)
 * can replace this module without touching components.
 */
const STORAGE_KEY = 'nearrvce:vendors'
const BACKUP_KEY = 'nearrvce:vendors:corrupt-backup'
/**
 * v2 added weekly hours, reviews, verification and createdAt.
 * v3 added admin listing review (listingStatus) and new demo listings.
 * v4 added map pins (coords) and moved the demo listings to within 1 km of RVCE.
 */
const STORAGE_VERSION = 4

interface StoredPayload {
  version: number
  vendors: Vendor[]
}

export type StorageStatus =
  | { kind: 'ok' }
  | { kind: 'seeded' }
  | { kind: 'recovered'; dropped: number }
  | { kind: 'corrupt' }
  | { kind: 'unavailable' }

export interface LoadResult {
  vendors: Vendor[]
  status: StorageStatus
  /** True when the data was upgraded from an older storage version. */
  migrated?: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string'
}

function optionalNumber(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value))
}

function isServiceItem(value: unknown): value is ServiceItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    optionalString(value.unit)
  )
}

function isCoordinates(value: unknown): value is Coordinates {
  return isRecord(value) && Number.isFinite(value.lat) && Number.isFinite(value.lng)
}

function isOpeningSlot(value: unknown): value is OpeningSlot {
  return (
    isRecord(value) &&
    Array.isArray(value.days) &&
    value.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
    typeof value.open === 'string' &&
    typeof value.close === 'string'
  )
}

function isReview(value: unknown): value is Review {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.author === 'string' &&
    typeof value.rating === 'number' &&
    typeof value.date === 'string' &&
    typeof value.text === 'string' &&
    typeof value.isSample === 'boolean' &&
    (value.photos === undefined || (Array.isArray(value.photos) && value.photos.every((p) => typeof p === 'string')))
  )
}

function optionalArrayOf<T>(value: unknown, guard: (v: unknown) => v is T): boolean {
  return value === undefined || (Array.isArray(value) && value.every(guard))
}

export function isVendor(value: unknown): value is Vendor {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    isCategoryId(value.category) &&
    typeof value.shortDescription === 'string' &&
    typeof value.description === 'string' &&
    typeof value.location === 'string' &&
    (value.coords === undefined || isCoordinates(value.coords)) &&
    Array.isArray(value.services) &&
    value.services.every(isServiceItem) &&
    typeof value.isAvailable === 'boolean' &&
    typeof value.isStudentFriendly === 'boolean' &&
    typeof value.isDemo === 'boolean' &&
    Array.isArray(value.tags) &&
    value.tags.every((t) => typeof t === 'string') &&
    optionalString(value.image) &&
    optionalString(value.contactNumber) &&
    optionalString(value.whatsappNumber) &&
    optionalString(value.openingHours) &&
    optionalString(value.studentOffer) &&
    optionalNumber(value.priceFrom) &&
    optionalNumber(value.rating) &&
    optionalNumber(value.reviewCount) &&
    optionalArrayOf(value.hours, isOpeningSlot) &&
    optionalArrayOf(value.reviews, isReview) &&
    (value.listingStatus === undefined ||
      value.listingStatus === 'pending' ||
      value.listingStatus === 'approved' ||
      value.listingStatus === 'rejected' ||
      value.listingStatus === 'draft') &&
    optionalString(value.statusNote) &&
    (value.createdBy === undefined || value.createdBy === 'seed' || value.createdBy === 'vendor' || value.createdBy === 'admin') &&
    optionalString(value.ownerId) &&
    (value.verification === undefined ||
      (isRecord(value.verification) && typeof value.verification.date === 'string'))
  )
}

/**
 * Brings data saved by an older version up to date without touching edits:
 * demo vendors only gain fields they don't have yet, and new demo listings are added.
 */
function migrate(vendors: Vendor[], fromVersion: number): Vendor[] {
  if (fromVersion >= STORAGE_VERSION) return vendors
  const seed = new Map(DEMO_VENDORS.map((v) => [v.id, v]))
  let next = vendors
  if (fromVersion < 2) {
    next = next.map((v) => {
      const original = seed.get(v.id)
      if (!original || !v.isDemo) return v
      return {
        ...v,
        hours: v.hours ?? structuredClone(original.hours),
        // Old free-text hours are replaced by the structured version.
        openingHours: v.hours ? v.openingHours : undefined,
        reviews: v.reviews ?? structuredClone(original.reviews),
        createdAt: v.createdAt ?? original.createdAt,
      }
    })
  }
  if (fromVersion < 3) {
    // Add the demo listings introduced with the admin portal (once, so a
    // deleted one is not brought back later).
    const have = new Set(next.map((v) => v.id))
    const added = DEMO_VENDORS.filter((v) => V3_DEMO_IDS.has(v.id) && !have.has(v.id))
    next = [...next, ...structuredClone(added)]
  }
  if (fromVersion < 4) {
    next = next.map((v) => {
      const original = seed.get(v.id)
      // A location someone has edited is theirs to keep.
      if (!original || !v.isDemo || v.location !== PRE_V4_LOCATIONS[v.id]) return v
      return {
        ...v,
        location: original.location,
        coords: structuredClone(original.coords),
        // The sample rejection used to ask for a landmark, which the listing now has.
        description: v.description === PRE_V4_REJECTED.description ? original.description : v.description,
        statusNote: v.statusNote === PRE_V4_REJECTED.statusNote ? original.statusNote : v.statusNote,
      }
    })
  }
  return next
}

/** Demo listings added in storage version 3. */
const V3_DEMO_IDS = new Set(['print-hub-copy-centre', 'iron-and-fold-express', 'sri-sai-ladies-tailor', 'green-leaf-meals', 'campus-cobbler-kiosk'])

/** Seed locations before storage version 4, used to tell untouched listings from edited ones. */
const PRE_V4_LOCATIONS: Record<string, string> = {
  'annapoorna-home-tiffins': 'Pattanagere, about 10 minutes’ walk from the RVCE main gate',
  'campus-bites-canteen': 'Mysuru Road service lane, opposite the campus bus stop',
  'spice-route-north-indian': 'RV Vidyaniketan Post area, near the PG cluster',
  'quickprint-xerox': 'Shop row near the RVCE main gate, Mysuru Road',
  'pen-and-paper-co': 'Kengeri Satellite Town main road, short bus ride from campus',
  'stitch-perfect-tailors': 'Pattanagere market lane',
  'freshfold-laundry': 'RV Vidyaniketan Post area, behind the bus depot',
  'press-point-ironing': 'Corner of the Pattanagere main road',
  'sole-saver-cobbler': 'Footpath near the campus bus stop, Mysuru Road',
  'fixit-mobile-laptop': 'Kengeri Satellite Town, near the metro station',
  'circuit-corner': 'Shop row near the RVCE main gate, Mysuru Road',
  'daily-needs-mart': 'Pattanagere main road, next to the PG cluster',
  'pedal-point-cycles': 'RV Vidyaniketan Post area, near the bus depot',
  'print-hub-copy-centre': 'Hostel road, next to the juice stall',
  'iron-and-fold-express': 'Pattanagere main road, above the medical store',
  'campus-cobbler-kiosk': 'Near the campus bus stop, under the tree',
  'green-leaf-meals': 'Kengeri side, about 15 minutes from the main gate',
  'sri-sai-ladies-tailor': 'RVCE area',
}

const PRE_V4_REJECTED = {
  description: 'Alterations and stitching for students. Listing submitted without hours or a clear location.',
  statusNote: 'Please add opening hours and a landmark so students can find the shop, then resubmit.',
}

function getStorage(): Storage | null {
  try {
    const storage = window.localStorage
    const probe = '__nearrvce_probe__'
    storage.setItem(probe, probe)
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

function cloneDemoVendors(): Vendor[] {
  return structuredClone(DEMO_VENDORS)
}

export function saveVendors(vendors: Vendor[]): boolean {
  const storage = getStorage()
  if (!storage) return false
  try {
    const payload: StoredPayload = { version: STORAGE_VERSION, vendors }
    storage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    // Quota exceeded or storage blocked; the in-memory state still works.
    return false
  }
}

export function parseStoredVendors(raw: string): LoadResult | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.vendors)) return null
  const valid = parsed.vendors.filter(isVendor)
  const dropped = parsed.vendors.length - valid.length
  const version = typeof parsed.version === 'number' ? parsed.version : 1
  return {
    vendors: migrate(valid, version),
    status: dropped > 0 ? { kind: 'recovered', dropped } : { kind: 'ok' },
    migrated: version < STORAGE_VERSION,
  }
}

export function loadVendors(): LoadResult {
  const storage = getStorage()
  if (!storage) return { vendors: cloneDemoVendors(), status: { kind: 'unavailable' } }

  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) {
    const vendors = cloneDemoVendors()
    saveVendors(vendors)
    return { vendors, status: { kind: 'seeded' } }
  }

  const result = parseStoredVendors(raw)
  if (result) {
    if (result.status.kind === 'recovered' || result.migrated) saveVendors(result.vendors)
    return result
  }

  // Unreadable data: keep a copy for inspection, then fall back to the seed.
  try {
    storage.setItem(BACKUP_KEY, raw)
  } catch {
    /* ignore — backup is best-effort */
  }
  const vendors = cloneDemoVendors()
  saveVendors(vendors)
  return { vendors, status: { kind: 'corrupt' } }
}

export function resetToDemoVendors(): Vendor[] {
  const vendors = cloneDemoVendors()
  saveVendors(vendors)
  return vendors
}

export { STORAGE_KEY }
