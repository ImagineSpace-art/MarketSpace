/** Shared input rules used by the browser, the Edge Functions and the tests. */

/** Letters A–Z only. A single space, hyphen or apostrophe may separate parts (Mary-Ann, O'Neil). */
export function sanitizePersonName(value: string) {
  return value
    .replace(/[’‘`]/g, "'")
    .replace(/[^A-Za-z '-]/g, '')
    .replace(/ {2,}/g, ' ')
}

export function validatePersonName(value: string, label = 'Name') {
  const name = value.trim()
  if (!name) return `Enter your ${label.toLowerCase()}.`
  if (name.length < 2) return `${label} must contain at least 2 letters.`
  if (name.length > 80) return `${label} must be 80 characters or fewer.`
  if (!/^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(name)) {
    return `${label} can only contain the letters A to Z (spaces, hyphens and apostrophes are allowed between letters, no numbers).`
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
