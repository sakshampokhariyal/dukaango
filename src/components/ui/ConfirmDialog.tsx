import { TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { buttonClasses } from './buttonStyles'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

/** Accessible confirmation built on the native <dialog> element (focus trap + Esc for free). */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-sand-200 bg-white p-0 text-ink-900 shadow-lift"
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700'}`}
          >
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <div>
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
            <p id={descId} className="mt-1.5 text-[15px] leading-relaxed text-ink-500">
              {description}
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className={buttonClasses('secondary')} onClick={onCancel} autoFocus>
            {cancelLabel ?? t('common.cancel')}
          </button>
          <button
            type="button"
            className={buttonClasses(tone === 'danger' ? 'danger' : 'primary')}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
