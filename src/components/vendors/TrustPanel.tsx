import { Check, ShieldCheck, X } from 'lucide-react'
import { useI18n } from '../../i18n/useI18n'
import { getTrust, trustLevelLabel, type TrustLevel } from '../../lib/trust'
import type { Vendor } from '../../types/vendor'

const LEVELS: TrustLevel[] = ['new', 'profile-complete', 'community-reviewed', 'verified']

/**
 * Solution 1B — Trust Score Badge, explained. Shows the level ladder and the
 * exact checklist behind the score so students can judge it themselves.
 */
export function TrustPanel({ vendor, audience = 'student' }: { vendor: Vendor; audience?: 'student' | 'vendor' }) {
  const { t } = useI18n()
  const trust = getTrust(vendor)
  const currentIndex = LEVELS.indexOf(trust.level)

  return (
    <section aria-labelledby="trust-title" className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="trust-title" className="flex items-center gap-2 text-xl font-bold">
            <ShieldCheck className="size-5 text-brand-600" aria-hidden />
            {t('trust.title')}
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            {audience === 'vendor' ? t('trust.introVendor') : t('trust.introStudent')}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-extrabold text-brand-700 tabular-nums">
            {trust.score}
            <span className="text-base font-semibold text-ink-400">/100</span>
          </p>
        </div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-sand-200" aria-hidden>
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${trust.score}%` }} />
      </div>

      <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LEVELS.map((level, i) => {
          const reached = i <= currentIndex
          const current = i === currentIndex
          return (
            <li
              key={level}
              className={`rounded-xl px-3 py-2 text-xs ring-1 ring-inset ${
                current
                  ? 'bg-brand-700 text-white ring-brand-700'
                  : reached
                    ? 'bg-brand-50 text-brand-800 ring-brand-200'
                    : 'bg-white text-ink-400 ring-sand-200'
              }`}
              aria-current={current ? 'step' : undefined}
            >
              <span className="block font-semibold">{trustLevelLabel(level)}</span>
              <span className={current ? 'text-brand-100' : ''}>{t('trust.levelN', { n: i + 1 })}</span>
            </li>
          )
        })}
      </ol>

      <ul className="mt-5 space-y-2.5">
        {trust.checks.map((c) => (
          <li key={c.id} className="flex items-start gap-3 text-sm">
            <span
              className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${
                c.passed ? 'bg-brand-600 text-white' : 'bg-sand-200 text-ink-400'
              }`}
            >
              {c.passed ? <Check className="size-3.5" aria-hidden /> : <X className="size-3" aria-hidden />}
            </span>
            <span className="flex-1">
              <span className={c.passed ? 'text-ink-900' : 'text-ink-500'}>{c.label}</span>
              {!c.passed && audience === 'vendor' && <span className="block text-xs text-ink-400">{c.hint}</span>}
              <span className="sr-only"> ({c.passed ? t('trust.done') : t('trust.notYet')})</span>
            </span>
            <span className="text-xs font-semibold text-ink-400 tabular-nums">+{c.points}</span>
          </li>
        ))}
      </ul>

      <p className="mt-5 rounded-xl bg-sand-50 px-3 py-2.5 text-xs leading-relaxed text-ink-500 ring-1 ring-sand-200 ring-inset">
        {trust.simulatedVerification ? t('trust.simulatedNote') : t('trust.verifiedNote')}
        {vendor.isDemo && ` ${t('trust.demoNote')}`}
      </p>
    </section>
  )
}
