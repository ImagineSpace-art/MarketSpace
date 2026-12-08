/** Every word the shopper typed must appear somewhere in the text (case-insensitive). */
export function matchesSearchTerms(text: string, query: string): boolean {
  // Split the query into words. Several spaces count as one separator.
  const allWords = query.toLowerCase().trim().split(/\s+/)

  // Split can leave an empty piece when the query is empty, so keep only real words.
  const words: string[] = []
  for (const word of allWords) {
    if (word !== '') words.push(word)
  }

  // No words typed means everything matches.
  if (words.length === 0) return true

  const lowercaseText = text.toLowerCase()
  for (const word of words) {
    if (!lowercaseText.includes(word)) return false
  }
  return true
}

/** Reads a price such as 120, "120" or "K1,200.50" as a number. */
export function parsePrice(value: unknown): number {
  let text = ''
  if (value !== undefined && value !== null) {
    text = String(value)
  }

  // Keep only digits and dots, so "K1,200.50" becomes "1200.50".
  const onlyNumberCharacters = text.replace(/[^\d.]/g, '')
  const parsed = Number(onlyNumberCharacters)

  if (Number.isFinite(parsed)) return parsed
  return 0
}
