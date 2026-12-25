import { createContext } from 'react'
import type { StorageStatus } from '../repositories/vendorRepository'
import type { Vendor } from '../types/vendor'

export interface VendorContextValue {
  vendors: Vendor[]
  status: StorageStatus
  /** False when localStorage is blocked or full; edits then only last for this tab. */
  canPersist: boolean
  getVendor: (id: string) => Vendor | undefined
  saveVendor: (vendor: Vendor) => void
  deleteVendor: (id: string) => void
  resetDemoData: () => void
}

export const VendorContext = createContext<VendorContextValue | null>(null)
