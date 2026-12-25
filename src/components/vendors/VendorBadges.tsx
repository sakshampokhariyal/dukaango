import { BadgeCheck, GraduationCap, ShieldCheck, ShieldQuestion, Star, Users } from 'lucide-react'
import { useNow } from '../../hooks/useNow'
import { useI18n } from '../../i18n/useI18n'
import { getOpenStatus, type OpenState } from '../../lib/hours'
import { getRatingSummary } from '../../lib/reviews'
import { getTrust, type TrustLevel } from '../../lib/trust'
import { getStudentFriendlyReasons } from '../../lib/vendorUtils'
import type { Vendor } from '../../types/vendor'
import { Badge } from '../ui/Badge'

const OPEN_TONE: Record<OpenState, { tone: 'success' | 'accent' | 'muted' | 'neutral'; dot: string }> = {
  open: { tone: 'success', dot: 'bg-emerald-500' },
  'closing-soon': { tone: 'accent', dot: 'bg-accent-500' },
  'opens-soon': { tone: 'accent', dot: 'bg-accent-500' },
  closed: { tone: 'muted', dot: 'bg-ink-400' },
  paused: { tone: 'muted', dot: 'bg-red-400' },
  unknown: { tone: 'neutral', dot: 'bg-ink-400' },
}

/** Live Open now / Opens soon / Closed status computed from the vendor's weekly hours. */
export function OpenStatusBadge({ vendor, showDetail = false }: { vendor: Vendor; showDetail?: boolean }) {
  useI18n() // re-render on language change; labels come from the shared translator
  const now = useNow()
  const status = getOpenStatus(vendor, now)
  const { tone, dot } = OPEN_TONE[status.state]
  return (
    <Badge
      tone={tone}
      title={status.detail}
      icon={
        <span aria-hidden className={`size-1.5 rounded-full ${dot} ${status.state === 'open' ? 'animate-pulse' : ''}`} />
      }
    >
      {status.label}
      {showDetail && status.detail && <span className="font-medium opacity-80"> · {status.detail}</span>}
    </Badge>
  )
}

const TRUST_STYLE: Record<TrustLevel, { tone: 'brand' | 'info' | 'muted' | 'success'; icon: typeof ShieldCheck }> = {
  new: { tone: 'muted', icon: ShieldQuestion },
  'profile-complete': { tone: 'info', icon: ShieldCheck },
  'community-reviewed': { tone: 'brand', icon: Users },
  verified: { tone: 'success', icon: BadgeCheck },
}

/** Trust Score badge. Simulated verification is always labelled as such. */
export function TrustBadge({ vendor, compact = false }: { vendor: Vendor; compact?: boolean }) {
  const { t } = useI18n()
  const trust = getTrust(vendor)
  const { tone, icon: Icon } = TRUST_STYLE[trust.level]
  const label = trust.level === 'verified' && trust.simulatedVerification ? t('trust.verifiedSimulated') : trust.label
  return (
    <Badge
      tone={tone}
      icon={<Icon className="size-3.5" aria-hidden />}
      title={t('trust.badgeTitle', { score: trust.score, label })}
    >
      {label}
      {!compact && <span className="font-medium opacity-75"> · {trust.score}</span>}
    </Badge>
  )
}

export function StudentFriendlyBadge({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const reasons = getStudentFriendlyReasons(vendor)
  if (reasons.length === 0) return null
  return (
    <Badge tone="accent" icon={<GraduationCap className="size-3.5" aria-hidden />} title={reasons.join(' ')}>
      {t('badge.studentFriendly')}
    </Badge>
  )
}

interface RatingProps {
  vendor: Vendor
  className?: string
  showCount?: boolean
}

/** Average of sample ratings and reviews added in this browser; samples are labelled. */
export function Rating({ vendor, className = '', showCount = true }: RatingProps) {
  const { t } = useI18n()
  const summary = getRatingSummary(vendor)
  if (!summary) {
    return <span className={`text-sm text-ink-400 ${className}`}>{t('rating.none')}</span>
  }
  const average = summary.average.toFixed(1)
  return (
    <span
      className={`inline-flex items-center gap-1 text-sm ${className}`}
      aria-label={
        summary.allSample
          ? t('rating.ariaSample', { average, count: summary.count })
          : t('rating.aria', { average, count: summary.count })
      }
    >
      <Star className="size-4 fill-accent-400 text-accent-400" aria-hidden />
      <span className="font-semibold text-ink-900">{average}</span>
      {showCount && <span className="text-ink-500">({summary.count})</span>}
      {summary.allSample && <span className="text-xs text-ink-400">· {t('rating.sample')}</span>}
    </span>
  )
}
