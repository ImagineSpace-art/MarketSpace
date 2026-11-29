import { describe, expect, it } from 'vitest'
import {
  cleanUserDirectorySearch,
  maskPhoneNumber,
} from '../../supabase/functions/_shared/adminUserDirectory'

describe('cleanUserDirectorySearch', () => {
  it('trims surrounding whitespace and removes control characters', () => {
    expect(cleanUserDirectorySearch('  Jane\u0000 Doe \n')).toBe('Jane Doe')
  })
})

describe('maskPhoneNumber', () => {
  it('keeps the Zambian country code, a short prefix and final three digits', () => {
    expect(maskPhoneNumber('+260 97 123 456')).toBe('+260 97 ••• 456')
  })

  it('masks local numbers without exposing their middle digits', () => {
    expect(maskPhoneNumber('0971234567')).toBe('097 ••• 567')
  })

  it('returns null when no phone number is available', () => {
    expect(maskPhoneNumber(null)).toBeNull()
    expect(maskPhoneNumber('')).toBeNull()
  })
})
