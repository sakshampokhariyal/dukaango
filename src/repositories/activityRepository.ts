import { SAMPLE_ACTIVITY } from '../data/sampleActivity'
import { isSupabaseConfigured } from '../lib/supabase'
import { createId } from '../lib/vendorUtils'
import type { ActivityEvent } from '../types/activity'
import { createStore, readJSON, removeKey, writeJSON } from './localStore'

/**
 * Recent platform activity for the admin portal: real actions taken in this
 * browser (price changes, approvals, enquiries), plus a few labelled samples.
 * Still per browser with Supabase connected (without the samples); a shared feed
 * needs an `activity_log` table written by database triggers.
 */
const ACTIVITY_KEY = 'dukaango:activity'
const MAX_EVENTS = 100

function isEvent(value: unknown): value is ActivityEvent {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.id === 'string' && typeof v.type === 'string' && typeof v.subject === 'string' && typeof v.at === 'string'
}

function readLocal(): ActivityEvent[] {
  const parsed = readJSON(ACTIVITY_KEY)
  return Array.isArray(parsed) ? parsed.filter(isEvent) : []
}

function readAll(): ActivityEvent[] {
  return [...readLocal(), ...(isSupabaseConfigured ? [] : SAMPLE_ACTIVITY)].sort((a, b) => b.at.localeCompare(a.at))
}

export const activityStore = createStore(ACTIVITY_KEY, readAll)

export function logActivity(event: Omit<ActivityEvent, 'id' | 'at' | 'isSample'>): void {
  const entry: ActivityEvent = { ...event, id: createId('act'), at: new Date().toISOString(), isSample: false }
  writeJSON(ACTIVITY_KEY, [entry, ...readLocal()].slice(0, MAX_EVENTS))
  activityStore.refresh()
}

export function clearActivity(): void {
  removeKey(ACTIVITY_KEY)
  activityStore.refresh()
}
