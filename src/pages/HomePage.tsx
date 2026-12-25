import {
  ArrowRight,
  GraduationCap,
  Clock,
  MessageCircle,
  ReceiptText,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { buttonClasses } from '../components/ui/buttonStyles'
import { useSession } from '../auth/session'
import { PortalChip } from '../components/portal/PortalHeader'
import { COMPARE_SERVICES, offersForService, sortOffers } from '../lib/compare'
import { DemoNotice } from '../components/ui/DemoNotice'
import { FromPrice } from '../components/ui/FromPrice'
import { CategoryGrid } from '../components/vendors/CategoryGrid'
import { HeroSearch } from '../components/vendors/HeroSearch'
import { SectionHeading } from '../components/vendors/SectionHeading'
import { VendorCard } from '../components/vendors/VendorCard'
import { VendorCover } from '../components/vendors/VendorCover'
import { CATEGORIES, getCategory } from '../data/categories'
import { usePublicVendors } from '../hooks/usePublicVendors'
import { sortVendors } from '../lib/filters'
import { formatPrice, formatUnit, getStartingPrice, getStartingPriceUnit, isStudentFriendly } from '../lib/vendorUtils'
import { isOpenNow } from '../lib/hours'
import type { TranslationKey } from '../i18n/en'
import { useI18n } from '../i18n/useI18n'
import type { CategoryId, Vendor } from '../types/vendor'

/** Common student needs; each opens the price comparison for that service. */
const POPULAR_SERVICES: { key: TranslationKey; compare: string }[] = [
  { key: 'home.pop.print', compare: 'bwPrint' },
  { key: 'home.pop.meal', compare: 'vegMeal' },
  { key: 'home.pop.binding', compare: 'spiralBinding' },
  { key: 'home.pop.ironing', compare: 'ironing' },
  { key: 'home.pop.laundry', compare: 'washFold' },
  { key: 'home.pop.hemming', compare: 'hemming' },
  { key: 'home.pop.sole', compare: 'solePasting' },
  { key: 'home.pop.puncture', compare: 'puncture' },
]

function popularServicePrices(vendors: Vendor[]) {
  return POPULAR_SERVICES.map((p) => {
    const group = COMPARE_SERVICES.find((g) => g.key === p.compare)
    const offers = group ? offersForService(group, vendors) : []
    const cheapest = sortOffers(offers, 'price-asc')[0]
    const best = cheapest ? { price: cheapest.service.price, unit: cheapest.service.unit } : undefined
    return { ...p, best, vendorCount: new Set(offers.map((o) => o.vendor.id)).size }
  }).filter((p) => p.best !== undefined)
}

/** Student portal home: search, categories, popular prices and the price comparison entry point. */
export function HomePage() {
  const vendors = usePublicVendors()
  const session = useSession('student')
  const { t } = useI18n()

  const recommended = useMemo(() => sortVendors(vendors, 'recommended'), [vendors])
  const featured = recommended.slice(0, 6)
  const studentPicks = useMemo(
    () => sortVendors(vendors.filter(isStudentFriendly), 'price-asc').slice(0, 3),
    [vendors],
  )
  const counts = useMemo(() => {
    const result: Partial<Record<CategoryId, number>> = {}
    for (const v of vendors) result[v.category] = (result[v.category] ?? 0) + 1
    return result
  }, [vendors])
  const heroVendors = recommended.slice(0, 3)
  const popular = useMemo(() => popularServicePrices(vendors), [vendors])
  const recent = useMemo(
    () => [...vendors].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, 3),
    [vendors],
  )
  const openCount = vendors.filter((v) => isOpenNow(v)).length

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-brand-50/80 to-transparent" />
        <div className="container-page grid items-center gap-12 pt-12 pb-16 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-20 lg:pb-24">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <PortalChip role="student" />
              {session && <span className="text-sm font-medium text-ink-500">{t('student.hello', { name: session.name })}</span>}
            </div>
            <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold text-ink-900 sm:text-5xl lg:text-6xl">
              {t('home.title1')} <span className="text-brand-600">{t('home.title2')}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-500">
              {t('home.subtitle')}
            </p>
            <div className="mt-8">
              <HeroSearch />
            </div>
            <Link
              to="/student/compare"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-[15px] font-semibold text-brand-800 ring-1 ring-brand-200 ring-inset hover:bg-brand-100"
            >
              <Scale className="size-4" aria-hidden />
              {t('student.compareCta')}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-500">
              <li className="flex items-center gap-1.5">
                <ReceiptText className="size-4 text-brand-600" aria-hidden />
                {t('home.pill.prices')}
              </li>
              <li className="flex items-center gap-1.5">
                <Clock className="size-4 text-brand-600" aria-hidden />
                <Link to="/student/vendors?open=1" className="hover:text-brand-700 hover:underline">
                  {t('home.pill.open', { count: openCount })}
                </Link>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-brand-600" aria-hidden />
                {t('home.pill.trust')}
              </li>
            </ul>
          </div>

          <HeroComposition vendors={heroVendors} total={vendors.length} />
        </div>
      </section>

      <div className="container-page">
        <DemoNotice>
          <strong className="font-semibold">{t('home.demoStrong')}</strong> {t('home.demoBody')}
        </DemoNotice>
      </div>

      {/* ---------------- Categories ---------------- */}
      <section id="categories" aria-labelledby="categories-title" className="container-page scroll-mt-20 pt-20">
        <SectionHeading
          id="categories-title"
          eyebrow={t('home.cat.eyebrow')}
          title={t('home.cat.title')}
          description={t('home.cat.desc')}
        />
        <CategoryGrid counts={counts} />
      </section>

      {/* ---------------- Popular services price check ---------------- */}
      {popular.length > 0 && (
        <section aria-labelledby="popular-title" className="container-page pt-20">
          <SectionHeading
            id="popular-title"
            eyebrow={t('home.pop.eyebrow')}
            title={t('home.pop.title')}
            description={t('home.pop.desc')}
          />
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {popular.map((p) => (
              <li key={p.key}>
                <Link
                  to={`/student/compare?service=${p.compare}`}
                  className="card group flex h-full flex-col p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
                >
                  <span className="text-sm font-semibold text-ink-700">{t(p.key)}</span>
                  <span className="mt-2 font-display text-2xl font-extrabold text-ink-900">
                    <FromPrice
                      price={formatPrice(p.best!.price)}
                      labelClassName="font-sans text-xs font-medium text-ink-400"
                    />
                  </span>
                  <span className="text-xs text-ink-500">{formatUnit(p.best!.unit)}</span>
                  <span className="mt-3 flex items-center justify-between text-xs font-semibold text-brand-700">
                    {t('home.pop.compare', { count: p.vendorCount })}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------------- Featured ---------------- */}
      <section aria-labelledby="featured-title" className="container-page pt-20">
        <SectionHeading
          id="featured-title"
          eyebrow={t('home.feat.eyebrow')}
          title={t('home.feat.title')}
          description={t('home.feat.desc')}
          action={
            <Link to="/student/vendors" className={buttonClasses('secondary')}>
              {t('home.viewAll')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {featured.length > 0 ? (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <li key={v.id}>
                <VendorCard vendor={v} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="card p-8 text-center text-ink-500">{t('home.noListings')}</p>
        )}
      </section>

      {/* ---------------- Recently added ---------------- */}
      {recent.length > 0 && (
        <section aria-labelledby="recent-title" className="container-page pt-20">
          <SectionHeading
            id="recent-title"
            eyebrow={t('home.recent.eyebrow')}
            title={t('home.recent.title')}
            description={t('home.recent.desc')}
          />
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((v) => (
              <li key={v.id}>
                <VendorCard vendor={v} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------------- Student-friendly ---------------- */}
      <section aria-labelledby="student-title" className="pt-20">
        <div className="container-page">
          <div className="overflow-hidden rounded-[2rem] bg-accent-50 ring-1 ring-accent-200">
            <div className="p-6 sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16">
                <div>
                  <span className="grid size-12 place-items-center rounded-2xl bg-accent-400 text-ink-900">
                    <GraduationCap className="size-6" aria-hidden />
                  </span>
                  <h2 id="student-title" className="mt-5 text-3xl font-bold text-ink-900 sm:text-4xl">
                    {t('home.student.title')}
                  </h2>
                  <p className="mt-4 leading-relaxed text-ink-700">
                    {t('home.student.body')}
                  </p>
                  <Link to="/student/vendors?student=1" className={buttonClasses('primary', 'md', 'mt-7')}>
                    {t('home.student.cta')} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
                <div className="self-end">
                  <h3 className="font-sans text-sm font-semibold tracking-wide text-ink-700 uppercase">
                    {t('home.student.benchmarks')}
                  </h3>
                  <ul className="mt-3 grid grid-cols-1 gap-x-8 text-[15px] text-ink-700 sm:grid-cols-2">
                    {CATEGORIES.map((c) => (
                      <li key={c.id} className="flex justify-between gap-2 border-b border-accent-200 py-2">
                        <span>{c.label}</span>
                        <span className="font-semibold whitespace-nowrap">≤ {formatPrice(c.studentFriendlyMaxPrice)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              {studentPicks.length > 0 ? (
                <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {studentPicks.map((v) => (
                    <li key={v.id}>
                      <VendorCard vendor={v} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-10 text-ink-500">{t('home.student.none')}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section id="how-it-works" aria-labelledby="how-title" className="container-page scroll-mt-20 pt-20">
        <SectionHeading
          id="how-title"
          eyebrow={t('nav.howItWorks')}
          title={t('home.how.title')}
        />
        <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            { icon: Search, title: t('home.how.1.title'), body: t('home.how.1.body') },
            { icon: SlidersHorizontal, title: t('home.how.2.title'), body: t('home.how.2.body') },
            { icon: MessageCircle, title: t('home.how.3.title'), body: t('home.how.3.body') },
          ].map((step, i) => (
            <li key={step.title} className="card relative p-6 sm:p-7">
              <span className="absolute top-6 right-6 font-display text-5xl font-extrabold text-sand-200">
                {i + 1}
              </span>
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <step.icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-500">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- Final CTA ---------------- */}
      <section className="container-page pt-20 text-center">
        <h2 className="text-3xl font-bold sm:text-4xl">{t('home.cta.title')}</h2>
        <p className="mx-auto mt-3 max-w-xl text-lg text-ink-500">
          {t('home.cta.body', { count: vendors.length, categories: CATEGORIES.length })}
        </p>
        <Link to="/student/vendors" className={buttonClasses('primary', 'lg', 'mt-8')}>
          {t('home.cta.button')} <ArrowRight className="size-5" aria-hidden />
        </Link>
      </section>
    </>
  )
}

/** Decorative-but-real hero visual built from actual listing data. */
function HeroComposition({ vendors, total }: { vendors: Vendor[]; total: number }) {
  const { t } = useI18n()
  if (vendors.length === 0) return null
  const [main, ...rest] = vendors
  const mainStart = getStartingPrice(main)
  return (
    <div className="relative isolate mx-auto w-full max-w-lg lg:max-w-none" aria-hidden>
      <div className="absolute inset-x-6 top-6 bottom-24 -z-10 rotate-3 rounded-[2.5rem] bg-brand-700" />
      <div className="absolute -top-5 -left-5 -z-10 size-24 rounded-full bg-accent-300" />
      <div className="card overflow-hidden rounded-[2rem] p-3">
        <VendorCover vendor={main} className="aspect-[16/10] rounded-[1.5rem]" />
        <div className="flex items-center justify-between gap-3 px-3 pt-4 pb-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">{getCategory(main.category).label}</p>
            <p className="truncate font-display text-lg font-bold">{main.name}</p>
          </div>
          {mainStart !== undefined && (
            <p className="shrink-0 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-bold text-brand-700">
              {t('price.fromAmount', { price: formatPrice(mainStart) })}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 hidden grid-cols-2 gap-3 sm:grid">
        {rest.map((v) => {
          const Icon = getCategory(v.category).icon
          const start = getStartingPrice(v)
          return (
            <div key={v.id} className="card flex items-center gap-3 rounded-2xl p-2.5 pr-4">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${getCategory(v.category).tone.soft} ${getCategory(v.category).tone.icon}`}>
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{v.name}</span>
                <span className="block text-xs text-ink-500">
                  {start !== undefined ? `${formatPrice(start)} ${formatUnit(getStartingPriceUnit(v))}` : t('home.seePrices')}
                </span>
              </span>
            </div>
          )
        })}
      </div>
      <div className="absolute top-8 -right-3 hidden rounded-2xl bg-white px-4 py-3 shadow-lift sm:block lg:-right-6">
        <p className="font-display text-2xl font-extrabold text-brand-700">{total}</p>
        <p className="text-xs font-medium text-ink-500">{t('home.listingsNearby')}</p>
      </div>
    </div>
  )
}
