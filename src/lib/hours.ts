import { getLocale, t } from '../i18n/store'
import type { OpeningSlot, Vendor } from '../types/vendor'

/** English day names, kept for the speech parser and storage-independent logic. */
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

// 1 Jan 2023 was a Sunday, so day index d maps to 2023-01-(1+d).
const dayDate = (d: number) => new Date(2023, 0, 1 + d)

/** Localised short day name (Mon / ಸೋಮ / सोम) in the current language. */
export function dayShort(d: number): string {
  return new Intl.DateTimeFormat(getLocale(), { weekday: 'short' }).format(dayDate(d))
}

/** Localised full day name (Monday / ಸೋಮವಾರ / सोमवार). */
export function dayLong(d: number): string {
  return new Intl.DateTimeFormat(getLocale(), { weekday: 'long' }).format(dayDate(d))
}
/** Display order: Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

/** "Opens soon" window, in minutes. */
const SOON_MINUTES = 60

export type OpenState = 'open' | 'closing-soon' | 'opens-soon' | 'closed' | 'paused' | 'unknown'

export interface OpenStatus {
  state: OpenState
  label: string
  /** Secondary detail, e.g. "Closes 8:00 PM" or "Opens Mon 9:00 AM". */
  detail?: string
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  // AM/PM is widely used in all three languages on Indian signboards and phones.
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}

/** Compresses [1,2,3,4,5,6] to "Mon–Sat" and [0,1,2,3,4,5,6] to "Every day". */
export function formatDays(days: number[]): string {
  const ordered = WEEK_ORDER.filter((d) => days.includes(d))
  if (ordered.length === 7) return t('hours.everyDay')
  if (ordered.length === 0) return t('hours.noDays')
  const runs: number[][] = []
  for (const d of ordered) {
    const last = runs[runs.length - 1]
    const prev = last?.[last.length - 1]
    const prevIndex = prev === undefined ? -2 : WEEK_ORDER.indexOf(prev as (typeof WEEK_ORDER)[number])
    if (last && WEEK_ORDER.indexOf(d as (typeof WEEK_ORDER)[number]) === prevIndex + 1) last.push(d)
    else runs.push([d])
  }
  return runs
    .map((r) => (r.length >= 3 ? `${dayShort(r[0])}–${dayShort(r[r.length - 1])}` : r.map((d) => dayShort(d)).join(', ')))
    .join(', ')
}

export function formatSlot(slot: OpeningSlot): string {
  return `${formatDays(slot.days)}, ${formatTime(slot.open)} – ${formatTime(slot.close)}`
}

/** One-line summary for cards and lists. */
export function formatHoursSummary(vendor: Vendor): string | undefined {
  if (vendor.hours && vendor.hours.length > 0) return vendor.hours.map(formatSlot).join(' · ')
  return vendor.openingHours
}

/** Per-day rows (Mon first) for the profile's hours table. */
export function weeklySchedule(hours: OpeningSlot[]): { day: number; windows: string[] }[] {
  return WEEK_ORDER.map((day) => ({
    day,
    windows: hours
      .filter((s) => s.days.includes(day))
      .sort((a, b) => toMinutes(a.open) - toMinutes(b.open))
      .map((s) => `${formatTime(s.open)} – ${formatTime(s.close)}`),
  }))
}

/**
 * Open-Now status from the vendor's weekly hours and their manual pause switch.
 * Uses the viewer's device clock (the app assumes devices in India / IST).
 */
export function getOpenStatus(vendor: Vendor, now: Date = new Date()): OpenStatus {
  if (!vendor.isAvailable) {
    return { state: 'paused', label: t('status.paused'), detail: t('status.pausedDetail') }
  }
  const hours = vendor.hours ?? []
  if (hours.length === 0) {
    return { state: 'unknown', label: t('status.unknown'), detail: t('status.unknownDetail') }
  }

  const today = now.getDay()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const todays = hours
    .filter((s) => s.days.includes(today))
    .map((s) => ({ open: toMinutes(s.open), close: toMinutes(s.close), raw: s }))
    .sort((a, b) => a.open - b.open)

  const current = todays.find((s) => minutes >= s.open && minutes < s.close)
  if (current) {
    if (current.close - minutes <= 30) {
      return {
        state: 'closing-soon',
        label: t('status.closingSoon'),
        detail: t('status.closes', { time: formatTime(current.raw.close) }),
      }
    }
    return { state: 'open', label: t('status.open'), detail: t('status.until', { time: formatTime(current.raw.close) }) }
  }

  const laterToday = todays.find((s) => s.open > minutes)
  if (laterToday) {
    if (laterToday.open - minutes <= SOON_MINUTES) {
      return {
        state: 'opens-soon',
        label: t('status.opensSoon'),
        detail: t('status.opensAt', { time: formatTime(laterToday.raw.open) }),
      }
    }
    return {
      state: 'closed',
      label: t('status.closed'),
      detail: t('status.opensToday', { time: formatTime(laterToday.raw.open) }),
    }
  }

  // Look ahead up to a week for the next opening.
  for (let offset = 1; offset <= 7; offset++) {
    const day = (today + offset) % 7
    const next = hours
      .filter((s) => s.days.includes(day))
      .sort((a, b) => toMinutes(a.open) - toMinutes(b.open))[0]
    if (next) {
      const detail =
        offset === 1
          ? t('status.opensTomorrow', { time: formatTime(next.open) })
          : t('status.opensOn', { day: dayShort(day), time: formatTime(next.open) })
      return { state: 'closed', label: t('status.closed'), detail }
    }
  }
  return { state: 'closed', label: t('status.closed') }
}

export function isOpenNow(vendor: Vendor, now?: Date): boolean {
  const { state } = getOpenStatus(vendor, now)
  return state === 'open' || state === 'closing-soon'
}
