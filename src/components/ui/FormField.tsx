import { useI18n } from '../../i18n/useI18n'
import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

interface FormFieldProps {
  id: string
  label: string
  required?: boolean
  hint?: ReactNode
  error?: string
  /** Shown at the right of the label, e.g. a character counter. */
  aside?: ReactNode
  children: ReactNode
}

/**
 * Label + hint + error wrapper. The control inside should set
 * `id`, `aria-invalid` and `aria-describedby={describedBy(id, …)}` (see describedBy.ts).
 */
export function FormField({ id, label, required, hint, error, aside, children }: FormFieldProps) {
  const { t } = useI18n()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="field-label">
          {label}
          {required ? (
            <span className="text-red-600" aria-hidden>
              {' '}*
            </span>
          ) : (
            <span className="font-normal text-ink-400"> ({t('common.optional')})</span>
          )}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
