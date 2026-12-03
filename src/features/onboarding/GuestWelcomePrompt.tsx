import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getMarketplaceRootUrl } from '../../utils/storeUrl'

export const GUEST_CHOICE_KEY = 'marketspace-guest-choice'
export const GUEST_CHOICE_EVENT = 'marketspace:guest-choice'

const HIDDEN_PREFIXES = ['/admin', '/login', '/signup', '/reset-password', '/auth']

export function hasMadeGuestChoice(): boolean {
    try { return window.localStorage.getItem(GUEST_CHOICE_KEY) !== null } catch { return false }
}

type Props = {
    /** True once the first session check has finished, so signed-in people never see the prompt. */
    ready: boolean
    signedIn: boolean
    /** Store sites run on their own subdomain, so signing up happens on the main MarketSpace site. */
    isTenantSite?: boolean
    storeName?: string
}

/** Shown once to visitors who are not signed in: join MarketSpace, or carry on as a guest. */
export function GuestWelcomePrompt({ ready, signedIn, isTenantSite = false, storeName }: Props) {
    const location = useLocation()
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const hidden = HIDDEN_PREFIXES.some(prefix => location.pathname.startsWith(prefix))

    useEffect(() => {
        if (!ready || signedIn || hidden || hasMadeGuestChoice()) { setOpen(false); return }
        const timer = window.setTimeout(() => setOpen(true), 600)
        return () => window.clearTimeout(timer)
    }, [ready, signedIn, hidden])

    const choose = (choice: 'guest' | 'join') => {
        try { window.localStorage.setItem(GUEST_CHOICE_KEY, choice) } catch { /* storage unavailable */ }
        setOpen(false)
        window.dispatchEvent(new CustomEvent(GUEST_CHOICE_EVENT, { detail: choice }))
    }

    const join = () => {
        choose('join')
        if (isTenantSite) window.location.assign(`${getMarketplaceRootUrl()}signup`)
        else navigate('/signup')
    }

    useEffect(() => {
        if (!open) return
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') choose('guest') }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    })

    if (!open) return null
    return (
        <div className="guest-welcome-backdrop">
            <section className="guest-welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="guest-welcome-title">
                <span className="material-icons guest-welcome-icon" aria-hidden="true">storefront</span>
                <h2 id="guest-welcome-title">{storeName ? `Welcome to ${storeName}` : 'Welcome to MarketSpace'}</h2>
                <p>
                    Join MarketSpace to save favorites, follow stores, message sellers and leave reviews from any device.
                    You can also just look around as a guest.
                </p>
                <div className="guest-welcome-actions">
                    <button type="button" className="primary-btn" autoFocus onClick={join}>Join MarketSpace</button>
                    <button type="button" className="secondary-btn" onClick={() => choose('guest')}>Browse as guest</button>
                </div>
                <p className="guest-welcome-note">Guests can browse everything and message a store with just a phone number.</p>
            </section>
        </div>
    )
}
