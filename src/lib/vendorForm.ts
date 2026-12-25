import { t } from '../i18n/store'
import { toLatinDigits } from '../i18n/digits'
import type { CategoryId, OpeningSlot, Vendor } from '../types/vendor'
import { isValidTime } from './hours'
import { getCategory } from '../data/categories'
import { isValidPhone } from './whatsapp'
import { createId } from './vendorUtils'

/** Form values keep prices as strings so partially typed input isn't lost. */
export interface ServiceRow {
  id: string
  name: string
  price: string
  unit: string
}

export interface HoursRow {
  id: string
  days: number[]
  open: string
  close: string
}

export interface VendorFormValues {
  name: string
  category: CategoryId | ''
  shortDescription: string
  description: string
  location: string
  hours: HoursRow[]
  contactNumber: string
  whatsappNumber: string
  image: string
  priceUnit: string
  isAvailable: boolean
  isStudentFriendly: boolean
  studentOffer: string
  tags: string
  services: ServiceRow[]
}

export type FieldErrors = Partial<Record<keyof VendorFormValues, string>>
export type ServiceErrors = Record<string, { name?: string; price?: string }>
export type HoursErrors = Record<string, string>

export interface ValidationResult {
  fields: FieldErrors
  services: ServiceErrors
  hours: HoursErrors
  isValid: boolean
}

export const LIMITS = {
  name: 80,
  shortDescription: 140,
  description: 1200,
  location: 140,
} as const

export function emptyServiceRow(): ServiceRow {
  return { id: createId('svc'), name: '', price: '', unit: '' }
}

export function emptyHoursRow(): HoursRow {
  return { id: createId('hrs'), days: [1, 2, 3, 4, 5, 6], open: '09:00', close: '20:00' }
}

export function slotToRow(slot: OpeningSlot): HoursRow {
  return { id: createId('hrs'), days: [...slot.days], open: slot.open, close: slot.close }
}

export function emptyFormValues(): VendorFormValues {
  return {
    name: '',
    category: '',
    shortDescription: '',
    description: '',
    location: '',
    hours: [emptyHoursRow()],
    contactNumber: '',
    whatsappNumber: '',
    image: '',
    priceUnit: '',
    isAvailable: true,
    isStudentFriendly: false,
    studentOffer: '',
    tags: '',
    services: [emptyServiceRow()],
  }
}

export function vendorToFormValues(vendor: Vendor): VendorFormValues {
  return {
    name: vendor.name,
    category: vendor.category,
    shortDescription: vendor.shortDescription,
    description: vendor.description,
    location: vendor.location,
    hours: (vendor.hours ?? []).map(slotToRow),
    contactNumber: vendor.contactNumber ?? '',
    whatsappNumber: vendor.whatsappNumber ?? '',
    image: vendor.image ?? '',
    priceUnit: vendor.priceUnit ?? '',
    isAvailable: vendor.isAvailable,
    isStudentFriendly: vendor.isStudentFriendly,
    studentOffer: vendor.studentOffer ?? '',
    tags: vendor.tags.join(', '),
    services:
      vendor.services.length > 0
        ? vendor.services.map((s) => ({ id: s.id, name: s.name, price: String(s.price), unit: s.unit ?? '' }))
        : [emptyServiceRow()],
  }
}

export function parsePrice(value: string): number | null {
  // Accept Kannada (೦-೯) and Devanagari (०-९) digits typed on Indic keyboards.
  const trimmed = toLatinDigits(value.trim())
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null
  const n = Number(trimmed)
  return Number.isFinite(n) && n <= 1_000_000 ? n : null
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

/** A row the user hasn't touched at all is ignored rather than flagged. */
function isBlankRow(row: ServiceRow): boolean {
  return !row.name.trim() && !row.price.trim() && !row.unit.trim()
}

export function validateVendorForm(values: VendorFormValues): ValidationResult {
  const fields: FieldErrors = {}
  const services: ServiceErrors = {}
  const hours: HoursErrors = {}

  const name = values.name.trim()
  if (!name) fields.name = t('val.nameRequired')
  else if (name.length < 3) fields.name = t('val.nameShort')
  else if (name.length > LIMITS.name) fields.name = t('val.tooLong', { n: LIMITS.name })

  if (!values.category) fields.category = t('val.category')

  const short = values.shortDescription.trim()
  if (!short) fields.shortDescription = t('val.summaryRequired')
  else if (short.length > LIMITS.shortDescription)
    fields.shortDescription = t('val.tooLong', { n: LIMITS.shortDescription })

  const description = values.description.trim()
  if (!description) fields.description = t('val.descriptionRequired')
  else if (description.length < 20) fields.description = t('val.descriptionShort')
  else if (description.length > LIMITS.description)
    fields.description = t('val.tooLong', { n: LIMITS.description })

  const location = values.location.trim()
  if (!location) fields.location = t('val.location')
  else if (location.length > LIMITS.location) fields.location = t('val.tooLong', { n: LIMITS.location })

  for (const row of values.hours) {
    if (row.days.length === 0) hours[row.id] = t('val.hoursDays')
    else if (!isValidTime(row.open) || !isValidTime(row.close)) hours[row.id] = t('val.hoursTimes')
    else if (row.close <= row.open) hours[row.id] = t('val.hoursOrder')
  }

  if (values.contactNumber.trim() && !isValidPhone(values.contactNumber))
    fields.contactNumber = t('val.phone')
  if (values.whatsappNumber.trim() && !isValidPhone(values.whatsappNumber))
    fields.whatsappNumber = t('val.phone')

  // A web address, or a photo uploaded in the editor (stored as a compressed data URL).
  if (values.image.trim() && !isHttpUrl(values.image.trim()) && !values.image.startsWith('data:image/'))
    fields.image = t('val.image')

  const filledRows = values.services.filter((row) => !isBlankRow(row))
  if (filledRows.length === 0) {
    fields.services = t('val.servicesRequired')
  }
  for (const row of filledRows) {
    const rowErrors: { name?: string; price?: string } = {}
    if (!row.name.trim()) rowErrors.name = t('val.itemName')
    if (!row.price.trim()) rowErrors.price = t('val.itemPrice')
    else if (parsePrice(row.price) === null) rowErrors.price = t('val.itemPriceFormat')
    if (rowErrors.name || rowErrors.price) services[row.id] = rowErrors
  }

  if (values.isStudentFriendly && values.category && !fields.services && Object.keys(services).length === 0) {
    const prices = filledRows.map((r) => parsePrice(r.price) ?? Infinity).filter((p) => p > 0)
    const start = prices.length > 0 ? Math.min(...prices) : 0
    const { studentFriendlyMaxPrice } = getCategory(values.category)
    if (start > studentFriendlyMaxPrice && !values.studentOffer.trim()) {
      fields.studentOffer = t('val.studentOffer', { price: start, max: studentFriendlyMaxPrice })
    }
  }

  return {
    fields,
    services,
    hours,
    isValid:
      Object.keys(fields).length === 0 && Object.keys(services).length === 0 && Object.keys(hours).length === 0,
  }
}

/** Converts validated form values into a Vendor, preserving fields the form doesn't edit. */
export function formValuesToVendor(values: VendorFormValues, existing?: Vendor): Vendor {
  const services = values.services
    .filter((row) => !isBlankRow(row))
    .map((row) => ({
      id: row.id,
      name: row.name.trim(),
      price: parsePrice(row.price) ?? 0,
      ...(row.unit.trim() ? { unit: row.unit.trim() } : {}),
    }))

  const trimmedOrUndefined = (v: string) => (v.trim() ? v.trim() : undefined)
  const name = values.name.trim()
  const priceKey = (list: { name: string; price: number; unit?: string }[]) =>
    JSON.stringify(list.map((s) => [s.name, s.price, s.unit ?? '']))
  const pricesChanged = !existing || priceKey(existing.services) !== priceKey(services)

  return {
    // Fields not editable in the form (e.g. sample ratings) are carried over.
    ...existing,
    id: existing?.id ?? createId(name),
    slug: existing?.slug,
    name,
    category: values.category || 'other',
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim(),
    location: values.location.trim(),
    // The pin belongs to the saved area note; a changed note would leave it pointing at the wrong place.
    coords: existing?.location === values.location.trim() ? existing.coords : undefined,
    hours: values.hours.map((r) => ({ days: [...r.days].sort((a, b) => a - b), open: r.open, close: r.close })),
    // Structured hours replace any legacy free-text hours once the vendor saves.
    openingHours: undefined,
    contactNumber: trimmedOrUndefined(values.contactNumber),
    whatsappNumber: trimmedOrUndefined(values.whatsappNumber),
    image: trimmedOrUndefined(values.image),
    priceUnit: trimmedOrUndefined(values.priceUnit),
    // Always derived from the service list so it can't drift out of date.
    priceFrom: undefined,
    isAvailable: values.isAvailable,
    isStudentFriendly: values.isStudentFriendly,
    studentOffer: values.isStudentFriendly ? trimmedOrUndefined(values.studentOffer) : undefined,
    tags: values.tags
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
    services,
    pricesUpdatedAt: pricesChanged ? new Date().toISOString() : existing?.pricesUpdatedAt,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    isDemo: existing?.isDemo ?? false,
  }
}
