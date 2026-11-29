import { useCallback, useEffect, useState } from 'react'
import { adminSupabase } from '../lib/adminSupabaseClient'
import { getFunctionErrorMessage } from '../utils/functionError'
import {
  BUSINESS_DOCUMENT_LABELS,
  canGrantBusinessVerification,
  isChallengeCodeLive,
  type BusinessDocumentType,
} from '../../supabase/functions/_shared/businessVerificationValidation'

type DocumentRow = {
  id: string
  doc_type: BusinessDocumentType
  doc_number: string
  status: 'pending' | 'verified' | 'rejected'
  reason: string | null
  file_url: string | null
}

type VideoCheckRow = {
  id: string
  status: 'pending' | 'passed' | 'failed'
  challenge_code: string
  code_expires_at: string
  notes: string | null
}

type EndorsementRow = {
  id: string
  endorser_name: string
  endorser_role: string
  endorser_phone: string
  status: 'pending' | 'confirmed' | 'not_confirmed'
  notes: string | null
  letter_url: string | null
}

type EvidenceResponse = {
  store: { store_status: string; business_verified_at: string | null; is_own_store: boolean }
  documents: DocumentRow[]
  video_checks: VideoCheckRow[]
  endorsements: EndorsementRow[]
}

export type BusinessEvidenceReadiness = {
  loaded: boolean
  hasEvidence: boolean
  ready: boolean
  missing: string[]
}

type Props = {
  storeId: string
  onReadinessChange?: (storeId: string, readiness: BusinessEvidenceReadiness) => void
  onChanged?: () => void
}

const fieldStyle = {
  width: '100%',
  boxSizing: 'border-box' as const,
  padding: '8px 10px',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  background: 'var(--surface)',
  color: 'var(--text)',
}

const blockStyle = {
  padding: '14px',
  border: '1px solid var(--border)',
  borderRadius: '10px',
  display: 'grid',
  gap: '10px',
}

function statusText(status: string) {
  return status.replaceAll('_', ' ')
}

export function BusinessEvidenceReview({ storeId, onReadinessChange, onChanged }: Props) {
  const [evidence, setEvidence] = useState<EvidenceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [checkedSource, setCheckedSource] = useState(false)
  const [documentReason, setDocumentReason] = useState('')
  const [originalsSeen, setOriginalsSeen] = useState(false)
  const [shopShown, setShopShown] = useState(false)
  const [codeMatched, setCodeMatched] = useState(false)
  const [videoNotes, setVideoNotes] = useState('')
  const [phoned, setPhoned] = useState(false)
  const [endorsementNotes, setEndorsementNotes] = useState('')

  const load = useCallback(async () => {
    setError('')
    onReadinessChange?.(storeId, { loaded: false, hasEvidence: false, ready: false, missing: [] })
    try {
      const { data, error: invokeError } = await adminSupabase.functions.invoke<EvidenceResponse>('business-verification', {
        body: { action: 'store_evidence', storeId },
      })
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError))
      if (!data) throw new Error('Business verification evidence could not be loaded.')

      const ready = canGrantBusinessVerification({
        documents: data.documents,
        videoChecks: data.video_checks,
        endorsements: data.endorsements,
      })
      const hasEvidence = Boolean(data.documents.length || data.video_checks.length || data.endorsements.length)
      const missing = [
        !data.documents.some(row => row.status === 'verified') ? 'verified document' : '',
        !data.video_checks.some(row => row.status === 'passed') ? 'passed video check' : '',
        !data.endorsements.some(row => row.status === 'confirmed') ? 'confirmed endorsement' : '',
      ].filter(Boolean)

      setEvidence(data)
      onReadinessChange?.(storeId, { loaded: true, hasEvidence, ready, missing })
      setError('')
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Business verification evidence could not be loaded.'
      setError(message)
      onReadinessChange?.(storeId, { loaded: false, hasEvidence: false, ready: false, missing: [] })
    } finally {
      setLoading(false)
    }
  }, [onReadinessChange, storeId])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const act = async (body: Record<string, unknown>) => {
    setBusy(true)
    setError('')
    try {
      const { error: invokeError } = await adminSupabase.functions.invoke('business-verification', { body })
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError))
      setCheckedSource(false)
      setDocumentReason('')
      setOriginalsSeen(false)
      setShopShown(false)
      setCodeMatched(false)
      setVideoNotes('')
      setPhoned(false)
      setEndorsementNotes('')
      await load()
      onChanged?.()
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'The evidence review action could not be completed.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p role="status">Loading business evidence…</p>
  if (!evidence) return <p role="alert">{error || 'Business evidence could not be loaded.'}</p>

  const pendingDocument = evidence.documents.find(row => row.status === 'pending')
  const verifiedDocument = evidence.documents.find(row => row.status === 'verified')
  const latestVideo = evidence.video_checks[0]
  const pendingVideo = latestVideo?.status === 'pending' ? latestVideo : undefined
  const passedVideo = evidence.video_checks.find(row => row.status === 'passed')
  const pendingEndorsement = evidence.endorsements.find(row => row.status === 'pending')
  const confirmedEndorsement = evidence.endorsements.find(row => row.status === 'confirmed')
  const locked = busy || evidence.store.is_own_store
  const isVerified = Boolean(evidence.store.business_verified_at)

  return (
    <section className="admin-business-evidence" aria-label="Business evidence review" style={{ display: 'grid', gap: '12px' }}>
      {evidence.store.is_own_store && <p role="note">Another moderator must review your own store.</p>}
      {error && <p role="alert" className="store-wizard-alert error">{error}</p>}

      <div className="admin-business-evidence-block" style={blockStyle}>
        <strong>1. Business document — {verifiedDocument ? 'verified' : pendingDocument ? 'pending review' : evidence.documents[0] ? statusText(evidence.documents[0].status) : 'none submitted'}</strong>
        {evidence.documents.slice(0, 3).map(row => (
          <div key={row.id} style={{ display: 'grid', gap: '4px' }}>
            <span>{BUSINESS_DOCUMENT_LABELS[row.doc_type] || row.doc_type} · <strong>{row.doc_number}</strong> · {statusText(row.status)}</span>
            {row.reason && <small>Reason: {row.reason}</small>}
            {row.file_url && <a href={row.file_url} target="_blank" rel="noreferrer">Open document photo (link expires in 10 minutes)</a>}
          </div>
        ))}
        {pendingDocument && !isVerified && (
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <input type="checkbox" checked={checkedSource} onChange={event => setCheckedSource(event.target.checked)} />
              <span>I checked this number against the official source or the issuing office.</span>
            </label>
            <input type="text" placeholder="Reason (required to reject)" value={documentReason} maxLength={500} onChange={event => setDocumentReason(event.target.value)} style={fieldStyle} />
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="primary-btn compact-btn" disabled={locked || !checkedSource} onClick={() => void act({ action: 'review_document', documentId: pendingDocument.id, decision: 'verified', checkedAgainstSource: checkedSource })}>Verify document</button>
              <button type="button" className="secondary-btn compact-btn" disabled={locked || !documentReason.trim()} onClick={() => void act({ action: 'review_document', documentId: pendingDocument.id, decision: 'rejected', reason: documentReason })}>Reject</button>
            </div>
          </div>
        )}
      </div>

      <div className="admin-business-evidence-block" style={blockStyle}>
        <strong>2. Video call — {passedVideo ? 'passed' : pendingVideo ? 'in progress' : latestVideo ? statusText(latestVideo.status) : 'not started'}</strong>
        {!pendingVideo && !isVerified && (
          <div style={{ display: 'grid', gap: '6px' }}>
            {latestVideo?.status === 'failed' && latestVideo.notes && <small>Last check failed: {latestVideo.notes}</small>}
            <button type="button" className="secondary-btn compact-btn" disabled={locked} onClick={() => void act({ action: 'start_video_check', storeId })}>Start video check (generates a live code)</button>
            {!verifiedDocument && <small>Tip: verify the document first so you can compare it with the originals on the call.</small>}
          </div>
        )}
        {pendingVideo && (
          <div style={{ display: 'grid', gap: '8px' }}>
            <p>
              Ask the seller to write this code on paper and hold it in front of the shop:{' '}
              <strong style={{ fontSize: '1.4rem', letterSpacing: '0.08em' }}>{pendingVideo.challenge_code}</strong>
              {' '}({isChallengeCodeLive(pendingVideo.code_expires_at)
                ? `valid until ${new Date(pendingVideo.code_expires_at).toLocaleTimeString()}`
                : 'expired — start a new check'})
            </p>
            <label style={{ display: 'flex', gap: '8px' }}><input type="checkbox" checked={originalsSeen} onChange={event => setOriginalsSeen(event.target.checked)} /><span>I saw the original documents and they match the uploaded photos.</span></label>
            <label style={{ display: 'flex', gap: '8px' }}><input type="checkbox" checked={shopShown} onChange={event => setShopShown(event.target.checked)} /><span>The seller showed the shop sign, goods and location on camera.</span></label>
            <label style={{ display: 'flex', gap: '8px' }}><input type="checkbox" checked={codeMatched} onChange={event => setCodeMatched(event.target.checked)} /><span>The code shown matches the code above.</span></label>
            <input type="text" placeholder="Notes (required if the check fails)" value={videoNotes} maxLength={500} onChange={event => setVideoNotes(event.target.value)} style={fieldStyle} />
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="primary-btn compact-btn" disabled={locked || !originalsSeen || !shopShown || !codeMatched || !isChallengeCodeLive(pendingVideo.code_expires_at)} onClick={() => void act({ action: 'record_video_check', checkId: pendingVideo.id, decision: 'passed', originalsSeen, shopShown, codeMatched, notes: videoNotes })}>Pass video check</button>
              <button type="button" className="secondary-btn compact-btn" disabled={locked || !videoNotes.trim()} onClick={() => void act({ action: 'record_video_check', checkId: pendingVideo.id, decision: 'failed', originalsSeen, shopShown, codeMatched, notes: videoNotes })}>Fail video check</button>
            </div>
          </div>
        )}
      </div>

      <div className="admin-business-evidence-block" style={blockStyle}>
        <strong>3. Endorsement — {confirmedEndorsement ? 'confirmed' : pendingEndorsement ? 'pending review' : evidence.endorsements[0] ? statusText(evidence.endorsements[0].status) : 'none submitted'}</strong>
        {evidence.endorsements.slice(0, 3).map(row => (
          <div key={row.id} style={{ display: 'grid', gap: '4px' }}>
            <span>{row.endorser_name}, {row.endorser_role} · <a href={`tel:${row.endorser_phone.replace(/\s/g, '')}`}>{row.endorser_phone}</a> · {statusText(row.status)}</span>
            {row.notes && <small>Notes: {row.notes}</small>}
            {row.letter_url && <a href={row.letter_url} target="_blank" rel="noreferrer">Open endorsement letter (link expires in 10 minutes)</a>}
          </div>
        ))}
        {pendingEndorsement && !isVerified && (
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}><input type="checkbox" checked={phoned} onChange={event => setPhoned(event.target.checked)} /><span>I phoned the endorser and they confirmed they know this shop and wrote the letter.</span></label>
            <input type="text" placeholder="Notes (required if not confirmed)" value={endorsementNotes} maxLength={500} onChange={event => setEndorsementNotes(event.target.value)} style={fieldStyle} />
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="primary-btn compact-btn" disabled={locked || !phoned} onClick={() => void act({ action: 'review_endorsement', endorsementId: pendingEndorsement.id, decision: 'confirmed', phoned, notes: endorsementNotes })}>Confirm endorsement</button>
              <button type="button" className="secondary-btn compact-btn" disabled={locked || !endorsementNotes.trim()} onClick={() => void act({ action: 'review_endorsement', endorsementId: pendingEndorsement.id, decision: 'not_confirmed', phoned, notes: endorsementNotes })}>Not confirmed</button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
