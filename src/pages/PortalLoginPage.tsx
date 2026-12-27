import { ArrowRight, Check, Info, Mic } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { PORTAL_HOME, PORTAL_LOGIN, signIn } from '../auth/session'
import { Shell } from '../components/layout/Layout'
import { LiveSignIn } from '../components/portal/LiveSignIn'
import { PORTAL_THEMES, ADMIN_BUTTON } from '../components/portal/portalTheme'
import { buttonClasses } from '../components/ui/buttonStyles'
import { DEMO_ADMINS, DEMO_STUDENTS, vendorOwnerAccount } from '../data/demoUsers'
import { useVendors } from '../hooks/useVendors'
import type { TranslationKey } from '../i18n/en'
import { useI18n } from '../i18n/useI18n'
import { isSupabaseConfigured } from '../lib/supabase'
import { createId } from '../lib/vendorUtils'
import type { AppUser, Role } from '../types/user'
import { ROLES } from '../types/user'

const COPY: Record<Role, { title: TranslationKey; body: TranslationKey; points: TranslationKey[] }> = {
  student: {
    title: 'login.student.title',
    body: 'land.student.desc',
    points: ['land.student.f1', 'land.student.f2', 'land.student.f3'],
  },
  vendor: {
    title: 'login.vendor.title',
    body: 'land.vendor.desc',
    points: ['land.vendor.f1', 'land.vendor.f2', 'land.vendor.f3'],
  },
  admin: {
    title: 'login.admin.title',
    body: 'land.admin.desc',
    points: ['land.admin.f1', 'land.admin.f2', 'land.admin.f3'],
  },
}

/** Left panel colours per portal. */
const PANEL: Record<Role, string> = {
  student: 'bg-brand-800 text-[#f6f0e2]',
  vendor: 'bg-accent-100 text-ink-900',
  admin: 'bg-[#1f2421] text-[#f6f0e2]',
}

function AccountOption({
  name,
  checked,
  onChange,
  title,
  subtitle,
}: {
  name: string
  checked: boolean
  onChange: () => void
  title: string
  subtitle: string
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition-colors ${
        checked ? 'border-ink-900 bg-sand-50 ring-1 ring-ink-900' : 'border-sand-300 hover:bg-sand-50'
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 accent-ink-900" />
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sand-200 text-sm font-bold text-ink-700">
        {title.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semibold text-ink-900">{title}</span>
        <span className="block truncate text-sm text-ink-500">{subtitle}</span>
      </span>
    </label>
  )
}

/** Demo mode: pick a fictional account, no password. */
function DemoSignIn({ role, destination }: { role: Role; destination: string }) {
  const { t } = useI18n()
  const { vendors } = useVendors()
  const navigate = useNavigate()
  const theme = PORTAL_THEMES[role]
  const groupName = useId()
  const selectId = useId()

  const vendorAccounts = vendors.map(vendorOwnerAccount)
  const accounts: AppUser[] = role === 'student' ? DEMO_STUDENTS : role === 'admin' ? DEMO_ADMINS : vendorAccounts
  const [selectedId, setSelectedId] = useState<string>(() => accounts[0]?.id ?? '')
  const selected = accounts.find((a) => a.id === selectedId) ?? accounts[0]

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!selected) return
    signIn(selected)
    navigate(destination, { replace: true })
  }

  function registerNewBusiness() {
    signIn({ id: createId('vendor-owner'), role: 'vendor', name: t('login.vendor.newName'), email: 'new-vendor@example.com' })
    navigate('/vendor/onboarding?voice=1', { replace: true })
  }

  const submitClass =
    role === 'admin' ? `${ADMIN_BUTTON} h-12 px-6 text-base w-full` : buttonClasses(theme.button, 'lg', 'w-full')

  return (
    <>
      <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-sand-100 px-3.5 py-3 text-sm text-ink-700">
        <Info className="mt-0.5 size-4 shrink-0 text-ink-500" aria-hidden />
        {t('login.demoInfo')}
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        {role === 'vendor' ? (
          <div>
            <label htmlFor={selectId} className="field-label">
              {t('login.vendor.business')}
            </label>
            <select
              id={selectId}
              value={selected?.id ?? ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-sand-300 bg-white px-3 text-[15px] text-ink-900 focus-visible:outline-2 focus-visible:outline-accent-500"
            >
              {vendorAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {selected && <p className="mt-1.5 text-sm text-ink-500">{t('login.demoEmail', { email: selected.email })}</p>}
          </div>
        ) : (
          <fieldset className="flex flex-col gap-2.5">
            <legend className="sr-only">{t('login.account')}</legend>
            {accounts.map((a) => (
              <AccountOption
                key={a.id}
                name={groupName}
                checked={selected?.id === a.id}
                onChange={() => setSelectedId(a.id)}
                title={a.name}
                subtitle={a.email}
              />
            ))}
          </fieldset>
        )}
        <button type="submit" className={submitClass} disabled={!selected}>
          {t('login.continue', { portal: t(theme.nameKey) })}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </form>

      {role === 'vendor' && (
        <div className="mt-6 border-t border-sand-200 pt-6">
          <p className="font-semibold">{t('login.vendor.newTitle')}</p>
          <p className="mt-1 text-sm text-ink-500">{t('login.vendor.newBody')}</p>
          <button type="button" onClick={registerNewBusiness} className={buttonClasses('secondary', 'md', 'mt-3')}>
            <Mic className="size-4" aria-hidden />
            {t('login.vendor.newCta')}
          </button>
        </div>
      )}
    </>
  )
}

export function PortalLoginPage({ role }: { role: Role }) {
  const { t } = useI18n()
  const location = useLocation()
  const theme = PORTAL_THEMES[role]
  const copy = COPY[role]
  const from = (location.state as { from?: string } | null)?.from
  const destination = from?.startsWith(`/${role}/`) ? from : PORTAL_HOME[role]

  return (
    <Shell role={role} minimal>
      <div className="container-page grid gap-6 pt-8 sm:pt-12 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        <section className={`rounded-[1.25rem] p-6 sm:p-9 ${PANEL[role]}`}>
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-current/20 ring-inset">
            <theme.icon className="size-6" aria-hidden />
          </span>
          <p className="mt-6 text-sm font-semibold tracking-[0.16em] uppercase opacity-80">{t(theme.nameKey)}</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t(copy.title)}</h1>
          <p className="mt-4 text-lg leading-relaxed opacity-90">{t(copy.body)}</p>
          <ul className="mt-6 flex flex-col gap-2.5">
            {copy.points.map((key) => (
              <li key={key} className="flex items-start gap-2.5">
                <Check className="mt-1 size-4 shrink-0" aria-hidden />
                <span className="opacity-90">{t(key)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="signin-title" className="card p-6 sm:p-8">
          <h2 id="signin-title" className="text-2xl font-bold">
            {t('login.signIn')}
          </h2>
          <p className="mt-1 text-ink-500">{t(`login.${role}.pick` as TranslationKey)}</p>

          {isSupabaseConfigured ? (
            <LiveSignIn key={role} role={role} destination={destination} />
          ) : (
            <DemoSignIn key={role} role={role} destination={destination} />
          )}

          <nav aria-label={t('login.otherPortals')} className="mt-8 border-t border-sand-200 pt-5 text-sm text-ink-500">
            {t('login.notYou')}{' '}
            {ROLES.filter((r) => r !== role).map((r, i) => (
              <span key={r}>
                {i > 0 && ' · '}
                <Link to={PORTAL_LOGIN[r]} className="font-semibold text-ink-900 underline-offset-2 hover:underline">
                  {t(PORTAL_THEMES[r].nameKey)}
                </Link>
              </span>
            ))}
            {' · '}
            <Link to="/" className="font-semibold text-ink-900 underline-offset-2 hover:underline">
              {t('login.allPortals')}
            </Link>
          </nav>
        </section>
      </div>
    </Shell>
  )
}
