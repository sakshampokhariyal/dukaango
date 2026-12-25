import { useI18n } from '../../i18n/useI18n'

/**
 * "from ₹15" in English, "₹15 ರಿಂದ" in Kannada, "₹15 से" in Hindi — the small
 * "from" label goes before or after the amount depending on the language.
 */
export function FromPrice({ price, labelClassName = '' }: { price: string; labelClassName?: string }) {
  const { t } = useI18n()
  const after = t('pb.fromPosition') === 'after'
  const label = <span className={labelClassName}>{t('pb.from')}</span>
  return (
    <>
      {!after && label}
      {!after && ' '}
      {price}
      {after && ' '}
      {after && label}
    </>
  )
}
