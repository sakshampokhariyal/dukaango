import { ChevronDown, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { signOut, useSession } from '../../auth/session'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useI18n } from '../../i18n/useI18n'
import type { Role } from '../../types/user'
import { LanguageSelect, LanguageSwitcher } from '../layout/LanguageSwitcher'
import { Logo } from '../layout/Logo'
import { PORTAL_THEMES } from './portalTheme'

/** Portal name chip shown next to the wordmark, e.g. "Vendor portal". */
export function PortalChip({ role, className = '', inHeader = false }: { role: Role; className?: string; inHeader?: boolean }) {
  const { t } = useI18n()
  const theme = PORTAL_THEMES[role]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold tracking-wide whitespace-nowrap uppercase ring-1 ring-inset ${inHeader ? theme.chip : theme.pageChip} ${className}`}
    >
      <theme.icon className="size-3.5" aria-hidden />
      {t(theme.nameKey)}
    </span>
  )
}

function AccountMenu({ role }: { role: Role }) {
  const { t } = useI18n()
  const session = useSession(role)
  const navigate = useNavigate()
  const theme = PORTAL_THEMES[role]
  if (!session) return null
  return (
    <details className="group relative">
      <summary
        className={`flex h-10 cursor-pointer list-none items-center gap-2 rounded-full pr-2.5 pl-1 text-sm font-semibold ${
          theme.dark ? 'hover:bg-white/10' : 'hover:bg-sand-100'
        } [&::-webkit-details-marker]:hidden`}
      >
        <span className={`grid size-8 place-items-center rounded-full text-sm font-bold ring-1 ring-inset ${theme.tile}`}>
          {session.name.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <span className="hidden max-w-36 truncate xl:block">{session.name}</span>
        <ChevronDown className="size-4 opacity-70 transition-transform group-open:rotate-180" aria-hidden />
        <span className="sr-only">{t('acct.menu')}</span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-sand-200 bg-white p-2 text-ink-900 shadow-lift">
        <p className="px-3 pt-2 text-xs font-semibold tracking-wide text-ink-400 uppercase">{t('acct.signedInAs')}</p>
        <p className="truncate px-3 pb-2 font-semibold">{session.name}</p>
        {!isSupabaseConfigured && (
          <p className="mx-3 mb-2 rounded-lg bg-sand-100 px-2.5 py-1.5 text-xs text-ink-500">{t('acct.demoNote')}</p>
        )}
        <button
          type="button"
          onClick={() => {
            signOut(role)
            navigate('/')
          }}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-700 hover:bg-sand-100"
        >
          <LogOut className="size-4" aria-hidden />
          {t('acct.signOut')}
        </button>
      </div>
    </details>
  )
}

interface PortalHeaderProps {
  /** Omit for public pages (landing, test kit). */
  role?: Role
  /** Sign-in pages show the portal identity without navigation. */
  minimal?: boolean
}

export function PortalHeader({ role, minimal = false }: PortalHeaderProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const theme = role ? PORTAL_THEMES[role] : undefined
  const dark = theme?.dark ?? false
  const nav = theme && !minimal ? theme.nav : []

  // Close the mobile menu after navigating (adjusting state during render, not in an effect).
  const routeKey = location.pathname + location.search
  const [lastRouteKey, setLastRouteKey] = useState(routeKey)
  if (routeKey !== lastRouteKey) {
    setLastRouteKey(routeKey)
    setOpen(false)
  }

  const linkClass = (isActive: boolean) =>
    `whitespace-nowrap rounded-full px-3 py-2 text-[15px] font-medium transition-colors ${
      isActive ? theme?.navActive : theme?.navIdle
    }`

  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${dark ? 'border-white/10' : 'border-sand-200/80'} ${theme?.header ?? 'bg-sand-50/90 text-ink-900'}`}>
      {theme && <div aria-hidden className={`h-1 ${theme.bar}`} />}
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Logo inverted={dark} />
          {role && (
            <>
              {/* The full navigation needs this space from lg up; portal pages repeat the chip in their heading. */}
              <span aria-hidden className={`hidden h-6 w-px sm:block ${minimal ? '' : 'lg:hidden'} ${dark ? 'bg-white/20' : 'bg-sand-300'}`} />
              <PortalChip role={role} inHeader className={`max-sm:hidden ${minimal ? '' : 'lg:hidden'}`} />
            </>
          )}
        </div>

        {nav.length > 0 && (
          <nav aria-label={t('nav.main')} className="hidden items-center gap-0.5 lg:flex">
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => linkClass(isActive)}>
                {t(item.key)}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-1 sm:gap-2">
          <span className="hidden md:block">
            <LanguageSwitcher dark={dark} />
          </span>
          <LanguageSelect className="md:hidden" dark={dark} />
          {role && !minimal && <AccountMenu role={role} />}
          {nav.length > 0 && (
            <button
              type="button"
              className={`grid size-10 place-items-center rounded-full lg:hidden ${dark ? 'hover:bg-white/10' : 'hover:bg-sand-100'}`}
              aria-expanded={open}
              aria-controls="portal-mobile-nav"
              aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          )}
        </div>
      </div>

      {open && nav.length > 0 && role && (
        <nav id="portal-mobile-nav" aria-label={t('nav.mobile')} className={`border-t lg:hidden ${dark ? 'border-white/10' : 'border-sand-200'}`}>
          <ul className="container-page flex flex-col gap-1 py-3">
            <li className="px-1 pb-2 sm:hidden">
              <PortalChip role={role} inHeader />
            </li>
            {nav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `block rounded-xl px-4 py-3 text-base font-medium ${isActive ? theme?.navActive : theme?.navIdle}`}
                >
                  {t(item.key)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
