/**
 * Creates an HMAC-SHA256 hash for a sensitive value.
 * The secret is used as the signing key and is never returned or stored here.
 */
async function hmacSha256(value: string, secret: string) {
  const encodedSecret = new TextEncoder().encode(secret)

  const signingKey = await crypto.subtle.importKey(
    'raw',
    encodedSecret,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )

  const encodedValue = new TextEncoder().encode(value)
  const signature = await crypto.subtle.sign('HMAC', signingKey, encodedValue)
  const signatureBytes = new Uint8Array(signature)

  let hexadecimalHash = ''

  for (const byte of signatureBytes) {
    const twoDigitHex = byte.toString(16).padStart(2, '0')
    hexadecimalHash += twoDigitHex
  }

  return hexadecimalHash
}

/** Trims and uppercases a government ID number before it is hashed. */
export function normalizeIdNumber(value: string) {
  const normalizedId = value.trim().toUpperCase()

  if (normalizedId === '') {
    throw new Error('Enter your government ID number.')
  }

  return normalizedId
}

/** Converts an accepted Zambian or international phone number into E.164 format. */
export function normalizePhoneE164(value: string) {
  const trimmedPhone = value.trim()
  const compactPhone = trimmedPhone.replace(/[\s().-]/g, '')

  let normalizedPhone = ''

  if (compactPhone.startsWith('+')) {
    normalizedPhone = compactPhone
  } else if (compactPhone.startsWith('260')) {
    normalizedPhone = '+' + compactPhone
  }

  const isValidInternationalPhone = /^\+[1-9]\d{7,14}$/.test(normalizedPhone)

  if (!isValidInternationalPhone) {
    throw new Error('The verified phone number is not in a valid international format.')
  }

  return normalizedPhone
}

/**
 * Normalizes and hashes an ID number or phone number.
 * A configured secret is required so the same input produces a protected, stable hash.
 */
export async function hashSensitiveIdentifier(
  value: string,
  kind: 'id' | 'phone',
  secret: string,
) {
  if (!secret) {
    throw new Error('STORE_ID_HASH_SECRET must be configured in Supabase Edge Function secrets.')
  }

  let normalizedValue = ''

  if (kind === 'id') {
    normalizedValue = normalizeIdNumber(value)
  } else {
    normalizedValue = normalizePhoneE164(value)
  }

  return hmacSha256(normalizedValue, secret)
}
