import type { ReactNode } from 'react'
import { isSupabaseConfigured } from '../lib/supabase'
import { DemoVendorProvider } from './DemoVendorProvider'
import { LiveVendorProvider } from './LiveVendorProvider'

/** Shared vendor data for all portals: from Supabase when configured, else this browser's demo data. */
export function VendorProvider({ children }: { children: ReactNode }) {
  const Provider = isSupabaseConfigured ? LiveVendorProvider : DemoVendorProvider
  return <Provider>{children}</Provider>
}
