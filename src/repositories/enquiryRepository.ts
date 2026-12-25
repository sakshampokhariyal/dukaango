import { SAMPLE_ENQUIRIES } from '../data/sampleEnquiries'
import { cartTotal, type CartLine } from '../lib/orders'
import { createId } from '../lib/vendorUtils'
import type { OrderEnquiry, Vendor } from '../types/vendor'
import { logActivity } from './activityRepository'
import { readJSON, removeKey, writeJSON } from './localStore'

/**
 * Quick Order enquiries. Opening WhatsApp does not prove a message was sent,
 * so these are "enquiries started from this browser", never confirmed orders.
 * Supabase later: an `enquiries` table with vendor_id and student_id columns;
 * RLS lets a vendor read only rows for their own vendor_id.
 */
const ORDERS_KEY = 'nearrvce:enquiries'

function isEnquiry(value: unknown): value is OrderEnquiry {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.vendorId === 'string' &&
    typeof v.vendorName === 'string' &&
    Array.isArray(v.items) &&
    typeof v.total === 'number' &&
    typeof v.createdAt === 'string'
  )
}

export function loadLocalEnquiries(): OrderEnquiry[] {
  const parsed = readJSON(ORDERS_KEY)
  return Array.isArray(parsed) ? parsed.filter(isEnquiry) : []
}

export function logEnquiry(vendor: Vendor, lines: CartLine[], note?: string): OrderEnquiry {
  const enquiry: OrderEnquiry = {
    id: createId('order'),
    vendorId: vendor.id,
    vendorName: vendor.name,
    items: lines.map((l) => ({
      name: l.service.name,
      quantity: l.quantity,
      price: l.service.price,
      unit: l.service.unit,
    })),
    total: cartTotal(lines),
    note: note?.trim() || undefined,
    createdAt: new Date().toISOString(),
    isSample: false,
  }
  // Storage failure is fine: the WhatsApp hand-off still works.
  writeJSON(ORDERS_KEY, [enquiry, ...loadLocalEnquiries()].slice(0, 50))
  logActivity({ type: 'enquiry-sent', actor: 'student', vendorId: vendor.id, subject: vendor.name })
  return enquiry
}

/** Removes the enquiries logged in this browser for one vendor (samples stay). */
export function clearLocalEnquiries(vendorId: string): void {
  const rest = loadLocalEnquiries().filter((e) => e.vendorId !== vendorId)
  if (rest.length) writeJSON(ORDERS_KEY, rest)
  else removeKey(ORDERS_KEY)
}

/** A vendor's enquiries: this browser's, then labelled samples, newest first. */
export function getEnquiriesForVendor(vendorId: string): OrderEnquiry[] {
  return [...loadLocalEnquiries(), ...SAMPLE_ENQUIRIES]
    .filter((e) => e.vendorId === vendorId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Count of enquiries started from this browser (admin statistics). */
export function countLocalEnquiries(): number {
  return loadLocalEnquiries().length
}

export { ORDERS_KEY }
