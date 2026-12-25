import { useMemo, useSyncExternalStore } from 'react'
import { settingsStore } from '../repositories/settingsRepository'
import type { CategoryId, Vendor } from '../types/vendor'
import { useVendors } from './useVendors'

/** A listing students may see: approved by an admin and in a visible category. */
export function isPublicListing(vendor: Vendor, hiddenCategories: CategoryId[]): boolean {
  return (vendor.listingStatus ?? 'approved') === 'approved' && !hiddenCategories.includes(vendor.category)
}

export function useHiddenCategories(): CategoryId[] {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get).hiddenCategories
}

/**
 * The student portal's view of the shared vendor data. Same records the vendor
 * and admin portals edit, filtered to what students may see.
 */
export function usePublicVendors(): Vendor[] {
  const { vendors } = useVendors()
  const hidden = useHiddenCategories()
  return useMemo(() => vendors.filter((v) => isPublicListing(v, hidden)), [vendors, hidden])
}
