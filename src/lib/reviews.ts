import { t } from '../i18n/store'
import type { Vendor } from '../types/vendor'

export interface RatingSummary {
  average: number
  count: number
  /** True when every rating behind the summary is sample data. */
  allSample: boolean
}

/**
 * Combines the vendor's aggregate sample rating (demo data) with the reviews in
 * its list. Sample reviews in the list are already part of the aggregate, so only
 * reviews added in this browser are added on top of it.
 */
export function getRatingSummary(vendor: Vendor): RatingSummary | null {
  const reviews = vendor.reviews ?? []
  const added = reviews.filter((r) => !r.isSample)

  if (typeof vendor.rating === 'number') {
    const baseCount = vendor.reviewCount ?? reviews.filter((r) => r.isSample).length
    const total = vendor.rating * baseCount + added.reduce((s, r) => s + r.rating, 0)
    const count = baseCount + added.length
    return { average: count ? total / count : vendor.rating, count, allSample: added.length === 0 }
  }

  if (reviews.length === 0) return null
  return {
    average: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length,
    count: reviews.length,
    allSample: added.length === 0,
  }
}

/** Newest first. */
export function sortedReviews(vendor: Vendor) {
  return [...(vendor.reviews ?? [])].sort((a, b) => b.date.localeCompare(a.date))
}

/** Downscales an uploaded photo to a small JPEG data URL so it fits in localStorage. */
export function compressImage(file: File, maxSize = 720, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(t('photo.notImage')))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error(t('photo.readError')))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error(t('photo.openError')))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error(t('photo.unsupported')))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
