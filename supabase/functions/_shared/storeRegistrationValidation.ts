// Store addresses that sellers may not use because they look official.
export const RESERVED_SUBDOMAINS = new Set([
  'www', 'admin', 'api', 'support', 'mail', 'help', 'root', 'billing', 'marketspace',
  'login', 'signup', 'auth', 'account', 'accounts', 'store', 'stores', 'market', 'checkout',
  'dashboard', 'status', 'static', 'assets', 'cdn', 'dev', 'test', 'ftp', 'app', 'blog',
])

// Famous brand names that a store address may not copy.
export const PROTECTED_BRANDS = [
  'adidas', 'aliexpress', 'amazon', 'apple', 'balenciaga', 'chanel', 'cocacola', 'disney',
  'ebay', 'facebook', 'google', 'gucci', 'instagram', 'louisvuitton', 'lululemon', 'meta',
  'microsoft', 'netflix', 'nike', 'porsche', 'puma', 'rolex', 'samsung', 'shein', 'tesla',
  'tiktok', 'toyota', 'youtube', 'zara',
]

// Email services that give out short-lived addresses. Sellers may not register with them.
export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com', 'burnermail.io', 'crazymailing.com', 'discard.email', 'dispostable.com',
  'emailondeck.com', 'fakeinbox.com', 'fakemail.net', 'getairmail.com', 'getnada.com',
  'guerrillamail.com', 'guerrillamailblock.com', 'inboxkitten.com', 'mail-temporaire.fr',
  'mailcatch.com', 'maildrop.cc', 'mailinator.com', 'mailnesia.com', 'mintemail.com',
  'mohmal.com', 'mytemp.email', 'sharklasers.com', 'spambog.com', 'spamgourmet.com',
  'tempmail.com', 'tempmail.net', 'tempmailo.com', 'tempr.email', 'tempail.com',
  'temp-mail.org', 'tempinbox.com', 'tmail.com', 'trashmail.com', 'trashmail.net',
  'throwawaymail.com', 'yopmail.com',
])

/** Lowercase, remove accents and keep only letters and digits, so "Nïke-Shop!" becomes "nikeshop". */
function normalizedName(value: string) {
  let text = value.toLowerCase()
  text = text.normalize('NFKD') // split accented letters into the letter and its accent
  text = text.replace(/[̀-ͯ]/g, '') // remove the accents
  text = text.replace(/[^a-z0-9]/g, '') // remove everything that is not a letter or digit
  return text
}

/**
 * Counts how many single-letter changes (add, remove or swap one letter) turn one word into another.
 * "nike" and "nikee" have distance 1. This catches names that copy a brand with one small mistake.
 */
function editDistance(left: string, right: string) {
  // row[j] holds the distance between the first i letters of left and the first j letters of right.
  const row: number[] = []
  for (let j = 0; j <= right.length; j += 1) {
    row.push(j)
  }

  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = row[0]
    row[0] = i

    for (let j = 1; j <= right.length; j += 1) {
      const above = row[j]

      // A swap costs 1, unless the two letters are already the same.
      let swapCost = 1
      if (left[i - 1] === right[j - 1]) {
        swapCost = 0
      }

      const removeCost = row[j] + 1
      const addCost = row[j - 1] + 1
      row[j] = Math.min(removeCost, addCost, diagonal + swapCost)
      diagonal = above
    }
  }

  return row[right.length]
}

/** Returns true when the name contains a protected brand, or is one letter away from it. */
export function looksLikeProtectedBrand(value: string) {
  const candidate = normalizedName(value)

  for (const brand of PROTECTED_BRANDS) {
    if (candidate.includes(brand)) return true

    // Only compare spelling for brands with 4 or more letters, so short brands do not match everything.
    if (brand.length >= 4 && editDistance(candidate, brand) <= 1) return true
  }

  return false
}

/** Returns an error message, or an empty string when the store address is allowed. */
export function validateStoreSubdomain(value: string) {
  if (value.length < 3) {
    return 'Store addresses must contain at least 3 characters.'
  }

  // 3 to 63 characters: lowercase letters, digits and hyphens, never starting or ending with a hyphen.
  if (!/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/.test(value)) {
    return 'Use 3–63 lowercase letters, numbers, or hyphens.'
  }

  if (RESERVED_SUBDOMAINS.has(value)) {
    return 'That store address is reserved.'
  }

  if (looksLikeProtectedBrand(value)) {
    return 'That store address is too similar to a protected brand.'
  }

  return ''
}

/** Returns true when the email ends with a domain from the disposable list. */
export function isDisposableEmailDomain(email: string) {
  // The domain is the text after the last @.
  const parts = email.split('@')
  const lastPart = parts[parts.length - 1]
  const domain = lastPart.trim().toLowerCase()

  for (const blockedDomain of DISPOSABLE_EMAIL_DOMAINS) {
    if (domain === blockedDomain) return true
    if (domain.endsWith('.' + blockedDomain)) return true
  }

  return false
}

/** A Zambian NRC number, written as exactly 9 digits. */
export function isValidZambianNrc(value: string) {
  return /^[0-9]{9}$/.test(value)
}

/** Map coordinates are optional, but if one is given the other must be given too. */
export function validateOptionalMapCoordinates(latitudeValue: string, longitudeValue: string) {
  const latitudeText = latitudeValue.trim()
  const longitudeText = longitudeValue.trim()

  const hasLatitude = latitudeText !== ''
  const hasLongitude = longitudeText !== ''

  if (hasLatitude !== hasLongitude) {
    return 'Provide both map coordinates, or leave both blank.'
  }

  // Both are blank, which is allowed.
  if (!hasLatitude) return ''

  const latitude = Number(latitudeText)
  const longitude = Number(longitudeText)

  const latitudeIsValid = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
  const longitudeIsValid = Number.isFinite(longitude) && longitude >= -180 && longitude <= 180

  if (!latitudeIsValid || !longitudeIsValid) {
    return 'Provide valid map coordinates, or leave both blank.'
  }

  return ''
}

/** Returns true when a person born on dateOfBirth (written YYYY-MM-DD) is at least 18 years old today. */
export function isAtLeast18(dateOfBirth: string, today = new Date()) {
  const birthDate = new Date(dateOfBirth + 'T00:00:00Z')
  if (Number.isNaN(birthDate.getTime())) return false

  // The latest birth date that makes someone 18 today is exactly 18 years ago.
  const cutoff = new Date(Date.UTC(today.getUTCFullYear() - 18, today.getUTCMonth(), today.getUTCDate()))
  return birthDate <= cutoff
}
