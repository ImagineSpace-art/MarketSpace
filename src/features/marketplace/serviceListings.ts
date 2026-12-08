export const SERVICE_PRICE_UNITS = ['fixed', 'from', 'per_hour', 'per_day'] as const

export type ServicePriceUnit = typeof SERVICE_PRICE_UNITS[number]

export const PROHIBITED_LISTING_TERMS = [
  'counterfeit',
  'fake id',
  'stolen goods',
  'illegal drugs',
  'firearms',
  'weapon sales',
  'human trafficking',
  'child exploitation',
] as const

/**
 * Finds the first prohibited term that appears in a listing description.
 * Returns undefined when none of the prohibited terms are present.
 */
export function findProhibitedListingTerm(value: string) {
  const normalizedValue = value.toLowerCase()

  for (const prohibitedTerm of PROHIBITED_LISTING_TERMS) {
    if (normalizedValue.includes(prohibitedTerm)) {
      return prohibitedTerm
    }
  }

  return undefined
}

/** Converts a service price unit into the text shown beside its price. */
export function formatServicePriceUnit(unit?: ServicePriceUnit | null) {
  switch (unit) {
    case 'from':
      return 'from'

    case 'per_hour':
      return '/ hour'

    case 'per_day':
      return '/ day'

    default:
      return ''
  }
}
