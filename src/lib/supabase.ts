import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * The Supabase client, or null when the project isn't configured. Without it the
 * app runs in demo mode on this browser's storage, so a missing variable never
 * breaks the site.
 *
 * Only the publishable key belongs here. Everything in a VITE_ variable is
 * shipped to every visitor; access is enforced by supabase/schema.sql.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? ''
const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? ''

/** False for the unedited placeholder in .env.local as well as for a missing value. */
function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const isSecretKey = publishableKey.startsWith('sb_secret_')
if (isSecretKey) {
  console.error('VITE_SUPABASE_PUBLISHABLE_KEY holds a secret key. Remove it, revoke it in Supabase, and use the publishable key.')
}

export const isSupabaseConfigured = isHttpUrl(url) && publishableKey !== '' && !isSecretKey

export const supabase: SupabaseClient | null = isSupabaseConfigured ? createClient(url, publishableKey) : null

/** For code that only runs in live mode. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}
