import { DEMO_CONTACT_OVERRIDES, DEMO_WHATSAPP_NUMBER } from '../data/demoContacts'
import { t } from '../i18n/store'
import type { Vendor } from '../types/vendor'

/**
 * Normalises an Indian phone number to WhatsApp's international digit format
 * (country code + number, no symbols). Returns null when the input cannot be
 * a valid mobile number, so callers can hide the contact action.
 *
 * Accepts: "98450 12345", "+91 98450-12345", "091 9845012345", "919845012345".
 */
export function normalizeIndianPhone(raw: string | undefined | null): string | null {
  if (!raw) return null
  let digits = raw.replace(/\D/g, '')
  if (digits.length === 0) return null

  if (digits.length === 13 && digits.startsWith('091')) digits = digits.slice(1)
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10) digits = `91${digits}`

  // Indian mobile numbers are 10 digits starting with 6–9.
  if (!/^91[6-9]\d{9}$/.test(digits)) return null
  return digits
}

export function isValidPhone(raw: string): boolean {
  return normalizeIndianPhone(raw) !== null
}

/** "919845012345" -> "+91 98450 12345" */
export function formatPhoneForDisplay(normalized: string): string {
  const local = normalized.slice(2)
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`
}

/**
 * Resolves the number to use for WhatsApp: the listing's WhatsApp number,
 * then its contact number, then (demo listings only) the configured demo number.
 */
export function getWhatsAppNumber(vendor: Vendor): string | null {
  const candidates = [vendor.whatsappNumber, vendor.contactNumber]
  if (vendor.isDemo) candidates.push(DEMO_CONTACT_OVERRIDES[vendor.id], DEMO_WHATSAPP_NUMBER)
  for (const candidate of candidates) {
    const normalized = normalizeIndianPhone(candidate)
    if (normalized) return normalized
  }
  return null
}

export function getCallNumber(vendor: Vendor): string | null {
  return normalizeIndianPhone(vendor.contactNumber) ?? getWhatsAppNumber(vendor)
}

export function buildEnquiryMessage(vendor: Vendor): string {
  return t('msg.enquiry', { name: vendor.name })
}

/** Builds an official click-to-chat link: https://wa.me/<number>?text=<message> */
export function buildWhatsAppUrl(phone: string, message?: string): string | null {
  const normalized = normalizeIndianPhone(phone)
  if (!normalized) return null
  const base = `https://wa.me/${normalized}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}
