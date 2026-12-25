import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../types/user'
import { PORTAL_LOGIN, useSession } from './session'

/**
 * Sends visitors without a session for this portal to its sign-in page, and
 * back here afterwards. A prototype convenience only; see session.ts.
 */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const session = useSession(role)
  const location = useLocation()
  if (!session) {
    return <Navigate to={PORTAL_LOGIN[role]} replace state={{ from: location.pathname + location.search }} />
  }
  return children
}
