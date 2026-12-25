import { isCategoryId } from '../data/categories'
import type { CategoryId } from '../types/vendor'
import { createStore, readJSON, writeJSON } from './localStore'

/**
 * Platform settings managed in the admin portal. For now: categories hidden
 * from the student portal (e.g. while a category is being reviewed).
 * Supabase later: a `categories` table with an `is_visible` column.
 */
const SETTINGS_KEY = 'dukaango:settings'

export interface PlatformSettings {
  hiddenCategories: CategoryId[]
}

function read(): PlatformSettings {
  const parsed = readJSON(SETTINGS_KEY) as Partial<PlatformSettings> | undefined
  const hidden = Array.isArray(parsed?.hiddenCategories) ? parsed.hiddenCategories.filter(isCategoryId) : []
  return { hiddenCategories: hidden }
}

export const settingsStore = createStore(SETTINGS_KEY, read)

export function setCategoryHidden(id: CategoryId, hidden: boolean): void {
  const current = settingsStore.get().hiddenCategories.filter((c) => c !== id)
  writeJSON(SETTINGS_KEY, { hiddenCategories: hidden ? [...current, id] : current })
  settingsStore.refresh()
}
