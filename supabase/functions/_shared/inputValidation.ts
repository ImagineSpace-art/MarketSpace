/** Shared input rules used by the browser, the Edge Functions and the tests. */

/**
 * Cleans a person's name while it is being typed.
 *
 * Allowed: letters from any alphabet (so José, Zoë and Chileshe all work), plus a single space,
 * apostrophe or hyphen between parts (Ng'ambi, O'Neil, De Souza, Mary-Ann).
 * Not allowed: numbers, underscores, slashes, equal signs and other symbols.
 */
export function sanitizePersonName(value: string) {
  // Step 1: write accented letters in one standard form.
  let name = value.normalize('NFC')

  // Step 2: change curly apostrophes and similar marks into a plain apostrophe.
  name = name.replace(/[’‘`ʼ]/g, "'")

  // Step 3: change the different kinds of dash into a plain hyphen.
  name = name.replace(/[‐‑–—]/g, '-')

  // Step 4: remove everything that is not a letter, a mark on a letter, a space, an apostrophe or a hyphen.
  // \p{L} means "any letter" and \p{M} means "a mark on a letter, such as an accent".
  name = name.replace(/[^\p{L}\p{M} '-]/gu, '')

  // Step 5: turn two or more spaces in a row into one space, and two or more hyphens into one hyphen.
  name = name.replace(/ {2,}/g, ' ')
  name = name.replace(/-{2,}/g, '-')

  return name
}

// A name is one or more parts. Each part starts with a letter and is followed by letters or accent marks.
// Parts are separated by exactly one space, apostrophe or hyphen.
const PERSON_NAME_PATTERN = /^\p{L}[\p{L}\p{M}]*(?:[ '-][\p{L}][\p{L}\p{M}]*)*$/u

/** Returns an error message, or an empty string when the name is fine. */
export function validatePersonName(value: string, label = 'Name') {
  let name = value.normalize('NFC')
  name = name.replace(/[’‘`ʼ]/g, "'")
  name = name.trim()

  if (name === '') {
    return 'Enter your ' + label.toLowerCase() + '.'
  }

  // Count only the letters, so a name like "-- ''" does not pass.
  const lettersOnly = name.replace(/[^\p{L}]/gu, '')
  if (lettersOnly.length < 2) {
    return label + ' must contain at least 2 letters.'
  }

  if (name.length > 80) {
    return label + ' must be 80 characters or fewer.'
  }

  if (!PERSON_NAME_PATTERN.test(name)) {
    return label + " can only contain letters, with a space, apostrophe or hyphen between parts (for example Ng'ambi or Mary-Ann). No numbers or other symbols."
  }

  return ''
}

// Letters, digits and . _ % + - before the @, then a domain such as example.co.zm.
const EMAIL_PATTERN =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/

/** Returns true when the text looks like a real email address. */
export function isValidEmail(value: string) {
  const email = value.trim()

  if (email === '') return false
  if (email.length > 254) return false
  if (!EMAIL_PATTERN.test(email)) return false

  // The part before the @ has extra rules.
  const atPosition = email.lastIndexOf('@')
  const localPart = email.slice(0, atPosition)
  if (localPart.length > 64) return false
  if (localPart.startsWith('.')) return false
  if (localPart.endsWith('.')) return false
  if (localPart.includes('..')) return false

  return true
}
