import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLiveAuth } from '../auth/liveAuth'
import { deleteShop, fetchShops, saveShop } from '../repositories/supabase/shops'
import type { Vendor } from '../types/vendor'
import { logChanges, logDeletion } from './logChanges'
import { VendorContext, type VendorContextValue } from './vendorContext'

interface Loaded {
  /** The account this data was loaded for. */
  userId: string
  vendors: Vendor[]
}

/** Keeps unchanged records as the same objects, so a refresh doesn't disturb an open form. */
function reuseUnchanged(previous: Vendor[], next: Vendor[]): Vendor[] {
  const old = new Map(previous.map((v) => [v.id, v]))
  return next.map((v) => {
    const before = old.get(v.id)
    return before && JSON.stringify(before) === JSON.stringify(v) ? before : v
  })
}

const NO_VENDORS: Vendor[] = []

/** Live mode: shops and listings from Supabase, limited to what the signed-in account may see. */
export function LiveVendorProvider({ children }: { children: ReactNode }) {
  const { session } = useLiveAuth()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [problem, setProblem] = useState<VendorContextValue['problem']>(null)
  // Raised by every load and save, so a slow response never replaces newer data.
  const turn = useRef(0)

  // Never show one account's data to the next one signed in on this browser.
  const isCurrent = session !== null && loaded?.userId === session.userId
  const vendors = isCurrent ? loaded.vendors : NO_VENDORS

  const load = useCallback(async () => {
    if (!session) return
    const mine = ++turn.current
    try {
      const next = await fetchShops(session)
      if (mine !== turn.current) return
      setLoaded((prev) => ({
        userId: session.userId,
        vendors: reuseUnchanged(prev?.userId === session.userId ? prev.vendors : [], next),
      }))
      setProblem((p) => (p === 'load' ? null : p))
    } catch (error) {
      if (mine !== turn.current) return
      console.error('Could not load shops', error)
      setProblem('load')
    }
  }, [session])

  // Load on sign-in, and again when the tab regains focus to pick up others' changes.
  useEffect(() => {
    // State is only set after the request resolves.
    void load() // eslint-disable-line react-hooks/set-state-in-effect
    const onFocus = () => void load()
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
    }
  }, [load])

  const getVendor = useCallback((id: string) => vendors.find((v) => v.id === id), [vendors])

  /** Runs a write, then applies its result; on failure reloads what is really stored. */
  const write = useCallback(
    async (action: () => Promise<(current: Vendor[]) => Vendor[]>) => {
      if (!session) return false
      turn.current++
      try {
        const apply = await action()
        turn.current++
        setLoaded((prev) => (prev?.userId === session.userId ? { ...prev, vendors: apply(prev.vendors) } : prev))
        setProblem(null)
        return true
      } catch (error) {
        console.error('Could not save to Supabase', error)
        await load()
        setProblem('save')
        return false
      }
    },
    [session, load],
  )

  const saveVendor = useCallback(
    (vendor: Vendor) =>
      write(async () => {
        const before = vendors.find((v) => v.id === vendor.id)
        const saved = await saveShop(before, vendor)
        logChanges(before, saved)
        return (current) =>
          current.some((v) => v.id === saved.id) ? current.map((v) => (v.id === saved.id ? saved : v)) : [saved, ...current]
      }),
    [vendors, write],
  )

  const deleteVendor = useCallback(
    (id: string) =>
      write(async () => {
        await deleteShop(id)
        const target = vendors.find((v) => v.id === id)
        if (target) logDeletion(target)
        return (current) => current.filter((v) => v.id !== id)
      }),
    [vendors, write],
  )

  const value = useMemo<VendorContextValue>(
    () => ({
      vendors,
      status: { kind: 'ok' },
      canPersist: true,
      loading: session !== null && !isCurrent,
      problem,
      dismissProblem: () => setProblem(null),
      reload: () => {
        setProblem(null)
        void load()
      },
      getVendor,
      saveVendor,
      deleteVendor,
      resetDemoData: () => {},
    }),
    [vendors, session, isCurrent, problem, load, getVendor, saveVendor, deleteVendor],
  )

  return <VendorContext value={value}>{children}</VendorContext>
}
