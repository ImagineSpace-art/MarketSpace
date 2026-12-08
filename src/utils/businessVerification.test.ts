import { describe, expect, it } from 'vitest'
import {
  BUSINESS_DOCUMENT_TYPES,
  canGrantBusinessVerification,
  isBusinessDocumentType,
  isValidVideoCallContact,
  isVideoCallPlatform,
  isValidDocumentNumber,
  isValidEndorserPhone,
  isValidPersonOrRole,
  validateBusinessApplicationEvidence,
  validateBusinessEvidencePath,
} from '../../supabase/functions/_shared/businessVerificationValidation'

const USER = '3f8a1d52-1c2b-4e6f-9a10-0b5f2c7d8e91'

describe('business document validation', () => {
  it('accepts only the supported document types', () => {
    for (const type of BUSINESS_DOCUMENT_TYPES) expect(isBusinessDocumentType(type)).toBe(true)
    expect(isBusinessDocumentType('passport')).toBe(false)
    expect(isBusinessDocumentType(undefined)).toBe(false)
  })

  it('checks the document number format and length', () => {
    expect(isValidDocumentNumber('119 2021 000123')).toBe(true)
    expect(isValidDocumentNumber('TPIN-1002345678')).toBe(true)
    expect(isValidDocumentNumber('ab')).toBe(false)
    expect(isValidDocumentNumber('<script>alert(1)</script>')).toBe(false)
    expect(isValidDocumentNumber('x'.repeat(41))).toBe(false)
  })
})

describe('endorser details', () => {
  it('accepts only +260 and nine digits not starting with 0', () => {
    expect(isValidEndorserPhone('+260977123456')).toBe(true)
    expect(isValidEndorserPhone('0977123456')).toBe(false)
    expect(isValidEndorserPhone('+260 977 123 456')).toBe(false)
    expect(isValidEndorserPhone('+260077123456')).toBe(false)
    expect(isValidEndorserPhone('12345')).toBe(false)
  })

  it('requires a real name and role', () => {
    expect(isValidPersonOrRole('Mr Banda')).toBe(true)
    expect(isValidPersonOrRole(' A ')).toBe(false)
    expect(isValidPersonOrRole('x'.repeat(101))).toBe(false)
  })
})

describe('private evidence paths', () => {
  it('only allows files inside the owner’s own business folder', () => {
    expect(validateBusinessEvidencePath(`${USER}/business/document/a1.jpg`, USER, 'document')).toBe(true)
    expect(validateBusinessEvidencePath(`${USER}/business/endorsement/a1.jpg`, USER, 'endorsement')).toBe(true)
  })

  it('rejects other users, wrong kinds and traversal', () => {
    expect(validateBusinessEvidencePath(`other/business/document/a1.jpg`, USER, 'document')).toBe(false)
    expect(validateBusinessEvidencePath(`${USER}/business/document/a1.jpg`, USER, 'endorsement')).toBe(false)
    expect(validateBusinessEvidencePath(`${USER}/business/document/../x.jpg`, USER, 'document')).toBe(false)
    expect(validateBusinessEvidencePath(`${USER}/business/document/`, USER, 'document')).toBe(false)
    expect(validateBusinessEvidencePath(`${USER}/business/document/a b.jpg`, USER, 'document')).toBe(false)
  })
})

describe('application business evidence validation', () => {
  const validEvidence = {
    docType: 'lease_or_landlord_letter',
    docNumber: 'LEASE-2026-01',
    filePath: `${USER}/business/document/lease.jpg`,
    endorserName: 'Iringa Mall Management',
    endorserRole: 'Property manager',
    endorserPhone: '+260977123456',
    letterPath: `${USER}/business/endorsement/letter.jpg`,
    videoPlatform: 'whatsapp',
    videoContact: '+260977123456',
  }

  it('accepts a complete application evidence payload', () => {
    expect(validateBusinessApplicationEvidence(validEvidence, USER)).toBe('')
  })

  it('requires both owner-scoped evidence files and valid endorser details', () => {
    expect(validateBusinessApplicationEvidence({ ...validEvidence, filePath: '' }, USER)).toContain('business document photo')
    expect(validateBusinessApplicationEvidence({ ...validEvidence, letterPath: '' }, USER)).toContain('endorsement letter photo')
    expect(validateBusinessApplicationEvidence({ ...validEvidence, endorserPhone: '12345' }, USER)).toContain('phone number')
  })

  it('requires a video call platform with a matching contact', () => {
    expect(validateBusinessApplicationEvidence({ ...validEvidence, videoPlatform: '' }, USER)).toContain('WhatsApp or Google Meet')
    expect(validateBusinessApplicationEvidence({ ...validEvidence, videoContact: '0977123456' }, USER)).toContain('WhatsApp number')
    expect(validateBusinessApplicationEvidence({ ...validEvidence, videoPlatform: 'google_meet', videoContact: 'seller@example.com' }, USER)).toBe('')
    expect(validateBusinessApplicationEvidence({ ...validEvidence, videoPlatform: 'google_meet', videoContact: '+260977123456' }, USER)).toContain('email address')
  })
})

describe('granting Business verified', () => {
  const verified = { status: 'verified' }
  const passed = { status: 'passed' }
  const confirmed = { status: 'confirmed' }

  it('needs all three checks to pass', () => {
    expect(canGrantBusinessVerification({ documents: [verified], videoChecks: [passed], endorsements: [confirmed] })).toBe(true)
  })

  it('fails when any one check is missing', () => {
    expect(canGrantBusinessVerification({ documents: [], videoChecks: [passed], endorsements: [confirmed] })).toBe(false)
    expect(canGrantBusinessVerification({ documents: [verified], videoChecks: [], endorsements: [confirmed] })).toBe(false)
    expect(canGrantBusinessVerification({ documents: [verified], videoChecks: [passed], endorsements: [] })).toBe(false)
  })

  it('does not count pending, rejected or failed rows', () => {
    expect(canGrantBusinessVerification({
      documents: [{ status: 'pending' }, { status: 'rejected' }],
      videoChecks: [{ status: 'failed' }],
      endorsements: [{ status: 'not_confirmed' }],
    })).toBe(false)
  })

  it('still passes when an old rejected row exists next to a verified one', () => {
    expect(canGrantBusinessVerification({
      documents: [{ status: 'rejected' }, verified],
      videoChecks: [{ status: 'failed' }, passed],
      endorsements: [confirmed],
    })).toBe(true)
  })
})

describe('video call contact', () => {
  it('accepts a Zambian WhatsApp number', () => {
    expect(isValidVideoCallContact('whatsapp', '+260971234567')).toBe(true)
    expect(isValidVideoCallContact('whatsapp', '0971234567')).toBe(false)
    expect(isValidVideoCallContact('whatsapp', 'seller@example.com')).toBe(false)
  })

  it('accepts an email address for Google Meet', () => {
    expect(isValidVideoCallContact('google_meet', 'seller@example.com')).toBe(true)
    expect(isValidVideoCallContact('google_meet', '+260971234567')).toBe(false)
    expect(isValidVideoCallContact('google_meet', 'not an email')).toBe(false)
  })

  it('rejects an unknown platform', () => {
    expect(isVideoCallPlatform('whatsapp')).toBe(true)
    expect(isVideoCallPlatform('google_meet')).toBe(true)
    expect(isVideoCallPlatform('skype')).toBe(false)
    expect(isValidVideoCallContact('skype', 'seller@example.com')).toBe(false)
  })
})
