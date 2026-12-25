import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { currentPortal } from '../auth/session'
import { formatPrice } from '../lib/vendorUtils'
import { logActivity } from '../repositories/activityRepository'
import {
  STORAGE_KEY,
  loadVendors,
  parseStoredVendors,
  resetToDemoVendors,
  saveVendors,
  type StorageStatus,
} from '../repositories/vendorRepository'
import type { ActivityType } from '../types/activity'
import type { Vendor } from '../types/vendor'
import { VendorContext, type VendorContextValue } from './vendorContext'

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
function logChanges(before: Vendor | undefined, after: Vendor) {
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

export function VendorProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadVendors)
  const [vendors, setVendors] = useState<Vendor[]>(initial.vendors)
  const [status, setStatus] = useState<StorageStatus>(initial.status)
  const [canPersist, setCanPersist] = useState(initial.status.kind !== 'unavailable')

  const commit = useCallback((next: Vendor[]) => {
    setVendors(next)
    setCanPersist(saveVendors(next))
  }, [])

  // Keep multiple open tabs (e.g. vendor portal and student portal) in sync.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || event.newValue === null) return
      const parsed = parseStoredVendors(event.newValue)
      if (parsed) setVendors(parsed.vendors)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const getVendor = useCallback((id: string) => vendors.find((v) => v.id === id), [vendors])

  const saveVendor = useCallback(
    (vendor: Vendor) => {
      const stamped = { ...vendor, updatedAt: new Date().toISOString() }
      const before = vendors.find((v) => v.id === vendor.id)
      commit(before ? vendors.map((v) => (v.id === vendor.id ? stamped : v)) : [stamped, ...vendors])
      logChanges(before, stamped)
    },
    [vendors, commit],
  )

  const deleteVendor = useCallback(
    (id: string) => {
      const target = vendors.find((v) => v.id === id)
      commit(vendors.filter((v) => v.id !== id))
      if (target) {
        logActivity({ type: 'listing-deleted', actor: currentPortal() ?? 'admin', vendorId: id, subject: target.name })
      }
    },
    [vendors, commit],
  )

  const resetDemoData = useCallback(() => {
    const fresh = resetToDemoVendors()
    setVendors(fresh)
    setStatus({ kind: 'ok' })
  }, [])

  const value = useMemo<VendorContextValue>(
    () => ({ vendors, status, canPersist, getVendor, saveVendor, deleteVendor, resetDemoData }),
    [vendors, status, canPersist, getVendor, saveVendor, deleteVendor, resetDemoData],
  )

  return <VendorContext value={value}>{children}</VendorContext>
}
