import type { Listing } from '../../types'
import { matchesSearchTerms, parsePrice } from '../../utils/searchMatch'
import { getBoutiqueGridListings, type BoutiqueGridSortOrder } from './boutiqueGridModel'

export type StoreListingFilters = {
  query: string
  departmentId: string
  condition: string
  minPrice: string
  maxPrice: string
  sort: BoutiqueGridSortOrder
}

export const DEFAULT_STORE_LISTING_FILTERS: StoreListingFilters = {
  query: '',
  departmentId: 'all',
  condition: 'all',
  minPrice: '',
  maxPrice: '',
  sort: 'default',
}

export function hasActiveStoreListingFilters(filters: StoreListingFilters): boolean {
  return Boolean(filters.query.trim())
    || filters.departmentId !== 'all'
    || filters.condition !== 'all'
    || filters.minPrice !== ''
    || filters.maxPrice !== ''
}

export function getStoreListingConditions(listings: Listing[]): string[] {
  return [...new Set(listings.map(listing => listing.condition || 'New'))].sort()
}

export function filterStoreListings(listings: Listing[], filters: StoreListingFilters): Listing[] {
  const min = filters.minPrice === '' ? undefined : Number(filters.minPrice)
  const max = filters.maxPrice === '' ? undefined : Number(filters.maxPrice)

  return getBoutiqueGridListings(listings, filters.departmentId, filters.sort).filter(listing => {
    const text = `${listing.title} ${listing.description || ''} ${listing.category || ''}`
    if (!matchesSearchTerms(text, filters.query)) return false
    if (filters.condition !== 'all' && (listing.condition || 'New') !== filters.condition) return false
    const price = parsePrice(listing.price)
    if (min !== undefined && Number.isFinite(min) && price < min) return false
    if (max !== undefined && Number.isFinite(max) && price > max) return false
    return true
  })
}
