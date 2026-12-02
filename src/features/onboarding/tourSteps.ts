export type TourStep = {
    /** CSS selector of the element to point at (matched against data-tour attributes). */
    target: string
    title: string
    body: string
}

export const TOUR_STORAGE_KEY = 'marketspace-tour-seen'

export function buildTourSteps(options: { signedIn: boolean; hasStore: boolean }): TourStep[] {
    const steps: TourStep[] = [
        { target: '[data-tour="search"]', title: 'Search', body: 'Type what you are looking for. Results cover listings and stores, and you can filter them by category, price and condition.' },
        { target: '[data-tour="nav-browse"]', title: 'Browse & Shop', body: 'See every approved listing from the stores in Iringa Mall in one place.' },
        { target: '[data-tour="nav-stores"]', title: 'Stores Directory', body: 'Find a store by name. Every store here has been checked by a moderator.' },
        { target: '[data-tour="favorites"]', title: 'Favorites', body: 'Listings you save with the heart appear here, so you can come back to them.' },
        { target: '[data-tour="inbox"]', title: 'Inbox', body: 'Your conversations with sellers. A red number means unread messages.' },
        { target: '[data-tour="bag"]', title: 'Shopping bag', body: 'Collect the items you want, then contact the seller. MarketSpace does not take payments: you pay the seller directly at the mall.' },
        options.signedIn
            ? { target: '[data-tour="account"]', title: 'Your account', body: 'Open this menu for your profile, notifications, store dashboard and settings.' }
            : { target: '[data-tour="account"]', title: 'Sign in', body: 'Sign in or create an account to message sellers, save listings and open a store.' },
    ]
    if (!options.hasStore) {
        steps.push({ target: '[data-tour="open-store"]', title: 'Open a store', body: 'Want to sell? Apply here. A moderator checks your application before the store goes live.' })
    }
    steps.push({ target: '[data-tour="help"]', title: 'Need this again?', body: 'Press this button at any time to replay the tour.' })
    return steps
}

/** Keeps only steps whose target is currently visible (some links are hidden on small screens). */
export function pickVisibleTarget(selector: string, root: ParentNode = document): HTMLElement | null {
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector))
    return nodes.find(node => {
        const rect = node.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0
    }) || null
}

export function hasSeenTour(): boolean {
    try { return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1' } catch { return true }
}

export function markTourSeen(): void {
    try { window.localStorage.setItem(TOUR_STORAGE_KEY, '1') } catch { /* storage unavailable */ }
}
