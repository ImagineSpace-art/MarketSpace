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

export function isUserDirectoryRole(value: unknown): value is UserDirectoryRoleFilter {
  return typeof value === 'string' && (USER_DIRECTORY_ROLES as readonly string[]).includes(value)
}

export function isUserDirectoryStoreStatus(value: unknown): value is UserDirectoryStoreStatusFilter {
  return typeof value === 'string' && (USER_DIRECTORY_STORE_STATUSES as readonly string[]).includes(value)
}

export function cleanUserDirectorySearch(value: string) {
  return Array.from(value)
    .filter(character => {
      const code = character.charCodeAt(0)
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127)
    })
    .join('')
    .trim()
}

export function maskPhoneNumber(value: string | null | undefined) {
  const trimmed = value?.trim() || ''
  const digits = trimmed.replace(/\D/g, '')
  if (!digits) return null
  if (digits.length <= 6) return `••• ${digits.slice(-2)}`

  const lastThree = digits.slice(-3)
  if ((trimmed.startsWith('+260') || digits.startsWith('260')) && digits.length >= 9) {
    return `+260 ${digits.slice(3, 5)} ••• ${lastThree}`
  }

  const prefix = `${trimmed.startsWith('+') ? '+' : ''}${digits.slice(0, Math.min(3, digits.length - 4))}`
  return `${prefix} ••• ${lastThree}`
}
