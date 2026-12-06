/** Shared input rules used by the browser, the Edge Functions and the tests. */

/**
 * Person names: letters from any alphabet (so José, Zoë and Chileshe all work), plus a single space
 * apostrophe or hyphen between parts (Ng'ambi, O'Neil, De Souza, Mary-Ann). Numbers, underscores,
 * slashes, equal signs and other symbols are not allowed.
 */
export function sanitizePersonName(value: string) {
  return value
    .normalize('NFC')
    .replace(/[’‘`ʼ]/g, "'")
    .replace(/[‐‑–—]/g, '-')
    .replace(/[^\p{L}\p{M} '-]/gu, '')
    .replace(/ {2,}/g, ' ')
    .replace(/-{2,}/g, '-')
}

const PERSON_NAME_PATTERN = /^\p{L}[\p{L}\p{M}]*(?:[ '-][\p{L}][\p{L}\p{M}]*)*$/u

export function validatePersonName(value: string, label = 'Name') {
  const name = value.normalize('NFC').replace(/[’‘`ʼ]/g, "'").trim()
  if (!name) return `Enter your ${label.toLowerCase()}.`
  if (name.replace(/[^\p{L}]/gu, '').length < 2) return `${label} must contain at least 2 letters.`
  if (name.length > 80) return `${label} must be 80 characters or fewer.`
  if (!PERSON_NAME_PATTERN.test(name)) {
    return `${label} can only contain letters, with a space, apostrophe or hyphen between parts (for example Ng'ambi or Mary-Ann). No numbers or other symbols.`
  }
  return ''
}

const EMAIL_PATTERN =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/

export function isValidEmail(value: string) {
  const email = value.trim()
  if (!email || email.length > 254) return false
  if (!EMAIL_PATTERN.test(email)) return false
  const local = email.slice(0, email.lastIndexOf('@'))
  return local.length <= 64 && !local.startsWith('.') && !local.endsWith('.') && !local.includes('..')
}
