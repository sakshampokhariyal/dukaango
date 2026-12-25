import { useEffect } from 'react'
import { BRAND_FOREST, BRAND_IVORY, DukaangoMark, DukaangoWordmark } from '../components/brand/Wordmark'

/** Brand sheet: the identity on light and dark, at large and small sizes. Not linked from the main nav. */
export function BrandPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Brand · Dukaango'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="container-page pt-10">
      <h1 className="text-3xl font-extrabold">Dukaango identity</h1>
      <p className="mt-2 max-w-2xl text-ink-500">
        A custom geometric monoline wordmark. The bowl of the d is an arched shop doorway — a dukaan — and the same d
        is the app mark and favicon. One palette: forest and ivory.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="grid h-56 place-items-center rounded-3xl" style={{ background: BRAND_IVORY, color: BRAND_FOREST }}>
          <DukaangoWordmark className="h-auto w-3/4 max-w-sm" />
        </div>
        <div className="grid h-56 place-items-center rounded-3xl" style={{ background: BRAND_FOREST, color: BRAND_IVORY }}>
          <DukaangoWordmark className="h-auto w-3/4 max-w-sm" />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-wrap items-end gap-5 rounded-3xl bg-white p-6 ring-1 ring-sand-200">
          <DukaangoMark className="size-24" />
          <DukaangoMark className="size-12" />
          <DukaangoMark className="size-8" />
          <DukaangoMark className="size-4" />
        </div>
        <div className="flex flex-wrap items-end gap-5 rounded-3xl p-6" style={{ background: BRAND_FOREST }}>
          <DukaangoMark className="size-24" variant="reversed" />
          <DukaangoMark className="size-12" variant="reversed" />
          <DukaangoMark className="size-8" variant="reversed" />
          <DukaangoMark className="size-4" variant="reversed" />
        </div>
        <div className="grid grid-cols-2 overflow-hidden rounded-3xl ring-1 ring-sand-200">
          <div className="flex flex-col justify-end p-5 text-sm font-semibold" style={{ background: BRAND_FOREST, color: BRAND_IVORY }}>
            Forest<span className="font-mono font-normal opacity-80">{BRAND_FOREST}</span>
          </div>
          <div className="flex flex-col justify-end p-5 text-sm font-semibold" style={{ background: BRAND_IVORY, color: BRAND_FOREST }}>
            Ivory<span className="font-mono font-normal opacity-80">{BRAND_IVORY}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-8 rounded-3xl bg-white p-6 ring-1 ring-sand-200" style={{ color: BRAND_FOREST }}>
        <DukaangoWordmark className="h-auto w-full max-w-52" />
        <DukaangoWordmark className="h-7 w-auto" />
        <DukaangoWordmark className="h-5 w-auto" />
        <DukaangoWordmark className="h-4 w-auto" />
      </div>
    </div>
  )
}
