import { Eye, EyeOff } from 'lucide-react'
import { CATEGORIES } from '../../data/categories'
import { useHiddenCategories } from '../../hooks/usePublicVendors'
import { useVendors } from '../../hooks/useVendors'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useI18n } from '../../i18n/useI18n'
import { formatPrice } from '../../lib/vendorUtils'
import { logActivity } from '../../repositories/activityRepository'
import { setCategoryHidden } from '../../repositories/settingsRepository'
import { AdminHeading } from './adminShared'
import { statusOf } from './adminData'

/** Category visibility in the student portal, with listing counts per category. */
export function AdminCategoriesPage() {
  const { t } = useI18n()
  const { vendors } = useVendors()
  const hidden = useHiddenCategories()

  return (
    <div className="container-page pt-8 sm:pt-12">
      <AdminHeading title={t('admin.cat.title')} body={t('admin.cat.body')} />
      <div className="card mt-8 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="border-b border-sand-200 bg-sand-50 text-sm text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">{t('admin.cat.col.category')}</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">{t('admin.cat.col.listings')}</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">{t('admin.cat.col.live')}</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">{t('admin.cat.col.benchmark')}</th>
              <th scope="col" className="px-5 py-3 font-semibold">{t('admin.cat.col.visibility')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-200">
            {CATEGORIES.map((c) => {
              const inCategory = vendors.filter((v) => v.category === c.id)
              const isHidden = hidden.includes(c.id)
              return (
                <tr key={c.id}>
                  <th scope="row" className="px-5 py-3 font-semibold">
                    <span className="flex items-center gap-3">
                      <span className={`grid size-9 place-items-center rounded-xl ring-1 ring-inset ${c.tone.soft} ${c.tone.icon} ${c.tone.ring}`}>
                        <c.icon className="size-4.5" aria-hidden />
                      </span>
                      {c.label}
                    </span>
                  </th>
                  <td className="px-3 py-3 text-right tabular-nums">{inCategory.length}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{inCategory.filter((v) => statusOf(v) === 'approved').length}</td>
                  <td className="px-3 py-3 text-right tabular-nums">≤ {formatPrice(c.studentFriendlyMaxPrice)}</td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      // Hiding is a per-browser demo setting; it would not reach students on the live site.
                      disabled={isSupabaseConfigured}
                      aria-pressed={!isHidden}
                      onClick={() => {
                        setCategoryHidden(c.id, !isHidden)
                        logActivity({ type: isHidden ? 'category-shown' : 'category-hidden', actor: 'admin', subject: c.id })
                      }}
                      className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold ring-1 ring-inset ${
                        isHidden ? 'bg-sand-100 text-ink-500 ring-sand-300' : 'bg-brand-50 text-brand-800 ring-brand-200'
                      }`}
                    >
                      {isHidden ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                      {isHidden ? t('admin.cat.hidden') : t('admin.cat.shown')}
                      <span className="sr-only"> — {c.label}</span>
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-ink-500">{t('admin.cat.note')}</p>
    </div>
  )
}
