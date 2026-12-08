import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PROFILE_NAVIGATION_ITEMS } from './profileNavigationItems'
import { SETTINGS_SECTIONS } from './settingsNavigationItems'

type SettingsNavigationProps = {
  activeCategory?: string
  onNavigate?: () => void
}

export function SettingsNavigation({
  activeCategory,
  onNavigate,
}: SettingsNavigationProps) {
  const navigate = useNavigate()
  const location = useLocation()

  let currentCategory = activeCategory

  if (!currentCategory) {
    const pathParts = location.pathname.split('/')
    currentCategory = pathParts[2] || 'account'
  }

  function handleSectionClick(sectionId: string) {
    navigate(`/settings/${sectionId}`)

    if (onNavigate) {
      onNavigate()
    }
  }

  return (
    <nav className="settings-navigation" aria-label="Settings sections">
      {SETTINGS_SECTIONS.map((section) => {
        const isCurrentSection = currentCategory === section.id
        let itemClassName = 'settings-navigation-item'

        if (isCurrentSection) {
          itemClassName += ' active'
        }

        return (
          <button
            key={section.id}
            type="button"
            className={itemClassName}
            aria-current={isCurrentSection ? 'page' : undefined}
            onClick={() => handleSectionClick(section.id)}
          >
            <span className="material-icons" aria-hidden="true">
              {section.icon}
            </span>
            <span>{section.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

type SettingsNavigationDrawerProps = {
  isOpen: boolean
  onClose: () => void
  onLogout: () => void
  unreadNotificationCount?: number
  hasOwnStore?: boolean
}

export function SettingsNavigationDrawer({
  isOpen,
  onClose,
  onLogout,
  unreadNotificationCount = 0,
  hasOwnStore = false,
}: SettingsNavigationDrawerProps) {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) {
    return null
  }

  function isPathActive(path: string, exactMatch = false) {
    if (exactMatch) {
      return location.pathname === path
    }

    const isExactPath = location.pathname === path
    const isChildPath = location.pathname.startsWith(`${path}/`)

    return isExactPath || isChildPath
  }

  function handleNavigation(path: string) {
    navigate(path)
    onClose()
  }

  function handleLogout() {
    onClose()
    onLogout()
  }

  return (
    <div className="shell-settings-navigation">
      <button
        type="button"
        className="shell-settings-navigation-backdrop"
        aria-label="Close settings navigation"
        onClick={onClose}
      />

      <aside
        className="shell-settings-navigation-drawer"
        aria-label="Settings navigation"
      >
        <div className="shell-settings-navigation-header">
          <div>
            <p>Account menu</p>
            <h2>Your MarketSpace</h2>
          </div>

          <button
            type="button"
            className="settings-navigation-close"
            onClick={onClose}
            aria-label="Close settings navigation"
          >
            <span className="material-icons" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <nav className="profile-menu-navigation" aria-label="Profile navigation">
          {PROFILE_NAVIGATION_ITEMS
            .filter((item) => {
              const itemRequiresStore =
                'requiresStore' in item && item.requiresStore

              if (itemRequiresStore && !hasOwnStore) {
                return false
              }

              return true
            })
            .map((item) => {
              let exactMatch = false

              if ('exact' in item) {
                exactMatch = item.exact
              }

              const itemIsActive = isPathActive(item.path, exactMatch)

              let itemClassName = 'settings-navigation-item'

              if (itemIsActive) {
                itemClassName += ' active'
              }

              if ('isPrimary' in item && item.isPrimary) {
                itemClassName += ' primary'
              }

              let notificationAriaLabel: string | undefined

              if (
                item.path === '/profile/notifications' &&
                unreadNotificationCount > 0
              ) {
                notificationAriaLabel =
                  `${item.label}, ${unreadNotificationCount} unread notifications`
              }

              const shouldShowNotificationCount =
                item.path === '/profile/notifications' &&
                unreadNotificationCount > 0

              return (
                <button
                  key={item.path}
                  type="button"
                  className={itemClassName}
                  aria-current={itemIsActive ? 'page' : undefined}
                  aria-label={notificationAriaLabel}
                  onClick={() => handleNavigation(item.path)}
                >
                  <span className="profile-menu-icon-wrap">
                    <span className="material-icons" aria-hidden="true">
                      {item.icon}
                    </span>

                    {shouldShowNotificationCount && (
                      <span
                        className="notification-count-badge profile-menu-notification-count"
                        aria-hidden="true"
                      >
                        {unreadNotificationCount}
                      </span>
                    )}
                  </span>

                  <span>{item.label}</span>
                </button>
              )
            })}
        </nav>

        <button
          type="button"
          className="settings-navigation-item profile-menu-logout"
          onClick={handleLogout}
        >
          <span className="material-icons" aria-hidden="true">
            logout
          </span>
          <span>Log out</span>
        </button>
      </aside>
    </div>
  )
}
