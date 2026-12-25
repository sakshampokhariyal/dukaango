import type { Role } from './user'

export type ActivityType =
  | 'listing-created'
  | 'listing-updated'
  | 'prices-updated'
  | 'availability-changed'
  | 'listing-approved'
  | 'listing-rejected'
  | 'listing-pending'
  | 'listing-draft'
  | 'listing-published'
  | 'verification-added'
  | 'verification-removed'
  | 'listing-deleted'
  | 'enquiry-sent'
  | 'review-added'
  | 'category-hidden'
  | 'category-shown'

/** One entry in the admin's recent-activity feed. */
export interface ActivityEvent {
  id: string
  type: ActivityType
  actor: Role
  vendorId?: string
  /** Listing name at the time of the event, or the category id for category events. */
  subject: string
  /** Optional extra detail, e.g. "B&W photocopy ₹3 → ₹2". Shown as written. */
  detail?: string
  at: string
  /** Illustrative entries shown before anything has happened in this browser. */
  isSample: boolean
}
