import { Link } from 'react-router'
import { useI18n } from '../../i18n/useI18n'
import { Logo } from './Logo'

/** One quiet footer for every portal, so the brand stays constant across roles. */
export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="mt-24 bg-brand-900 text-brand-100">
      <div className="container-page flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <Logo inverted />
          <p className="mt-4 text-[15px] leading-relaxed text-brand-200">{t('footer.about')}</p>
          <p className="mt-3 text-sm text-brand-300">{t('footer.project')}</p>
        </div>
        <nav aria-label={t('footer.portals')}>
          <h2 className="font-sans text-sm font-semibold tracking-wide text-white uppercase">{t('footer.portals')}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2.5 text-[15px] sm:grid-cols-1">
            <li><Link className="hover:text-white" to="/student/login">{t('portal.student')}</Link></li>
            <li><Link className="hover:text-white" to="/vendor/login">{t('portal.vendor')}</Link></li>
            <li><Link className="hover:text-white" to="/admin/login">{t('portal.admin')}</Link></li>
            <li><Link className="hover:text-white" to="/prototype">{t('footer.testKit')}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-sm text-brand-300">{t('footer.disclaimer')}</p>
      </div>
    </footer>
  )
}
