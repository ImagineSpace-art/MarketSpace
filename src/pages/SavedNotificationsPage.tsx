import { Listing as ListingView } from '../components/Listing'
import type { Listing } from '../types'
import type { NotificationItem } from '../features/marketplace/useMarketplaceApp'

type SavedItemsPageProps = {
  savedListings: Listing[]
  onOpenListing: (listing: Listing) => void
  onToggleSave: (listingId: number) => void
}

export function SavedItemsPage({
  savedListings,
  onOpenListing,
  onToggleSave,
}: SavedItemsPageProps) {
  const hasSavedListings = savedListings.length > 0

  return (
    <section className="section-card">
      <div className="section-header">
        <div>
          <p className="eyebrow">Saved items</p>
          <h2>Your wishlist</h2>
        </div>
      </div>

      {!hasSavedListings ? (
        <p>No saved items yet. Tap save on a listing to keep it here.</p>
      ) : (
        <div className="listing-grid">
          {savedListings.map((listing) => (
            <ListingView
              key={listing.id}
              listing={listing}
              saved
              onOpen={onOpenListing}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
      )}
    </section>
  )
}

type NotificationsPageProps = {
  notifications: NotificationItem[]
  onMarkAllRead: () => void
  onMarkRead: (notificationId: string | number, unread: boolean) => void
  onTogglePin: (notificationId: string | number) => void
  onDelete: (notificationId: string | number) => void
}

export function NotificationsPage({
  notifications,
  onMarkAllRead,
  onMarkRead,
  onTogglePin,
  onDelete,
}: NotificationsPageProps) {
  const unreadNotifications = notifications.filter((item) => item.unread)
  const unreadCount = unreadNotifications.length
  const readCount = notifications.length - unreadCount

  const sortedNotifications = [...notifications]

  sortedNotifications.sort((firstNotification, secondNotification) => {
    const firstIsPinned = Boolean(firstNotification.isPinned)
    const secondIsPinned = Boolean(secondNotification.isPinned)

    if (firstIsPinned && !secondIsPinned) {
      return -1
    }

    if (!firstIsPinned && secondIsPinned) {
      return 1
    }

    return 0
  })

  function handleMarkNotificationRead(notification: NotificationItem) {
    const newUnreadValue = !notification.unread
    onMarkRead(notification.id, newUnreadValue)
  }

  function handleToggleNotificationPin(notification: NotificationItem) {
    onTogglePin(notification.id)
  }

  function handleDeleteNotification(notification: NotificationItem) {
    if (notification.isPinned) {
      return
    }

    onDelete(notification.id)
  }

  return (
    <section className="section-card notifications-page">
      <div className="section-header">
        <div>
          <p className="eyebrow">Notifications</p>
          <h2>Alerts and activity</h2>
          <p>{unreadCount} unread updates</p>
        </div>

        <button
          className="ghost-btn notification-bulk-action"
          type="button"
          onClick={onMarkAllRead}
        >
          <span className="material-icons" aria-hidden="true">
            done_all
          </span>
          <span>Mark all read</span>
        </button>
      </div>

      <div className="notification-summary">
        <div>
          <strong>{notifications.length}</strong>
          <span>Total</span>
        </div>
        <div>
          <strong>{unreadCount}</strong>
          <span>Unread</span>
        </div>
        <div>
          <strong>{readCount}</strong>
          <span>Read</span>
        </div>
      </div>

      <div className="stack-list notification-list">
        {sortedNotifications.length === 0 ? (
          <p className="notifications-empty-state">
            No notifications to display.
          </p>
        ) : (
          sortedNotifications.map((notification) => {
            const notificationIsUnread = notification.unread
            const notificationIsPinned = Boolean(notification.isPinned)

            let articleClassName = 'stack-item notification-item'

            if (notificationIsUnread) {
              articleClassName += ' unread'
            }

            let readButtonLabel = 'Mark notification as unread'
            let readButtonTitle = 'Mark as unread'
            let readButtonIcon = 'mark_email_unread'

            if (notificationIsUnread) {
              readButtonLabel = 'Mark notification as read'
              readButtonTitle = 'Mark as read'
              readButtonIcon = 'mark_email_read'
            }

            let pinButtonLabel = 'Pin notification'
            let pinButtonIcon = 'pin_invoke'

            if (notificationIsPinned) {
              pinButtonLabel = 'Unpin notification'
              pinButtonIcon = 'push_pin'
            }

            let deleteButtonLabel = 'Delete notification'
            let deleteButtonTitle = 'Delete notification'

            if (notificationIsPinned) {
              deleteButtonLabel = 'Unpin this notification before deleting'
              deleteButtonTitle = 'Unpin before deleting'
            }

            return (
              <article
                key={notification.id}
                className={articleClassName}
              >
                <div className="notification-content">
                  <div className="notification-title-line">
                    <strong>{notification.title}</strong>

                    {notificationIsPinned && (
                      <span
                        className="material-icons notification-pinned-icon"
                        aria-label="Pinned"
                      >
                        push_pin
                      </span>
                    )}

                    {notificationIsUnread && (
                      <span className="badge">New</span>
                    )}
                  </div>

                  <p>{notification.body}</p>

                  {notification.link_url && (
                    <a
                      className="notification-link"
                      href={notification.link_url}
                    >
                      Open related page
                    </a>
                  )}
                </div>

                <div className="notification-controls">
                  <time>{notification.time}</time>

                  <div className="notification-action-buttons">
                    <button
                      className="notification-action-btn"
                      type="button"
                      aria-label={readButtonLabel}
                      title={readButtonTitle}
                      onClick={() => handleMarkNotificationRead(notification)}
                    >
                      <span className="material-icons" aria-hidden="true">
                        {readButtonIcon}
                      </span>
                    </button>

                    <button
                      className="notification-action-btn"
                      type="button"
                      aria-label={pinButtonLabel}
                      title={pinButtonLabel}
                      onClick={() => handleToggleNotificationPin(notification)}
                    >
                      <span className="material-icons" aria-hidden="true">
                        {pinButtonIcon}
                      </span>
                    </button>

                    <button
                      className="notification-action-btn delete-notification-btn"
                      type="button"
                      aria-label={deleteButtonLabel}
                      title={deleteButtonTitle}
                      disabled={notificationIsPinned}
                      onClick={() => handleDeleteNotification(notification)}
                    >
                      <span className="material-icons" aria-hidden="true">
                        delete_outline
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })
        )}
      </div>
    </section>
  )
}
