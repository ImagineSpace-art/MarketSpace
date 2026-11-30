import { describe, expect, it } from 'vitest'
import { formatZambianPhoneNumber } from './zambianPhoneNumber'

describe('formatZambianPhoneNumber', () => {
  it('formats local and international Zambian numbers with a single country prefix', () => {
    expect(formatZambianPhoneNumber('097 123 4567')).toBe('+260971234567')
    expect(formatZambianPhoneNumber('+260 97 123 4567')).toBe('+260971234567')
  })

  it('returns undefined when no phone number is available', () => {
    expect(formatZambianPhoneNumber(undefined)).toBeUndefined()
    expect(formatZambianPhoneNumber('')).toBeUndefined()
  })
})
