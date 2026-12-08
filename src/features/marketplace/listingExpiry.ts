import type { Listing } from '../../types'

// One day expressed in milliseconds.
export const DAY_MS = 24 * 60 * 60 * 1000

type RenewalFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly'

function getRenewalFrequency(
  listing: Listing,
  globalFrequency: RenewalFrequency,
): RenewalFrequency {
  // Use the listing's own renewal setting when it does not use the global setting.
  if (listing.use_global_renewal === false) {
    return listing.renewal_frequency || 'weekly'
  }

  return globalFrequency
}

function getCycleLengthInDays(frequency: RenewalFrequency): number {
  if (frequency === 'daily') {
    return 1
  }

  if (frequency === 'biweekly') {
    return 14
  }

  if (frequency === 'monthly') {
    return 30
  }

  // Weekly is the default.
  return 7
}

function getListingRenewalDate(listing: Listing, now: number): number {
  const renewalDate = listing.last_renewed_at || listing.created_at

  if (!renewalDate) {
    return now
  }

  return new Date(renewalDate).getTime()
}

export function getListingRenewalDurationMs(
  listing: Listing,
  globalFrequency: RenewalFrequency = 'weekly',
): number {
  const frequency = getRenewalFrequency(listing, globalFrequency)
  const cycleLengthInDays = getCycleLengthInDays(frequency)

  return cycleLengthInDays * DAY_MS
}

export function getListingTimeRemainingMs(
  listing: Listing,
  globalFrequency: RenewalFrequency = 'weekly',
  now = Date.now(),
): number {
  const renewedAt = getListingRenewalDate(listing, now)

  if (!Number.isFinite(renewedAt)) {
    return 0
  }

  const renewalDuration = getListingRenewalDurationMs(
    listing,
    globalFrequency,
  )

  const timeSinceRenewal = now - renewedAt

  return renewalDuration - timeSinceRenewal
}

export function isListingExpired(
  listing: Listing,
  globalFrequency: RenewalFrequency = 'weekly',
  globalDay = 'Monday',
  now = Date.now(),
): boolean {
  const renewedAt = getListingRenewalDate(listing, now)

  if (!Number.isFinite(renewedAt)) {
    return false
  }

  const frequency = getRenewalFrequency(listing, globalFrequency)
  const cycleLengthInDays = getCycleLengthInDays(frequency)

  const timeSinceRenewal = now - renewedAt
  const daysSinceRenewal = timeSinceRenewal / DAY_MS

  // A listing expires when its renewal cycle has passed.
  if (daysSinceRenewal >= cycleLengthInDays) {
    return true
  }

  // Global weekly and biweekly listings can also expire on the configured day.
  const usesGlobalRenewal = listing.use_global_renewal !== false
  const usesWeeklySchedule =
    frequency === 'weekly' || frequency === 'biweekly'

  if (usesGlobalRenewal && usesWeeklySchedule) {
    const daysOfWeek = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ]

    const targetDay = daysOfWeek.indexOf(globalDay)
    const currentDay = new Date(now).getDay()
    const renewedDay = new Date(renewedAt).getDay()

    if (
      daysSinceRenewal >= 1 &&
      currentDay === targetDay &&
      renewedDay !== targetDay
    ) {
      return true
    }
  }

  return false
}
