import { useState, type CSSProperties } from 'react'
import type { BusinessProfile, Listing, StoreReview, StoreCartItem } from '../types'
import { Listing as ListingCard } from '../components/Listing'
import { StoreReportControl } from '../components/StoreReportControl'
import { StoreInfoPanel } from '../components/store-theme/StoreInfoPanel'
import { StoreCartDrawer } from '../components/store-theme/StoreCartDrawer'
import { getStoreTemplateImageUrl } from '../features/store-templates/storeTemplateAssets'
import { PILOT_MALL } from '../features/marketplace/storeLocations'
import { STORE_ACCENT_PALETTE } from '../features/store-templates/storeTemplateSchema'
import {
  getBoutiqueGridDepartments,
  type BoutiqueGridSortOrder,
} from '../features/store-templates/boutiqueGridModel'
import { filterStoreListings, getStoreListingConditions, hasActiveStoreListingFilters } from '../features/store-templates/storeListingSearch'

export type BoutiqueGridContent = Record<string, string | undefined>

const SHOW_POWERED_BY_MARKETSPACE = true
const DEFAULT_BANNER_IMAGE = '/illustrations/banner_summer_collection.jpg'
const DEFAULT_LOGO_IMAGE = '/favicon.svg'

type Props = {
  shop: BusinessProfile
  listings: Listing[]
  content: BoutiqueGridContent
  preview?: boolean
  currentUserId?: string
  savedIds?: string[]
  storeReviews?: StoreReview[]
  isFollowing?: boolean
  isNotified?: boolean
  followerCount?: number
  cartCount?: number
  cartItems?: StoreCartItem[]
  onOpenListing?: (listing: Listing) => void
  onToggleSave?: (listingId: number) => void
  onMessageSeller?: () => void
  onToggleFollow?: () => void
  onToggleNotify?: () => void
  onAddReview?: (storeId: string, rating: number, comment: string) => void
  onReplyToReview?: (reviewId: string, replyText: string) => void
  onUpdateCartQuantity?: (listingId: number, quantity: number) => void
  onRemoveCartItem?: (listingId: number) => void
  onClearCart?: () => void
  onOpenCart?: () => void
  onCloseCart?: () => void
  onOpenInfo?: () => void
  onCloseInfo?: () => void
  isCartOpen?: boolean
  isInfoOpen?: boolean
  onRequireSignIn?: () => void
}

function safeImageUrl(value: string | undefined, fallback: string) {
  if (!value) return fallback
  if (/^(https?:\/\/|data:image\/)/i.test(value)) return value
  return getStoreTemplateImageUrl(value)
}

function ContactStoreButton({ onMessageSeller }: { onMessageSeller?: () => void }) {
  return (
    <button className="boutique-contact-button" type="button" onClick={onMessageSeller}>
      Message store
    </button>
  )
}

export function BoutiqueGridTemplate({
  shop,
  listings,
  content,
  preview = false,
  currentUserId = '',
  savedIds = [],
  storeReviews = [],
  isFollowing = false,
  isNotified = false,
  followerCount = 0,
  cartCount = 0,
  cartItems = [],
  onOpenListing,
  onToggleSave,
  onMessageSeller,
  onToggleFollow,
  onToggleNotify,
  onAddReview,
  onReplyToReview,
  onUpdateCartQuantity = () => {},
  onRemoveCartItem = () => {},
  onClearCart,
  onOpenCart,
  onCloseCart = () => {},
  onOpenInfo,
  onCloseInfo = () => {},
  isCartOpen = false,
  isInfoOpen = false,
  onRequireSignIn = () => {},
}: Props) {
  const [selectedDepartment, setSelectedDepartment] = useState('all')
  const [sortOrder, setSortOrder] = useState<BoutiqueGridSortOrder>('default')
  const [catalogPage, setCatalogPage] = useState(1)
  const [query, setQuery] = useState('')
  const [condition, setCondition] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [rating, setRating] = useState(0)
  const reviews = storeReviews.filter(review => (shop.storeId && review.storeId === shop.storeId) || review.targetUserId === shop.userId)
  const isOwner = currentUserId === shop.userId && Boolean(currentUserId)
  const hasCartableItems = listings.some(listing => listing.listing_type !== 'service')

  const departments = getBoutiqueGridDepartments(shop.collections || [], listings)
  const visibleDepartments = departments.slice(0, 3)
  const overflowDepartments = departments.slice(visibleDepartments.length)
  const filters = { query, departmentId: selectedDepartment, condition, minPrice, maxPrice, sort: sortOrder }
  const allCatalogListings = filterStoreListings(listings, filters)
  const conditions = getStoreListingConditions(listings)

  // Listings of this store that have an active boost for this viewer.
  const promotedListings: Listing[] = []
  for (const listing of listings) {
    if (listing.promoted) {
      promotedListings.push(listing)
    }
  }
  const filtersActive = hasActiveStoreListingFilters(filters)
  const clearFilters = () => {
    setQuery(''); setSelectedDepartment('all'); setCondition('all'); setMinPrice(''); setMaxPrice(''); setCatalogPage(1)
  }
  const catalogPageSize = 12
  const catalogPageCount = Math.max(1, Math.ceil(allCatalogListings.length / catalogPageSize))
  const catalogListings = allCatalogListings.slice((catalogPage - 1) * catalogPageSize, catalogPage * catalogPageSize)

  // The image chosen in the template editor wins; the store's own cover and logo are the fallback.
  const bannerImage = safeImageUrl(content.bannerImage || shop.cover, DEFAULT_BANNER_IMAGE)
  const logoImage = safeImageUrl(content.logoImage || shop.logo, DEFAULT_LOGO_IMAGE)
  const care = shop.customerCare || {}
  const visitAddress = shop.address || PILOT_MALL
  const accent = content.accentColor || STORE_ACCENT_PALETTE[0]
  const announcement = preview ? content.announcementBar || shop.announcementBar : shop.announcementBar
  const averageRating = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : null

  const requireSignIn = (action?: () => void) => () => {
    if (!currentUserId) { onRequireSignIn(); return }
    action?.()
  }

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className={`boutique-store${preview ? ' boutique-store-preview' : ''}`} style={{ '--boutique-accent': accent } as CSSProperties}>
      <header className="boutique-header">
        <a className="boutique-brand" href="#boutique-top" onClick={event => { event.preventDefault(); scrollTo('boutique-top') }}>
          <img src={logoImage} alt="" aria-hidden="true" />
          <span>{shop.shopName}</span>
        </a>
        <nav className="boutique-nav" aria-label="Store navigation">
          <button type="button" onClick={() => scrollTo('boutique-top')}>Home</button>
          <button type="button" onClick={() => scrollTo('boutique-products')}>Shop</button>
          <button type="button" onClick={() => scrollTo('boutique-about')}>About</button>
          {visibleDepartments.map(department => (
            <button key={department.id} type="button" aria-current={selectedDepartment === department.id ? 'true' : undefined} onClick={() => { setSelectedDepartment(department.id); setCatalogPage(1); scrollTo('boutique-products') }}>{department.name}</button>
          ))}
          {overflowDepartments.length > 0 && (
            <details className="boutique-nav-dropdown">
              <summary>More departments <span aria-hidden="true">⌄</span></summary>
              <div>
                {overflowDepartments.map(department => (
                  <button key={department.id} type="button" onClick={() => { setSelectedDepartment(department.id); setCatalogPage(1); scrollTo('boutique-products') }}>{department.name}</button>
                ))}
              </div>
            </details>
          )}
        </nav>
        {!preview && currentUserId !== shop.userId && (
          <div className="boutique-actions">
            <button type="button" onClick={requireSignIn(onToggleFollow)} aria-pressed={isFollowing} title={isFollowing ? 'Unfollow store' : 'Follow store'}>
              <span className="material-icons">{isFollowing ? 'favorite' : 'favorite_border'}</span>
              <span className="boutique-action-label">{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
            <button type="button" onClick={requireSignIn(onToggleNotify)} aria-pressed={isNotified} title={isNotified ? 'Turn off store notifications' : 'Notify me'}>
              <span className="material-icons">{isNotified ? 'notifications_active' : 'notifications_none'}</span>
            </button>
            <button type="button" onClick={onOpenInfo} title="Store information">
              <span className="material-icons">info_outline</span>
            </button>
            {hasCartableItems && <button type="button" onClick={onOpenCart} title="Open cart">
              <span className="material-icons">shopping_bag</span>
              <span>{cartCount}</span>
            </button>}
          </div>
        )}
        {preview && <span className="boutique-preview-label">Live preview</span>}
      </header>

      <main id="boutique-top">
        {announcement && <div className="boutique-announcement">{announcement}</div>}
        <section className="boutique-hero boutique-catalog-banner" style={{ backgroundImage: `url("${bannerImage}")` }}>
          <div className="boutique-catalog-title">
            <h1>{content.bannerTitle || content.shopHeading || shop.shopName}</h1>
            {content.bannerSubtitle && <p>{content.bannerSubtitle}</p>}
          </div>
          <div className="boutique-store-status">
            {shop.businessVerified && <span className="boutique-business-verified"><span className="material-icons">verified_user</span> Business verified</span>}
            {shop.verifiedId && <span><span className="material-icons">verified</span> Identity verified</span>}
            {shop.verifiedLocation && <span><span className="material-icons">location_on</span> Location checked</span>}
            {shop.registeredBusiness && <span><span className="material-icons">workspace_premium</span> Registered business</span>}
            {shop.probationState === 'probation' && <span className="boutique-new-seller">New seller</span>}
          </div>
        </section>

        <section id="boutique-products" className="boutique-products-section">
          {promotedListings.length > 0 && (
            <div className="boutique-promoted-section" style={{ marginBottom: '28px' }}>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.3rem', fontWeight: 900 }}>Promoted</h2>
              <div className="boutique-catalog-grid">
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
            </div>
          )}
          <form className="boutique-search" role="search" onSubmit={event => { event.preventDefault(); scrollTo('boutique-products') }}>
            <span className="material-icons" aria-hidden="true">search</span>
            <input
              type="search"
              value={query}
              maxLength={80}
              placeholder={`Search ${shop.shopName}`}
              aria-label={`Search ${shop.shopName}`}
              onChange={event => { setQuery(event.target.value); setCatalogPage(1) }}
            />
          </form>
          <div className="boutique-catalog-toolbar">
            <div className="boutique-filter-dropdowns">
              <label>
                <span>Filter by</span>
                <select value={selectedDepartment} onChange={event => { setSelectedDepartment(event.target.value); setCatalogPage(1) }}>
                  <option value="all">Categories</option>
                  {departments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </label>
              {conditions.length > 1 && (
                <label>
                  <span>Condition</span>
                  <select value={condition} onChange={event => { setCondition(event.target.value); setCatalogPage(1) }}>
                    <option value="all">Any</option>
                    {conditions.map(item => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
              )}
              <label>
                <span>Price (K)</span>
                <input className="boutique-price-input" type="number" min="0" step="any" inputMode="decimal" placeholder="Min" aria-label="Minimum price" value={minPrice} onChange={event => { setMinPrice(event.target.value); setCatalogPage(1) }} />
                <input className="boutique-price-input" type="number" min="0" step="any" inputMode="decimal" placeholder="Max" aria-label="Maximum price" value={maxPrice} onChange={event => { setMaxPrice(event.target.value); setCatalogPage(1) }} />
              </label>
              {filtersActive && <button type="button" className="boutique-clear-filters" onClick={clearFilters}>Clear</button>}
            </div>
            <label className="boutique-sort">
              <span className="visually-hidden">Sort products</span>
              <select value={sortOrder} onChange={event => { setSortOrder(event.target.value as BoutiqueGridSortOrder); setCatalogPage(1) }}>
                <option value="default">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>

          <div className="boutique-catalog-grid">
            {catalogListings.map(listing => (
              <ListingCard
                key={`catalog-${listing.id}`}
                listing={listing}
                saved={savedIds.includes(String(listing.id))}
                onOpen={onOpenListing || (() => {})}
                onToggleSave={preview ? undefined : onToggleSave}
              />
            ))}
          </div>

          {!catalogListings.length && (
            <div className="boutique-empty-state">
              <span className="material-icons">storefront</span>
              <p>{filtersActive ? 'No items match your search.' : 'New items will appear here soon.'}</p>
              {filtersActive && <button type="button" className="boutique-clear-filters" onClick={clearFilters}>Clear search and filters</button>}
            </div>
          )}

          {allCatalogListings.length > catalogPageSize && (
            <nav className="boutique-pagination" aria-label="Catalog pagination">
              {Array.from({ length: catalogPageCount }, (_, index) => index + 1).map(page => (
                <button
                  key={page}
                  type="button"
                  className={page === catalogPage ? 'active' : ''}
                  aria-current={page === catalogPage ? 'page' : undefined}
                  onClick={() => { setCatalogPage(page); scrollTo('boutique-products') }}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                aria-label="Next page"
                disabled={catalogPage >= catalogPageCount}
                onClick={() => { setCatalogPage(page => Math.min(catalogPageCount, page + 1)); scrollTo('boutique-products') }}
              >→</button>
            </nav>
          )}
        </section>

        <section id="boutique-about" className="boutique-about">
          <div>
            <p className="boutique-kicker">About us</p>
            <h2>About {shop.shopName}</h2>
          </div>
          <p>{content.aboutText || shop.description || `Welcome to ${shop.shopName}. Browse our items and message us with any questions.`}</p>
        </section>

        <section id="boutique-reviews" className="boutique-reviews">
          <div className="boutique-section-heading">
            <div>
              <p className="boutique-kicker">From the community</p>
              <h2>Shopper reviews</h2>
            </div>
            <span>{averageRating ? `${averageRating} / 5 · ${reviews.length} reviews` : 'No reviews yet'}</span>
          </div>
          {!preview && !isOwner && currentUserId && onAddReview && (
            <form
              className="boutique-review-form"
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
              <div className="boutique-rating-picker" aria-label="Choose a rating">
                {[1, 2, 3, 4, 5].map(star => (
                  <button type="button" key={star} onClick={() => setRating(star)} aria-label={`${star} stars`}>
                    <span className="material-icons">{star <= rating ? 'star' : 'star_border'}</span>
                  </button>
                ))}
              </div>
              <textarea name="comment" rows={3} maxLength={1000} placeholder="What should other shoppers know?" required />
              <button type="submit" className="boutique-primary-button">Post review</button>
            </form>
          )}
          {reviews.length ? (
            <div className="boutique-review-list">
              {reviews.map(review => (
                <article key={review.id} className="boutique-review-card">
                  <div className="boutique-review-meta">
                    <strong>{review.reviewerName}</strong>
                    <span className="boutique-review-stars" aria-label={`${review.rating} out of 5 stars`}>
                      {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                    </span>
                  </div>
                  <p>{review.comment}</p>
                  {review.reply && <div className="boutique-review-reply"><strong>Store reply</strong><p>{review.reply}</p></div>}
                  {!preview && isOwner && !review.reply && onReplyToReview && (
                    <form
                      onSubmit={event => {
                        event.preventDefault()
                        const reply = new FormData(event.currentTarget).get('reply')?.toString().trim() || ''
                        if (reply) onReplyToReview(review.id, reply)
                      }}
                      className="boutique-reply-form"
                    >
                      <input name="reply" aria-label="Reply to review" placeholder="Reply to this review" required />
                      <button type="submit">Reply</button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="boutique-no-reviews">Reviews from shoppers will appear here.</p>
          )}
        </section>
      </main>

      <footer id="boutique-contact" className="boutique-footer">
        <div className="boutique-footer-main">
          <div>
            <p className="boutique-kicker">Stay in touch</p>
            <h2>{content.footerTagline || 'Good finds, shared thoughtfully.'}</h2>
            <ContactStoreButton onMessageSeller={onMessageSeller} />
          </div>
          <div className="boutique-footer-links">
            <strong>Explore</strong>
            <button type="button" onClick={() => scrollTo('boutique-products')}>Shop all</button>
            <button type="button" onClick={() => scrollTo('boutique-about')}>Our story</button>
            <button type="button" onClick={() => scrollTo('boutique-reviews')}>Shopper reviews</button>
            {!preview && shop.storeId && currentUserId !== shop.userId && (
              <StoreReportControl storeId={shop.storeId} />
            )}
          </div>
          <div className="boutique-footer-links">
            <strong>Visit us</strong>
            <span>{visitAddress}</span>
            {care.hours && <span>Hours: {care.hours}</span>}
            {care.phone && <a href={`tel:${care.phone.replace(/[^\d+]/g, '')}`}>{care.phone}</a>}
          </div>
          {(content.instagramUrl || content.facebookUrl || content.tiktokUrl) && (
            <div className="boutique-footer-links">
              <strong>Follow</strong>
              {content.instagramUrl && <a href={content.instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}
              {content.facebookUrl && <a href={content.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>}
              {content.tiktokUrl && <a href={content.tiktokUrl} target="_blank" rel="noreferrer">TikTok</a>}
            </div>
          )}
        </div>
        <div className="boutique-footer-bottom">
          <span>{shop.shopName}</span>
          {SHOW_POWERED_BY_MARKETSPACE && <span>Powered by MarketSpace</span>}
        </div>
      </footer>

      {!preview && (
        <>
          <StoreInfoPanel
            isOpen={isInfoOpen}
            onClose={onCloseInfo}
            shop={shop}
            isFollowing={isFollowing}
            followerCount={followerCount}
            onToggleFollow={onToggleFollow}
            isNotified={isNotified}
            onToggleNotify={onToggleNotify}
            onMessageSeller={onMessageSeller}
          />
          <StoreCartDrawer
            isOpen={isCartOpen}
            onClose={onCloseCart}
            shop={shop}
            cartItems={cartItems}
            onUpdateQuantity={onUpdateCartQuantity}
            onRemoveItem={onRemoveCartItem}
            onClearCart={onClearCart}
            onOpenListing={onOpenListing}
          />
        </>
      )}
    </div>
  )
}
