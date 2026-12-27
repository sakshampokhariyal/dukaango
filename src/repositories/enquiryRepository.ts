import { SAMPLE_ENQUIRIES } from '../data/sampleEnquiries'
import { cartTotal, type CartLine } from '../lib/orders'
import { isSupabaseConfigured } from '../lib/supabase'
import { createId } from '../lib/vendorUtils'
import type { OrderEnquiry, Vendor } from '../types/vendor'
import { logActivity } from './activityRepository'
import { readJSON, removeKey, writeJSON } from './localStore'
import { countQuickOrders, insertQuickOrder } from './supabase/quickOrders'

/**
 * Quick Order enquiries. Opening WhatsApp does not prove a message was sent,
 * so these are orders started, never confirmed orders. With Supabase they are rows
 * in `quick_orders`, readable by the student and admins; otherwise they stay in
 * this browser.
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

/** Records a Quick Order hand-off. Resolves to false if it could not be stored; WhatsApp opens regardless. */
export async function recordQuickOrder(vendor: Vendor, lines: CartLine[], note?: string): Promise<boolean> {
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
  if (isSupabaseConfigured) {
    try {
      await insertQuickOrder(enquiry)
      return true
    } catch (error) {
      console.error('Could not record the Quick Order', error)
      return false
    }
  }
  const stored = writeJSON(ORDERS_KEY, [enquiry, ...loadLocalEnquiries()].slice(0, 50))
  logActivity({ type: 'enquiry-sent', actor: 'student', vendorId: vendor.id, subject: vendor.name })
  return stored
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

/** Quick Orders started, for the admin statistics. */
export async function countEnquiries(): Promise<number> {
  return isSupabaseConfigured ? countQuickOrders() : loadLocalEnquiries().length
}

export { ORDERS_KEY }
