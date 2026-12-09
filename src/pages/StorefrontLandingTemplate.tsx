import { useState, type CSSProperties } from 'react'
import type { BusinessProfile, Listing, StoreCartItem, StoreReview } from '../types'
import { Listing as ListingCard } from '../components/Listing'
import { StoreReportControl } from '../components/StoreReportControl'
import { StoreInfoPanel } from '../components/store-theme/StoreInfoPanel'
import { StoreCartDrawer } from '../components/store-theme/StoreCartDrawer'
import { getStoreTemplateImageUrl } from '../features/store-templates/storeTemplateAssets'
import { filterStoreListings, getStoreListingConditions, hasActiveStoreListingFilters } from '../features/store-templates/storeListingSearch'
import { PILOT_MALL } from '../features/marketplace/storeLocations'
import { STORE_ACCENT_PALETTE } from '../features/store-templates/storeTemplateSchema'
import { getBoutiqueDepartmentSectionListings, getBoutiqueGridDepartments, type BoutiqueGridSortOrder } from '../features/store-templates/boutiqueGridModel'

export type StorefrontLandingContent = Record<string, string | undefined>

const fallback = (value: string | undefined, path: string) => {
  if (!value) return path
  return /^(https?:\/\/|data:image\/)/i.test(value) ? value : getStoreTemplateImageUrl(value)
}

type LandingProps = {
  shop: BusinessProfile
  listings: Listing[]
  content: StorefrontLandingContent
  preview?: boolean
  currentUserId?: string
  savedIds?: string[]
  storeReviews?: StoreReview[]
  cartCount?: number
  cartItems?: StoreCartItem[]
  onOpenListing?: (listing: Listing) => void
  onToggleSave?: (listingId: number) => void
  onMessageSeller?: () => void
  onAddReview?: (storeId: string, rating: number, comment: string) => void
  onReplyToReview?: (reviewId: string, replyText: string) => void
  onOpenInfo?: () => void
  onCloseInfo?: () => void
  isInfoOpen?: boolean
  onOpenCart?: () => void
  onCloseCart?: () => void
  onUpdateCartQuantity?: (listingId: number, quantity: number) => void
  onRemoveCartItem?: (listingId: number) => void
  onClearCart?: () => void
  onRequireSignIn?: () => void
  isCartOpen?: boolean
}

export function StorefrontLandingTemplate({
  shop, listings, content, preview = false, currentUserId = '', savedIds = [], storeReviews = [],
  cartCount = 0, cartItems = [], onOpenListing, onToggleSave, onMessageSeller, onAddReview, onReplyToReview, onOpenInfo, onCloseInfo = () => {}, isInfoOpen = false, onOpenCart,
  onCloseCart = () => {}, onUpdateCartQuantity = () => {}, onRemoveCartItem = () => {},
  onClearCart, onRequireSignIn = () => {}, isCartOpen = false,
}: LandingProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [departmentId, setDepartmentId] = useState('all')
  const [condition, setCondition] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState<BoutiqueGridSortOrder>('default')
  const departments = getBoutiqueGridDepartments(shop.collections || [], listings)
  const hasCartableItems = listings.some(listing => listing.listing_type !== 'service')
  const visibleDepartments = departments.slice(0, 3)
  const overflowDepartments = departments.slice(visibleDepartments.length)
  const accent = content.accentColor || STORE_ACCENT_PALETTE[0]
  const heroImage = fallback(content.heroImage || shop.cover, '/illustrations/banner_summer_collection.jpg')
  const promoImage = fallback(content.promoImage, '/illustrations/banner_electronics.png')
  const storyImage = fallback(content.storyImage, '/illustrations/store_banner_electronics.png')
  const reviews = storeReviews.filter(review => (shop.storeId && review.storeId === shop.storeId) || review.targetUserId === shop.userId)
  const filters = { query, departmentId, condition, minPrice, maxPrice, sort }
  const filtersActive = hasActiveStoreListingFilters(filters)
  const searchResults = filtersActive ? filterStoreListings(listings, filters) : []
  const conditions = getStoreListingConditions(listings)

  // Listings of this store that have an active boost for this viewer.
  const promotedListings: Listing[] = []
  for (const listing of listings) {
    if (listing.promoted) {
      promotedListings.push(listing)
    }
  }
  const clearSearch = () => { setQuery(''); setDepartmentId('all'); setCondition('all'); setMinPrice(''); setMaxPrice(''); setSort('default'); setSearchOpen(false) }
  const isOwner = Boolean(currentUserId) && currentUserId === shop.userId
  const care = shop.customerCare || {}
  const visitAddress = shop.address || PILOT_MALL
  const announcement = preview ? content.announcementText || shop.announcementBar : shop.announcementBar
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div className={`landing-store${preview ? ' landing-store-preview' : ''}`} style={{ '--landing-accent': accent } as CSSProperties}>
      {announcement && <div className="landing-announcement">{announcement}</div>}
      <header className="landing-header" id="landing-top">
        <button className="landing-mobile-menu" type="button" aria-label="Toggle departments" onClick={() => setMenuOpen(value => !value)}><span className="material-icons">menu</span></button>
        <button className="landing-brand" type="button" onClick={() => scrollTo('landing-top')}>{shop.shopName}</button>
        <nav className={menuOpen ? 'open' : ''} aria-label="Store navigation">
          <button type="button" onClick={() => scrollTo('landing-top')}>Home</button>
          <button type="button" onClick={() => scrollTo('landing-products')}>New arrivals</button>
          <button type="button" onClick={() => scrollTo('landing-story')}>About</button>
          {visibleDepartments.map(department => <button key={department.id} type="button" onClick={() => scrollTo(`landing-${department.id}`)}>{department.name}</button>)}
          {overflowDepartments.length > 0 && (
            <details className="landing-nav-dropdown">
              <summary>More <span aria-hidden="true">⌄</span></summary>
              <div>
                {overflowDepartments.map(department => <button key={department.id} type="button" onClick={() => scrollTo(`landing-${department.id}`)}>{department.name}</button>)}
              </div>
            </details>
          )}
        </nav>
        <div className="landing-header-actions">
          <button type="button" onClick={() => setSearchOpen(open => !open)} aria-label="Search this store" aria-expanded={searchOpen || filtersActive} title="Search"><span className="material-icons">search</span></button>
          {!preview && !isOwner && <button type="button" onClick={onOpenInfo} aria-label="Store information" title="Store information"><span className="material-icons">info_outline</span></button>}
          {hasCartableItems && <button className="landing-cart" type="button" onClick={onOpenCart} aria-label="Open cart"><span className="material-icons">shopping_bag</span><span>{cartCount}</span></button>}
        </div>
      </header>

      {(searchOpen || filtersActive) && (
        <form className="landing-search-panel" role="search" onSubmit={event => event.preventDefault()}>
          <input type="search" autoFocus value={query} maxLength={80} placeholder={`Search ${shop.shopName}`} aria-label={`Search ${shop.shopName}`} onChange={event => setQuery(event.target.value)} />
          {departments.length > 0 && (
            <select value={departmentId} aria-label="Department" onChange={event => setDepartmentId(event.target.value)}>
              <option value="all">All departments</option>
              {departments.map(department => <option key={department.id} value={String(department.id)}>{department.name}</option>)}
            </select>
          )}
          {conditions.length > 1 && (
            <select value={condition} aria-label="Condition" onChange={event => setCondition(event.target.value)}>
              <option value="all">Any condition</option>
              {conditions.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          )}
          <input type="number" min="0" step="any" inputMode="decimal" placeholder="Min K" aria-label="Minimum price" value={minPrice} onChange={event => setMinPrice(event.target.value)} />
          <input type="number" min="0" step="any" inputMode="decimal" placeholder="Max K" aria-label="Maximum price" value={maxPrice} onChange={event => setMaxPrice(event.target.value)} />
          <select value={sort} aria-label="Sort" onChange={event => setSort(event.target.value as BoutiqueGridSortOrder)}>
            <option value="default">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
          <button type="button" onClick={clearSearch}>{filtersActive ? 'Clear' : 'Close'}</button>
        </form>
      )}

      <main className={filtersActive ? 'landing-searching' : undefined}>
        {filtersActive && (
          <section className="landing-products landing-search-results" aria-live="polite">
            <div className="landing-section-heading"><p>Search</p><h2>{searchResults.length} {searchResults.length === 1 ? 'item' : 'items'} found</h2></div>
            {searchResults.length > 0
              ? <div className="landing-search-grid">{searchResults.map(listing => <ListingCard key={listing.id} listing={listing} saved={savedIds.includes(String(listing.id))} onOpen={onOpenListing || (() => {})} onToggleSave={preview ? undefined : onToggleSave} />)}</div>
              : <p className="landing-review-note">No items match your search. <button type="button" onClick={clearSearch}>Clear search</button></p>}
          </section>
        )}
        <section className="landing-hero" style={{ backgroundImage: `linear-gradient(rgba(20,16,12,.22), rgba(20,16,12,.28)), url("${heroImage}")` }}>
          <div className="landing-hero-copy">
            <p>{shop.shopName}</p>
            <h1>{content.heroHeadline || `Welcome to ${shop.shopName}`}</h1>
            <span>{content.heroSubheadline || shop.description || 'Browse our latest items and message us with any questions.'}</span>
            <button type="button" onClick={() => scrollTo('landing-products')}>{content.heroButtonLabel || 'Shop now'}</button>
          </div>
        </section>

        <section className="landing-benefits" aria-label="About this store">
          <div><span className="landing-benefit-icon" aria-hidden="true">⌂</span><strong>Visit the store</strong><small>{visitAddress}</small></div>
          <div><span className="landing-benefit-icon" aria-hidden="true">✉</span><strong>Message us</strong><small>No account needed to ask a question</small></div>
          <div><span className="landing-benefit-icon" aria-hidden="true">✓</span><strong>{shop.businessVerified ? 'Business verified' : shop.verifiedId ? 'Identity verified' : 'Local seller'}</strong><small>{shop.businessVerified ? 'Documents and video check completed' : 'Based at ' + PILOT_MALL}</small></div>
          <div><span className="landing-benefit-icon" aria-hidden="true">↻</span><strong>Store policies</strong><small>Delivery and returns are set by this store</small></div>
        </section>

        {promotedListings.length > 0 && (
          <section className="landing-products" id="landing-promoted">
            <div className="landing-section-heading"><p>Boosted by the seller</p><h2>Promoted</h2></div>
            <div className="landing-product-row">
              {promotedListings.slice(0, 4).map(listing => (
                <ListingCard
                  key={`promoted-${listing.id}`}
                  listing={listing}
                  saved={savedIds.includes(String(listing.id))}
                  onOpen={onOpenListing || (() => {})}
                  onToggleSave={preview ? undefined : onToggleSave}
                />
              ))}
            </div>
          </section>
        )}

        <section className="landing-products" id="landing-products">
          <div className="landing-section-heading"><p>Curated for you</p><h2>Latest arrivals</h2></div>
          <div className="landing-product-row">
            {getBoutiqueDepartmentSectionListings(listings, 'all', 'default').map(listing => <ListingCard key={listing.id} listing={listing} saved={savedIds.includes(String(listing.id))} onOpen={onOpenListing || (() => {})} onToggleSave={preview ? undefined : onToggleSave} />)}
          </div>
        </section>

        {departments.length > 0 && (
          <section className="landing-categories">
            <div className="landing-section-heading"><p>Shop by department</p><h2>Browse departments</h2></div>
            <div className="landing-category-row">
              {departments.map(department => {
                const departmentImage = fallback(department.bannerImage, '/illustrations/store_banner_electronics.png')
                return (
                  <button key={department.id} type="button" onClick={() => scrollTo(`landing-${department.id}`)}>
                    <img src={departmentImage} alt="" />
                    <strong>{department.name}</strong>
                    <span>Shop now</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        <section className="landing-promo" style={{ backgroundImage: `linear-gradient(90deg, rgba(18,18,18,.72), rgba(18,18,18,.05)), url("${promoImage}")` }}>
          <div><p>Featured edit</p><h2>{content.promoHeading || 'Make space for something special'}</h2><span>{content.promoText || 'A fresh selection chosen with style, function and lasting value in mind.'}</span><button type="button" onClick={() => scrollTo('landing-products')}>{content.promoButtonLabel || 'Explore now'}</button></div>
        </section>

        {departments.map(department => {
          const departmentListings = getBoutiqueDepartmentSectionListings(listings, String(department.id), 'default')
          if (!departmentListings.length) return null
          return <section className="landing-department" id={`landing-${department.id}`} key={department.id}><div className="landing-section-heading"><p>Shop by department</p><h2>{department.name}</h2></div><div className="landing-product-row">{departmentListings.map(listing => <ListingCard key={listing.id} listing={listing} saved={savedIds.includes(String(listing.id))} onOpen={onOpenListing || (() => {})} onToggleSave={preview ? undefined : onToggleSave} />)}</div></section>
        })}

        <section className="landing-story" id="landing-story">
          <img src={storyImage} alt="" />
          <div><p>Our story</p><h2>{content.storyHeading || `The people behind ${shop.shopName}`}</h2><span>{content.storyText || shop.description || `${shop.shopName} is based at ${visitAddress}.`}</span></div>
        </section>

        <section className="landing-reviews" id="landing-reviews">
          <div className="landing-section-heading"><p>Kind words</p><h2>Shopper reviews</h2></div>
          {!preview && !isOwner && currentUserId && onAddReview && (
            <form
              className="landing-review-form"
              onSubmit={event => {
                event.preventDefault()
                const form = event.currentTarget
                const comment = new FormData(form).get('comment')?.toString().trim() || ''
                if (rating > 0 && comment) {
                  onAddReview(shop.storeId || shop.userId, rating, comment)
                  form.reset()
                  setRating(0)
                }
              }}
            >
              <strong>Share your experience</strong>
              <div aria-label="Choose a rating">
                {[1, 2, 3, 4, 5].map(star => (
                  <button type="button" key={star} onClick={() => setRating(star)} aria-label={`${star} stars`}><span className="material-icons">{star <= rating ? 'star' : 'star_border'}</span></button>
                ))}
              </div>
              <textarea name="comment" rows={3} maxLength={1000} placeholder="What should other shoppers know?" required />
              <button type="submit">Post review</button>
            </form>
          )}
          {!preview && !isOwner && !currentUserId && <p className="landing-review-note"><button type="button" onClick={onRequireSignIn}>Sign in</button> to leave a review.</p>}
          {reviews.length > 0
            ? <div>{reviews.map(review => (
                <article key={review.id}>
                  <strong>{review.reviewerName}</strong><span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                  <p>{review.comment}</p>
                  {review.reply && <p className="landing-review-reply"><strong>Store reply:</strong> {review.reply}</p>}
                  {!preview && isOwner && !review.reply && onReplyToReview && (
                    <form className="landing-reply-form" onSubmit={event => {
                      event.preventDefault()
                      const reply = new FormData(event.currentTarget).get('reply')?.toString().trim() || ''
                      if (reply) onReplyToReview(review.id, reply)
                    }}>
                      <input name="reply" aria-label="Reply to review" placeholder="Reply to this review" required maxLength={1000} />
                      <button type="submit">Reply</button>
                    </form>
                  )}
                </article>
              ))}</div>
            : <p className="landing-review-note">Reviews from shoppers will appear here.</p>}
        </section>
      </main>

      <footer className="landing-footer">
        <div><button className="landing-brand" type="button" onClick={() => scrollTo('landing-top')}>{shop.shopName}</button><p>{content.footerTagline || 'Good finds, shared thoughtfully.'}</p>{!isOwner && <button className="landing-contact-button" type="button" onClick={onMessageSeller}>Message store</button>}</div>
        <div><strong>Visit us</strong><span>{visitAddress}</span>{care.hours && <span>Hours: {care.hours}</span>}{care.phone && <a href={`tel:${care.phone.replace(/[^\d+]/g, '')}`}>{care.phone}</a>}</div>
        {(content.instagramUrl || content.facebookUrl || content.tiktokUrl) && <div><strong>Social</strong>{content.instagramUrl && <a href={content.instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}{content.facebookUrl && <a href={content.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>}{content.tiktokUrl && <a href={content.tiktokUrl} target="_blank" rel="noreferrer">TikTok</a>}</div>}
        <div><span>Powered by MarketSpace</span>{!preview && shop.storeId && currentUserId !== shop.userId && <StoreReportControl storeId={shop.storeId} />}</div>
      </footer>

      {!preview && <><StoreCartDrawer isOpen={isCartOpen} onClose={onCloseCart} shop={shop} cartItems={cartItems} onUpdateQuantity={onUpdateCartQuantity} onRemoveItem={onRemoveCartItem} onClearCart={onClearCart} onOpenListing={onOpenListing} /><StoreInfoPanel isOpen={isInfoOpen} onClose={onCloseInfo} shop={shop} onMessageSeller={onMessageSeller} /></>}
    </div>
  )
}
