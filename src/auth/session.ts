import { useSyncExternalStore } from 'react'
import { createStore, readJSON, writeJSON } from '../repositories/localStore'
import { signOutLive, useLiveAuth } from './liveAuth'
import { isSupabaseConfigured } from '../lib/supabase'
import type { AppUser, Role, Session } from '../types/user'

/**
 * Who is signed in to each portal.
 *
 * With Supabase configured, sessions come from liveAuth.ts: one real account per
 * browser, whose role is read from `profiles`. Row Level Security is what protects
 * the data; the checks here only decide which pages to show.
 *
 * Without it, this file keeps demo sessions in localStorage, one per portal, so
 * one browser can have all three open side by side. Anyone can pick any demo
 * account, so that mode is not security.
 */
const SESSIONS_KEY = 'dukaango:sessions'

type Sessions = Partial<Record<Role, Session>>

function parseSession(value: unknown, role: Role): Session | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const v = value as Partial<Session>
  if (typeof v.userId !== 'string' || typeof v.name !== 'string' || v.role !== role) return undefined
  return {
    userId: v.userId,
    role,
    name: v.name,
    vendorId: typeof v.vendorId === 'string' ? v.vendorId : undefined,
    startedAt: typeof v.startedAt === 'string' ? v.startedAt : new Date().toISOString(),
  }
}

function read(): Sessions {
  const raw = readJSON(SESSIONS_KEY)
  if (typeof raw !== 'object' || raw === null) return {}
  const all = raw as Record<string, unknown>
  return {
    student: parseSession(all.student, 'student'),
    vendor: parseSession(all.vendor, 'vendor'),
    admin: parseSession(all.admin, 'admin'),
  }
}

const store = createStore(SESSIONS_KEY, read)

function write(next: Sessions) {
  writeJSON(SESSIONS_KEY, next)
  store.refresh()
}

/** Demo mode only; live mode signs in through LiveSignIn. */
export function signIn(user: AppUser): Session {
  const session: Session = {
    userId: user.id,
    role: user.role,
    name: user.name,
    vendorId: user.vendorId,
    startedAt: new Date().toISOString(),
  }
  write({ ...store.get(), [user.role]: session })
  return session
}

/** Demo mode: links a vendor session to the listing it just created. Live shops carry their owner's id. */
export function attachVendor(vendorId: string, name: string): void {
  const current = store.get().vendor
  if (isSupabaseConfigured || !current) return
  write({ ...store.get(), vendor: { ...current, vendorId, name } })
}

export function signOut(role: Role): void {
  if (isSupabaseConfigured) {
    void signOutLive()
    return
  }
  write({ ...store.get(), [role]: undefined })
}

export function useSession(role: Role): Session | null {
  const sessions = useSyncExternalStore(store.subscribe, store.get, () => ({}) as Sessions)
  const live = useLiveAuth()
  if (isSupabaseConfigured) return live.session?.role === role ? live.session : null
  return sessions[role] ?? null
}

/** False while the stored Supabase session is being checked after a page load. */
export function useAuthReady(): boolean {
  return useLiveAuth().ready
}

/** The portal the current page belongs to, from the URL. Used to label who made a change. */
export function currentPortal(): Role | null {
  const first = window.location.pathname.split('/')[1]
  return first === 'student' || first === 'vendor' || first === 'admin' ? first : null
}

export const PORTAL_HOME: Record<Role, string> = {
  student: '/student/dashboard',
  vendor: '/vendor/dashboard',
  admin: '/admin/dashboard',
}

export const PORTAL_LOGIN: Record<Role, string> = {
  student: '/student/login',
  vendor: '/vendor/login',
  admin: '/admin/login',
}
