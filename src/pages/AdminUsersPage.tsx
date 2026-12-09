import { useCallback, useEffect, useState, type SubmitEvent } from 'react'
import { adminSupabase } from '../lib/adminSupabaseClient'
import { getFunctionErrorMessage } from '../utils/functionError'
import { cleanText, LIMITS } from '../utils/inputValidation'
import {
  isUserDirectoryRole,
  isUserDirectoryStoreStatus,
  USER_DIRECTORY_ROLES,
  USER_DIRECTORY_STORE_STATUSES,
  type UserDirectoryRoleFilter,
  type UserDirectoryStoreStatusFilter,
} from '../../supabase/functions/_shared/adminUserDirectory'
import './AdminUsersPage.css'

type UserDirectoryRole = Exclude<UserDirectoryRoleFilter, 'all'>
type UserDirectoryStoreStatus = Exclude<UserDirectoryStoreStatusFilter, 'all'>

type UserDirectoryEntry = {
  name: string
  email: string
  role: UserDirectoryRole
  storeName: string
  storeStatus: UserDirectoryStoreStatus
  joinedAt: string
  maskedPhone: string | null
}

type DirectoryResponse = {
  users: UserDirectoryEntry[]
  totalCount: number
  page: number
  pageSize: number
}

const ROLE_LABELS: Record<UserDirectoryRole, string> = {
  shopper: 'Shopper',
  seller: 'Seller',
  moderator: 'Moderator',
}

const STORE_STATUS_LABELS: Record<UserDirectoryStoreStatus, string> = {
  no_store: 'No store',
  draft: 'Draft',
  pending_review: 'Pending review',
  awaiting_verification: 'Awaiting verification',
  approved: 'Approved',
  rejected: 'Rejected',
  suspended: 'Suspended',
}

const PAGE_SIZE = 25
const MAX_PAGE = 1_000_000

function formatJoinDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

function initialsFor(user: UserDirectoryEntry) {
  const label = user.name.trim() || user.email
  return label.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || 'U'
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserDirectoryEntry[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<UserDirectoryRoleFilter>('all')
  const [storeStatus, setStoreStatus] = useState<UserDirectoryStoreStatusFilter>('all')
  const [page, setPage] = useState(1)
  const [reloadIndex, setReloadIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadUsers = useCallback(async (isActive: () => boolean) => {
    setLoading(true)
    setError('')
    if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
      setError(`Page number must be between 1 and ${MAX_PAGE}.`)
      setLoading(false)
      return
    }
    if (!isUserDirectoryRole(role) || !isUserDirectoryStoreStatus(storeStatus) || search.length > LIMITS.search) {
      setError('Check the search text and filters, then try again.')
      setLoading(false)
      return
    }

    try {
      const { data, error: invokeError } = await adminSupabase.functions.invoke<DirectoryResponse>('admin-user-directory', {
        body: { search, role, storeStatus, page },
      })
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError))
      if (!data || !Array.isArray(data.users) || !Number.isSafeInteger(data.totalCount) ||
        data.totalCount < 0 || data.page !== page || data.pageSize !== PAGE_SIZE) {
        throw new Error('The user directory returned an invalid response.')
      }
      if (isActive()) {
        setUsers(data.users)
        setTotalCount(data.totalCount)
      }
    } catch (loadError) {
      if (isActive()) {
        setError(loadError instanceof Error ? loadError.message : 'The user directory could not be loaded.')
        setUsers([])
        setTotalCount(0)
      }
    } finally {
      if (isActive()) setLoading(false)
    }
  }, [page, role, search, storeStatus])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => { void loadUsers(() => active) }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [loadUsers, reloadIndex])

  const submitSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = cleanText(searchInput)
    if (normalized.length > LIMITS.search) {
      setError(`Search must be ${LIMITS.search} characters or fewer.`)
      return
    }
    setError('')
    setLoading(true)
    setPage(1)
    setSearch(normalized)
    setReloadIndex(index => index + 1)
  }

  const changeRole = (value: string) => {
    if (!isUserDirectoryRole(value)) {
      setError('Choose a valid user role filter.')
      return
    }
    setError('')
    setLoading(true)
    setPage(1)
    setRole(value)
  }

  const changeStoreStatus = (value: string) => {
    if (!isUserDirectoryStoreStatus(value)) {
      setError('Choose a valid store status filter.')
      return
    }
    setError('')
    setLoading(true)
    setPage(1)
    setStoreStatus(value)
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const firstResult = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const lastResult = Math.min(page * PAGE_SIZE, totalCount)

  return (
    <main className="admin-users-page">
      <header className="admin-users-header">
        <div className="admin-users-heading">
          <p className="admin-users-eyebrow">MARKETSPACE MODERATION</p>
          <div className="admin-users-title-row">
            <span className="admin-users-title-icon material-icons" aria-hidden="true">groups</span>
            <h1>User directory</h1>
          </div>
          <p>Browse account and store summaries. Personal verification documents and addresses are never shown here.</p>
        </div>
        <div className="admin-users-total" aria-live="polite">
          <span className="material-icons" aria-hidden="true">people_alt</span>
          <div>
            <strong>{loading ? '—' : new Intl.NumberFormat().format(totalCount)}</strong>
            <small>matching users</small>
          </div>
        </div>
      </header>

      <section className="admin-users-panel" aria-label="User directory">
        <form className="admin-users-toolbar" onSubmit={submitSearch}>
          <label className="admin-users-search">
            <span className="material-icons" aria-hidden="true">search</span>
            <span className="admin-users-visually-hidden">Search by name or email</span>
            <input
              type="search"
              placeholder="Search name or email…"
              value={searchInput}
              maxLength={LIMITS.search}
              onChange={event => {
                const nextValue = event.target.value
                if (cleanText(nextValue).length <= LIMITS.search) setSearchInput(nextValue)
              }}
            />
            <button type="submit" className="admin-users-search-button">Search</button>
          </label>

          <label className="admin-users-filter">
            <span>Role</span>
            <select value={role} onChange={event => changeRole(event.target.value)}>
              {USER_DIRECTORY_ROLES.map(value => (
                <option key={value} value={value}>{value === 'all' ? 'All roles' : ROLE_LABELS[value]}</option>
              ))}
            </select>
          </label>

          <label className="admin-users-filter">
            <span>Store status</span>
            <select value={storeStatus} onChange={event => changeStoreStatus(event.target.value)}>
              {USER_DIRECTORY_STORE_STATUSES.map(value => (
                <option key={value} value={value}>
                  {value === 'all' ? 'All statuses' : STORE_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="admin-users-refresh"
            aria-label="Refresh user directory"
            disabled={loading}
            onClick={() => { setLoading(true); setReloadIndex(index => index + 1) }}
          >
            <span className="material-icons" aria-hidden="true">refresh</span>
            <span>Refresh</span>
          </button>
        </form>

        {error && (
          <div className="admin-users-error" role="alert">
            <span className="material-icons" aria-hidden="true">error_outline</span>
            <span>{error}</span>
            <button type="button" onClick={() => { setLoading(true); setReloadIndex(index => index + 1) }}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="admin-users-loading" role="status">
            <span className="admin-users-spinner" aria-hidden="true" />
            Loading users…
          </div>
        ) : !error && users.length === 0 ? (
          <div className="admin-users-empty" role="status">
            <span className="material-icons" aria-hidden="true">person_search</span>
            <strong>No users match these filters</strong>
            <span>Try a different name, email or store status.</span>
          </div>
        ) : !error ? (
          <>
            <div className="admin-users-table-wrap">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Role</th>
                    <th scope="col">Store</th>
                    <th scope="col">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, index) => (
                    <tr key={`${user.email}:${user.joinedAt}:${index}`} style={{ animationDelay: `${Math.min(index, 10) * 25}ms` }}>
                      <td>
                        <div className="admin-users-identity">
                          <span className={`admin-users-avatar role-${user.role}`} aria-hidden="true">{initialsFor(user)}</span>
                          <span className="admin-users-user-copy">
                            <strong>{user.name || user.email || 'Unnamed user'}</strong>
                            {user.name && user.email && <span>{user.email}</span>}
                            {user.maskedPhone && <small>{user.maskedPhone}</small>}
                          </span>
                        </div>
                      </td>
                      <td><span className={`admin-users-role role-${user.role}`}>{ROLE_LABELS[user.role]}</span></td>
                      <td>
                        {user.storeStatus === 'no_store' ? (
                          <span className="admin-users-no-store">No store</span>
                        ) : (
                          <div className="admin-users-store">
                            <strong>{user.storeName}</strong>
                            <span className={`admin-users-status status-${user.storeStatus}`}>
                              {STORE_STATUS_LABELS[user.storeStatus]}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="admin-users-joined">{formatJoinDate(user.joinedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <footer className="admin-users-pagination">
              <span>Showing <strong>{firstResult}–{lastResult}</strong> of <strong>{new Intl.NumberFormat().format(totalCount)}</strong> users</span>
              <div>
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1 || loading}
                  onClick={() => { setLoading(true); setPage(current => Math.max(1, current - 1)) }}
                >
                  <span className="material-icons" aria-hidden="true">chevron_left</span>
                </button>
                <span className="admin-users-page-count">Page {page} of {totalPages}</span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= totalPages || loading}
                  onClick={() => {
                    if (page < MAX_PAGE) {
                      setLoading(true)
                      setPage(current => Math.min(MAX_PAGE, current + 1))
                    }
                  }}
                >
                  <span className="material-icons" aria-hidden="true">chevron_right</span>
                </button>
              </div>
            </footer>
          </>
        ) : null}
      </section>
    </main>
  )
}
