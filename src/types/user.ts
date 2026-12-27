/**
 * Users and roles. Each person uses exactly one portal. With Supabase these are
 * Auth users plus their row in `profiles`, and Row Level Security decides what
 * each role may read or write. Frontend checks are not a security boundary.
 */
export type Role = 'student' | 'vendor' | 'admin'

export const ROLES: Role[] = ['student', 'vendor', 'admin']

export interface AppUser {
  id: string
  role: Role
  name: string
  /** Demo e-mail shown on the sign-in page. Never a real address. */
  email: string
  /** Vendor accounts only: the listing this account owns. */
  vendorId?: string
}

/** The signed-in user for this browser. */
export interface Session {
  userId: string
  role: Role
  name: string
  /** Demo mode only; see useOwnVendor for a vendor's shop in either mode. */
  vendorId?: string
  startedAt: string
}
