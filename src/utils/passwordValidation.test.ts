import { describe, expect, it } from 'vitest'
import { getPasswordChangeValidationError } from './passwordValidation'

describe('getPasswordChangeValidationError', () => {
  it('requires the current password and confirmation', () => {
    expect(getPasswordChangeValidationError('', 'ValidPass1!', 'ValidPass1!')).toBe('Enter your current password.')
    expect(getPasswordChangeValidationError('OldPass1!', 'ValidPass1!', '')).toBe('Confirm your new password.')
  })

  it('rejects mismatched, unchanged, and weak new passwords', () => {
    expect(getPasswordChangeValidationError('OldPass1!', 'ValidPass1!', 'OtherPass1!')).toBe('The new passwords do not match.')
    expect(getPasswordChangeValidationError('ValidPass1!', 'ValidPass1!', 'ValidPass1!')).toBe('Your new password must be different from your current password.')
    expect(getPasswordChangeValidationError('OldPass1!', 'weak', 'weak')).toBe('Choose a new password that meets all password requirements.')
  })

  it('accepts a different password that satisfies the shared rules', () => {
    expect(getPasswordChangeValidationError('OldPass1!', 'ValidPass1!', 'ValidPass1!')).toBeNull()
  })
})
