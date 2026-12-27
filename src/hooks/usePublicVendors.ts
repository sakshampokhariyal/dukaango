import { useMemo, useSyncExternalStore } from 'react'
import { isSupabaseConfigured } from '../lib/supabase'
import { settingsStore } from '../repositories/settingsRepository'
import type { CategoryId, Vendor } from '../types/vendor'
import { useVendors } from './useVendors'

/** A listing students may see: approved by an admin and in a visible category. */
export function isPublicListing(vendor: Vendor, hiddenCategories: CategoryId[]): boolean {
  return (vendor.listingStatus ?? 'approved') === 'approved' && !hiddenCategories.includes(vendor.category)
}

const NONE_HIDDEN: CategoryId[] = []

/** Demo mode only: hidden categories are a setting in this browser, so they can't apply to the live site. */
export function useHiddenCategories(): CategoryId[] {
  const { hiddenCategories } = useSyncExternalStore(settingsStore.subscribe, settingsStore.get)
  return isSupabaseConfigured ? NONE_HIDDEN : hiddenCategories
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
