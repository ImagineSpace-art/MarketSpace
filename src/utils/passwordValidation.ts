/**
 * Password Security Validation Utility
 * Enforces strong password criteria matching Supabase security settings:
 * - Minimum 8 characters
 * - At least one uppercase letter (A-Z)
 * - At least one lowercase letter (a-z)
 * - At least one digit (0-9)
 * - At least one special symbol (!@#$%^&* etc.)
 */

export interface PasswordValidationResult {
  isValid: boolean
  hasMinLength: boolean
  hasUpper: boolean
  hasLower: boolean
  hasDigit: boolean
  hasSymbol: boolean
}

export function validatePassword(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 8
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasDigit = /[0-9]/.test(password)
  const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)

  const isValid = hasMinLength && hasUpper && hasLower && hasDigit && hasSymbol

  return {
    isValid,
    hasMinLength,
    hasUpper,
    hasLower,
    hasDigit,
    hasSymbol,
  }
}

export function getPasswordChangeValidationError(
  currentPassword: string,
  newPassword: string,
  confirmation: string,
): string | null {
  if (!currentPassword) return 'Enter your current password.'
  if (!newPassword) return 'Enter a new password.'
  if (!confirmation) return 'Confirm your new password.'
  if (newPassword !== confirmation) return 'The new passwords do not match.'
  if (newPassword === currentPassword) return 'Your new password must be different from your current password.'
  if (!validatePassword(newPassword).isValid) return 'Choose a new password that meets all password requirements.'
  return null
}
