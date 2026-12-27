import { requireSupabase } from '../../lib/supabase'
import type { Role } from '../../types/user'

export interface Profile {
  id: string
  role: Role
  fullName: string
}

/** The signed-in user's profile. Its role is the only one the app trusts. */
export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await requireSupabase().from('profiles').select('id, role, full_name').eq('id', userId).single()
  if (error) throw error
  return { id: data.id, role: data.role, fullName: data.full_name }
}
