import type { Vendor } from '../types/vendor'

/** Google Maps link for a vendor's pin, or undefined when it has none. */
export function getMapsUrl(vendor: Vendor): string | undefined {
  if (!vendor.coords) return undefined
  const { lat, lng } = vendor.coords
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
}
