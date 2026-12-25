import { GraduationCap, ShieldCheck, Store, type LucideIcon } from 'lucide-react'
import type { TranslationKey } from '../../i18n/en'
import type { Role } from '../../types/user'
import type { ButtonVariant } from '../ui/buttonStyles'

export interface NavItem {
  to: string
  key: TranslationKey
  /** Match the path exactly (no child routes). */
  end?: boolean
}

/**
 * Each portal keeps the Dukaango wordmark and palette but has its own signal
 * colour, so it is obvious at a glance which side of the platform you are on:
 * forest for students, marigold for vendors, charcoal for admins.
 */
export interface PortalTheme {
  icon: LucideIcon
  nameKey: TranslationKey
  /** Thin identity bar across the top of the header. */
  bar: string
  /** Header surface and default text colour. */
  header: string
  dark: boolean
  /** Portal name chip next to the wordmark (on the header surface). */
  chip: string
  /** The same chip on a light page surface. */
  pageChip: string
  navActive: string
  navIdle: string
  button: ButtonVariant
  /** Small icon tile used on the landing page, login and dashboards. */
  tile: string
  nav: NavItem[]
}

export const PORTAL_THEMES: Record<Role, PortalTheme> = {
  student: {
    icon: GraduationCap,
    nameKey: 'portal.student',
    bar: 'bg-brand-600',
    header: 'bg-sand-50/90 text-ink-900',
    dark: false,
    chip: 'bg-brand-50 text-brand-800 ring-brand-200',
    pageChip: 'bg-brand-50 text-brand-800 ring-brand-200',
    navActive: 'bg-brand-50 text-brand-800',
    navIdle: 'text-ink-700 hover:bg-sand-100 hover:text-ink-900',
    button: 'primary',
    tile: 'bg-brand-50 text-brand-700 ring-brand-200',
    nav: [
      { to: '/student/dashboard', key: 'snav.home', end: true },
      { to: '/student/vendors', key: 'snav.browse' },
      { to: '/student/compare', key: 'snav.compare', end: true },
    ],
  },
  vendor: {
    icon: Store,
    nameKey: 'portal.vendor',
    bar: 'bg-accent-500',
    header: 'bg-[#fdf9f0]/95 text-ink-900',
    dark: false,
    chip: 'bg-accent-100 text-accent-700 ring-accent-300',
    pageChip: 'bg-accent-100 text-accent-700 ring-accent-300',
    navActive: 'bg-accent-100 text-accent-700',
    navIdle: 'text-ink-700 hover:bg-accent-50 hover:text-ink-900',
    button: 'accent',
    tile: 'bg-accent-100 text-accent-700 ring-accent-200',
    nav: [
      { to: '/vendor/dashboard', key: 'vnav.dashboard', end: true },
      { to: '/vendor/profile', key: 'vnav.profile', end: true },
      { to: '/vendor/preview', key: 'vnav.preview', end: true },
    ],
  },
  admin: {
    icon: ShieldCheck,
    nameKey: 'portal.admin',
    bar: 'bg-[#f6f0e2]/25',
    header: 'bg-[#1f2421] text-[#f6f0e2]',
    dark: true,
    chip: 'bg-white/10 text-[#f6f0e2] ring-white/20',
    pageChip: 'bg-[#1f2421] text-[#f6f0e2] ring-[#1f2421]',
    navActive: 'bg-white/12 text-white',
    navIdle: 'text-[#d9d4c7] hover:bg-white/8 hover:text-white',
    button: 'primary',
    tile: 'bg-[#1f2421] text-[#f6f0e2] ring-[#1f2421]',
    nav: [
      { to: '/admin/dashboard', key: 'anav.overview', end: true },
      { to: '/admin/listings', key: 'anav.listings' },
      { to: '/admin/shops/new', key: 'anav.addShop', end: true },
      { to: '/admin/categories', key: 'anav.categories', end: true },
      { to: '/admin/activity', key: 'anav.activity', end: true },
    ],
  },
}

/** The charcoal used for admin buttons (outside the shared button variants). */
export const ADMIN_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#1f2421] font-semibold text-[#f6f0e2] shadow-sm transition-all hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-700 active:scale-[0.98]'
