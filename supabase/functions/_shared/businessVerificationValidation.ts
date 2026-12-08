// ---------------------------------------------------------------------------
// Business documents
// ---------------------------------------------------------------------------

// The kinds of business document a seller can upload.
export const BUSINESS_DOCUMENT_TYPES = [
  'pacra_certificate',
  'zra_tpin',
  'council_licence',
  'market_permit',
  'lease_or_landlord_letter',
] as const

// The list above, turned into a type so the code can only use these exact words.
export type BusinessDocumentType = typeof BUSINESS_DOCUMENT_TYPES[number]

// The name a person sees for each document type.
export const BUSINESS_DOCUMENT_LABELS: Record<BusinessDocumentType, string> = {
  pacra_certificate: 'PACRA registration certificate',
  zra_tpin: 'ZRA TPIN certificate',
  council_licence: 'Council trading licence',
  market_permit: 'Market stall permit',
  lease_or_landlord_letter: 'Lease agreement or landlord letter',
}

/** Returns true when the value is one of the allowed document types. */
export function isBusinessDocumentType(value: unknown): value is BusinessDocumentType {
  if (typeof value !== 'string') return false

  for (const allowedType of BUSINESS_DOCUMENT_TYPES) {
    if (allowedType === value) return true
  }
  return false
}

/** 3 to 40 characters: letters, digits, spaces and . / _ - only. */
export function isValidDocumentNumber(value: string) {
  const number = value.trim()
  return /^[A-Za-z0-9][A-Za-z0-9 /._-]{2,39}$/.test(number)
}

// ---------------------------------------------------------------------------
// Video call
// ---------------------------------------------------------------------------

// The platforms a seller can choose for the video call with the moderator.
export const VIDEO_CALL_PLATFORMS = ['whatsapp', 'google_meet'] as const
export type VideoCallPlatform = typeof VIDEO_CALL_PLATFORMS[number]

export const VIDEO_CALL_PLATFORM_LABELS: Record<VideoCallPlatform, string> = {
  whatsapp: 'WhatsApp',
  google_meet: 'Google Meet',
}

/** Returns true when the value is 'whatsapp' or 'google_meet'. */
export function isVideoCallPlatform(value: unknown): value is VideoCallPlatform {
  if (typeof value !== 'string') return false

  for (const allowedPlatform of VIDEO_CALL_PLATFORMS) {
    if (allowedPlatform === value) return true
  }
  return false
}

/**
 * WhatsApp needs a +260 number. Google Meet needs an email address the moderator can invite.
 * Returns true when the contact suits the chosen platform.
 */
export function isValidVideoCallContact(platform: unknown, contact: string) {
  const value = contact.trim()

  if (platform === 'whatsapp') {
    // +260, then 9 digits, the first of which is not 0.
    return /^\+260[1-9][0-9]{8}$/.test(value)
  }

  if (platform === 'google_meet') {
    // Some text, an @, some text, a dot and some more text, no spaces, at most 254 characters.
    if (value.length > 254) return false
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
  }

  return false
}

/** The message to show when the contact is wrong. */
export function videoCallContactMessage(platform: unknown) {
  if (platform === 'google_meet') {
    return 'Enter the email address the moderator should invite to the Google Meet call.'
  }
  return 'Enter your WhatsApp number as +260 followed by 9 digits, not starting with 0.'
}

// ---------------------------------------------------------------------------
// Other evidence rules
// ---------------------------------------------------------------------------

export type BusinessEvidenceKind = 'document' | 'endorsement'

/** +260 followed by exactly nine digits, the first of which is not 0. */
export function isValidEndorserPhone(value: string) {
  const phone = value.trim()
  return /^\+260[1-9][0-9]{8}$/.test(phone)
}

/** A person's name or role must be 2 to 100 characters. */
export function isValidPersonOrRole(value: string) {
  const text = value.trim()
  if (text.length < 2) return false
  if (text.length > 100) return false
  return true
}

/**
 * Evidence files must sit in the signed-in owner's private folder:
 * {userId}/business/{document|endorsement}/{filename}
 */
export function validateBusinessEvidencePath(path: string, userId: string, kind: BusinessEvidenceKind) {
  const folder = userId + '/business/' + kind + '/'

  if (!path.startsWith(folder)) return false

  // Whatever comes after the folder is the file name.
  const filename = path.slice(folder.length)
  if (filename.length === 0) return false

  // Only letters, digits, dots, underscores and hyphens are allowed in the file name.
  if (!/^[A-Za-z0-9._-]+$/.test(filename)) return false

  // ".." would let someone climb out of their own folder.
  if (filename.includes('..')) return false

  return true
}

/** Turns any value into trimmed text. Anything that is not text becomes an empty string. */
function trimmedText(item: unknown) {
  if (typeof item === 'string') return item.trim()
  return ''
}

/**
 * Checks the business evidence sent with a store application.
 * Returns an error message, or an empty string when everything is fine.
 */
export function validateBusinessApplicationEvidence(
  value: {
    docType: unknown
    docNumber: unknown
    filePath: unknown
    endorserName: unknown
    endorserRole: unknown
    endorserPhone: unknown
    letterPath: unknown
    videoPlatform?: unknown
    videoContact?: unknown
  },
  userId: string,
) {
  if (!isBusinessDocumentType(value.docType)) {
    return 'Choose a valid business document type.'
  }

  if (!isValidDocumentNumber(trimmedText(value.docNumber))) {
    return 'Enter the document number (3 to 40 letters, numbers, spaces or - / . _).'
  }

  if (!validateBusinessEvidencePath(trimmedText(value.filePath), userId, 'document')) {
    return 'Upload the business document photo to your private verification folder.'
  }

  if (!isValidPersonOrRole(trimmedText(value.endorserName))) {
    return 'Enter the endorser’s full name.'
  }

  if (!isValidPersonOrRole(trimmedText(value.endorserRole))) {
    return 'Enter the endorser’s role, for example Iringa Mall management.'
  }

  if (!isValidEndorserPhone(trimmedText(value.endorserPhone))) {
    return 'Enter a phone number as +260 followed by 9 digits, not starting with 0.'
  }

  if (!validateBusinessEvidencePath(trimmedText(value.letterPath), userId, 'endorsement')) {
    return 'Upload the endorsement letter photo to your private verification folder.'
  }

  if (!isVideoCallPlatform(value.videoPlatform)) {
    return 'Choose WhatsApp or Google Meet for the video call.'
  }

  if (!isValidVideoCallContact(value.videoPlatform, trimmedText(value.videoContact))) {
    return videoCallContactMessage(value.videoPlatform)
  }

  return ''
}

// ---------------------------------------------------------------------------
// The rule for granting the Business verified badge
// ---------------------------------------------------------------------------

type StatusRow = { status: string }

/** Returns true when at least one row in the list has the wanted status. */
function hasStatus(rows: StatusRow[], wantedStatus: string) {
  for (const row of rows) {
    if (row.status === wantedStatus) return true
  }
  return false
}

/**
 * A store may be granted the badge only when a document is verified, a video check passed
 * and an endorsement is confirmed. The database enforces the same rule.
 */
export function canGrantBusinessVerification(evidence: {
  documents: StatusRow[]
  videoChecks: StatusRow[]
  endorsements: StatusRow[]
}) {
  const documentIsVerified = hasStatus(evidence.documents, 'verified')
  const videoCheckPassed = hasStatus(evidence.videoChecks, 'passed')
  const endorsementIsConfirmed = hasStatus(evidence.endorsements, 'confirmed')

  return documentIsVerified && videoCheckPassed && endorsementIsConfirmed
}
