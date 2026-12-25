import type { ServiceItem, Vendor } from '../types/vendor'
import { t } from '../i18n/store'
import { formatPrice, formatUnit } from './vendorUtils'

export interface CartLine {
  service: ServiceItem
  quantity: number
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.service.price * l.quantity, 0)
}

/** True for prices that are only a starting point (e.g. repairs), so totals are estimates. */
export function isStartingPrice(service: ServiceItem): boolean {
  return /start|from/i.test(service.unit ?? '')
}

/**
 * The pre-filled WhatsApp message in the current language. Product names stay
 * exactly as the vendor listed them; quantities and ₹ amounts use Latin digits
 * so they read the same on every phone. English example:
 *   Hi Ravi Stationery! I'd like to order:
 *   • 2 × Notebook — ₹80
 *   Total: ₹80
 *   Please confirm availability.
 */
export function buildOrderMessage(vendor: Vendor, lines: CartLine[], note?: string): string {
  const estimate = lines.some((l) => isStartingPrice(l.service))
  const rows = lines.map((l) => {
    const lineTotal = formatPrice(l.service.price * l.quantity)
    const unit = l.service.unit && !isStartingPrice(l.service) ? ` (${formatUnit(l.service.unit)})` : ''
    const starting = isStartingPrice(l.service) ? ` (${t('msg.startingPrice')})` : ''
    return `• ${l.quantity} × ${l.service.name}${unit} — ${lineTotal}${starting}`
  })
  const parts = [
    t('msg.greeting', { name: vendor.name }),
    ...rows,
    `${estimate ? t('msg.estimatedTotal') : t('msg.total')}: ${formatPrice(cartTotal(lines))}`,
  ]
  if (note?.trim()) parts.push(`${t('msg.note')}: ${note.trim()}`)
  parts.push(t('msg.confirm'), t('msg.sentVia'))
  return parts.join('\n')
}

/**
 * WhatsApp click-to-chat. With a number it opens that chat; without one,
 * https://wa.me/?text= lets the student pick who to send it to — so demo
 * listings never need a made-up phone number.
 */
export function buildOrderUrl(message: string, phone: string | null): string {
  const text = encodeURIComponent(message)
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`
}
