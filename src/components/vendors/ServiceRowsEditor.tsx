import { useI18n } from '../../i18n/useI18n'
import { CircleAlert, Plus, Trash2 } from 'lucide-react'
import type { ServiceErrors, ServiceRow } from '../../lib/vendorForm'
import { emptyServiceRow } from '../../lib/vendorForm'
import { buttonClasses } from '../ui/buttonStyles'

interface ServiceRowsEditorProps {
  rows: ServiceRow[]
  errors: ServiceErrors
  listError?: string
  onChange: (rows: ServiceRow[]) => void
}

const MAX_ROWS = 25

export function ServiceRowsEditor({ rows, errors, listError, onChange }: ServiceRowsEditorProps) {
  const { t } = useI18n()
  function updateRow(id: string, patch: Partial<ServiceRow>) {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  function removeRow(id: string) {
    const next = rows.filter((r) => r.id !== id)
    onChange(next.length > 0 ? next : [emptyServiceRow()])
  }

  return (
    <div>
      <div className="hidden grid-cols-[1fr_120px_140px_44px] gap-3 px-1 pb-2 text-sm font-semibold text-ink-700 sm:grid">
        <span>{t('svc.item')}</span>
        <span>{t('svc.price')}</span>
        <span>{t('svc.unit')}</span>
        <span className="sr-only">{t('common.remove')}</span>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((row, index) => {
          const err = errors[row.id]
          const n = index + 1
          return (
            <li
              key={row.id}
              className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-2xl border border-sand-200 bg-sand-50 p-3 sm:grid-cols-[1fr_120px_140px_44px] sm:items-start sm:border-0 sm:bg-transparent sm:p-0"
            >
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor={`svc-name-${row.id}`} className="mb-1 block text-xs font-semibold text-ink-500 sm:sr-only">
                  {t('svc.itemName', { n })}
                </label>
                <input
                  id={`svc-name-${row.id}`}
                  className="field-input"
                  value={row.name}
                  onChange={(e) => updateRow(row.id, { name: e.target.value })}
                  placeholder={t('svc.namePlaceholder')}
                  aria-invalid={err?.name ? true : undefined}
                  aria-describedby={err?.name ? `svc-name-${row.id}-error` : undefined}
                  maxLength={80}
                />
                {err?.name && (
                  <p id={`svc-name-${row.id}-error`} className="field-error">
                    <CircleAlert className="size-4 shrink-0" aria-hidden />
                    {err.name}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor={`svc-price-${row.id}`} className="mb-1 block text-xs font-semibold text-ink-500 sm:sr-only">
                  {t('svc.itemPrice', { n })}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-400" aria-hidden>
                    ₹
                  </span>
                  <input
                    id={`svc-price-${row.id}`}
                    className="field-input pl-8"
                    inputMode="decimal"
                    value={row.price}
                    onChange={(e) => updateRow(row.id, { price: e.target.value })}
                    placeholder="0"
                    aria-invalid={err?.price ? true : undefined}
                    aria-describedby={err?.price ? `svc-price-${row.id}-error` : undefined}
                  />
                </div>
                {err?.price && (
                  <p id={`svc-price-${row.id}-error`} className="field-error">
                    <CircleAlert className="size-4 shrink-0" aria-hidden />
                    {err.price}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor={`svc-unit-${row.id}`} className="mb-1 block text-xs font-semibold text-ink-500 sm:sr-only">
                  {t('svc.itemUnit', { n })}
                </label>
                <input
                  id={`svc-unit-${row.id}`}
                  className="field-input"
                  value={row.unit}
                  onChange={(e) => updateRow(row.id, { unit: e.target.value })}
                  placeholder={t('svc.unitPlaceholder')}
                  maxLength={24}
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(row.id)}
                className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium text-ink-500 hover:bg-red-50 hover:text-red-700 sm:col-span-1 sm:w-11"
                aria-label={t('svc.removeItem', { n, name: row.name ? ` (${row.name})` : '' })}
              >
                <Trash2 className="size-4" aria-hidden />
                <span className="sm:hidden">{t('svc.remove')}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {listError && (
        <p className="field-error" role="alert">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {listError}
        </p>
      )}
      <button
        type="button"
        onClick={() => onChange([...rows, emptyServiceRow()])}
        disabled={rows.length >= MAX_ROWS}
        className={buttonClasses('secondary', 'sm', 'mt-4')}
      >
        <Plus className="size-4" aria-hidden />
        {t('svc.add')}
      </button>
    </div>
  )
}
