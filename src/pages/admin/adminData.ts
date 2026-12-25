import { useSyncExternalStore } from 'react'
import { activityStore } from '../../repositories/activityRepository'
import type { ActivityEvent } from '../../types/activity'
import type { ListingStatus, Vendor } from '../../types/vendor'

/** Listings without a status predate admin review and count as approved. */
export function statusOf(vendor: Vendor): ListingStatus {
  return vendor.listingStatus ?? 'approved'
}

export function useActivity(): ActivityEvent[] {
  return useSyncExternalStore(activityStore.subscribe, activityStore.get)
}
