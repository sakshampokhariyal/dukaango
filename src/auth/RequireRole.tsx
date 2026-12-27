import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../types/user'
import { LoadingNote } from '../components/portal/LiveStatus'
import { PORTAL_LOGIN, useAuthReady, useSession } from './session'

/**
 * Opens a portal only to an account with its role. Everyone else goes to that
 * portal's sign-in page (and back here afterwards), including accounts signed in
 * with another role.
 */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const session = useSession(role)
  const ready = useAuthReady()
  const location = useLocation()
  if (!ready) return <LoadingNote />
  if (!session) {
    return <Navigate to={PORTAL_LOGIN[role]} replace state={{ from: location.pathname + location.search }} />
  }
  return children
}
