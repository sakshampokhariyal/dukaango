import { isCategoryId } from '../../data/categories'
import { requireSupabase } from '../../lib/supabase'
import type { Session } from '../../types/user'
import type { ListingSource, ListingStatus, OpeningSlot, Vendor } from '../../types/vendor'
import { replaceListings, toServices, type ListingRow } from './listings'

type ShopStatus = 'pending' | 'live' | 'rejected' | 'draft'
type VerificationTier = 'none' | 'simulated' | 'verified'

/** A row of `shops`, without the columns the database fills in itself. */
interface ShopRow {
  id: string
  owner_id: string | null
  name: string
  category: string
  short_description: string
  description: string
  image_url: string | null
  area_note: string
  lat: number | null
  lng: number | null
  contact_number: string | null
  whatsapp_number: string | null
  hours: OpeningSlot[]
  price_unit: string | null
  is_open: boolean
  is_student_friendly: boolean
  student_offer: string | null
  tags: string[]
  status: ShopStatus
  status_note: string | null
  verification_tier: VerificationTier
  verified_at: string | null
  created_by: ListingSource
  is_demo: boolean
  prices_updated_at: string | null
}

type ShopWithListings = ShopRow & { created_at: string; updated_at: string; listings: ListingRow[] }

const SHOP_WITH_LISTINGS = '*, listings(*)'

function toVendor(row: ShopWithListings): Vendor {
  const status: ListingStatus = row.status === 'live' ? 'approved' : row.status
  return {
    id: row.id,
    ownerId: row.owner_id ?? undefined,
    name: row.name,
    category: isCategoryId(row.category) ? row.category : 'other',
    shortDescription: row.short_description,
    description: row.description,
    image: row.image_url ?? undefined,
    location: row.area_note,
    coords: row.lat !== null && row.lng !== null ? { lat: row.lat, lng: row.lng } : undefined,
    contactNumber: row.contact_number ?? undefined,
    whatsappNumber: row.whatsapp_number ?? undefined,
    services: toServices(row.listings),
    hours: row.hours,
    priceUnit: row.price_unit ?? undefined,
    isAvailable: row.is_open,
    isStudentFriendly: row.is_student_friendly,
    studentOffer: row.student_offer ?? undefined,
    tags: row.tags,
    listingStatus: status,
    statusNote: row.status_note ?? undefined,
    verification:
      row.verification_tier === 'none'
        ? undefined
        : { date: row.verified_at ?? row.updated_at, simulated: row.verification_tier === 'simulated' },
    createdBy: row.created_by,
    isDemo: row.is_demo,
    pricesUpdatedAt: row.prices_updated_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toRow(v: Vendor): ShopRow {
  const status = v.listingStatus ?? 'approved'
  return {
    id: v.id,
    owner_id: v.ownerId ?? null,
    name: v.name,
    category: v.category,
    short_description: v.shortDescription,
    description: v.description,
    image_url: v.image ?? null,
    area_note: v.location,
    lat: v.coords?.lat ?? null,
    lng: v.coords?.lng ?? null,
    contact_number: v.contactNumber ?? null,
    whatsapp_number: v.whatsappNumber ?? null,
    hours: v.hours ?? [],
    price_unit: v.priceUnit ?? null,
    is_open: v.isAvailable,
    is_student_friendly: v.isStudentFriendly,
    student_offer: v.studentOffer ?? null,
    tags: v.tags,
    status: status === 'approved' ? 'live' : status,
    status_note: v.statusNote ?? null,
    verification_tier: !v.verification ? 'none' : v.verification.simulated ? 'simulated' : 'verified',
    verified_at: v.verification?.date ?? null,
    created_by: v.createdBy ?? 'vendor',
    is_demo: v.isDemo,
    prices_updated_at: v.pricesUpdatedAt ?? null,
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * The shops this account's portal works with: live ones for students, the
 * vendor's own, or all of them for an admin. RLS enforces the same limits; the
 * filters keep other shops' data off a vendor's device altogether.
 */
export async function fetchShops({ role, userId }: Session): Promise<Vendor[]> {
  let query = requireSupabase().from('shops').select(SHOP_WITH_LISTINGS).order('created_at', { ascending: false })
  if (role === 'student') query = query.eq('status', 'live')
  if (role === 'vendor') query = query.eq('owner_id', userId)
  const { data, error } = await query
  if (error) throw error
  return (data as ShopWithListings[]).map(toVendor)
}

/**
 * Creates or updates a shop with its listings and returns it as stored. Updates
 * send only what changed, so an admin approving a shop doesn't undo prices the
 * vendor saved a moment earlier.
 */
export async function saveShop(before: Vendor | undefined, after: Vendor): Promise<Vendor> {
  const db = requireSupabase()
  const row = toRow(after)
  if (!before) {
    const { error } = await db.from('shops').insert(row)
    if (error) throw error
  } else {
    const old = toRow(before)
    const changes = Object.fromEntries(
      Object.entries(row).filter(([key, value]) => !same(value, old[key as keyof ShopRow])),
    )
    if (Object.keys(changes).length > 0) {
      // .single() turns "no row updated" (not allowed, or deleted) into an error.
      const { error } = await db.from('shops').update(changes).eq('id', after.id).select('id').single()
      if (error) throw error
    }
  }
  if (!before || !same(before.services, after.services)) await replaceListings(after.id, after.services)

  const { data, error } = await db.from('shops').select(SHOP_WITH_LISTINGS).eq('id', after.id).single()
  if (error) throw error
  return toVendor(data as ShopWithListings)
}

export async function deleteShop(id: string): Promise<void> {
  const { error } = await requireSupabase().from('shops').delete().eq('id', id).select('id').single()
  if (error) throw error
}
