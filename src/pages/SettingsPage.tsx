import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import type { Listing, BusinessProfile, Profile } from '../types'
import { SettingsNavigation } from '../components/SettingsNavigation'
import { DestructiveActionDialog } from '../components/DestructiveActionDialog'
import { SellerVerificationSubmission } from '../components/SellerVerificationSubmission'
import { getPasswordChangeValidationError } from '../utils/passwordValidation'
import { formatZambianPhoneNumber } from '../utils/zambianPhoneNumber'

type SettingsPageProps = {
    theme: 'light' | 'dark'
    profile: Profile | null
    onToggleTheme: () => void
    browsingHistory: Array<{ id: number; title: string; price: number; image?: string; timestamp: string }>
    clearBrowsingHistory: () => void
    searchHistory: string[]
    clearSearchHistory: () => void
    userEmail?: string
    onDeleteAccount?: () => Promise<void>
    myListings: Listing[]
    businessProfile: BusinessProfile | null
    onDeleteListing: (listingId: number) => Promise<void>
    onArchiveStore: (storeId: string, archived: boolean) => Promise<void>
    onDeleteStore: (storeId: string) => Promise<void>
    globalRenewalFrequency?: 'daily' | 'weekly' | 'biweekly' | 'monthly'
    setGlobalRenewalFrequency?: React.Dispatch<React.SetStateAction<'daily' | 'weekly' | 'biweekly' | 'monthly'>>
    globalRenewalDay?: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'
    setGlobalRenewalDay?: React.Dispatch<React.SetStateAction<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'>>
    enableGlobalRenewal?: boolean
    setEnableGlobalRenewal?: React.Dispatch<React.SetStateAction<boolean>>
}

export function SettingsPage({
    theme,
    profile,
    onToggleTheme,
    browsingHistory,
    clearBrowsingHistory,
    searchHistory,
    clearSearchHistory,
    userEmail = 'user@marketspace.zm',
    onDeleteAccount,
    myListings,
    businessProfile,
    onDeleteListing,
    onArchiveStore,
    onDeleteStore,
    globalRenewalFrequency = 'weekly',
    setGlobalRenewalFrequency,
    globalRenewalDay = 'Monday',
    setGlobalRenewalDay,
    enableGlobalRenewal = true,
    setEnableGlobalRenewal,
}: SettingsPageProps) {
    const { category = 'account' } = useParams<{ category?: string }>()
    const activeTab = category.toLowerCase()
    const profileName = profile?.username?.trim()
    const profilePhone = formatZambianPhoneNumber(profile?.phone_number)
    const [isMobileNavigationOpen, setIsMobileNavigationOpen] = useState(false)
    const [isDesktopNavigationCollapsed, setIsDesktopNavigationCollapsed] = useState(false)
    const [clearTarget, setClearTarget] = useState<'history' | 'searches' | null>(null)
    const [destructiveAction, setDestructiveAction] = useState<'disable-store' | 'restore-store' | 'delete-store' | 'delete-account' | null>(null)
    const [listingToDelete, setListingToDelete] = useState<Listing | null>(null)

    // Account View local states
    const [passwordCurrent, setPasswordCurrent] = useState('')
    const [passwordNew, setPasswordNew] = useState('')
    const [passwordConfirm, setPasswordConfirm] = useState('')
    const [accountMsg, setAccountMsg] = useState('')
    const [accountMsgIsError, setAccountMsgIsError] = useState(false)
    const [passwordBusy, setPasswordBusy] = useState(false)
    const [otherSessionsBusy, setOtherSessionsBusy] = useState(false)

    // Legal Document Tab
    const [legalTab, setLegalTab] = useState<'tos' | 'privacy' | 'buyer'>('tos')
    const [termsDocument, setTermsDocument] = useState<{ version: number; content: string } | null>(null)
    const [termsError, setTermsError] = useState('')

    useEffect(() => {
        if (activeTab !== 'legal' || legalTab !== 'tos') return
        let active = true
        void supabase
            .from('marketspace_terms')
            .select('version, content')
            .order('version', { ascending: false })
            .limit(1)
            .maybeSingle()
            .then(({ data, error }) => {
                if (!active) return
                if (error || !data) setTermsError('MarketSpace terms are currently unavailable.')
                else {
                    setTermsDocument({ version: data.version, content: data.content })
                    setTermsError('')
                }
            })
        return () => { active = false }
    }, [activeTab, legalTab])

    const handlePasswordChange = async (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault()
        const validationError = getPasswordChangeValidationError(passwordCurrent, passwordNew, passwordConfirm)
        if (validationError) {
            setAccountMsg(validationError)
            setAccountMsgIsError(true)
            return
        }
        setAccountMsg('')
        setAccountMsgIsError(false)
        setPasswordBusy(true)
        try {
            const { data: { user }, error: userError } = await supabase.auth.getUser()
            if (userError || !user?.email) {
                throw new Error('Your account session could not be verified. Sign in again and retry.')
            }

            const { error: currentPasswordError } = await supabase.auth.signInWithPassword({
                email: user.email,
                password: passwordCurrent,
            })
            if (currentPasswordError) {
                throw new Error(currentPasswordError.status === 400
                    ? 'Your current password is incorrect.'
                    : 'The current password could not be verified. Please try again.')
            }

            const { error: updateError } = await supabase.auth.updateUser({ password: passwordNew })
            if (updateError) throw new Error(updateError.message)

            setPasswordCurrent('')
            setPasswordNew('')
            setPasswordConfirm('')
            setAccountMsg('Your password has been updated.')
        } catch (error) {
            setAccountMsg(error instanceof Error ? error.message : 'Your password could not be updated. Please try again.')
            setAccountMsgIsError(true)
        } finally {
            setPasswordBusy(false)
        }
    }

    const handleSignOutOtherDevices = async () => {
        if (otherSessionsBusy || !window.confirm('Sign out of all your other devices? This device will stay signed in.')) return
        setAccountMsg('')
        setAccountMsgIsError(false)
        setOtherSessionsBusy(true)
        try {
            const { error } = await supabase.auth.signOut({ scope: 'others' })
            if (error) throw new Error(error.message)
            setAccountMsg('You have been signed out of your other devices.')
        } catch (error) {
            setAccountMsg(error instanceof Error
                ? `Could not sign out of other devices: ${error.message}`
                : 'Could not sign out of other devices. Please try again.')
            setAccountMsgIsError(true)
        } finally {
            setOtherSessionsBusy(false)
        }
    }

    return (
        <div className="section-card settings-page">
            {/* Header Banner */}
            <div className="settings-page-header">
                <button
                    type="button"
                    className="settings-mobile-menu-button"
                    onClick={() => setIsMobileNavigationOpen(true)}
                    aria-label="Open settings sections"
                    aria-expanded={isMobileNavigationOpen}
                >
                    <span className="material-icons" aria-hidden="true">menu</span>
                    <span>Settings sections</span>
                </button>
                <button
                    type="button"
                    className="settings-desktop-menu-button"
                    onClick={() => setIsDesktopNavigationCollapsed((collapsed) => !collapsed)}
                    aria-label={isDesktopNavigationCollapsed ? 'Show settings sections' : 'Hide settings sections'}
                    aria-expanded={!isDesktopNavigationCollapsed}
                >
                    <span className="material-icons" aria-hidden="true">{isDesktopNavigationCollapsed ? 'menu' : 'menu_open'}</span>
                </button>
                <div>
                    <h2>Settings & Account Preferences</h2>
                    <p>Manage your account security, preferences, activity, and data.</p>
                </div>
            </div>

            <div className={`settings-layout${isDesktopNavigationCollapsed ? ' nav-collapsed' : ''}${isMobileNavigationOpen ? ' mobile-nav-open' : ''}`}>
                <button
                    type="button"
                    className="settings-mobile-backdrop"
                    onClick={() => setIsMobileNavigationOpen(false)}
                    aria-label="Close settings sections"
                    tabIndex={isMobileNavigationOpen ? 0 : -1}
                />
                <aside className="settings-sidebar" aria-label="Settings sections">
                    <div className="settings-sidebar-header">
                        <strong>Settings sections</strong>
                        <button
                            type="button"
                            className="settings-navigation-close settings-mobile-close"
                            onClick={() => setIsMobileNavigationOpen(false)}
                            aria-label="Close settings sections"
                        >
                            <span className="material-icons" aria-hidden="true">close</span>
                        </button>
                    </div>
                    <SettingsNavigation
                        activeCategory={activeTab}
                        onNavigate={() => setIsMobileNavigationOpen(false)}
                    />
                </aside>
                <main className="settings-content">

            {/* Account */}
            {(!activeTab || activeTab === 'account') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Personal Information</h3>
                        <dl style={{ display: 'grid', gap: '12px', margin: '12px 0 0' }}>
                            <div>
                                <dt style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Registered email</dt>
                                <dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{userEmail}</dd>
                            </div>
                            {profileName && (
                                <div>
                                    <dt style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Full name</dt>
                                    <dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{profileName}</dd>
                                </div>
                            )}
                            {profilePhone && (
                                <div>
                                    <dt style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Phone</dt>
                                    <dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{profilePhone}</dd>
                                </div>
                            )}
                        </dl>
                    </div>

                    {!businessProfile && <SellerVerificationSubmission />}

                    <div className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Password & Security</h3>
                        <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', marginTop: '12px' }}>
                            <input
                                type="password"
                                placeholder="Current Password"
                                value={passwordCurrent}
                                onChange={(e) => setPasswordCurrent(e.target.value)}
                                autoComplete="current-password"
                                disabled={passwordBusy}
                                style={{ width: '100%', maxWidth: '420px', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)' }}
                                required
                            />
                            <input
                                type="password"
                                placeholder="New Password"
                                value={passwordNew}
                                onChange={(e) => setPasswordNew(e.target.value)}
                                autoComplete="new-password"
                                maxLength={72}
                                disabled={passwordBusy}
                                style={{ width: '100%', maxWidth: '420px', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)' }}
                                required
                            />
                            <input
                                type="password"
                                placeholder="Confirm New Password"
                                value={passwordConfirm}
                                onChange={(e) => setPasswordConfirm(e.target.value)}
                                autoComplete="new-password"
                                maxLength={72}
                                disabled={passwordBusy}
                                style={{ width: '100%', maxWidth: '420px', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)' }}
                                required
                            />
                            <button className="primary-btn compact-btn" type="submit" disabled={passwordBusy}>
                                {passwordBusy ? 'Updating…' : 'Update Password'}
                            </button>
                        </form>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: '10px 0' }}>
                            Forgot your password? <Link to="/login?forgotPassword=1">Request a reset link</Link>.
                        </p>
                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px', marginTop: '14px' }}>
                            <h4 style={{ margin: '0 0 6px' }}>Other devices</h4>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0 0 10px' }}>
                                Sign out of other sessions while keeping this device signed in.
                            </p>
                            <button
                                type="button"
                                className="secondary-btn compact-btn"
                                disabled={otherSessionsBusy}
                                onClick={() => void handleSignOutOtherDevices()}
                            >
                                {otherSessionsBusy ? 'Signing out…' : 'Sign out of other devices'}
                            </button>
                        </div>
                        {accountMsg && (
                            <p role={accountMsgIsError ? 'alert' : 'status'} style={{ marginBottom: 0, marginTop: '12px', color: accountMsgIsError ? 'var(--danger)' : 'var(--success)' }}>
                                {accountMsg}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'data' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {businessProfile && (
                        <section className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                            <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Store lifecycle</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                <strong>{businessProfile.archivedAt ? 'Disabled' : 'Active'}:</strong>{' '}
                                Disabling hides your storefront and approved store listings and ads. It does not delete anything, and you can restore it later.
                            </p>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    className="secondary-btn compact-btn"
                                    onClick={() => setDestructiveAction(businessProfile.archivedAt ? 'restore-store' : 'disable-store')}
                                >
                                    {businessProfile.archivedAt ? 'Restore store' : 'Disable store'}
                                </button>
                                {businessProfile.archivedAt && (
                                    <button type="button" className="danger-btn compact-btn" onClick={() => setDestructiveAction('delete-store')}>
                                        Delete store permanently
                                    </button>
                                )}
                            </div>
                            {!businessProfile.archivedAt && (
                                <p style={{ marginBottom: 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>Disable the store before permanently deleting it.</p>
                            )}
                        </section>
                    )}

                    <section className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Your listings</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Deleting a listing permanently removes it. Listings cannot be deactivated here; use the existing expiry controls when you want one to stop appearing temporarily.</p>
                        {myListings.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>You have no listings to delete.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {myListings.map((listing) => (
                                    <div key={listing.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px' }}>
                                        <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{listing.title}</span>
                                        <button type="button" className="danger-btn compact-btn" onClick={() => setListingToDelete(listing)}>Delete</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="setting-box" style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                        <h3 style={{ marginTop: 0, color: '#ef4444', fontSize: '1.1rem' }}>Delete account</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Permanently deletes your MarketSpace account and associated data. This cannot be undone.</p>
                        <button type="button" className="danger-btn compact-btn" disabled={!onDeleteAccount} onClick={() => setDestructiveAction('delete-account')}>
                            Delete account
                        </button>
                    </section>
                </div>
            )}

            {/* 2. PREFERENCES SUB-PAGE */}
            {activeTab === 'preferences' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Appearance & Theme</h3>
                        <div className="setting-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                            <div>
                                <h4 style={{ margin: 0 }}>Color Theme</h4>
                                <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.85rem' }}>Switch between Light and Dark mode interfaces.</p>
                            </div>
                            <button className="secondary-btn" onClick={onToggleTheme} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <span className="material-icons" style={{ fontSize: '18px' }}>{theme === 'light' ? 'dark_mode' : 'light_mode'}</span>
                                {theme === 'light' ? 'Dark mode' : 'Light mode'}
                            </button>
                        </div>
                    </div>

                    <div className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                            <div>
                                <h3 style={{ marginTop: 0, fontSize: '1.1rem' }}>Global Renewal Schedule & Preference</h3>
                                <p className="text-muted" style={{ margin: '4px 0 16px 0', fontSize: '0.85rem' }}>
                                    Configure your synchronized inventory renewal schedule. All your listings using the global schedule will align to expire together on this day and interval, making manual review and bulk renewal easy. Listings do not renew automatically.
                                </p>
                            </div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', background: 'var(--surface)', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                <input
                                    type="checkbox"
                                    checked={enableGlobalRenewal}
                                    onChange={(e) => setEnableGlobalRenewal && setEnableGlobalRenewal(e.target.checked)}
                                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                />
                                <span>Use global renewal time</span>
                            </label>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', opacity: enableGlobalRenewal ? 1 : 0.45, pointerEvents: enableGlobalRenewal ? 'auto' : 'none' }}>
                            {/* Frequency Dropdown */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                                <label style={{ fontSize: '0.88rem', fontWeight: 600, minWidth: '160px' }}>Renewal Interval:</label>
                                <select
                                    disabled={!enableGlobalRenewal}
                                    value={globalRenewalFrequency}
                                    onChange={(e) => setGlobalRenewalFrequency && setGlobalRenewalFrequency(e.target.value as NonNullable<SettingsPageProps['globalRenewalFrequency']>)}
                                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontWeight: 600 }}
                                >
                                    <option value="daily">Every 24 Hours (Daily)</option>
                                    <option value="weekly">Every Week (7 Days)</option>
                                    <option value="biweekly">Every Two Weeks (14 Days)</option>
                                    <option value="monthly">Every Month (30 Days)</option>
                                </select>
                            </div>

                            {/* Preferred Day of Week Selection */}
                            <div>
                                <label style={{ fontSize: '0.88rem', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                                    Preferred Day of Week to Renew:
                                </label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const).map((day) => {
                                        const isSelected = globalRenewalDay === day
                                        return (
                                            <button
                                                key={day}
                                                type="button"
                                                disabled={!enableGlobalRenewal}
                                                onClick={() => setGlobalRenewalDay && setGlobalRenewalDay(day)}
                                                style={{
                                                    padding: '8px 14px',
                                                    borderRadius: '8px',
                                                    border: isSelected ? '2px solid #2563eb' : '1px solid var(--border)',
                                                    background: isSelected ? 'rgba(37, 99, 235, 0.12)' : 'var(--surface)',
                                                    color: isSelected ? '#2563eb' : 'var(--text)',
                                                    fontWeight: isSelected ? 700 : 500,
                                                    cursor: enableGlobalRenewal ? 'pointer' : 'not-allowed',
                                                    fontSize: '0.86rem'
                                                }}
                                            >
                                                {day}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Live Summary Preview */}
                            <div style={{ padding: '12px 14px', background: 'var(--surface)', borderRadius: '8px', border: '1px dashed var(--border)', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                                {enableGlobalRenewal ? (
                                    <>💡 <strong>Schedule Rule:</strong> All synchronized listings will expire on <strong>{globalRenewalDay}s</strong> every <strong>{globalRenewalFrequency === 'daily' ? '1 Day' : globalRenewalFrequency === 'biweekly' ? '2 Weeks' : globalRenewalFrequency === 'monthly' ? 'Month' : 'Week'}</strong> for manual review and renewal. There is no auto-renewal.</>
                                ) : (
                                    <>⚠️ <strong>Global Schedule Disabled:</strong> Check "Use global renewal time" above to synchronize listing expiration dates.</>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            )}

            {/* Activity */}
            {activeTab === 'activity' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Browsing History</h3>
                            {browsingHistory.length > 0 && (
                                <button className="secondary-btn compact-btn" onClick={() => setClearTarget('history')}>Clear History</button>
                            )}
                        </div>
                        {browsingHistory.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '12px' }}>Your browsing history is clear.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                                {browsingHistory.map((item) => (
                                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '0.88rem' }}>
                                        <span>{item.title} (ZMW {item.price})</span>
                                        <span style={{ color: 'var(--text-muted)' }}>{item.timestamp}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="setting-box" style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Recent Search Queries</h3>
                            {searchHistory.length > 0 && (
                                <button className="secondary-btn compact-btn" onClick={() => setClearTarget('searches')}>Clear Searches</button>
                            )}
                        </div>
                        {searchHistory.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '12px' }}>No recent search queries.</p>
                        ) : (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                                {searchHistory.map((term, i) => (
                                    <span key={i} className="badge" style={{ padding: '6px 12px', background: 'var(--surface)', border: '1px solid var(--border)' }}>{term}</span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* 6. LEGAL SUB-PAGE */}
            {activeTab === 'legal' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                        <button className={legalTab === 'tos' ? 'primary-btn compact-btn' : 'secondary-btn compact-btn'} onClick={() => setLegalTab('tos')}>Terms of Service</button>
                        <button className={legalTab === 'privacy' ? 'primary-btn compact-btn' : 'secondary-btn compact-btn'} onClick={() => setLegalTab('privacy')}>Privacy Policy</button>
                        <button className={legalTab === 'buyer' ? 'primary-btn compact-btn' : 'secondary-btn compact-btn'} onClick={() => setLegalTab('buyer')}>Buyer Protection</button>
                    </div>

                    <div style={{ background: 'var(--panel)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', lineHeight: 1.6, fontSize: '0.9rem' }}>
                        {legalTab === 'tos' && (
                            <div>
                                <h3 style={{ marginTop: 0 }}>MarketSpace Terms of Service {termsDocument && `(Version ${termsDocument.version})`}</h3>
                                {termsError
                                    ? <p role="alert">{termsError}</p>
                                    : termsDocument
                                    ? <div style={{ whiteSpace: 'pre-wrap' }}>{termsDocument.content}</div>
                                    : <p>Loading current terms…</p>}
                            </div>
                        )}
                        {legalTab === 'privacy' && (
                            <div>
                                <h3 style={{ marginTop: 0 }}>Privacy Policy & Data Security</h3>
                                <p>MarketSpace stores your email, name, phone number, and store details to provide the service. ID and business documents submitted for verification are kept in private storage and are visible only to authorized moderators.</p>
                                <p>MarketSpace does not handle payments. Buyers and sellers arrange payment directly with each other.</p>
                            </div>
                        )}
                        {legalTab === 'buyer' && (
                            <div>
                                <h3 style={{ marginTop: 0 }}>Buyer & Seller Protection Guidelines</h3>
                                <p>MarketSpace does not collect or process transaction payments. Buyers and sellers pay each other directly and should confirm payment independently.</p>
                                <p>For in-person transactions, inspect items and meet in a safe public area at Iringa Mall. MarketSpace cannot guarantee the outcome of a transaction.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
            {clearTarget && (
                <DestructiveActionDialog
                    title={clearTarget === 'history' ? 'Clear your browsing history?' : 'Clear your recent searches?'}
                    description="This removes the list from this device. It cannot be undone."
                    confirmLabel={clearTarget === 'history' ? 'Clear history' : 'Clear searches'}
                    onCancel={() => setClearTarget(null)}
                    onConfirm={async () => {
                        if (clearTarget === 'history') clearBrowsingHistory()
                        else clearSearchHistory()
                        setClearTarget(null)
                    }}
                />
            )}
            {listingToDelete && (
                <DestructiveActionDialog
                    title="Delete this listing?"
                    description="This permanently removes the listing from MarketSpace. This cannot be undone."
                    confirmationText={listingToDelete.title}
                    confirmLabel="Delete listing"
                    onCancel={() => setListingToDelete(null)}
                    onConfirm={async () => {
                        await onDeleteListing(listingToDelete.id)
                        setListingToDelete(null)
                    }}
                />
            )}
            {destructiveAction && (
                <DestructiveActionDialog
                    title={
                        destructiveAction === 'disable-store' ? 'Disable this store?'
                            : destructiveAction === 'restore-store' ? 'Restore this store?'
                                : destructiveAction === 'delete-store' ? 'Delete this store permanently?'
                                    : 'Delete your account permanently?'
                    }
                    description={
                        destructiveAction === 'disable-store'
                            ? 'Your storefront and approved store listings and ads will be hidden from shoppers. Nothing is deleted, and you can restore the store later.'
                            : destructiveAction === 'restore-store'
                                ? 'Your storefront and approved content will become visible again. Pending or rejected listings and ads keep their current moderation status.'
                                : destructiveAction === 'delete-store'
                                   ? 'This permanently deletes the store, its listings, reviews, ads, followers, analytics, registration data, and uploaded store media. The store address becomes available again. Your account and profile remain. Moderation audit records may be retained; only a moderator fraud or abuse removal blocks future store registration. This cannot be undone.'
                                    : 'This permanently deletes your account and associated data. This cannot be undone.'
                    }
                    confirmationText={
                        destructiveAction === 'delete-store'
                            ? businessProfile?.shopName
                            : destructiveAction === 'delete-account'
                                ? userEmail
                                : undefined
                    }
                    confirmLabel={
                        destructiveAction === 'disable-store' ? 'Disable store'
                            : destructiveAction === 'restore-store' ? 'Restore store'
                                : destructiveAction === 'delete-store' ? 'Delete permanently'
                                    : 'Delete account'
                    }
                    onCancel={() => setDestructiveAction(null)}
                    onConfirm={async () => {
                        if (destructiveAction === 'delete-account') {
                            if (!onDeleteAccount) throw new Error('Account deletion is unavailable.')
                            await onDeleteAccount()
                        } else {
                            const storeId = businessProfile?.storeId
                            if (!storeId) throw new Error('The store could not be found.')
                            if (destructiveAction === 'delete-store') {
                                await onDeleteStore(storeId)
                            } else {
                                await onArchiveStore(storeId, destructiveAction === 'disable-store')
                            }
                        }
                        setDestructiveAction(null)
                    }}
                />
            )}
                </main>
            </div>
        </div>
    )
}