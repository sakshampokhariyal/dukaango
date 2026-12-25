import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClasses } from '../components/ui/buttonStyles'
import { useI18n } from '../i18n/useI18n'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <div className="container-page flex flex-col items-center pt-20 text-center sm:pt-28">
      <span className="grid size-16 place-items-center rounded-3xl bg-brand-50 text-brand-700">
        <Compass className="size-8" aria-hidden />
      </span>
      <p className="mt-6 font-display text-7xl font-extrabold text-sand-300">404</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t('notFound.title')}</h1>
      <p className="mt-3 max-w-md text-lg text-ink-500">{t('notFound.body')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className={buttonClasses('primary', 'lg')}>
          {t('notFound.home')}
        </Link>
        <Link to="/student/vendors" className={buttonClasses('secondary', 'lg')}>
          {t('notFound.explore')}
        </Link>
      </div>
    </div>
  )
}
