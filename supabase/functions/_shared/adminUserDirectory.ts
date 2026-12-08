export const USER_DIRECTORY_ROLES = ['all', 'shopper', 'seller', 'moderator'] as const
export type UserDirectoryRoleFilter = typeof USER_DIRECTORY_ROLES[number]

export const USER_DIRECTORY_STORE_STATUSES = [
  'all',
  'no_store',
  'draft',
  'pending_review',
  'awaiting_verification',
  'approved',
  'rejected',
  'suspended',
] as const
export type UserDirectoryStoreStatusFilter = typeof USER_DIRECTORY_STORE_STATUSES[number]

/** Checks whether a value is one of the supported user-role filters. */
export function isUserDirectoryRole(value: unknown): value is UserDirectoryRoleFilter {
  if (typeof value !== 'string') {
    return false
  }

  const allowedRoles: readonly string[] = USER_DIRECTORY_ROLES
  return allowedRoles.includes(value)
}

/** Checks whether a value is one of the supported store-status filters. */
export function isUserDirectoryStoreStatus(value: unknown): value is UserDirectoryStoreStatusFilter {
  if (typeof value !== 'string') {
    return false
  }

  const allowedStatuses: readonly string[] = USER_DIRECTORY_STORE_STATUSES
  return allowedStatuses.includes(value)
}

/** Removes control characters from a search term and trims surrounding spaces. */
export function cleanUserDirectorySearch(value: string) {
  let cleanedSearch = ''

  for (const character of Array.from(value)) {
    const characterCode = character.charCodeAt(0)

    const isEarlyControlCharacter = characterCode <= 8
    const isVerticalTab = characterCode === 11
    const isFormFeed = characterCode === 12
    const isMiddleControlCharacter = characterCode >= 14 && characterCode <= 31
    const isDeleteCharacter = characterCode === 127

    const isControlCharacter =
      isEarlyControlCharacter ||
      isVerticalTab ||
      isFormFeed ||
      isMiddleControlCharacter ||
      isDeleteCharacter

    if (!isControlCharacter) {
      cleanedSearch += character
    }
  }

  return cleanedSearch.trim()
}

/**
 * Hides most digits in a phone number before it is shown in the admin directory.
 * Returns null when the supplied value contains no digits.
 */
export function maskPhoneNumber(value: string | null | undefined) {
  let trimmedPhone = ''

  if (value) {
    trimmedPhone = value.trim()
  }

  const digits = trimmedPhone.replace(/\D/g, '')

  if (digits === '') {
    return null
  }

  if (digits.length <= 6) {
    return '••• ' + digits.slice(-2)
  }

  const lastThreeDigits = digits.slice(-3)
  const isZambianNumber = trimmedPhone.startsWith('+260') || digits.startsWith('260')

  if (isZambianNumber && digits.length >= 9) {
    const visibleMiddleDigits = digits.slice(3, 5)
    return '+260 ' + visibleMiddleDigits + ' ••• ' + lastThreeDigits
  }

  let plusSign = ''
  if (trimmedPhone.startsWith('+')) {
    plusSign = '+'
  }

  const visiblePrefixLength = Math.min(3, digits.length - 4)
  const visiblePrefix = digits.slice(0, visiblePrefixLength)

  return plusSign + visiblePrefix + ' ••• ' + lastThreeDigits
}
