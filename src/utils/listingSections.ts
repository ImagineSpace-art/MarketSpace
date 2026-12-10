import type { Listing } from '../types'
import { isListingExpiredForViewer } from '../features/marketplace/listingExpiry'

const NEW_ARRIVAL_WINDOW_MS = 14 * 24 * 60 * 60 * 1000

/**
 * Splits new-arrival listings into rows containing no more than ten items.
 */
export function groupNewArrivalsIntoRows(listings: Listing[]): Listing[][] {
  const rows: Listing[][] = []

  for (let index = 0; index < listings.length; index += 10) {
    const row = listings.slice(index, index + 10)
    rows.push(row)
  }

  return rows
}

/**
 * Checks whether a listing was created within the last 14 days.
 * A listing that has been renewed is not treated as a new arrival.
 */
export function isNewArrival(listing: Listing, now = Date.now()): boolean {
  if (!listing.created_at) {
    return false
  }

  const createdAt = Date.parse(listing.created_at)

  let renewedAt = Number.NaN
  if (listing.last_renewed_at) {
    renewedAt = Date.parse(listing.last_renewed_at)
  }

  const renewalDateIsValid = Number.isFinite(renewedAt)
  const creationDateIsValid = Number.isFinite(createdAt)

  if (renewalDateIsValid && renewedAt >= createdAt) {
    return false
  }

  if (!creationDateIsValid) {
    return false
  }

  const ageInMilliseconds = now - createdAt

  if (ageInMilliseconds < 0) {
    return false
  }

  if (ageInMilliseconds > NEW_ARRIVAL_WINDOW_MS) {
    return false
  }

  return true
}

/**
 * A listing is a best seller when it is sponsored or has a rating of at least 4.5.
 */
export function isBestSeller(listing: Listing): boolean {
  if (listing.sponsored) {
    return true
  }

  if (listing.rating !== undefined && listing.rating >= 4.5) {
    return true
  }

  return false
}

/**
 * Returns listings that are active and have not passed their renewal expiry date.
 * Listings without a status are kept for older records.
 */
export function getBrowseListings(
  listings: Listing[],
  globalFrequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' = 'weekly',
  globalDay = 'Monday',
  now = Date.now(),
  viewerId: string | null = null,
): Listing[] {
  const browseListings: Listing[] = []

  for (const listing of listings) {
    let status = ''

    if (listing.status) {
      status = listing.status.toLowerCase()
    }

    const hasNoStatus = status === ''
    const isActive = status === 'active'
    const isAvailable = status === 'available'

    if (!hasNoStatus && !isActive && !isAvailable) {
      continue
    }

    const hasExpired = isListingExpiredForViewer(listing, viewerId, globalFrequency, globalDay, now)

    if (hasExpired) {
      continue
    }

    browseListings.push(listing)
  }

  return browseListings
}
