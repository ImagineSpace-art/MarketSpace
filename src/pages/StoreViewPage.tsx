import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { BusinessProfile, Listing, StoreCartItem, StoreReview } from '../types'
import { logAnalyticsEvent } from '../services/analytics'
import { isListingExpiredForViewer } from '../features/marketplace/listingExpiry'
import { BoutiqueGridTemplate } from './BoutiqueGridTemplate'
import { StorefrontLandingTemplate } from './StorefrontLandingTemplate'
import { TemplateStoreListingView } from './TemplateStoreListingView'
import './StoreTemplates.css'
import { GuestStoreMessaging } from '../features/store-messaging/GuestStoreMessaging'
import type { GuestStoreInquiryCard } from '../features/store-messaging/guestMessageContent'

type StoreViewPageProps = {
  shop: BusinessProfile
  listings: Listing[]
  onMessageSeller: (customMessage?: string) => void
  onToggleSave: (listingId: number) => void
  savedIds: string[]
  currentUserId?: string
  followingIds?: string[]
  notifyStoreIds?: string[]
  onToggleFollowStore?: (storeId: string) => void
  onToggleNotifyStore?: (storeId: string) => void
  storeReviews?: StoreReview[]
  onAddReview?: (storeId: string, rating: number, comment: string) => void
  onReplyToReview?: (reviewId: string, replyText: string) => void
  globalRenewalFrequency?: 'daily' | 'weekly' | 'biweekly' | 'monthly'
  globalRenewalDay?: string
  onEditListing?: (listing: Listing) => void
  onRenewListing?: (listingId: number) => void
  isTenantSite?: boolean
}

type GuestInquiryState = {
  listingId?: number
  message: string
  contact?: string
  inquiryCard?: GuestStoreInquiryCard
}

function getInitialCartItems(storeUserId: string): StoreCartItem[] {
  try {
    const storageKey = `marketspace_cart_${storeUserId}`
    const savedCart = localStorage.getItem(storageKey)

    if (!savedCart) {
      return []
    }

    const parsedCart = JSON.parse(savedCart) as StoreCartItem[]
    const cartWithoutServices = parsedCart.filter((cartItem) => {
      return cartItem.listing?.listing_type !== 'service'
    })

    return cartWithoutServices
  } catch {
    // An unavailable or invalid saved cart should not stop the store page.
    return []
  }
}

export function StoreViewPage({
  shop,
  listings,
  onMessageSeller,
  onToggleSave,
  savedIds,
  currentUserId = '',
  followingIds = [],
  notifyStoreIds = [],
  onToggleFollowStore = () => {},
  onToggleNotifyStore = () => {},
  storeReviews = [],
  onAddReview,
  onReplyToReview,
  globalRenewalFrequency = 'weekly',
  globalRenewalDay = 'Monday',
  onEditListing,
  onRenewListing,
}: StoreViewPageProps) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const listingQueryId = searchParams.get('listing')
  const isLandingTemplate = shop.templateId === 'storefront-landing'
  const templateId = isLandingTemplate ? 'storefront-landing' : 'boutique-grid'

  const isOwner = currentUserId === shop.userId
  const isFollowing = followingIds.includes(shop.userId)
  const isNotified = notifyStoreIds.includes(shop.userId)

  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isInfoOpen, setIsInfoOpen] = useState(false)
  const [isGuestMessagingOpen, setIsGuestMessagingOpen] = useState(false)
  const [guestMessagingView, setGuestMessagingView] =
    useState<'inbox' | 'compose'>('compose')

  const [guestInquiry, setGuestInquiry] = useState<GuestInquiryState>({
    message: `Hello, I have a question about ${shop.shopName}.`,
  })

  const [cartItems, setCartItems] = useState<StoreCartItem[]>(() => {
    return getInitialCartItems(shop.userId)
  })

  const storeListings = useMemo(() => {
    const matchingStoreListings = listings.filter((listing) => {
      if (listing.user_id !== shop.userId) {
        return false
      }

      if (isOwner) {
        return true
      }

      const listingHasExpired = isListingExpiredForViewer(
        listing,
        currentUserId,
        globalRenewalFrequency,
        globalRenewalDay,
      )

      if (listingHasExpired) {
        return false
      }

      if (listing.status) {
        const listingStatus = listing.status.toLowerCase()
        const listingIsAvailable =
          listingStatus === 'active' || listingStatus === 'available'

        if (!listingIsAvailable) {
          return false
        }
      }

      return true
    })

    return matchingStoreListings
  }, [
    currentUserId,
    globalRenewalDay,
    globalRenewalFrequency,
    isOwner,
    listings,
    shop.userId,
  ])

  const activeListing = useMemo(() => {
    if (!listingQueryId) {
      return null
    }

    const matchingListing = storeListings.find((listing) => {
      return String(listing.id) === listingQueryId
    })

    return matchingListing || null
  }, [listingQueryId, storeListings])

  useEffect(() => {
    if (listingQueryId) {
      window.scrollTo({ top: 0 })
    }
  }, [listingQueryId])

  const cartCount = useMemo(() => {
    let totalItems = 0

    for (const cartItem of cartItems) {
      totalItems += cartItem.quantity
    }

    return totalItems
  }, [cartItems])

  useEffect(() => {
    try {
      const storageKey = `marketspace_cart_${shop.userId}`
      const cartAsJson = JSON.stringify(cartItems)

      localStorage.setItem(storageKey, cartAsJson)
    } catch {
      // Cart persistence is optional when browser storage is unavailable.
    }
  }, [cartItems, shop.userId])

  useEffect(() => {
    void logAnalyticsEvent({
      event_type: 'store_view',
      seller_id: shop.userId,
      actor_id: currentUserId || undefined,
    })
  }, [currentUserId, shop.userId])

  function openStoreListing(listing: Listing) {
    setIsCartOpen(false)
    setIsInfoOpen(false)

    const nextSearchParams = new URLSearchParams(searchParams)
    nextSearchParams.set('listing', String(listing.id))

    setSearchParams(nextSearchParams)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function backToStore() {
    const nextSearchParams = new URLSearchParams(searchParams)
    nextSearchParams.delete('listing')
    setSearchParams(nextSearchParams)
  }

  function addToCart(listing: Listing, quantity: number) {
    if (listing.listing_type === 'service') {
      return
    }

    setCartItems((currentCartItems) => {
      const existingCartItem = currentCartItems.find((cartItem) => {
        return cartItem.listing.id === listing.id
      })

      if (existingCartItem) {
        return currentCartItems.map((cartItem) => {
          if (cartItem.listing.id === listing.id) {
            return {
              ...cartItem,
              quantity: cartItem.quantity + quantity,
            }
          }

          return cartItem
        })
      }

      const newCartItem: StoreCartItem = {
        listing,
        quantity,
      }

      return [...currentCartItems, newCartItem]
    })

    setIsCartOpen(true)
  }

  function updateCartQuantity(listingId: number, quantity: number) {
    if (quantity <= 0) {
      setCartItems((currentCartItems) => {
        return currentCartItems.filter((cartItem) => {
          return cartItem.listing.id !== listingId
        })
      })

      return
    }

    setCartItems((currentCartItems) => {
      return currentCartItems.map((cartItem) => {
        if (cartItem.listing.id === listingId) {
          return {
            ...cartItem,
            quantity,
          }
        }

        return cartItem
      })
    })
  }

  function removeCartItem(listingId: number) {
    setCartItems((currentCartItems) => {
      return currentCartItems.filter((cartItem) => {
        return cartItem.listing.id !== listingId
      })
    })
  }

  function startStoreMessage(message?: string) {
    if (isOwner) {
      return
    }

    if (currentUserId) {
      onMessageSeller(message)
      return
    }

    let listingId: number | undefined
    let initialContact: string | undefined
    let initialMessage = message || `Hello, I have a question about ${shop.shopName}.`
    let inquiryCard: GuestStoreInquiryCard | undefined

    const inquiryCardPrefix = '[INQUIRY_CARD]'
    const messageContainsInquiryCard = message?.startsWith(inquiryCardPrefix)

    if (messageContainsInquiryCard && message) {
      try {
        const jsonContent = message.slice(inquiryCardPrefix.length)
        const parsedContent: unknown = JSON.parse(jsonContent)

        if (
          !parsedContent ||
          typeof parsedContent !== 'object' ||
          Array.isArray(parsedContent)
        ) {
          throw new Error('Invalid inquiry card')
        }

        const parsedInquiry = parsedContent as GuestStoreInquiryCard

        inquiryCard = parsedInquiry

        if (Number.isSafeInteger(parsedInquiry.listingId)) {
          listingId = parsedInquiry.listingId
        }

        if (parsedInquiry.phone) {
          const trimmedPhone = parsedInquiry.phone.trim()

          if (trimmedPhone) {
            initialContact = trimmedPhone
          }
        }

        if (parsedInquiry.message) {
          initialMessage = parsedInquiry.message.trim()
        } else {
          initialMessage = ''
        }
      } catch {
        initialMessage = message
      }
    }

    setGuestInquiry({
      listingId,
      message: initialMessage,
      contact: initialContact,
      inquiryCard,
    })

    setGuestMessagingView('compose')
    setIsGuestMessagingOpen(true)
  }

  function openGuestMessages() {
    setGuestMessagingView('inbox')
    setIsGuestMessagingOpen(true)
  }

  function closeGuestMessaging() {
    setIsGuestMessagingOpen(false)
  }

  function openStoreInbox() {
    navigate('/profile/store-inbox')
  }

  function requireSignIn() {
    navigate('/login')
  }

  function clearCart() {
    setCartItems([])
  }

  function openCart() {
    setIsCartOpen(true)
  }

  function closeCart() {
    setIsCartOpen(false)
  }

  function openStoreInfo() {
    setIsInfoOpen(true)
  }

  function closeStoreInfo() {
    setIsInfoOpen(false)
  }

  function toggleFollowStore() {
    onToggleFollowStore(shop.userId)
  }

  function toggleStoreNotifications() {
    onToggleNotifyStore(shop.userId)
  }

  function messageSellerFromTemplate() {
    startStoreMessage()
  }

  function renderStoreAccessToolbar() {
    if (isOwner) {
      return (
        <div className="storefront-access-toolbar">
          <button type="button" onClick={openStoreInbox}>
            <span className="material-icons" aria-hidden="true">forum</span>
            Guest inquiries
          </button>
        </div>
      )
    }

    if (shop.storeId) {
      return (
        <div className="storefront-access-toolbar">
          <button type="button" onClick={openGuestMessages}>
            <span className="material-icons" aria-hidden="true">forum</span>
            Messages
          </button>
        </div>
      )
    }

    return <div className="storefront-access-toolbar" />
  }

  function renderGuestStoreMessaging() {
    if (!shop.storeId) {
      return null
    }

    return (
      <GuestStoreMessaging
        isOpen={isGuestMessagingOpen}
        storeId={shop.storeId}
        storeName={shop.shopName}
        initialView={guestMessagingView}
        listingId={guestInquiry.listingId}
        initialMessage={guestInquiry.message}
        initialContact={guestInquiry.contact}
        initialInquiryCard={guestInquiry.inquiryCard}
        onClose={closeGuestMessaging}
      />
    )
  }

  if (activeListing) {
    return (
      <>
        {renderStoreAccessToolbar()}

        <TemplateStoreListingView
          key={activeListing.id}
          templateId={templateId}
          listing={activeListing}
          shop={shop}
          storeListings={storeListings}
          isSaved={savedIds.includes(String(activeListing.id))}
          onBack={backToStore}
          onAddToCart={addToCart}
          onToggleSave={onToggleSave}
          onSelectListing={openStoreListing}
          onMessageSeller={startStoreMessage}
          isOwner={isOwner}
          onEditListing={onEditListing}
          onRenewListing={onRenewListing}
        />

        {renderGuestStoreMessaging()}
      </>
    )
  }

  const templateProps = {
    shop,
    listings: storeListings,
    content: shop.templateContent?.[templateId] || {},
    currentUserId,
    savedIds,
    storeReviews,
    cartCount,
    cartItems,
    onOpenListing: openStoreListing,
    onToggleSave,
    onMessageSeller: messageSellerFromTemplate,
    onToggleFollow: toggleFollowStore,
    onToggleNotify: toggleStoreNotifications,
    isFollowing,
    isNotified,
    onAddReview,
    onReplyToReview,
    onUpdateCartQuantity: updateCartQuantity,
    onRemoveCartItem: removeCartItem,
    onClearCart: clearCart,
    onOpenCart: openCart,
    onCloseCart: closeCart,
    onOpenInfo: openStoreInfo,
    onCloseInfo: closeStoreInfo,
    isCartOpen,
    isInfoOpen,
    onRequireSignIn: requireSignIn,
  }

  return (
    <>
      {renderStoreAccessToolbar()}

      {isLandingTemplate ? (
        <StorefrontLandingTemplate {...templateProps} />
      ) : (
        <BoutiqueGridTemplate {...templateProps} />
      )}

      {renderGuestStoreMessaging()}
    </>
  )
}
