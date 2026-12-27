import { requireSupabase } from '../../lib/supabase'
import type { OrderEnquiry } from '../../types/vendor'

/** Records a hand-off to WhatsApp. The database sets student_id from the signed-in user. */
export async function insertQuickOrder(order: OrderEnquiry): Promise<void> {
  const { error } = await requireSupabase().from('quick_orders').insert({
    shop_id: order.vendorId,
    shop_name: order.vendorName,
    items: order.items,
    total: order.total,
    note: order.note ?? null,
  })
  if (error) throw error
}

/** All orders for an admin (RLS limits a student to their own). */
export async function countQuickOrders(): Promise<number> {
  const { count, error } = await requireSupabase().from('quick_orders').select('id', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}
