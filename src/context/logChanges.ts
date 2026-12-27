import { currentPortal } from '../auth/session'
import { formatPrice } from '../lib/vendorUtils'
import { logActivity } from '../repositories/activityRepository'
import type { ActivityType } from '../types/activity'
import type { Vendor } from '../types/vendor'

/** Up to two "Service ₹old → ₹new" changes, for the admin activity feed. */
function priceChanges(before: Vendor, after: Vendor): string | null {
  const key = (v: Vendor) => JSON.stringify(v.services.map((s) => [s.name, s.price, s.unit ?? '']))
  if (key(before) === key(after)) return null
  const old = new Map(before.services.map((s) => [s.id, s]))
  const changes: string[] = []
  for (const s of after.services) {
    const prev = old.get(s.id)
    if (prev && prev.price !== s.price) changes.push(`${s.name} ${formatPrice(prev.price)} → ${formatPrice(s.price)}`)
  }
  return changes.slice(0, 2).join('; ')
}

/** Records what a save changed. The actor is the portal the change was made from. */
export function logChanges(before: Vendor | undefined, after: Vendor) {
  const actor = currentPortal() ?? 'vendor'
  const log = (type: ActivityType, detail?: string) =>
    logActivity({ type, actor, vendorId: after.id, subject: after.name, detail: detail || undefined })
  if (!before) {
    log('listing-created')
    return
  }

  let logged = false
  const status = (v: Vendor) => v.listingStatus ?? 'approved'
  if (status(before) !== status(after)) {
    const type: ActivityType =
      status(before) === 'draft' && status(after) === 'approved' ? 'listing-published' : `listing-${status(after)}`
    log(type, after.listingStatus === 'rejected' ? after.statusNote : undefined)
    logged = true
  }
  if (Boolean(before.verification) !== Boolean(after.verification)) {
    log(after.verification ? 'verification-added' : 'verification-removed')
    logged = true
  }
  if (before.isAvailable !== after.isAvailable) {
    log('availability-changed')
    logged = true
  }
  const prices = priceChanges(before, after)
  if (prices !== null) {
    log('prices-updated', prices)
    logged = true
  }
  if (logged) return
  // A student adding a review is not a listing edit.
  if ((after.reviews?.length ?? 0) > (before.reviews?.length ?? 0)) log('review-added')
  else log('listing-updated')
}

export function logDeletion(vendor: Vendor) {
  logActivity({ type: 'listing-deleted', actor: currentPortal() ?? 'admin', vendorId: vendor.id, subject: vendor.name })
}
