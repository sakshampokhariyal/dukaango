import { requireSupabase } from '../../lib/supabase'
import type { ServiceItem } from '../../types/vendor'

/** A row of `listings`: one priced service on a shop's PriceBoard. */
export interface ListingRow {
  shop_id: string
  id: string
  name: string
  price: number
  unit: string | null
  position: number
}

export function toServices(rows: ListingRow[]): ServiceItem[] {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map((r) => ({ id: r.id, name: r.name, price: Number(r.price), ...(r.unit ? { unit: r.unit } : {}) }))
}

/**
 * Makes a shop's listings match `services`. New and changed rows are written
 * before old ones are removed, so a failure part-way never leaves it without prices.
 */
export async function replaceListings(shopId: string, services: ServiceItem[]): Promise<void> {
  const db = requireSupabase()
  if (services.length > 0) {
    const rows: ListingRow[] = services.map((s, position) => ({
      shop_id: shopId,
      id: s.id,
      name: s.name.slice(0, 120),
      price: s.price,
      unit: s.unit ?? null,
      position,
    }))
    const { error } = await db.from('listings').upsert(rows, { onConflict: 'shop_id,id' })
    if (error) throw error
  }
  let removal = db.from('listings').delete().eq('shop_id', shopId)
  if (services.length > 0) removal = removal.not('id', 'in', `(${services.map((s) => JSON.stringify(s.id)).join(',')})`)
  const { error } = await removal
  if (error) throw error
}
