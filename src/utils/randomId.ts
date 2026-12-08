/**
 * Creates a random UUID using the browser's cryptography API.
 */
export function randomId(): string {
  const cryptoApi = globalThis.crypto

  // Use the built-in UUID method when the browser supports it.
  if (typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }

  // Older environments can build a UUID from 16 secure random bytes.
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16))

  // Set the version and variant bits required by the UUID format.
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  let hexadecimal = ''

  for (const byte of bytes) {
    const twoDigitHex = byte.toString(16).padStart(2, '0')
    hexadecimal += twoDigitHex
  }

  // Add hyphens in the standard UUID positions.
  const firstPart = hexadecimal.slice(0, 8)
  const secondPart = hexadecimal.slice(8, 12)
  const thirdPart = hexadecimal.slice(12, 16)
  const fourthPart = hexadecimal.slice(16, 20)
  const fifthPart = hexadecimal.slice(20)

  return firstPart + '-' + secondPart + '-' + thirdPart + '-' + fourthPart + '-' + fifthPart
}
