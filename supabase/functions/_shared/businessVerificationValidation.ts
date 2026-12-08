export const BUSINESS_DOCUMENT_TYPES = [
  'pacra_certificate',
  'zra_tpin',
  'council_licence',
  'market_permit',
  'lease_or_landlord_letter',
] as const

export type BusinessDocumentType = typeof BUSINESS_DOCUMENT_TYPES[number]

export const BUSINESS_DOCUMENT_LABELS: Record<BusinessDocumentType, string> = {
  pacra_certificate: 'PACRA registration certificate',
  zra_tpin: 'ZRA TPIN certificate',
  council_licence: 'Council trading licence',
  market_permit: 'Market stall permit',
  lease_or_landlord_letter: 'Lease agreement or landlord letter',
}

export const VIDEO_CALL_PLATFORMS = ['whatsapp', 'google_meet'] as const
export type VideoCallPlatform = typeof VIDEO_CALL_PLATFORMS[number]

export const VIDEO_CALL_PLATFORM_LABELS: Record<VideoCallPlatform, string> = {
  whatsapp: 'WhatsApp',
  google_meet: 'Google Meet',
}

export function isVideoCallPlatform(value: unknown): value is VideoCallPlatform {
  return typeof value === 'string' && (VIDEO_CALL_PLATFORMS as readonly string[]).includes(value)
}

/** WhatsApp needs a +260 number; Google Meet needs an email address the moderator can invite. */
export function isValidVideoCallContact(platform: unknown, contact: string) {
  const value = contact.trim()
  if (platform === 'whatsapp') return /^\+260[1-9][0-9]{8}$/.test(value)
  if (platform === 'google_meet') return value.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
  return false
}

export function videoCallContactMessage(platform: unknown) {
  return platform === 'google_meet'
    ? 'Enter the email address the moderator should invite to the Google Meet call.'
    : 'Enter your WhatsApp number as +260 followed by 9 digits, not starting with 0.'
}

export type BusinessEvidenceKind = 'document' | 'endorsement'

export function isBusinessDocumentType(value: unknown): value is BusinessDocumentType {
  return typeof value === 'string' && (BUSINESS_DOCUMENT_TYPES as readonly string[]).includes(value)
}

/** 3 to 40 characters: letters, digits, spaces and . / _ - only. */
export function isValidDocumentNumber(value: string) {
  return /^[A-Za-z0-9][A-Za-z0-9 /._-]{2,39}$/.test(value.trim())
}

/** +260 followed by exactly nine digits, the first of which is not 0. */
export function isValidEndorserPhone(value: string) {
  return /^\+260[1-9][0-9]{8}$/.test(value.trim())
}

export function isValidPersonOrRole(value: string) {
  const trimmed = value.trim()
  return trimmed.length >= 2 && trimmed.length <= 100
}

/**
 * Evidence files must sit in the signed-in owner's private folder:
 * {userId}/business/{document|endorsement}/{filename}
 */
export function validateBusinessEvidencePath(path: string, userId: string, kind: BusinessEvidenceKind) {
  const prefix = `${userId}/business/${kind}/`
  if (!path.startsWith(prefix)) return false
  const filename = path.slice(prefix.length)
  return filename.length > 0 && /^[A-Za-z0-9._-]+$/.test(filename) && !filename.includes('..')
}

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
  const asString = (item: unknown) => typeof item === 'string' ? item.trim() : ''
  if (!isBusinessDocumentType(value.docType)) return 'Choose a valid business document type.'
  if (!isValidDocumentNumber(asString(value.docNumber))) {
    return 'Enter the document number (3 to 40 letters, numbers, spaces or - / . _).'
  }
  if (!validateBusinessEvidencePath(asString(value.filePath), userId, 'document')) {
    return 'Upload the business document photo to your private verification folder.'
  }
  if (!isValidPersonOrRole(asString(value.endorserName))) return 'Enter the endorser’s full name.'
  if (!isValidPersonOrRole(asString(value.endorserRole))) return 'Enter the endorser’s role, for example Iringa Mall management.'
  if (!isValidEndorserPhone(asString(value.endorserPhone))) return 'Enter a phone number as +260 followed by 9 digits, not starting with 0.'
  if (!validateBusinessEvidencePath(asString(value.letterPath), userId, 'endorsement')) {
    return 'Upload the endorsement letter photo to your private verification folder.'
  }
  if (!isVideoCallPlatform(value.videoPlatform)) return 'Choose WhatsApp or Google Meet for the video call.'
  if (!isValidVideoCallContact(value.videoPlatform, asString(value.videoContact))) {
    return videoCallContactMessage(value.videoPlatform)
  }
  return ''
}

type StatusRow = { status: string }

/** The same rule the database enforces before it sets the badge. */
export function canGrantBusinessVerification(evidence: {
  documents: StatusRow[]
  videoChecks: StatusRow[]
  endorsements: StatusRow[]
}) {
  return evidence.documents.some(row => row.status === 'verified')
    && evidence.videoChecks.some(row => row.status === 'passed')
    && evidence.endorsements.some(row => row.status === 'confirmed')
}
