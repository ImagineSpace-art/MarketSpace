import { describe, expect, it } from 'vitest'
import type { Listing } from '../../types'
import { DEFAULT_STORE_LISTING_FILTERS, filterStoreListings, getStoreListingConditions, hasActiveStoreListingFilters } from './storeListingSearch'

const make = (id: number, title: string, price: number, extra: Partial<Listing> = {}) =>
  ({ id, title, description: '', category: 'Fashion', price, created_at: `2026-01-0${id}T00:00:00Z`, ...extra }) as Listing

const items = [
  make(1, 'Red leather bag', 300, { condition: 'New', collection_id: 'a' }),
  make(2, 'Blue denim jacket', 450, { condition: 'Used', collection_id: 'b' }),
  make(3, 'Leather belt', 120, { condition: 'New', collection_id: 'a' }),
]

describe('filterStoreListings', () => {
  it('returns everything, newest first, with default filters', () => {
    expect(filterStoreListings(items, DEFAULT_STORE_LISTING_FILTERS).map(item => item.id)).toEqual([3, 2, 1])
  })

  it('requires every typed word to match', () => {
    expect(filterStoreListings(items, { ...DEFAULT_STORE_LISTING_FILTERS, query: 'LEATHER bag' }).map(item => item.id)).toEqual([1])
  })

  it('filters by department, condition and price range', () => {
    expect(filterStoreListings(items, { ...DEFAULT_STORE_LISTING_FILTERS, departmentId: 'a' }).map(item => item.id)).toEqual([3, 1])
    expect(filterStoreListings(items, { ...DEFAULT_STORE_LISTING_FILTERS, condition: 'Used' }).map(item => item.id)).toEqual([2])
    expect(filterStoreListings(items, { ...DEFAULT_STORE_LISTING_FILTERS, minPrice: '200', maxPrice: '400' }).map(item => item.id)).toEqual([1])
  })

  it('sorts by price', () => {
    expect(filterStoreListings(items, { ...DEFAULT_STORE_LISTING_FILTERS, sort: 'price-asc' }).map(item => item.id)).toEqual([3, 1, 2])
    expect(filterStoreListings(items, { ...DEFAULT_STORE_LISTING_FILTERS, sort: 'price-desc' }).map(item => item.id)).toEqual([2, 1, 3])
  })

  it('reports active filters and available conditions', () => {
    expect(hasActiveStoreListingFilters(DEFAULT_STORE_LISTING_FILTERS)).toBe(false)
    expect(hasActiveStoreListingFilters({ ...DEFAULT_STORE_LISTING_FILTERS, query: ' bag ' })).toBe(true)
    expect(getStoreListingConditions(items)).toEqual(['New', 'Used'])
  })
})
