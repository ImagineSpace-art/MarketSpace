import { describe, expect, it } from 'vitest'
import { cleanText, isTextWithin, isValidPhone, localPhoneDigits, toFullPhone } from './inputValidation'

describe('inputValidation', () => {
  it('accepts +260 and nine digits that do not start with 0', () => {
    expect(isValidPhone('+260970123456')).toBe(true)
  })
  it('rejects numbers that are short, long, local-format or start with 0 after +260', () => {
    for (const value of ['0971234567', '+26097012345', '+2609701234567', '+260070123456', 'abc', '']) {
      expect(isValidPhone(value)).toBe(false)
    }
  })
  it('keeps only the nine digits and drops a leading 0', () => {
    expect(localPhoneDigits('0970123456')).toBe('970123456')
    expect(localPhoneDigits('+260 97 0123456')).toBe('970123456')
    expect(localPhoneDigits('0')).toBe('')
    expect(localPhoneDigits('97012345678')).toBe('970123456')
  })
  it('does not re-add 260 to a number that is already stored', () => {
    expect(localPhoneDigits('+2609')).toBe('9')
    expect(toFullPhone('+2609')).toBe('+2609')
    expect(toFullPhone(toFullPhone('9'))).toBe('+2609')
    expect(toFullPhone(toFullPhone('260123456'))).toBe('+260260123456')
    expect(toFullPhone('+260970123456')).toBe('+260970123456')
  })
  it('builds the full number', () => {
    expect(toFullPhone('970123456')).toBe('+260970123456')
    expect(toFullPhone('')).toBe('')
  })
  it('checks text length after trimming', () => {
    expect(isTextWithin('   ', 1, 10)).toBe(false)
    expect(isTextWithin('hello', 1, 10)).toBe(true)
    expect(isTextWithin('x'.repeat(11), 1, 10)).toBe(false)
  })
  it('strips control characters', () => {
    expect(cleanText(' a\u0000b ')).toBe('ab')
  })
})
