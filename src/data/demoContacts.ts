/**
 * Contact configuration for the fictional demo vendors.
 *
 * The demo businesses are not real, so they ship WITHOUT phone numbers — we
 * must not publish made-up numbers that could belong to real people.
 *
 * To demonstrate the WhatsApp flow during a presentation, put a number your
 * team controls (e.g. a team member's phone) in DEMO_WHATSAPP_NUMBER. Every
 * demo listing without its own number will then use it. Accepts formats like
 * "+91 98xxx xxxxx" or a bare 10-digit Indian mobile number.
 *
 * Listings created in the vendor dashboard use the number entered in the form.
 */
export const DEMO_WHATSAPP_NUMBER = ''

/** Optional per-vendor overrides, keyed by demo vendor id. */
export const DEMO_CONTACT_OVERRIDES: Record<string, string> = {}
