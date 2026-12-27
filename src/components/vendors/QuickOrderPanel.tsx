import { CircleCheck, Copy, MessageCircle, ShoppingBag, Trash2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { copyText } from '../../lib/clipboard'
import {
  buildOrderMessage,
  buildOrderUrl,
  cartTotal,
  isStartingPrice,
  type CartLine,
} from '../../lib/orders'
import { recordQuickOrder } from '../../repositories/enquiryRepository'
import { formatPrice } from '../../lib/vendorUtils'
import { formatPhoneForDisplay, getWhatsAppNumber } from '../../lib/whatsapp'
import type { Vendor } from '../../types/vendor'
import { buttonClasses } from '../ui/buttonStyles'

interface QuickOrderPanelProps {
  vendor: Vendor
  lines: CartLine[]
  onQuantityChange: (serviceId: string, quantity: number) => void
  onClear: () => void
  /** In the dashboard preview nothing is sent or logged. */
  preview?: boolean
}

/**
 * Solution 2B — WhatsApp Quick Order. Builds an order summary and a pre-filled
 * WhatsApp message in the selected language. No payment: the hand-off is recorded,
 * but the order is only placed once the vendor confirms on WhatsApp.
 */
export function QuickOrderPanel({ vendor, lines, onQuantityChange, onClear, preview = false }: QuickOrderPanelProps) {
  const { t } = useI18n()
  const [note, setNote] = useState('')
  const [sentAt, setSentAt] = useState<string | null>(null)
  const [recordFailed, setRecordFailed] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const previewRef = useRef<HTMLDetailsElement>(null)

  const phone = getWhatsAppNumber(vendor)
  // Rebuilt on every render, so it follows the current language.
  const message = buildOrderMessage(vendor, lines, note)
  const url = buildOrderUrl(message, phone)
  const total = cartTotal(lines)
  const estimate = lines.some((l) => isStartingPrice(l.service))
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0)

  async function copyMessage() {
    if (await copyText(message)) {
      setCopyState('copied')
      window.setTimeout(() => setCopyState('idle'), 2000)
    } else {
      // Show the message so it can be selected and copied by hand.
      if (previewRef.current) previewRef.current.open = true
      setCopyState('failed')
    }
  }

  if (sentAt) {
    return (
      <div id="quick-order" className="card scroll-mt-24 p-5" role="status">
        <div className="flex items-start gap-3">
          <CircleCheck className="mt-0.5 size-6 shrink-0 text-brand-600" aria-hidden />
          <div>
            <h3 className="font-sans text-base font-bold">{t('qo.sentTitle')}</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-500">{t('qo.sentBody', { name: vendor.name })}</p>
            {recordFailed && <p className="mt-2 text-sm leading-relaxed text-red-800">{t('live.orderNotSaved')}</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClasses('secondary', 'sm')}>
            {t('qo.openAgain')}
          </a>
          <button
            type="button"
            className={buttonClasses('ghost', 'sm')}
            onClick={() => {
              setSentAt(null)
              setNote('')
              onClear()
            }}
          >
            {t('qo.newOrder')}
          </button>
        </div>
      </div>
    )
  }

  if (lines.length === 0) {
    return (
      <div id="quick-order" className="card scroll-mt-24 p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <ShoppingBag className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="font-sans text-base font-bold">{t('qo.title')}</h3>
            <p className="text-sm text-ink-500">{t('qo.empty')}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div id="quick-order" className="card scroll-mt-24 overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-sand-200 px-5 py-4">
        <h3 className="flex items-center gap-2 font-sans text-base font-bold">
          <ShoppingBag className="size-5 text-brand-600" aria-hidden />
          {t('qo.title')} · {t('qo.items', { count: itemCount })}
        </h3>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium text-ink-500 hover:bg-sand-100 hover:text-ink-900"
        >
          <Trash2 className="size-3.5" aria-hidden />
          {t('qo.clear')}
        </button>
      </div>

      <ul className="divide-y divide-sand-100 px-5">
        {lines.map((l) => (
          <li key={l.service.id} className="flex items-center gap-3 py-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink-900">{l.service.name}</span>
              <span className="text-ink-500">
                {l.quantity} × {formatPrice(l.service.price)}
                {isStartingPrice(l.service) && ` (${t('pb.from')})`}
              </span>
            </span>
            <span className="font-semibold tabular-nums">{formatPrice(l.service.price * l.quantity)}</span>
            <button
              type="button"
              onClick={() => onQuantityChange(l.service.id, 0)}
              className="grid size-7 place-items-center rounded-full text-ink-400 hover:bg-sand-100 hover:text-ink-900"
              aria-label={t('qo.removeAria', { name: l.service.name })}
            >
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>

      <div className="border-t border-sand-200 px-5 py-4">
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{estimate ? t('msg.estimatedTotal') : t('msg.total')}</span>
          <span className="font-display text-2xl font-extrabold tabular-nums">{formatPrice(total)}</span>
        </div>
        <label htmlFor="order-note" className="mt-4 block text-sm font-semibold text-ink-700">
          {t('qo.noteLabel')} <span className="font-normal text-ink-400">({t('common.optional')})</span>
        </label>
        <input
          id="order-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={120}
          placeholder={t('qo.notePlaceholder')}
          className="field-input mt-1.5"
        />

        <details ref={previewRef} className="group mt-4 rounded-xl bg-sand-50 ring-1 ring-sand-200 ring-inset">
          <summary className="cursor-pointer list-none px-3 py-2 text-sm font-semibold text-ink-700 select-none">
            {t('qo.preview')}
          </summary>
          <pre className="px-3 pb-3 font-sans text-sm whitespace-pre-wrap text-ink-700">{message}</pre>
        </details>

        {preview ? (
          <button type="button" disabled className={buttonClasses('whatsapp', 'lg', 'mt-4 w-full')}>
            <MessageCircle className="size-5" aria-hidden />
            {t('qo.send')}
          </button>
        ) : (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              // The link opens a new tab, so this page stays to finish the request.
              setRecordFailed(false)
              void recordQuickOrder(vendor, lines, note).then((ok) => setRecordFailed(!ok))
              setSentAt(new Date().toISOString())
            }}
            className={buttonClasses('whatsapp', 'lg', 'mt-4 w-full')}
          >
            <MessageCircle className="size-5" aria-hidden />
            {t('qo.send')}
            <span className="sr-only">({t('common.newTab')})</span>
          </a>
        )}
        <button type="button" onClick={copyMessage} className={buttonClasses('ghost', 'sm', 'mt-2 w-full')}>
          <Copy className="size-4" aria-hidden />
          {copyState === 'copied' ? t('qo.copied') : t('qo.copy')}
        </button>
        {copyState === 'failed' && (
          <p role="alert" className="mt-1 text-center text-xs font-medium text-red-700">
            {t('qo.copyFailed')}
          </p>
        )}
        <p className="mt-2 text-xs leading-relaxed text-ink-500">
          {phone
            ? vendor.isDemo
              ? t('qo.opensChatDemo', { phone: formatPhoneForDisplay(phone) })
              : t('qo.opensChat', { phone: formatPhoneForDisplay(phone) })
            : t('qo.noNumber')}{' '}
          {t('qo.nothingSent')}
        </p>
      </div>
    </div>
  )
}
