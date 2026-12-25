import { useId } from 'react'

/**
 * Dukaango identity.
 *
 * A custom geometric monoline wordmark, drawn rather than typed, so it renders
 * identically everywhere. Construction: x-height 48, stroke 9, round letters
 * on a 40-unit circle. The one signature detail is the "d": its bowl is drawn
 * as an arched shop doorway (a dukaan), with a flat sill on the baseline.
 * The same doorway-d is the app mark and favicon.
 *
 * Colours: forest #183c2e on ivory #f6f0e2, or reversed. Both components draw
 * in `currentColor`, so they work on light and dark backgrounds.
 */

export const BRAND_FOREST = '#183c2e'
export const BRAND_IVORY = '#f6f0e2'

interface WordmarkProps {
  className?: string
  /** Accessible name; pass null when the surrounding link already names it. */
  title?: string | null
}

export function DukaangoWordmark({ className = 'h-7 w-auto', title = 'dukaango' }: WordmarkProps) {
  const clipId = useId()
  return (
    <svg
      viewBox="0 10 430 102"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={9}
      role={title ? 'img' : undefined}
      aria-label={title ?? undefined}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="110" y="32" width="50" height="48" />
        </clipPath>
      </defs>
      {/* d — doorway bowl + ascender */}
      <path d="M44 12V80M44 76H4V56A20 20 0 0 1 44 56" />
      {/* u */}
      <path d="M59 32V56A20 20 0 0 0 99 56M99 32V80" />
      {/* k — arms trimmed to the x-height band so terminals sit flat */}
      <path d="M114 12V80" />
      <path clipPath={`url(#${clipId})`} d="M150 26L118 62M126 54L152 84" />
      {/* a a — single-storey */}
      <circle cx="185" cy="56" r="20" />
      <path d="M205 32V80" />
      <circle cx="240" cy="56" r="20" />
      <path d="M260 32V80" />
      {/* n */}
      <path d="M275 32V80M275 56A20 20 0 0 1 315 56V80" />
      {/* g — single-storey with a flat-ended tail */}
      <circle cx="350" cy="56" r="20" />
      <path d="M370 32V90A16 16 0 0 1 354 106H334" />
      {/* o */}
      <circle cx="405" cy="56" r="20" />
    </svg>
  )
}

interface MarkProps {
  className?: string
  /** "solid": ivory d on a forest tile. "reversed": forest d on an ivory tile. "bare": d only, in currentColor. */
  variant?: 'solid' | 'reversed' | 'bare'
}

/** The doorway-d on its own: app icon, favicon and avatar. Drawn heavier for small sizes. */
export function DukaangoMark({ className = 'size-9', variant = 'solid' }: MarkProps) {
  const tile = variant === 'solid' ? BRAND_FOREST : variant === 'reversed' ? BRAND_IVORY : undefined
  const ink = variant === 'solid' ? BRAND_IVORY : variant === 'reversed' ? BRAND_FOREST : 'currentColor'
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      {tile && <rect width="64" height="64" rx="14" fill={tile} />}
      <path d="M43 10V54M43 49.5H21V38A11 11 0 0 1 43 38" fill="none" stroke={ink} strokeWidth={9} />
    </svg>
  )
}
