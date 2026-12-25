import { use } from 'react'
import { VendorContext, type VendorContextValue } from '../context/vendorContext'

export function useVendors(): VendorContextValue {
  const context = use(VendorContext)
  if (!context) throw new Error('useVendors must be used inside <VendorProvider>')
  return context
}
