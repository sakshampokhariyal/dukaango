import { useSession } from '../auth/session'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Vendor } from '../types/vendor'
import { useVendors } from './useVendors'

/** The signed-in vendor's own shop: by owner with Supabase, by the demo account's link otherwise. */
export function useOwnVendor(): Vendor | undefined {
  const session = useSession('vendor')
  const { vendors } = useVendors()
  if (!session) return undefined
  return vendors.find((v) => (isSupabaseConfigured ? v.ownerId === session.userId : v.id === session.vendorId))
}
