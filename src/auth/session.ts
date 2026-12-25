import { useSyncExternalStore } from 'react'
import { createStore, readJSON, writeJSON } from '../repositories/localStore'
import type { AppUser, Role, Session } from '../types/user'

/**
 * Demo session handling, kept apart from the data repositories so it can be
 * replaced by Supabase Auth (supabase.auth.signInWithOtp / getSession) without
 * touching pages.
 *
 * Each portal keeps its own demo session, so one browser can have the student,
 * vendor and admin portals open side by side (handy for demos: change a price
 * as a vendor, watch it update for students).
 *
 * NOTE: this is not security. Anyone can pick any demo account. In production,
 * Supabase Auth identifies the user and Row Level Security enforces who may
 * read or change which rows (e.g. a vendor only their own listing).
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

export function getSession(role: Role): Session | null {
  return store.get()[role] ?? null
}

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

/** Links a vendor session to the listing it just created. */
export function attachVendor(vendorId: string, name: string): void {
  const current = store.get().vendor
  if (!current) return
  write({ ...store.get(), vendor: { ...current, vendorId, name } })
}

export function signOut(role: Role): void {
  write({ ...store.get(), [role]: undefined })
}

export function useSession(role: Role): Session | null {
  const sessions = useSyncExternalStore(store.subscribe, store.get, () => ({}) as Sessions)
  return sessions[role] ?? null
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
