export function randomId(): string {
  // Use the browser's built-in UUID generator when it is available.
  const cryptoApi = globalThis.crypto

  if (typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }

  // Older environments may not support randomUUID.
  // Generate 16 cryptographically random bytes instead.
  const randomBytes = cryptoApi.getRandomValues(new Uint8Array(16))

  // Set the version and variant bits required by the UUID format.
  randomBytes[6] = (randomBytes[6] & 0x0f) | 0x40
  randomBytes[8] = (randomBytes[8] & 0x3f) | 0x80

  // Convert every byte into a two-character hexadecimal value.
  const hexadecimalCharacters = Array.from(
    randomBytes,
    (byte) => byte.toString(16).padStart(2, '0'),
  )

  // Join the hexadecimal values into one string.
  const hexadecimalId = hexadecimalCharacters.join('')

  // Insert hyphens to produce the standard UUID layout.
  const firstPart = hexadecimalId.slice(0, 8)
  const secondPart = hexadecimalId.slice(8, 12)
  const thirdPart = hexadecimalId.slice(12, 16)
  const fourthPart = hexadecimalId.slice(16, 20)
  const fifthPart = hexadecimalId.slice(20)

  return `${firstPart}-${secondPart}-${thirdPart}-${fourthPart}-${fifthPart}`
}
