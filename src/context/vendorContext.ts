import { createContext } from 'react'
import type { StorageStatus } from '../repositories/vendorRepository'
import type { Vendor } from '../types/vendor'

export interface VendorContextValue {
  vendors: Vendor[]
  /** State of the demo data in this browser. Always `ok` with Supabase. */
  status: StorageStatus
  /** False when localStorage is blocked or full; edits then only last for this tab. */
  canPersist: boolean
  /** True while the first load from Supabase is running. */
  loading: boolean
  /** The last request to Supabase that failed, until dismissed or retried. */
  problem: 'load' | 'save' | null
  dismissProblem: () => void
  reload: () => void
  getVendor: (id: string) => Vendor | undefined
  /** Resolves to false when the change could not be saved; `problem` is then set. */
  saveVendor: (vendor: Vendor) => Promise<boolean>
  deleteVendor: (id: string) => Promise<boolean>
  /** Demo mode only. */
  resetDemoData: () => void
}

export const VendorContext = createContext<VendorContextValue | null>(null)
