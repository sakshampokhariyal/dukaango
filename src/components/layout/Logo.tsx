import { Link } from 'react-router'
import { useI18n } from '../../i18n/useI18n'
import { DukaangoWordmark } from '../brand/Wordmark'

/**
 * Header/footer logo: the custom dukaango wordmark on its own — no icon next
 * to it. Forest on light surfaces, ivory on dark ones (via currentColor).
 */
export function Logo({ inverted = false }: { inverted?: boolean }) {
  const { t } = useI18n()
  return (
    <Link
      to="/"
      className={`flex shrink-0 items-center rounded-lg py-1 ${inverted ? 'text-[#f6f0e2]' : 'text-[#183c2e]'}`}
      aria-label={t('nav.logoHome')}
    >
      <DukaangoWordmark className="h-[26px] w-auto sm:h-7" title={null} />
    </Link>
  )
}
