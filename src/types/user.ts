/**
 * Users and roles. Each person uses exactly one portal. In production these map
 * to Supabase Auth users plus a `profiles` table (id, role, name, vendor_id), and
 * Row Level Security decides what each role may read or write. The checks in
 * the frontend are for the prototype only, not a security boundary.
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

/** The signed-in user for this browser (demo sign-in, kept in localStorage). */
export interface Session {
  userId: string
  role: Role
  name: string
  vendorId?: string
  startedAt: string
}
