import type { ActivityEvent } from '../types/activity'

/**
 * SAMPLE activity so the admin feed is not empty on first visit. Always shown
 * with a "Sample" label; real actions in this browser appear above them.
 */
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

export const SAMPLE_ACTIVITY: ActivityEvent[] = [
  { id: 'sample-act-1', type: 'listing-created', actor: 'vendor', vendorId: 'green-leaf-meals', subject: 'Green Leaf Meals', at: hoursAgo(30), isSample: true },
  { id: 'sample-act-2', type: 'prices-updated', actor: 'vendor', vendorId: 'quickprint-xerox', subject: 'QuickPrint Xerox & Stationery', at: hoursAgo(52), isSample: true },
  { id: 'sample-act-3', type: 'listing-rejected', actor: 'admin', vendorId: 'sri-sai-ladies-tailor', subject: 'Sri Sai Ladies Tailor', at: hoursAgo(70), isSample: true },
  { id: 'sample-act-4', type: 'listing-approved', actor: 'admin', vendorId: 'campus-cobbler-kiosk', subject: 'Campus Cobbler Kiosk', at: hoursAgo(118), isSample: true },
]
