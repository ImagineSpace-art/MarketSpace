/**
 * Checks whether a password meets MarketSpace password requirements.
 *
 * A valid password must contain:
 * - At least 8 characters.
 * - At least one uppercase letter.
 * - At least one lowercase letter.
 * - At least one number.
 * - At least one special character.
 */

export interface PasswordValidationResult {
  isValid: boolean
  hasMinLength: boolean
  hasUpper: boolean
  hasLower: boolean
  hasDigit: boolean
  hasSymbol: boolean
}

export function validatePassword(
  password: string,
): PasswordValidationResult {
  // Check each password requirement separately.
  const hasMinLength = password.length >= 8
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasDigit = /[0-9]/.test(password)

  const specialCharacterPattern = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/
  const hasSymbol = specialCharacterPattern.test(password)

  // The password is valid only when every requirement is satisfied.
  let isValid = false

  if (
    hasMinLength &&
    hasUpper &&
    hasLower &&
    hasDigit &&
    hasSymbol
  ) {
    isValid = true
  }

  // Return each result so the interface can explain what is missing.
  return {
    isValid,
    hasMinLength,
    hasUpper,
    hasLower,
    hasDigit,
    hasSymbol,
  }
}
