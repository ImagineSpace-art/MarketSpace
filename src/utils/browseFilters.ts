import type { BusinessProfile, Listing } from '../types'
import { matchesSearchTerms, parsePrice } from './searchMatch'
import { getMarketplaceLocationName, groupStoreLocation } from '../features/marketplace/storeLocations'

export type BrowseFilters = {
  categories: string[]
  locations: string[]
  conditions: string[]
  sellers: string[]
  ratings: string[]
  minPrice: string
  maxPrice: string
}

export type BrowseSellerOption = {
  id: string
  label: string
}

/** Finds the store profile that sells a listing, or undefined for an individual seller. */
function getListingBusiness(
  listing: Listing,
  businesses: Record<string, BusinessProfile>,
): BusinessProfile | undefined {
  // First try to find the store by the id of its owner.
  let ownerId = ''
  if (listing.user_id) {
    ownerId = listing.user_id
  }
  const businessByOwner = businesses[ownerId]
  if (businessByOwner) return businessByOwner

  // Otherwise look through all stores for one with the same store id.
  const allBusinesses = Object.values(businesses)
  for (const business of allBusinesses) {
    if (business.storeId && business.storeId === listing.store_id) return business
  }

  return undefined
}

/** Works out one id for the seller of a listing, used by the seller filter. */
function getSellerId(listing: Listing, business: BusinessProfile | undefined): string {
  if (listing.user_id) return listing.user_id
  if (business && business.userId) return business.userId
  if (listing.store_id) return listing.store_id
  return 'listing:' + listing.id
}

/** Finds the place name to show for a listing, or undefined when it is not known. */
export function getBrowseListingLocation(
  listing: Listing,
  businesses: Record<string, BusinessProfile>,
): string | undefined {
  const business = getListingBusiness(listing, businesses)

  // 1. The area the listing is offered in.
  const serviceArea = getMarketplaceLocationName(listing.service_area_id)
  if (serviceArea) return serviceArea

  // Without a store there is nothing more to check.
  if (!business) return undefined

  // 2. The location name written on the store.
  if (business.locationName && business.locationName.trim()) {
    return business.locationName.trim()
  }

  // 3. The named location the store belongs to.
  if (business.locationId) {
    const businessLocation = getMarketplaceLocationName(business.locationId)
    if (businessLocation) return businessLocation
  }

  // 4. A place worked out from the store address.
  if (!business.address) return undefined

  const location = groupStoreLocation(business.address)
  if (location === 'Other locations') return undefined
  return location
}

/** Builds the list of sellers shown in the seller filter, sorted by name. */
export function getBrowseSellerOptions(
  listings: Listing[],
  businesses: Record<string, BusinessProfile>,
): BrowseSellerOption[] {
  // A Map keeps one entry for each seller id, so a seller with many listings appears once.
  const labelsBySellerId = new Map<string, string>()

  for (const listing of listings) {
    const business = getListingBusiness(listing, businesses)
    const id = getSellerId(listing, business)

    let label = 'Individual seller'
    if (business && business.shopName) {
      label = business.shopName
    } else if (listing.seller_name) {
      label = listing.seller_name
    }

    labelsBySellerId.set(id, label)
  }

  const options: BrowseSellerOption[] = []
  for (const [id, label] of labelsBySellerId) {
    options.push({ id: id, label: label })
  }

  options.sort(function compareByLabel(first, second) {
    return first.label.localeCompare(second.label)
  })

  return options
}

/** Returns only the listings that match every filter and the search words. */
export function filterBrowseListings(
  listings: Listing[],
  businesses: Record<string, BusinessProfile>,
  filters: BrowseFilters,
  query = '',
): Listing[] {
  const normalizedQuery = query.trim().toLowerCase()

  // The shopper may tick several ratings. The highest one ticked is the minimum rating.
  let minimumRating = 0
  for (const ratingText of filters.ratings) {
    const ratingNumber = Number(ratingText)
    if (ratingNumber > minimumRating) {
      minimumRating = ratingNumber
    }
  }

  // An empty price box means "no limit".
  let minimumPrice: number | undefined = undefined
  if (filters.minPrice !== '') {
    minimumPrice = Number(filters.minPrice)
  }

  let maximumPrice: number | undefined = undefined
  if (filters.maxPrice !== '') {
    maximumPrice = Number(filters.maxPrice)
  }

  const matchingListings: Listing[] = []

  for (const listing of listings) {
    const business = getListingBusiness(listing, businesses)
    const sellerId = getSellerId(listing, business)
    const location = getBrowseListingLocation(listing, businesses)
    const price = parsePrice(listing.price)

    // The rating comes from the listing, or from the store, or is 0.
    let ratingValue: unknown = 0
    if (listing.rating) {
      ratingValue = listing.rating
    } else if (business && business.rating) {
      ratingValue = business.rating
    }
    const rating = Number(ratingValue)

    // Each check below skips the listing when it does not match.
    if (filters.categories.length > 0 && !filters.categories.includes(listing.category)) continue

    if (filters.locations.length > 0) {
      if (!location) continue
      if (!filters.locations.includes(location)) continue
    }

    // A listing with no condition counts as "New".
    let condition = 'New'
    if (listing.condition) {
      condition = listing.condition
    }
    if (filters.conditions.length > 0 && !filters.conditions.includes(condition)) continue

    if (filters.sellers.length > 0 && !filters.sellers.includes(sellerId)) continue

    if (minimumPrice !== undefined && Number.isFinite(minimumPrice) && price < minimumPrice) continue
    if (maximumPrice !== undefined && Number.isFinite(maximumPrice) && price > maximumPrice) continue

    if (rating < minimumRating) continue

    // Finally check the search words against the title, description, category and seller names.
    if (normalizedQuery !== '') {
      let sellerName = ''
      if (listing.seller_name) sellerName = listing.seller_name

      let shopName = ''
      if (business && business.shopName) shopName = business.shopName

      const searchableText =
        listing.title + ' ' + listing.description + ' ' + listing.category + ' ' + sellerName + ' ' + shopName

      if (!matchesSearchTerms(searchableText, normalizedQuery)) continue
    }

    matchingListings.push(listing)
  }

  return matchingListings
}
