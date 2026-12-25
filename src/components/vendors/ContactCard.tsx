import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useNow } from '../../hooks/useNow'
import { useI18n } from '../../i18n/useI18n'
import { dayLong, getOpenStatus, weeklySchedule } from '../../lib/hours'
import { getMapsUrl } from '../../lib/maps'
import { buildOrderUrl } from '../../lib/orders'
import {
  buildEnquiryMessage,
  formatPhoneForDisplay,
  getWhatsAppNumber,
  normalizeIndianPhone,
} from '../../lib/whatsapp'
import type { Vendor } from '../../types/vendor'
import { buttonClasses } from '../ui/buttonStyles'
import { OpenStatusBadge } from './VendorBadges'

/** Solution 1C — Open-Now status with weekly hours, plus location and contact. */
export function ContactCard({ vendor }: { vendor: Vendor }) {
  const { t } = useI18n()
  const now = useNow()
  const status = getOpenStatus(vendor, now)
  const waNumber = getWhatsAppNumber(vendor)
  const enquiryUrl = buildOrderUrl(buildEnquiryMessage(vendor), waNumber)
  const callNumber = normalizeIndianPhone(vendor.contactNumber)
  const today = now.getDay()
  const mapsUrl = getMapsUrl(vendor)

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-sans text-base font-bold">
          <Clock className="size-5 text-brand-600" aria-hidden />
          {t('contact.hours')}
        </h3>
        <OpenStatusBadge vendor={vendor} />
      </div>
      {status.detail && <p className="mt-1 text-sm text-ink-500">{status.detail}</p>}

      {vendor.hours && vendor.hours.length > 0 ? (
        <table className="mt-4 w-full text-sm">
          <caption className="sr-only">{t('contact.weeklyHours')}</caption>
          <tbody>
            {weeklySchedule(vendor.hours).map(({ day, windows }) => (
              <tr key={day} className={day === today ? 'font-semibold text-ink-900' : 'text-ink-500'}>
                <th scope="row" className="py-1 pr-3 text-left font-[inherit]">
                  {dayLong(day)}
                  {day === today && <span className="sr-only"> ({t('contact.today')})</span>}
                </th>
                <td className="py-1 text-right">{windows.length ? windows.join(', ') : t('contact.closedDay')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 text-sm text-ink-500">{vendor.openingHours ?? t('contact.noHours')}</p>
      )}
      <p className="mt-3 text-xs text-ink-400">{t('contact.statusNote')}</p>

      <div className="mt-5 flex gap-3 border-t border-sand-200 pt-5 text-[15px]">
        <MapPin className="size-5 shrink-0 text-brand-600" aria-hidden />
        <div className="min-w-0 text-ink-700">
          <p>
            <span className="sr-only">{t('contact.location')}: </span>
            {vendor.location}
          </p>
          {mapsUrl && (
            <>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block py-1 text-sm font-semibold text-brand-700 underline-offset-2 hover:underline"
              >
                {t('contact.openInMaps')}
                <span className="sr-only"> ({t('common.newTab')})</span>
              </a>
              {vendor.isDemo && <p className="text-xs text-ink-500">{t('contact.demoPin')}</p>}
            </>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        {callNumber && (
          <a href={`tel:+${callNumber}`} className={buttonClasses('secondary', 'md', 'w-full')}>
            <Phone className="size-4" aria-hidden />
            {t('contact.call', { phone: formatPhoneForDisplay(callNumber) })}
          </a>
        )}
        <a href={enquiryUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses('secondary', 'md', 'w-full')}>
          <MessageCircle className="size-4" aria-hidden />
          {t('contact.ask')}
          <span className="sr-only">({t('common.newTab')})</span>
        </a>
        <p className="text-xs text-ink-500">
          {waNumber
            ? t('contact.chatWith', { phone: formatPhoneForDisplay(waNumber) })
            : vendor.isDemo
              ? t('contact.noNumberDemo')
              : t('contact.noNumber')}
        </p>
      </div>
    </div>
  )
}
