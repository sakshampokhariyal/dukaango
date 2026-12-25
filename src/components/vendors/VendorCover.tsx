import { useI18n } from '../../i18n/useI18n'
import { useState } from 'react'
import { getCategory } from '../../data/categories'
import type { Vendor } from '../../types/vendor'

interface VendorCoverProps {
  vendor: Pick<Vendor, 'name' | 'category' | 'image'>
  className?: string
  /** Larger icon treatment for the profile hero. */
  size?: 'card' | 'hero'
}

/**
 * Shows the vendor's photo when one is configured and loads, otherwise a
 * category illustration — so a missing or broken image never looks broken.
 */
export function VendorCover({ vendor, className = '', size = 'card' }: VendorCoverProps) {
  const { t } = useI18n()
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const category = getCategory(vendor.category)
  const Icon = category.icon
  const src = vendor.image?.trim()
  const showImage = src && failedSrc !== src

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-sand-100 ${className}`}>
        <img
          src={src}
          alt={t('cover.photoAlt', { name: vendor.name })}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      </div>
    )
  }

  const tile = size === 'hero' ? 'size-24 rounded-[1.75rem]' : 'size-16 rounded-2xl'
  const iconSize = size === 'hero' ? 'size-11' : 'size-8'

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${category.tone.from} 0%, ${category.tone.to} 100%)` }}
      role="img"
      aria-label={t('cover.illustrationAlt', { category: category.label, name: vendor.name })}
    >
      {/* Soft decorative shapes */}
      <span
        aria-hidden
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.55) 1.2px, transparent 1.2px)',
          backgroundSize: '18px 18px',
          maskImage: 'linear-gradient(120deg, transparent 30%, black 100%)',
        }}
      />
      <span aria-hidden className="absolute -top-10 -right-8 size-40 rounded-full bg-white/25" />
      <span aria-hidden className="absolute -bottom-14 -left-10 size-44 rounded-full bg-white/20" />
      <Icon aria-hidden className="absolute top-4 right-5 size-14 rotate-12 text-white/35" strokeWidth={1.5} />
      <Icon aria-hidden className="absolute bottom-5 left-[46%] size-9 -rotate-12 text-white/30" strokeWidth={1.5} />
      <span
        aria-hidden
        className={`absolute bottom-5 left-5 grid place-items-center bg-white/90 shadow-card ${tile} ${category.tone.icon}`}
      >
        <Icon className={iconSize} strokeWidth={1.75} />
      </span>
    </div>
  )
}
