import { CircleAlert, Plus, Trash2 } from 'lucide-react'
import type { TranslationKey } from '../../i18n/en'
import { useI18n } from '../../i18n/useI18n'
import { WEEK_ORDER, dayLong, dayShort } from '../../lib/hours'
import { emptyHoursRow, type HoursErrors, type HoursRow } from '../../lib/vendorForm'
import { buttonClasses } from '../ui/buttonStyles'

interface HoursEditorProps {
  rows: HoursRow[]
  errors: HoursErrors
  onChange: (rows: HoursRow[]) => void
}

const PRESETS: { key: TranslationKey; days: number[] }[] = [
  { key: 'hoursEd.monSat', days: [1, 2, 3, 4, 5, 6] },
  { key: 'hours.everyDay', days: [0, 1, 2, 3, 4, 5, 6] },
  { key: 'hoursEd.monFri', days: [1, 2, 3, 4, 5] },
]

/** Day chips + time pickers. A vendor can add a second window for split shifts (e.g. lunch and dinner). */
export function HoursEditor({ rows, errors, onChange }: HoursEditorProps) {
  const { t } = useI18n()
  function update(id: string, patch: Partial<HoursRow>) {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  return (
    <div>
      {rows.length === 0 && (
        <p className="mb-3 rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-500 ring-1 ring-sand-200 ring-inset">
          {t('hoursEd.none')}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {rows.map((row, index) => (
          <li key={row.id} className="rounded-2xl border border-sand-200 bg-sand-50 p-4">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink-700">
                {rows.length > 1 ? t('hoursEd.window', { n: index + 1 }) : t('hoursEd.openOn')}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {WEEK_ORDER.map((d) => {
                  const on = row.days.includes(d)
                  return (
                    <label
                      key={d}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500 ${
                        on ? 'bg-brand-700 text-white' : 'bg-white text-ink-500 ring-1 ring-sand-300 hover:text-ink-900'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={on}
                        onChange={() =>
                          update(row.id, { days: on ? row.days.filter((x) => x !== d) : [...row.days, d] })
                        }
                      />
                      <span aria-hidden>{dayShort(d)}</span>
                      <span className="sr-only">{dayLong(d)}</span>
                    </label>
                  )
                })}
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => update(row.id, { days: p.days })}
                    className="rounded-full px-2 py-0.5 font-medium text-brand-700 hover:bg-brand-50"
                  >
                    {t(p.key)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor={`open-${row.id}`} className="mb-1 block text-xs font-semibold text-ink-500">
                  {t('hoursEd.opens')}
                </label>
                <input
                  id={`open-${row.id}`}
                  type="time"
                  value={row.open}
                  onChange={(e) => update(row.id, { open: e.target.value })}
                  className="field-input w-36"
                  aria-invalid={errors[row.id] ? true : undefined}
                />
              </div>
              <div>
                <label htmlFor={`close-${row.id}`} className="mb-1 block text-xs font-semibold text-ink-500">
                  {t('hoursEd.closes')}
                </label>
                <input
                  id={`close-${row.id}`}
                  type="time"
                  value={row.close}
                  onChange={(e) => update(row.id, { close: e.target.value })}
                  className="field-input w-36"
                  aria-invalid={errors[row.id] ? true : undefined}
                />
              </div>
              <button
                type="button"
                onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
                className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-ink-500 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="size-4" aria-hidden />
                {t('common.remove')}
              </button>
            </div>
            {errors[row.id] && (
              <p className="field-error" role="alert">
                <CircleAlert className="size-4 shrink-0" aria-hidden />
                {errors[row.id]}
              </p>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...rows, emptyHoursRow()])}
        disabled={rows.length >= 4}
        className={buttonClasses('secondary', 'sm', 'mt-3')}
      >
        <Plus className="size-4" aria-hidden />
        {rows.length === 0 ? t('hoursEd.add') : t('hoursEd.addAnother')}
      </button>
    </div>
  )
}
