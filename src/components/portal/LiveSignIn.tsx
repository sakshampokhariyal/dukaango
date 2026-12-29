import { ArrowRight, LogOut, MailCheck } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { signInWithPassword, signUp, useLiveAuth, type AuthProblem } from '../../auth/liveAuth'
import { PORTAL_HOME, signOut } from '../../auth/session'
import type { TranslationKey } from '../../i18n/en'
import { useI18n } from '../../i18n/useI18n'
import type { Role } from '../../types/user'
import { buttonClasses } from '../ui/buttonStyles'
import { ADMIN_BUTTON, PORTAL_THEMES } from './portalTheme'

const MIN_PASSWORD = 8

const PROBLEM_TEXT: Record<AuthProblem, TranslationKey> = {
  invalid: 'auth.err.invalid',
  unconfirmed: 'auth.err.unconfirmed',
  exists: 'auth.err.exists',
  weak: 'auth.err.weak',
  rate: 'auth.err.rate',
  generic: 'auth.err.generic',
}

/** E-mail and password sign-in through Supabase. Students and vendors can also sign up; admins cannot. */
export function LiveSignIn({ role, destination }: { role: Role; destination: string }) {
  const { t } = useI18n()
  const { ready, session, profileError } = useLiveAuth()
  const theme = PORTAL_THEMES[role]
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<AuthProblem | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const id = useId()
  const signingUp = mode === 'sign-up' && role !== 'admin'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setSubmitted(true)
    setProblem(null)
    const result =
      mode === 'sign-up' && role !== 'admin'
        ? await signUp(role, { name: name.trim(), email: email.trim(), password })
        : await signInWithPassword(email.trim(), password)
    setBusy(false)
    if (result === 'check-email') setCheckEmail(true)
    else setProblem(result)
  }

  if (!ready) return <p className="mt-6 text-ink-500" role="status">{t('live.loading')}</p>
  if (session?.role === role) return <Navigate to={destination} replace />
  // Any account can sign in on any portal's form, and goes to the portal its profile allows.
  if (session && submitted) return <Navigate to={PORTAL_HOME[session.role]} replace />

  const submitClass =
    role === 'admin' ? `${ADMIN_BUTTON} h-12 px-6 text-base w-full` : buttonClasses(theme.button, 'lg', 'w-full')

  // One account has one role: a student account can't open the vendor portal, and so on.
  if (session) {
    const own = t(PORTAL_THEMES[session.role].nameKey)
    return (
      <div className="mt-6 flex flex-col gap-4">
        <p role="alert" className="rounded-xl border border-accent-300 bg-accent-50 px-4 py-3 text-[15px]">
          {t('auth.wrongRole', { name: session.name, own, portal: t(theme.nameKey) })}
        </p>
        <Link to={PORTAL_HOME[session.role]} className={buttonClasses('primary', 'lg', 'w-full')}>
          {t('login.continue', { portal: own })}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
        <button type="button" onClick={() => signOut(session.role)} className={buttonClasses('secondary', 'lg', 'w-full')}>
          <LogOut className="size-4" aria-hidden />
          {t('acct.signOut')}
        </button>
      </div>
    )
  }

  if (checkEmail) {
    return (
      <div role="status" className="mt-6 flex flex-col items-start gap-4">
        <p className="flex items-start gap-3 rounded-xl bg-brand-50 px-4 py-3 text-[15px] text-brand-800">
          <MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          {t('auth.checkEmail', { email: email.trim() })}
        </p>
        <button
          type="button"
          onClick={() => {
            setCheckEmail(false)
            setMode('sign-in')
            setPassword('')
          }}
          className={buttonClasses('secondary', 'md')}
        >
          {t('auth.backToSignIn')}
        </button>
      </div>
    )
  }

  return (
    <>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        {signingUp && (
          <div>
            <label htmlFor={`${id}-name`} className="field-label">
              {t('auth.name')}
            </label>
            <input
              id={`${id}-name`}
              className="field-input mt-1.5"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={80}
              required
            />
          </div>
        )}
        <div>
          <label htmlFor={`${id}-email`} className="field-label">
            {t('auth.email')}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            className="field-input mt-1.5"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label htmlFor={`${id}-password`} className="field-label">
            {t('auth.password')}
          </label>
          <input
            id={`${id}-password`}
            type="password"
            className="field-input mt-1.5"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signingUp ? 'new-password' : 'current-password'}
            minLength={signingUp ? MIN_PASSWORD : undefined}
            aria-describedby={signingUp ? `${id}-hint` : undefined}
            required
          />
          {signingUp && (
            <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-500">
              {t('auth.passwordHint', { n: MIN_PASSWORD })}
            </p>
          )}
        </div>
        {(problem || profileError) && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-900">
            {t(problem ? PROBLEM_TEXT[problem] : 'auth.err.profile')}
          </p>
        )}
        <button type="submit" className={submitClass} disabled={busy}>
          {signingUp ? t('auth.create') : t('login.signIn')}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </form>

      {role === 'admin' ? (
        <p className="mt-6 border-t border-sand-200 pt-5 text-sm text-ink-500">{t('auth.adminOnly')}</p>
      ) : (
        <p className="mt-6 border-t border-sand-200 pt-5 text-[15px] text-ink-500">
          {signingUp ? t('auth.haveAccount') : t('auth.needAccount')}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(signingUp ? 'sign-in' : 'sign-up')
              setProblem(null)
            }}
            className="font-semibold text-ink-900 underline-offset-2 hover:underline"
          >
            {signingUp ? t('login.signIn') : t('auth.create')}
          </button>
        </p>
      )}
    </>
  )
}
