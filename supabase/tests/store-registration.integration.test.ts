import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from 'node:process'

const enabled = env.STORE_REGISTRATION_INTEGRATION === '1'

describe.skipIf(!enabled)('store registration Supabase integration', () => {
  let admin: SupabaseClient
  let owner: SupabaseClient
  let anonymous: SupabaseClient
  let moderator: SupabaseClient
  let userId = ''
  let moderatorId = ''
  let moderatorEmail = ''
  let moderatorPassword = ''
  let businessDocumentPath = ''
  let endorsementLetterPath = ''
  let privatePaths: string[] = []
  let subdomain = ''

  beforeAll(async () => {
    const url = env.STORE_REGISTRATION_TEST_URL
    const anonKey = env.STORE_REGISTRATION_TEST_ANON_KEY
    const serviceKey = env.STORE_REGISTRATION_TEST_SERVICE_ROLE_KEY
    if (!url || !anonKey || !serviceKey) {
      throw new Error('Set the STORE_REGISTRATION_TEST_* variables to a local Supabase project.')
    }
    admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
    owner = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
    anonymous = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
    const email = `store-flow-${crypto.randomUUID()}@example.test`
    const password = `Mm!${crypto.randomUUID()}9a`
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })
    if (createError || !created.user) throw createError || new Error('Test user could not be created.')
    userId = created.user.id
    const { error: profileError } = await admin.from('profiles').upsert({
      user_id: userId,
      email,
      username: 'Store Flow Test',
    })
    if (profileError) throw profileError
    const { error: loginError } = await owner.auth.signInWithPassword({ email, password })
    if (loginError) throw loginError
    moderatorEmail = `store-moderator-${crypto.randomUUID()}@example.test`
    moderatorPassword = `Mm!${crypto.randomUUID()}9a`
    const { data: createdModerator, error: moderatorError } = await admin.auth.admin.createUser({
      email: moderatorEmail,
      password: moderatorPassword,
      email_confirm: true,
    })
    if (moderatorError || !createdModerator.user) throw moderatorError || new Error('Test moderator could not be created.')
    moderatorId = createdModerator.user.id
    const { error: addModeratorError } = await admin.from('store_admins').insert({ user_id: moderatorId })
    if (addModeratorError) throw addModeratorError
    moderator = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
    const { error: moderatorLoginError } = await moderator.auth.signInWithPassword({
      email: moderatorEmail,
      password: moderatorPassword,
    })
    if (moderatorLoginError) throw moderatorLoginError
    subdomain = `flow-${crypto.randomUUID().slice(0, 8)}`
  }, 30_000)

  afterAll(async () => {
    if (admin && privatePaths.length) {
      await admin.storage.from('store-private').remove(privatePaths)
    }
    if (admin && moderatorId) await admin.auth.admin.deleteUser(moderatorId)
    if (admin && userId) await admin.auth.admin.deleteUser(userId)
  }, 30_000)

  async function invoke<T>(action: string, extra: Record<string, unknown> = {}) {
    const { data, error } = await owner.functions.invoke<T & { error?: string }>('store-registration', {
      body: { action, ...extra },
    })
    if (error) throw error
    if (data?.error) throw new Error(data.error)
    return data as T
  }

  it('saves each step and submits a pending-review store', async () => {
    const imageBytes = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l5sAAAAASUVORK5CYII='), (char) => char.charCodeAt(0))
    const idImagePath = `${userId}/idImagePath/${crypto.randomUUID()}.png`
    const selfiePath = `${userId}/selfiePath/${crypto.randomUUID()}.png`
    businessDocumentPath = `${userId}/business/document/${crypto.randomUUID()}.png`
    endorsementLetterPath = `${userId}/business/endorsement/${crypto.randomUUID()}.png`
    privatePaths = [idImagePath, selfiePath, businessDocumentPath, endorsementLetterPath]
    const imageBlob = new Blob([imageBytes], { type: 'image/png' })
    const [idUpload, selfieUpload, documentUpload, letterUpload] = await Promise.all([
      owner.storage.from('store-private').upload(idImagePath, imageBlob, { contentType: 'image/png' }),
      owner.storage.from('store-private').upload(selfiePath, imageBlob, { contentType: 'image/png' }),
      owner.storage.from('store-private').upload(businessDocumentPath, imageBlob, { contentType: 'image/png' }),
      owner.storage.from('store-private').upload(endorsementLetterPath, imageBlob, { contentType: 'image/png' }),
    ])
    expect(idUpload.error).toBeNull()
    expect(selfieUpload.error).toBeNull()
    expect(documentUpload.error).toBeNull()
    expect(letterUpload.error).toBeNull()

    const data = {
      identity: {
        legalName: 'MarketSpace Test Owner',
        dateOfBirth: '1990-05-01',
        residentialAddress: '14 Integration Road, Lusaka, Zambia',
        idImagePath,
        selfiePath,
      },
      store: {
        name: 'Integration Test Store',
        subdomain,
        category: 'Retail & Boutique',
        description: 'An integration test store with a complete application.',
        logo: '',
        type: 'physical',
        supportContact: 'store-test@example.test',
        businessRegistrationNumber: '',
      },
      location: {
        marketplaceLocation: 'Iringa Mall',
        streetAddress: 'A12',
        latitude: '',
        longitude: '',
        openingHours: '',
        deliveryAreas: '',
        safeMeetupLocations: '',
        verificationMethod: 'video',
        proofPath: '',
      },
      business: {
        docType: 'lease_or_landlord_letter',
        docNumber: 'LEASE-TEST-1001',
        filePath: businessDocumentPath,
        endorserName: 'Iringa Mall Management',
        endorserRole: 'Property manager',
        endorserPhone: '+260 977 123 456',
        letterPath: endorsementLetterPath,
      },
      policies: {
        termsAccepted: true,
        termsAcceptedVersion: '1',
        prohibitedItemsAccepted: true,
        storePolicies: [{
          id: 'pickup-policy',
          title: 'Pickup arrangements',
          content: 'Contact the store to arrange collection.',
        }],
      },
    }

    await invoke('save_draft', { step: 1, data, captchaToken: 'local-test-token' })
    await invoke('save_draft', { step: 2, data, identityNumber: '123456789' })
    await invoke('save_draft', { step: 3, data })
    await invoke('save_draft', { step: 4, data })
    await invoke('save_draft', { step: 5, data })
    await invoke('save_draft', { step: 6, data })

    const submitted = await invoke<{ status: string }>('submit_application', {
      captchaToken: 'local-test-token',
      termsVersion: 1,
      prohibitedItemsVersion: '2026-10-26',
    })
    expect(submitted.status).toBe('pending_review')
    const { data: store, error: storeError } = await owner
      .from('stores')
      .select('id, status, subdomain, customer_care')
      .eq('user_id', userId)
      .single()
    expect(storeError).toBeNull()
    expect(store?.status).toBe('pending_review')
    expect(store?.subdomain).toBe(subdomain)
    expect(store?.customer_care).toMatchObject({
      policies: [{
        id: 'pickup-policy',
        title: 'Pickup arrangements',
        content: 'Contact the store to arrange collection.',
      }],
    })
    const { data: visibleToPublic, error: publicReadError } = await anonymous.from('stores')
      .select('id')
      .eq('user_id', userId)
    expect(publicReadError).toBeNull()
    expect(visibleToPublic).toEqual([])

    const { data: documents } = await admin.from('store_business_documents')
      .select('status, doc_number')
      .eq('store_id', store?.id)
    const { data: endorsements } = await admin.from('store_endorsements')
      .select('status, endorser_name')
      .eq('store_id', store?.id)
    const { data: videoChecks } = await admin.from('store_video_checks')
      .select('id')
      .eq('store_id', store?.id)
    expect(documents).toMatchObject([{ status: 'pending', doc_number: 'LEASE-TEST-1001' }])
    expect(endorsements).toMatchObject([{ status: 'pending', endorser_name: 'Iringa Mall Management' }])
    expect(videoChecks).toEqual([])
  }, 60_000)

  it('refuses approval until evidence passes, then approves and verifies atomically', async () => {
    const { data: store } = await admin.from('stores').select('id').eq('user_id', userId).single()
    const { error: rejectError } = await moderator.functions.invoke('store-registration', {
      body: {
        action: 'review_application',
        storeId: store.id,
        decision: 'reject',
        reason: 'Please update your business evidence.',
      },
    })
    expect(rejectError).toBeNull()

    const { data: draft } = await admin.from('store_registration_drafts').select('data').eq('user_id', userId).single()
    const savedData = draft.data as Record<string, unknown>
    const previousBusiness = savedData.business as Record<string, unknown>
    const resubmissionData = {
      ...savedData,
      business: {
        ...previousBusiness,
        docNumber: 'LEASE-TEST-1002',
        filePath: businessDocumentPath,
        letterPath: endorsementLetterPath,
      },
    }
    await invoke('save_draft', { step: 5, data: resubmissionData })
    await invoke('save_draft', { step: 6, data: resubmissionData })
    const { error: resubmitError } = await owner.functions.invoke('store-registration', {
      body: {
        action: 'submit_application',
        captchaToken: 'local-test-token',
        termsVersion: 1,
        prohibitedItemsVersion: '2026-10-26',
      },
    })
    expect(resubmitError).toBeNull()

    const { data: resubmittedDocuments } = await admin.from('store_business_documents')
      .select('doc_number, status')
      .eq('store_id', store.id)
    const { data: resubmittedEndorsements } = await admin.from('store_endorsements')
      .select('status')
      .eq('store_id', store.id)
    expect(resubmittedDocuments).toEqual([{ doc_number: 'LEASE-TEST-1002', status: 'pending' }])
    expect(resubmittedEndorsements).toEqual([{ status: 'pending' }])
    expect((await owner.storage.from('store-private').download(businessDocumentPath)).error).toBeNull()
    expect((await owner.storage.from('store-private').download(endorsementLetterPath)).error).toBeNull()

    const { error: missingEvidenceError } = await admin.rpc('business_approve_application', {
      p_store_id: store.id,
      p_reviewer_id: moderatorId,
    })
    expect(missingEvidenceError?.message).toContain('verified business document')

    const { error: documentReviewError } = await admin.from('store_business_documents')
      .update({ status: 'verified', checked_against_source: true }).eq('store_id', store.id)
    expect(documentReviewError).toBeNull()
    const { error: videoInsertError } = await admin.from('store_video_checks').insert({
      store_id: store.id,
      challenge_code: 'MS-1234',
      code_expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      originals_seen: true,
      shop_shown: true,
      code_matched: true,
      status: 'passed',
      created_by: moderatorId,
      reviewed_by: moderatorId,
      reviewed_at: new Date().toISOString(),
    })
    expect(videoInsertError).toBeNull()
    const { error: endorsementReviewError } = await admin.from('store_endorsements')
      .update({ status: 'confirmed', phoned_at: new Date().toISOString() }).eq('store_id', store.id)
    expect(endorsementReviewError).toBeNull()

    const { error: approveError } = await admin.rpc('business_approve_application', {
      p_store_id: store.id,
      p_reviewer_id: moderatorId,
    })
    expect(approveError).toBeNull()
    const { data: approvedStore } = await admin.from('stores')
      .select('status, business_verification_required, business_verified_at')
      .eq('id', store.id)
      .single()
    expect(approvedStore).toMatchObject({ status: 'approved', business_verification_required: true })
    expect(approvedStore?.business_verified_at).toBeTruthy()
    const { data: audit } = await admin.from('business_verification_audit_log')
      .select('action, details')
      .eq('store_id', store.id)
      .eq('action', 'business_verified_granted')
      .single()
    expect(audit).toMatchObject({ action: 'business_verified_granted', details: { granted_with_approval: true } })
    const { data: notification } = await admin.from('notifications')
      .select('title, body')
      .eq('user_id', userId)
      .eq('title', 'Your store is live and Business verified')
      .single()
    expect(notification?.body).toContain('live and Business verified')
  })

  it('keeps legacy applications without evidence on the awaiting-verification path', async () => {
    const { data: store } = await admin.from('stores').select('id').eq('user_id', userId).single()
    await admin.from('stores').update({
      status: 'pending_review',
      business_verification_required: false,
      business_verified_at: null,
    }).eq('id', store.id)
    await Promise.all([
      admin.from('store_business_documents').delete().eq('store_id', store.id),
      admin.from('store_video_checks').delete().eq('store_id', store.id),
      admin.from('store_endorsements').delete().eq('store_id', store.id),
    ])

    const { data, error } = await moderator.functions.invoke<{ status: string }>('store-registration', {
      body: {
        action: 'review_application',
        storeId: store.id,
        decision: 'approve',
        reason: 'Legacy application review approved.',
      },
    })
    if (error) throw error
    expect(data?.status).toBe('awaiting_verification')
    const { data: legacyStore } = await admin.from('stores').select('status, business_verified_at')
      .eq('id', store.id).single()
    expect(legacyStore).toMatchObject({ status: 'awaiting_verification', business_verified_at: null })
  })

  it('refuses direct client writes to protected template fields', async () => {
    const { data, error } = await owner.from('stores')
      .update({
        template_id: 'boutique-grid',
        template_content: { 'boutique-grid': { footerTagline: 'Direct write attempt' } },
      })
      .eq('user_id', userId)
      .select('user_id')

    expect(data).toBeNull()
    expect(error?.message).toContain('template fields can only be changed by trusted services')
    const { error: gateError } = await owner.from('stores')
      .update({
        status: 'pending_review',
        business_verified_at: null,
        business_verification_required: false,
      })
      .eq('user_id', userId)
    expect(gateError?.message).toContain('review, trust, and template fields can only be changed by trusted services')
  })
})
