import type { AppUser } from '../types/user'

/**
 * FICTIONAL demo accounts for the prototype sign-in pages. No passwords: the
 * demo sign-in only records which role this browser is using. Real accounts
 * will come from Supabase Auth. E-mails use the reserved example.com domain.
 *
 * Vendor accounts are not listed here: each listing gets a demo owner account
 * on the vendor sign-in page (see vendorOwnerAccount), so new listings work too.
 */
export const DEMO_STUDENTS: AppUser[] = [
  { id: 'student-ananya', role: 'student', name: 'Ananya R', email: 'ananya.student@example.com' },
  { id: 'student-karthik', role: 'student', name: 'Karthik M', email: 'karthik.student@example.com' },
]

export const DEMO_ADMINS: AppUser[] = [
  { id: 'admin-team', role: 'admin', name: 'Dukaango Admin', email: 'admin@example.com' },
]

export function vendorOwnerAccount(vendor: { id: string; name: string }): AppUser {
  return {
    id: `vendor-owner-${vendor.id}`,
    role: 'vendor',
    name: vendor.name,
    email: `${vendor.id}@example.com`,
    vendorId: vendor.id,
  }
}
