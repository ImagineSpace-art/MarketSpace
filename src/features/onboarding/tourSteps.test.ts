import { describe, expect, test } from 'bun:test'
import { buildTourSteps } from './tourSteps'

describe('buildTourSteps', () => {
    test('signed-out visitors are told to sign in', () => {
        const steps = buildTourSteps({ signedIn: false, hasStore: false })
        expect(steps.find(s => s.target.includes('account'))?.title).toBe('Sign in')
        expect(steps.some(s => s.target.includes('open-store'))).toBe(true)
    })
    test('store owners do not see the open-store step', () => {
        const steps = buildTourSteps({ signedIn: true, hasStore: true })
        expect(steps.some(s => s.target.includes('open-store'))).toBe(false)
        expect(steps.find(s => s.target.includes('account'))?.title).toBe('Your account')
    })
    test('always ends with the replay hint', () => {
        const steps = buildTourSteps({ signedIn: true, hasStore: false })
        expect(steps[steps.length - 1].target).toContain('help')
    })
})
