/** Shared input rules, so every form checks the same way. */

export const LIMITS = {
  message: 2000,
  reason: 500,
  address: 200,
  search: 100,
} as const

export const ZAMBIA_DIAL_CODE = '+260'

/**
 * Reduces anything typed or pasted (0971234567, +260 97 1234567, 260971234567)
 * to the nine digits after +260. A leading 0 is dropped, never kept.
 */
export function localPhoneDigits(value: string) {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('260') && digits.length > 9) digits = digits.slice(3)
  return digits.replace(/^0+/, '').slice(0, 9)
}

/** The full number to store, or an empty string when no digits have been typed. */
export function toFullPhone(value: string) {
  const digits = localPhoneDigits(value)
  return digits ? `${ZAMBIA_DIAL_CODE}${digits}` : ''
}

/** +260 followed by exactly nine digits, the first of which is not 0 (for example +260970123456). */
export function isValidPhone(value: string) {
  return /^\+260[1-9][0-9]{8}$/.test(value.trim())
}

export function isTextWithin(value: string, min: number, max: number) {
  const length = value.trim().length
  return length >= min && length <= max
}

/** Removes control characters and trims; keeps normal punctuation and unicode letters. */
export function cleanText(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
}
