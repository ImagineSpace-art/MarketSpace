export const STORE_REPORT_REASONS = [
  'scam_or_fake_store',
  'prohibited_items',
  'misleading_information',
  'impersonation',
  'other',
] as const

// The list of allowed reasons, turned into a type so the rest of the code can use it.
export type StoreReportReason = (typeof STORE_REPORT_REASONS)[number]

export const STORE_REPORT_RATE_LIMIT = 5
export const STORE_REPORT_RATE_WINDOW_SECONDS = 86400

/** Returns true when the text is one of the allowed report reasons. */
function isStoreReportReason(value: string): value is StoreReportReason {
  for (const allowedReason of STORE_REPORT_REASONS) {
    if (allowedReason === value) return true
  }
  return false
}

/**
 * Checks a report sent by a shopper.
 * Returns the list of errors (empty when everything is fine), the reason and the cleaned details.
 */
export function validateStoreReportInput(input: unknown) {
  const errors: string[] = []

  // The report must be an object such as { reason: '...', details: '...' }.
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Report details are invalid.'], reason: null, details: '' }
  }

  const body = input as Record<string, unknown>

  // Check the reason.
  let reason = ''
  if (typeof body.reason === 'string') {
    reason = body.reason.trim()
  }

  let validReason: StoreReportReason | null = null
  if (isStoreReportReason(reason)) {
    validReason = reason
  } else {
    errors.push('Choose a valid reason for this report.')
  }

  // Check the optional details. Missing details count as empty text.
  let rawDetails: unknown = ''
  if (body.details !== undefined && body.details !== null) {
    rawDetails = body.details
  }

  let details = ''
  if (typeof rawDetails === 'string') {
    details = rawDetails.trim()
  } else {
    errors.push('Additional details must be text.')
  }

  // Array.from counts each emoji or symbol as one character, not two.
  const detailsLength = Array.from(details).length
  if (detailsLength > 500) {
    errors.push('Additional details must be 500 characters or fewer.')
  }

  return { errors, reason: validReason, details }
}
