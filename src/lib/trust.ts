import { t } from '../i18n/store'
import type { Vendor } from '../types/vendor'
import { normalizeIndianPhone } from './whatsapp'

/**
 * Trust Score: a transparent checklist, not a black-box rating. Every point
 * comes from something a student can see on the profile. The levels are:
 *
 *   New listing → Profile complete → Community reviewed → Verified vendor
 *
 * "Verified vendor" needs an in-person check by the Dukaango team. The
 * prototype has no such process, so it can only be simulated (and is labelled
 * as simulated). Demo listings are never shown as genuinely verified.
 */
export type TrustLevel = 'new' | 'profile-complete' | 'community-reviewed' | 'verified'

export interface TrustCheck {
  id: string
  label: string
  hint: string
  points: number
  passed: boolean
}

export interface TrustResult {
  score: number
  level: TrustLevel
  label: string
  checks: TrustCheck[]
  simulatedVerification: boolean
}

export const MIN_PRICED_ITEMS = 3
export const MIN_REVIEWS = 3

const LEVEL_KEYS = {
  new: 'trust.level.new',
  'profile-complete': 'trust.level.profileComplete',
  'community-reviewed': 'trust.level.communityReviewed',
  verified: 'trust.level.verified',
} as const

/** Translated name of a trust level in the current language. */
export function trustLevelLabel(level: TrustLevel): string {
  return t(LEVEL_KEYS[level])
}

export function getTrust(vendor: Vendor): TrustResult {
  const pricedItems = vendor.services.filter((s) => s.name.trim() && s.price >= 0).length
  // Written reviews only: aggregate star counts on demo listings are samples, not reviews.
  const reviewCount = vendor.reviews?.filter((r) => r.text.trim().length > 0).length ?? 0
  const hasContact = Boolean(normalizeIndianPhone(vendor.contactNumber) ?? normalizeIndianPhone(vendor.whatsappNumber))

  const checks: TrustCheck[] = [
    {
      id: 'prices',
      label: t('trust.check.prices', { n: MIN_PRICED_ITEMS }),
      hint: t('trust.hint.prices'),
      points: 25,
      passed: pricedItems >= MIN_PRICED_ITEMS,
    },
    {
      id: 'hours',
      label: t('trust.check.hours'),
      hint: t('trust.hint.hours'),
      points: 15,
      passed: (vendor.hours?.length ?? 0) > 0,
    },
    {
      id: 'details',
      label: t('trust.check.details'),
      hint: t('trust.hint.details'),
      points: 10,
      passed: vendor.description.trim().length >= 60 && vendor.location.trim().length > 0,
    },
    {
      id: 'contact',
      label: t('trust.check.contact'),
      hint: t('trust.hint.contact'),
      points: 15,
      // Demo listings deliberately have no real numbers; they count as listed contact
      // only when the project team configures a demo number.
      passed: hasContact,
    },
    {
      id: 'reviews',
      label: t('trust.check.reviews', { n: MIN_REVIEWS }),
      hint: t('trust.hint.reviews'),
      points: 20,
      passed: reviewCount >= MIN_REVIEWS,
    },
    {
      id: 'verified',
      label: t('trust.check.verified'),
      hint: t('trust.hint.verified'),
      points: 15,
      passed: Boolean(vendor.verification),
    },
  ]

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.points : 0), 0)
  const profileComplete = ['prices', 'hours', 'details'].every((id) => checks.find((c) => c.id === id)?.passed)
  const reviewed = checks.find((c) => c.id === 'reviews')?.passed ?? false

  let level: TrustLevel = 'new'
  if (profileComplete) level = 'profile-complete'
  if (profileComplete && reviewed) level = 'community-reviewed'
  if (profileComplete && vendor.verification) level = 'verified'

  return {
    score,
    level,
    label: trustLevelLabel(level),
    checks,
    simulatedVerification: Boolean(vendor.verification?.simulated),
  }
}

export function isTrusted(vendor: Vendor): boolean {
  const level = getTrust(vendor).level
  return level === 'community-reviewed' || level === 'verified'
}
