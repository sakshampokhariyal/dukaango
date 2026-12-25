import {
  Footprints,
  Printer,
  Scissors,
  Shapes,
  Shirt,
  ShoppingBasket,
  Smartphone,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { t } from '../i18n/store'
import type { TranslationKey } from '../i18n/en'
import type { CategoryId } from '../types/vendor'

export interface CategoryInfo {
  id: CategoryId
  /** Translated into the current language on every read. */
  readonly label: string
  readonly shortLabel: string
  readonly blurb: string
  icon: LucideIcon
  /**
   * A starting price at or below this amount counts as student-friendly for
   * the category. Shown publicly so the badge is never an arbitrary claim.
   */
  studentFriendlyMaxPrice: number
  /** Tailwind classes for the category's tinted surfaces. */
  tone: {
    soft: string
    icon: string
    ring: string
    /** Two hex stops for the illustrated cover. */
    from: string
    to: string
  }
}

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'tiffin-food',
    get label() {
      return t('cat.tiffin-food' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.tiffin-food.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.tiffin-food.blurb' as TranslationKey)
    },
    icon: UtensilsCrossed,
    studentFriendlyMaxPrice: 80,
    tone: { soft: 'bg-orange-50', icon: 'text-orange-700', ring: 'ring-orange-200', from: '#fde7cf', to: '#f8c99a' },
  },
  {
    id: 'stationery-printing',
    get label() {
      return t('cat.stationery-printing' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.stationery-printing.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.stationery-printing.blurb' as TranslationKey)
    },
    icon: Printer,
    studentFriendlyMaxPrice: 10,
    tone: { soft: 'bg-sky-50', icon: 'text-sky-700', ring: 'ring-sky-200', from: '#dcecf8', to: '#b3d4ee' },
  },
  {
    id: 'tailoring',
    get label() {
      return t('cat.tailoring' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.tailoring.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.tailoring.blurb' as TranslationKey)
    },
    icon: Scissors,
    studentFriendlyMaxPrice: 100,
    tone: { soft: 'bg-rose-50', icon: 'text-rose-700', ring: 'ring-rose-200', from: '#fbe1e4', to: '#f2b8c0' },
  },
  {
    id: 'laundry',
    get label() {
      return t('cat.laundry' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.laundry.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.laundry.blurb' as TranslationKey)
    },
    icon: Shirt,
    studentFriendlyMaxPrice: 60,
    tone: { soft: 'bg-cyan-50', icon: 'text-cyan-700', ring: 'ring-cyan-200', from: '#d8f1f3', to: '#a9dde2' },
  },
  {
    id: 'cobbler',
    get label() {
      return t('cat.cobbler' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.cobbler.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.cobbler.blurb' as TranslationKey)
    },
    icon: Footprints,
    studentFriendlyMaxPrice: 80,
    tone: { soft: 'bg-amber-50', icon: 'text-amber-800', ring: 'ring-amber-200', from: '#f6e7cc', to: '#e6c995' },
  },
  {
    id: 'electronics',
    get label() {
      return t('cat.electronics' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.electronics.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.electronics.blurb' as TranslationKey)
    },
    icon: Smartphone,
    studentFriendlyMaxPrice: 300,
    tone: { soft: 'bg-violet-50', icon: 'text-violet-700', ring: 'ring-violet-200', from: '#e9e3fb', to: '#c9bdf2' },
  },
  {
    id: 'essentials',
    get label() {
      return t('cat.essentials' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.essentials.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.essentials.blurb' as TranslationKey)
    },
    icon: ShoppingBasket,
    studentFriendlyMaxPrice: 50,
    tone: { soft: 'bg-lime-50', icon: 'text-lime-800', ring: 'ring-lime-200', from: '#e9f3d4', to: '#cbe3a1' },
  },
  {
    id: 'other',
    get label() {
      return t('cat.other' as TranslationKey)
    },
    get shortLabel() {
      return t('cat.other.short' as TranslationKey)
    },
    get blurb() {
      return t('cat.other.blurb' as TranslationKey)
    },
    icon: Shapes,
    studentFriendlyMaxPrice: 150,
    tone: { soft: 'bg-stone-100', icon: 'text-stone-700', ring: 'ring-stone-300', from: '#ece7df', to: '#d4cabb' },
  },
]

const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]))

export function getCategory(id: CategoryId): CategoryInfo {
  // Every CategoryId is present in CATEGORIES, so the fallback is only a safety net.
  return CATEGORY_MAP.get(id) ?? CATEGORIES[CATEGORIES.length - 1]
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && CATEGORY_MAP.has(value as CategoryId)
}
