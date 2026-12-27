import { useEffect, type ReactNode } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { RequireRole } from '../../auth/RequireRole'
import { allTranslations } from '../../i18n/store'
import { useI18n } from '../../i18n/useI18n'
import type { Role } from '../../types/user'
import { LiveStatus } from '../portal/LiveStatus'
import { PortalHeader } from '../portal/PortalHeader'
import { Footer } from './Footer'

/** Scrolls to in-page anchors like "#categories" after client-side navigation. */
function HashScroller() {
  const { hash, pathname } = useLocation()
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash, pathname])
  return null
}

/**
 * Keeps the default tab title in the selected language. Pages that set their
 * own title (vendor profiles, the test kit) are left alone.
 */
function DocumentTitle() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  useEffect(() => {
    if (allTranslations('app.title').includes(document.title)) document.title = t('app.title')
  }, [t, pathname])
  return null
}

/** Shared by every route: skip link, scroll handling and the tab title. */
export function RootLayout() {
  const { t } = useI18n()
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-brand-700 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('nav.skip')}
      </a>
      <Outlet />
      <ScrollRestoration getKey={(location) => location.pathname} />
      <HashScroller />
      <DocumentTitle />
    </>
  )
}

/** Header + page + footer. `role` themes the header; omit it for public pages. */
export function Shell({ role, minimal, children }: { role?: Role; minimal?: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-h-svh flex-col ${role === 'admin' ? 'bg-[#f7f6f2]' : ''}`}>
      <PortalHeader role={role} minimal={minimal} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}

/** A signed-in portal: its own header and navigation; visitors without a session go to its sign-in page. */
export function PortalLayout({ role }: { role: Role }) {
  return (
    <RequireRole role={role}>
      <Shell role={role}>
        <LiveStatus>
          <Outlet />
        </LiveStatus>
      </Shell>
    </RequireRole>
  )
}

export function PublicLayout() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  )
}
