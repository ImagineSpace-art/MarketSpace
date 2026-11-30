/** Every word the shopper typed must appear somewhere in the text (case-insensitive). */
export function matchesSearchTerms(text: string, query: string): boolean {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return true
  const haystack = text.toLowerCase()
  return terms.every(term => haystack.includes(term))
}

/** Reads a price such as 120, "120" or "K1,200.50" as a number. */
export function parsePrice(value: unknown): number {
  const parsed = Number(String(value ?? '').replace(/[^\d.]/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}
