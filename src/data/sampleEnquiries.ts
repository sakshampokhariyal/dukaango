import type { OrderEnquiry } from '../types/vendor'

/**
 * SAMPLE enquiries shown in the vendor dashboard so the vendor-side view can be
 * demonstrated before any real orders exist. Always rendered with a "Sample" label.
 * Timestamps are relative to page load so the list looks current during a demo.
 */
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

export const SAMPLE_ENQUIRIES: OrderEnquiry[] = [
  {
    id: 'sample-enquiry-1',
    vendorId: 'quickprint-xerox',
    vendorName: 'QuickPrint Xerox & Stationery',
    items: [
      { name: 'B&W print / photocopy', quantity: 60, price: 2, unit: 'per page' },
      { name: 'Spiral binding', quantity: 1, price: 40, unit: 'per book' },
    ],
    total: 160,
    note: 'Lab record — will pick up at 4 pm',
    createdAt: hoursAgo(2),
    isSample: true,
  },
  {
    id: 'sample-enquiry-2',
    vendorId: 'annapoorna-home-tiffins',
    vendorName: 'Annapoorna Home Tiffins',
    items: [{ name: 'Lunch-only monthly plan', quantity: 1, price: 1800, unit: 'per month' }],
    total: 1800,
    note: 'Starting next Monday, PG near the bus stop',
    createdAt: hoursAgo(5),
    isSample: true,
  },
  {
    id: 'sample-enquiry-3',
    vendorId: 'stitch-perfect-tailors',
    vendorName: 'Stitch Perfect Tailors',
    items: [
      { name: 'Trouser hemming', quantity: 2, price: 60, unit: 'per piece' },
      { name: 'Blazer fitting', quantity: 1, price: 350, unit: 'per piece' },
    ],
    total: 470,
    note: 'Needed before placement interviews on Friday',
    createdAt: hoursAgo(26),
    isSample: true,
  },
]
