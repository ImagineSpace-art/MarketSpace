/**
 * Turns a phone number typed in any style into the international style, for example
 * "0971234567" or "260971234567" both become "+260971234567".
 * Returns undefined when there is no phone number or it has no digits.
 */
export function formatZambianPhoneNumber(phone: string | undefined): string | undefined {
  if (!phone) return undefined

  // Keep only the digits.
  const digits = phone.replace(/\D/g, '')
  if (digits === '') return undefined

  // Already starts with the country code 260.
  if (digits.startsWith('260')) {
    return '+' + digits
  }

  // Otherwise remove one leading 0 (if there is one) and add the country code.
  const withoutLeadingZero = digits.replace(/^0/, '')
  return '+260' + withoutLeadingZero
}
