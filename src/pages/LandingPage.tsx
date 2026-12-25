import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router'
import { PORTAL_HOME, PORTAL_LOGIN, useSession } from '../auth/session'
import { Shell } from '../components/layout/Layout'
import { PORTAL_THEMES } from '../components/portal/portalTheme'
import { buttonClasses } from '../components/ui/buttonStyles'
import type { TranslationKey } from '../i18n/en'
import { useI18n } from '../i18n/useI18n'
import type { Role } from '../types/user'

interface PortalCardSpec {
  role: Role
  audience: TranslationKey
  description: TranslationKey
  features: TranslationKey[]
  cta: TranslationKey
  /** Card surface: light forest, warm ivory, charcoal. */
  surface: string
  muted: string
  button: string
}

const CARDS: PortalCardSpec[] = [
  {
    role: 'student',
    audience: 'land.student.audience',
    description: 'land.student.desc',
    features: ['land.student.f1', 'land.student.f2', 'land.student.f3'],
    cta: 'land.student.cta',
    surface: 'bg-white text-ink-900 border-sand-200',
    muted: 'text-ink-500',
    button: buttonClasses('primary', 'lg', 'w-full'),
  },
  {
    role: 'vendor',
    audience: 'land.vendor.audience',
    description: 'land.vendor.desc',
    features: ['land.vendor.f1', 'land.vendor.f2', 'land.vendor.f3'],
    cta: 'land.vendor.cta',
    surface: 'bg-[#fdf6e6] text-ink-900 border-accent-200',
    muted: 'text-ink-500',
    button: buttonClasses('accent', 'lg', 'w-full'),
  },
  {
    role: 'admin',
    audience: 'land.admin.audience',
    description: 'land.admin.desc',
    features: ['land.admin.f1', 'land.admin.f2', 'land.admin.f3'],
    cta: 'land.admin.cta',
    surface: 'bg-[#1f2421] text-[#f6f0e2] border-[#1f2421]',
    muted: 'text-[#cfc9bb]',
    button:
      'inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f6f0e2] px-6 text-base font-semibold text-ink-900 transition-all hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6f0e2] active:scale-[0.98]',
  },
]

const BAR: Record<Role, string> = {
  student: 'bg-brand-600',
  vendor: 'bg-accent-500',
  admin: 'bg-[#f6f0e2]/40',
}

const ICON_TILE: Record<Role, string> = {
  student: 'bg-brand-50 text-brand-700 ring-brand-200',
  vendor: 'bg-accent-100 text-accent-700 ring-accent-300',
  admin: 'bg-white/10 text-[#f6f0e2] ring-white/20',
}

function PortalCard({ spec }: { spec: PortalCardSpec }) {
  const { t } = useI18n()
  const session = useSession(spec.role)
  const theme = PORTAL_THEMES[spec.role]
  const signedIn = session !== null
  const titleId = `portal-${spec.role}-title`
  return (
    <li className={`relative flex flex-col overflow-hidden rounded-[1.25rem] border shadow-card ${spec.surface}`}>
      <div aria-hidden className={`h-1.5 ${BAR[spec.role]}`} />
      <section aria-labelledby={titleId} className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${ICON_TILE[spec.role]}`}>
            <theme.icon className="size-6" aria-hidden />
          </span>
          <div>
            <h2 id={titleId} className="text-2xl font-bold">
              {t(theme.nameKey)}
            </h2>
            <p className={`text-sm font-medium ${spec.muted}`}>{t(spec.audience)}</p>
          </div>
        </div>
        <p className="mt-5 text-[17px] leading-relaxed">{t(spec.description)}</p>
        <ul className="mt-5 flex flex-col gap-2.5 text-[15px]">
          {spec.features.map((key) => (
            <li key={key} className="flex items-start gap-2.5">
              <Check className={`mt-0.5 size-4 shrink-0 ${spec.role === 'admin' ? 'text-[#f6f0e2]' : spec.role === 'vendor' ? 'text-accent-600' : 'text-brand-600'}`} aria-hidden />
              <span className={spec.muted}>{t(key)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-7">
          <Link to={signedIn ? PORTAL_HOME[spec.role] : PORTAL_LOGIN[spec.role]} className={spec.button}>
            {session ? t('land.continueAs', { name: session.name }) : t(spec.cta)}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </li>
  )
}

/** Thin contour lines, a quiet nod to neighbourhood streets. Purely decorative. */
function Contours() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-sand-300" preserveAspectRatio="none" viewBox="0 0 1200 600" fill="none">
      <path d="M-40 520C120 380 160 160 80 -20" stroke="currentColor" strokeWidth="1.25" />
      <path d="M-80 600C110 420 210 180 150 -20" stroke="currentColor" strokeWidth="1.25" />
      <path d="M1260 80C1080 160 1020 360 1110 640" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  )
}

export function LandingPage() {
  const { t } = useI18n()
  const steps: { n: string; title: TranslationKey; body: TranslationKey }[] = [
    { n: '01', title: 'land.flow.1.title', body: 'land.flow.1.body' },
    { n: '02', title: 'land.flow.2.title', body: 'land.flow.2.body' },
    { n: '03', title: 'land.flow.3.title', body: 'land.flow.3.body' },
  ]
  return (
    <Shell>
      <section className="relative isolate overflow-hidden">
        <Contours />
        <div className="container-page pt-8 pb-8 text-center sm:pt-20 sm:pb-16">
          <p className="text-xs font-semibold tracking-[0.16em] text-brand-600 uppercase sm:text-sm sm:tracking-[0.18em]">{t('land.eyebrow')}</p>
          <h1 className="mx-auto mt-3 max-w-4xl text-[2.35rem] leading-[1.05] font-extrabold text-[#183c2e] sm:mt-4 sm:text-6xl lg:text-7xl">
            {t('land.title')}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-500 sm:mt-6 sm:text-xl">{t('land.subtitle')}</p>
        </div>
      </section>

      <section aria-labelledby="choose-title" className="container-page">
        <h2 id="choose-title" className="mb-5 text-center font-sans text-sm font-semibold tracking-[0.18em] text-ink-500 uppercase">
          {t('land.choose')}
        </h2>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {CARDS.map((spec) => (
            <PortalCard key={spec.role} spec={spec} />
          ))}
        </ul>
        <p className="mt-5 text-center text-sm text-ink-500">{t('land.demoNote')}</p>
      </section>

      <section aria-labelledby="flow-title" className="container-page pt-20">
        <div className="rounded-[1.25rem] border border-sand-200 bg-sand-100/60 px-5 py-8 sm:px-10">
          <h2 id="flow-title" className="text-center text-2xl font-bold sm:text-3xl">
            {t('land.flow.title')}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-ink-500">{t('land.flow.body')}</p>
          <ol className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="border-t border-sand-300 pt-4">
                <span className="font-display text-sm font-bold text-brand-600">{s.n}</span>
                <h3 className="mt-1 font-sans text-lg font-bold">{t(s.title)}</h3>
                <p className="mt-1 text-[15px] text-ink-500">{t(s.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </Shell>
  )
}
