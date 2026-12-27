import { CloudOff, RotateCcw, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useVendors } from '../../hooks/useVendors'
import { useI18n } from '../../i18n/useI18n'
import { buttonClasses } from '../ui/buttonStyles'
import { EmptyState } from '../ui/EmptyState'

export function LoadingNote() {
  const { t } = useI18n()
  return (
    <p role="status" className="container-page pt-16 text-center text-ink-500">
      {t('live.loading')}
    </p>
  )
}

/**
 * Holds a portal page back until its data has loaded from Supabase, and reports
 * failed requests. In demo mode data is always ready, so this shows the page as is.
 */
export function LiveStatus({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const { loading, problem, dismissProblem, reload } = useVendors()

  if (loading) {
    if (problem !== 'load') return <LoadingNote />
    return (
      <div className="container-page pt-16">
        <EmptyState
          icon={CloudOff}
          title={t('live.loadError')}
          description={t('live.loadErrorBody')}
          action={
            <button type="button" onClick={reload} className={buttonClasses('primary')}>
              <RotateCcw className="size-4" aria-hidden />
              {t('live.retry')}
            </button>
          }
        />
      </div>
    )
  }

  return (
    <>
      {problem && (
        <div className="container-page pt-4">
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-900">
            <span className="flex items-start gap-2.5">
              <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
              {t(problem === 'save' ? 'live.saveError' : 'live.staleError')}
            </span>
            <button
              type="button"
              onClick={dismissProblem}
              className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-red-100"
              aria-label={t('dash.dismiss')}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
      {children}
    </>
  )
}
