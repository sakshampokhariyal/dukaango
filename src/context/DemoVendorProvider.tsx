import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  STORAGE_KEY,
  loadVendors,
  parseStoredVendors,
  resetToDemoVendors,
  saveVendors,
  type StorageStatus,
} from '../repositories/vendorRepository'
import type { Vendor } from '../types/vendor'
import { logChanges, logDeletion } from './logChanges'
import { VendorContext, type VendorContextValue } from './vendorContext'

/** Browser storage is read synchronously and reports problems through `status`. */
const ALWAYS_READY = { loading: false, problem: null, dismissProblem: () => {}, reload: () => {} } as const

/** Demo mode: listings live in this browser's storage. */
export function DemoVendorProvider({ children }: { children: ReactNode }) {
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
    async (vendor: Vendor) => {
      const stamped = { ...vendor, updatedAt: new Date().toISOString() }
      const before = vendors.find((v) => v.id === vendor.id)
      commit(before ? vendors.map((v) => (v.id === vendor.id ? stamped : v)) : [stamped, ...vendors])
      logChanges(before, stamped)
      return true
    },
    [vendors, commit],
  )

  const deleteVendor = useCallback(
    async (id: string) => {
      const target = vendors.find((v) => v.id === id)
      commit(vendors.filter((v) => v.id !== id))
      if (target) logDeletion(target)
      return true
    },
    [vendors, commit],
  )

  const resetDemoData = useCallback(() => {
    const fresh = resetToDemoVendors()
    setVendors(fresh)
    setStatus({ kind: 'ok' })
  }, [])

  const value = useMemo<VendorContextValue>(
    () => ({ ...ALWAYS_READY, vendors, status, canPersist, getVendor, saveVendor, deleteVendor, resetDemoData }),
    [vendors, status, canPersist, getVendor, saveVendor, deleteVendor, resetDemoData],
  )

  return <VendorContext value={value}>{children}</VendorContext>
}
