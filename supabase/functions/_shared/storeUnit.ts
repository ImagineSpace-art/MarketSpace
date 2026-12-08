export const PILOT_MALL = 'Iringa Mall'

/**
 * Checks a shop or unit number, for example A12, G-07 or Shop 14B.
 * It must be 1 to 20 characters, start with a letter or digit, and then use only
 * letters, digits, spaces, slashes, dots and hyphens.
 */
export function isValidUnitNumber(value: string) {
  const unit = value.trim()
  return /^[A-Za-z0-9][A-Za-z0-9 /.-]{0,19}$/.test(unit)
}

/** Builds the stored address, for example "SHOP 14B, Iringa Mall". */
export function formatStoreAddress(unit: string) {
  let cleaned = unit.trim()
  cleaned = cleaned.replace(/\s+/g, ' ') // turn any run of spaces into one space
  cleaned = cleaned.toUpperCase()
  return cleaned + ', ' + PILOT_MALL
}
