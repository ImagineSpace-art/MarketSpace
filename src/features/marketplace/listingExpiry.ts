import type { Listing } from '../../types'

export const DAY_MS = 24 * 60 * 60 * 1000

type RenewalFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly'

/**
 * Chooses the renewal frequency for a listing.
 * Listings can use the marketplace-wide setting or their own setting.
 */
function getListingRenewalFrequency(
  listing: Listing,
  globalFrequency: RenewalFrequency,
): RenewalFrequency {
  if (listing.use_global_renewal === false) {
    if (listing.renewal_frequency) {
      return listing.renewal_frequency
    }

    return 'weekly'
  }

  return globalFrequency
}

/** Converts a renewal frequency into the number of days in one renewal cycle. */
function getRenewalCycleDays(frequency: RenewalFrequency): number {
  if (frequency === 'daily') {
    return 1
  }

  if (frequency === 'biweekly') {
    return 14
  }

  if (frequency === 'monthly') {
    return 30
  }

  return 7
}

/** Returns the length of a listing's renewal cycle in milliseconds. */
export function getListingRenewalDurationMs(
  listing: Listing,
  globalFrequency: RenewalFrequency = 'weekly',
): number {
  const frequency = getListingRenewalFrequency(listing, globalFrequency)
  const cycleDays = getRenewalCycleDays(frequency)

  return cycleDays * DAY_MS
}

/** Returns how many milliseconds remain before the listing's renewal cycle ends. */
export function getListingTimeRemainingMs(
  listing: Listing,
  globalFrequency: RenewalFrequency = 'weekly',
  now = Date.now(),
): number {
  let renewalDate = listing.last_renewed_at

  if (!renewalDate) {
    renewalDate = listing.created_at
  }

  if (!renewalDate) {
    renewalDate = new Date(now).toISOString()
  }

  const renewedAt = new Date(renewalDate).getTime()

  if (!Number.isFinite(renewedAt)) {
    return 0
  }

  const renewalDuration = getListingRenewalDurationMs(listing, globalFrequency)
  const elapsedTime = now - renewedAt

  return renewalDuration - elapsedTime
}

/**
 * Checks whether a listing has passed its renewal deadline.
 * Weekly and fortnightly global renewals can also expire on the configured weekday.
 */
export function isListingExpired(
  listing: Listing,
  globalFrequency: RenewalFrequency = 'weekly',
  globalDay = 'Monday',
  now = Date.now(),
): boolean {
  let renewalDate = listing.last_renewed_at

  if (!renewalDate) {
    renewalDate = listing.created_at
  }

  if (!renewalDate) {
    renewalDate = new Date(now).toISOString()
  }

  const renewedAt = new Date(renewalDate).getTime()

  if (!Number.isFinite(renewedAt)) {
    return false
  }

  const frequency = getListingRenewalFrequency(listing, globalFrequency)
  const cycleDays = getRenewalCycleDays(frequency)
  const elapsedTime = now - renewedAt
  const daysSinceRenewed = elapsedTime / DAY_MS

  if (daysSinceRenewed >= cycleDays) {
    return true
  }

  const usesGlobalRenewal = listing.use_global_renewal !== false
  const isWeeklyRenewal = frequency === 'weekly'
  const isBiweeklyRenewal = frequency === 'biweekly'

  if (!usesGlobalRenewal || (!isWeeklyRenewal && !isBiweeklyRenewal)) {
    return false
  }

  const weekdays = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ]

  const targetDay = weekdays.indexOf(globalDay)
  const currentDay = new Date(now).getDay()
  const renewedDay = new Date(renewedAt).getDay()

  if (daysSinceRenewed >= 1 && currentDay === targetDay && renewedDay !== targetDay) {
    return true
  }

  return false
}

/**
 * Expiry check that is safe to use for any viewer.
 * The database decides expiry using the OWNER's renewal settings and marks the
 * listing 'Expired'. A buyer's own renewal setting must never hide someone
 * else's listing, so only the owner's view recalculates the deadline locally.
 */
export function isListingExpiredForViewer(
  listing: Listing,
  viewerId: string | null | undefined,
  globalFrequency: RenewalFrequency = 'weekly',
  globalDay = 'Monday',
  now = Date.now(),
): boolean {
  const isOwner = Boolean(viewerId) && listing.user_id === viewerId

  if (isOwner) {
    return isListingExpired(listing, globalFrequency, globalDay, now)
  }

  return (listing.status ?? '').toLowerCase() === 'expired'
}
