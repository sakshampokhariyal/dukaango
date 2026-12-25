export const CATEGORY_IDS = [
  'tiffin-food',
  'stationery-printing',
  'tailoring',
  'laundry',
  'cobbler',
  'electronics',
  'essentials',
  'other',
] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

/** A single priced item on a vendor's menu or service list. */
export interface ServiceItem {
  id: string
  name: string
  /** Indicative price in Indian rupees. */
  price: number
  /** e.g. "per meal", "per page", "per kg". */
  unit?: string
}

/** One opening window, e.g. Mon–Sat 09:00–20:00. A day can have several windows. */
export interface OpeningSlot {
  /** 0 = Sunday … 6 = Saturday (same as Date.getDay()). */
  days: number[]
  /** 24-hour "HH:MM". */
  open: string
  close: string
}

export interface Coordinates {
  lat: number
  lng: number
}

export interface Review {
  id: string
  author: string
  rating: number
  /** ISO date. */
  date: string
  text: string
  /** Image URLs or data URLs. */
  photos?: string[]
  /** True for illustrative demo reviews; false for reviews added in this browser. */
  isSample: boolean
}

/**
 * Record of an in-person check by the Dukaango team. The prototype has no
 * real verification process, so this can only be set by a clearly labelled
 * simulation in the dashboard (`simulated: true`).
 */
export interface Verification {
  date: string
  simulated: boolean
}

/**
 * A vendor listing. Optional fields stay optional so that verified real
 * vendors with partial information can replace the demo records later.
 */
/**
 * Admin review state of a listing. Only `approved` (published) listings are
 * shown in the student portal. Missing means approved (listings created before
 * reviews existed). `draft` is an unpublished listing held by the admin team.
 */
export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'draft'

/** Who created a listing: the demo seed, a vendor in the vendor portal, or the admin team. */
export type ListingSource = 'seed' | 'vendor' | 'admin'

export interface Vendor {
  id: string
  slug?: string
  name: string
  category: CategoryId
  shortDescription: string
  description: string
  /** Optional photo URL. When missing or broken, a category illustration is shown. */
  image?: string
  /** Human-readable area or landmark description — never an exact address. */
  location: string
  /** Map pin for the "Open in Maps" link. Illustrative for demo listings. */
  coords?: Coordinates
  contactNumber?: string
  whatsappNumber?: string
  services: ServiceItem[]
  /** Lowest indicative price. Derived from services when not set. */
  priceFrom?: number
  priceUnit?: string
  /** Aggregate sample rating that predates the review list (demo data only). */
  rating?: number
  reviewCount?: number
  /** Structured weekly hours, used for the Open-Now status. */
  hours?: OpeningSlot[]
  /** Legacy free-text hours, shown only when `hours` is missing. */
  openingHours?: string
  /** Vendor's own switch: false means "temporarily closed" regardless of hours. */
  isAvailable: boolean
  /** Vendor-declared; the badge is only shown when a transparent criterion is met. */
  isStudentFriendly: boolean
  /** Concrete student offer, e.g. "10% off with RVCE ID card". */
  studentOffer?: string
  reviews?: Review[]
  verification?: Verification
  isDemo: boolean
  /** Admin review state; see ListingStatus. */
  listingStatus?: ListingStatus
  /** Admin's note to the vendor, e.g. the reason a listing was rejected. */
  statusNote?: string
  /** Who created the listing. Missing means the demo seed. */
  createdBy?: ListingSource
  /**
   * The vendor account that owns this listing. Unset for shops the admin team
   * added; a vendor account can claim it later (Supabase: vendors.owner_id → auth user).
   */
  ownerId?: string
  tags: string[]
  createdAt?: string
  updatedAt?: string
  /** When the vendor last changed the PriceBoard (names or prices). */
  pricesUpdatedAt?: string
}

export type SortOption = 'recommended' | 'price-asc' | 'rating-desc'

export interface VendorFilters {
  query: string
  category: CategoryId | 'all'
  /** Maximum starting price in rupees; undefined means any price. */
  maxPrice?: number
  /** Minimum rating; undefined means any rating. */
  minRating?: number
  /** Only vendors whose Open-Now status is currently open. */
  availableOnly: boolean
  studentFriendlyOnly: boolean
  /** Only vendors at "Profile complete" trust level or above. */
  trustedOnly: boolean
  sort: SortOption
}

/** A Quick Order the student sent to WhatsApp from this browser, or a sample one. */
export interface OrderEnquiry {
  id: string
  vendorId: string
  vendorName: string
  items: { name: string; quantity: number; price: number; unit?: string }[]
  total: number
  note?: string
  createdAt: string
  isSample: boolean
}
