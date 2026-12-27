import type { AuthError, User } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { requireSupabase, supabase } from '../lib/supabase'
import { fetchProfile } from '../repositories/supabase/profiles'
import type { Role, Session } from '../types/user'

/**
 * Supabase Auth for live mode. One account is signed in per browser, and its
 * role always comes from `profiles`, never from the sign-in form or user metadata.
 */
export interface LiveAuthState {
  /** False until the stored session has been checked. */
  ready: boolean
  session: Session | null
  /** Signed in, but the profile could not be loaded, so no portal can be opened. */
  profileError: boolean
}

let state: LiveAuthState = { ready: supabase === null, session: null, profileError: false }
const listeners = new Set<() => void>()

function setState(next: LiveAuthState) {
  state = next
  listeners.forEach((l) => l())
}

let latest = 0
async function applyUser(user: User | null) {
  const turn = ++latest
  if (!user) {
    setState({ ready: true, session: null, profileError: false })
    return
  }
  // Token refreshes and tab focus repeat the event for the same user.
  if (state.session?.userId === user.id) return
  try {
    const profile = await fetchProfile(user.id)
    if (turn !== latest) return
    const name = profile.fullName || user.email || ''
    setState({
      ready: true,
      session: { userId: user.id, role: profile.role, name, startedAt: user.last_sign_in_at ?? new Date().toISOString() },
      profileError: false,
    })
  } catch (error) {
    if (turn !== latest) return
    console.error('Could not load the profile', error)
    setState({ ready: true, session: null, profileError: true })
  }
}

// Supabase must not be called from inside this callback (it holds the auth lock), hence the timeout.
supabase?.auth.onAuthStateChange((_event, session) => {
  window.setTimeout(() => void applyUser(session?.user ?? null), 0)
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useLiveAuth(): LiveAuthState {
  return useSyncExternalStore(subscribe, () => state)
}

export type AuthProblem = 'invalid' | 'unconfirmed' | 'exists' | 'weak' | 'rate' | 'generic'

function toProblem(error: AuthError): AuthProblem {
  switch (error.code) {
    case 'invalid_credentials':
      return 'invalid'
    case 'email_not_confirmed':
      return 'unconfirmed'
    case 'user_already_exists':
    case 'email_exists':
      return 'exists'
    case 'weak_password':
      return 'weak'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'rate'
    default:
      console.error('Supabase Auth error', error)
      return 'generic'
  }
}

/** Returns null on success. The session then arrives through useLiveAuth. */
export async function signInWithPassword(email: string, password: string): Promise<AuthProblem | null> {
  const { error } = await requireSupabase().auth.signInWithPassword({ email, password })
  return error ? toProblem(error) : null
}

/** Student and vendor accounts only; the database turns any other role into a student. */
export async function signUp(
  role: Exclude<Role, 'admin'>,
  values: { name: string; email: string; password: string },
): Promise<AuthProblem | 'check-email' | null> {
  const { data, error } = await requireSupabase().auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { role, full_name: values.name },
      emailRedirectTo: `${window.location.origin}/${role}/login`,
    },
  })
  if (error) return toProblem(error)
  return data.session ? null : 'check-email'
}

export async function signOutLive(): Promise<void> {
  // Local: signs out this browser, even offline, and leaves other devices alone.
  const { error } = await requireSupabase().auth.signOut({ scope: 'local' })
  if (error) console.error('Sign-out error', error)
}
