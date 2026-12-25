import { useState } from 'react'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { buttonClasses } from '../../components/ui/buttonStyles'
import { PORTAL_THEMES } from '../../components/portal/portalTheme'
import { useI18n } from '../../i18n/useI18n'
import { clearActivity } from '../../repositories/activityRepository'
import { ROLES, type Role } from '../../types/user'
import { ActivityList, AdminHeading } from './adminShared'
import { useActivity } from './adminData'

/** Everything that happened on the platform in this browser, newest first. */
export function AdminActivityPage() {
  const { t } = useI18n()
  const events = useActivity()
  const [actor, setActor] = useState<Role | 'all'>('all')
  const [confirmClear, setConfirmClear] = useState(false)
  const shown = actor === 'all' ? events : events.filter((e) => e.actor === actor)
  const hasLocal = events.some((e) => !e.isSample)

  return (
    <div className="container-page pt-8 sm:pt-12">
      <AdminHeading
        title={t('admin.act.title')}
        body={t('admin.act.body')}
        action={
          hasLocal && (
            <button type="button" onClick={() => setConfirmClear(true)} className={buttonClasses('ghost', 'sm', 'self-start')}>
              {t('admin.act.clear')}
            </button>
          )
        }
      />
      <div role="group" aria-label={t('admin.act.filter')} className="mt-6 inline-flex flex-wrap rounded-full bg-sand-200/70 p-1">
        {(['all', ...ROLES] as const).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={actor === r}
            onClick={() => setActor(r)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${actor === r ? 'bg-[#1f2421] text-[#f6f0e2]' : 'text-ink-700 hover:text-ink-900'}`}
          >
            {r === 'all' ? t('dash.tab.all') : t(PORTAL_THEMES[r].nameKey)}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <ActivityList events={shown} />
      </div>
      <ConfirmDialog
        open={confirmClear}
        title={t('admin.act.clearTitle')}
        description={t('admin.act.clearBody')}
        confirmLabel={t('admin.act.clear')}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearActivity()
          setConfirmClear(false)
        }}
      />
    </div>
  )
}
