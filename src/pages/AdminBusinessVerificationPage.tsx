import { useCallback, useEffect, useState } from 'react'
import { adminSupabase } from '../lib/adminSupabaseClient'
import { BusinessEvidenceReview } from '../components/BusinessEvidenceReview'
import { getFunctionErrorMessage } from '../utils/functionError'
import { DestructiveActionDialog } from '../components/DestructiveActionDialog'

type StoreItem = {
  store_id: string
  shop_name: string
  subdomain: string | null
  store_status: string
  is_own_store: boolean
  business_verified_at: string | null
  can_grant: boolean
}

type Scope = 'pending' | 'verified'

function StoreVerificationCard({ item, onChanged }: { item: StoreItem; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [revokeReason, setRevokeReason] = useState('')
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const isVerified = Boolean(item.business_verified_at)

  const act = async (body: Record<string, unknown>) => {
    setBusy(true)
    setError('')
    try {
      const { error: invokeError } = await adminSupabase.functions.invoke('business-verification', { body })
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError))
      setRevokeReason('')
      onChanged()
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'The action could not be completed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="section-card admin-verification-card">
      <header className="admin-verification-card-heading">
        <div>
          <h3 style={{ margin: 0 }}>{item.shop_name}</h3>
          {item.subdomain && <small>{item.subdomain}</small>}
        </div>
        {isVerified
          ? <strong style={{ color: '#059669' }}>Business verified{item.store_status === 'approved' ? ' · live' : ''}</strong>
          : item.store_status === 'awaiting_verification'
            ? <strong style={{ color: '#b45309' }}>Offline until verified</strong>
            : <strong>Live (approved before verification was required)</strong>}
      </header>
      {item.is_own_store && <p role="note">This is your own store. Another moderator must review it.</p>}
      {error && <p role="alert" className="store-wizard-alert error">{error}</p>}

      <BusinessEvidenceReview storeId={item.store_id} onChanged={onChanged} />

      {isVerified ? (
        <div className="admin-verification-controls">
          <input
            type="text"
            placeholder="Reason for removing the badge (required)"
            value={revokeReason}
            maxLength={500}
            onChange={event => setRevokeReason(event.target.value)}
          />
          <button
            type="button"
            className="secondary-btn compact-btn"
            disabled={busy || item.is_own_store || !revokeReason.trim()}
            onClick={() => setConfirmRevoke(true)}
          >
            Remove Business verified badge
          </button>
          {confirmRevoke && (
            <DestructiveActionDialog
              title="Remove the Business verified badge?"
              description="The store loses its badge and its verification must be done again. The reason you entered is saved in the audit history."
              confirmLabel="Remove badge"
              onCancel={() => setConfirmRevoke(false)}
              onConfirm={async () => { await act({ action: 'revoke', storeId: item.store_id, reason: revokeReason }); setConfirmRevoke(false) }}
            />
          )}
        </div>
      ) : (
        <div className="admin-verification-controls">
          <button
            type="button"
            className="primary-btn"
            disabled={busy || item.is_own_store || !item.can_grant}
            onClick={() => void act({ action: 'grant', storeId: item.store_id })}
          >
            {item.store_status === 'awaiting_verification' ? 'Grant Business verified and take store live' : 'Grant Business verified'}
          </button>
          {!item.can_grant && <small style={{ marginLeft: '10px' }}>Available when the document, video check and endorsement have all passed.</small>}
        </div>
      )}
    </article>
  )
}

export function AdminBusinessVerificationPage() {
  const [scope, setScope] = useState<Scope>('pending')
  const [stores, setStores] = useState<StoreItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (nextScope: Scope) => {
    setError('')
    try {
      const { data, error: invokeError } = await adminSupabase.functions.invoke<{ stores: StoreItem[] }>('business-verification', {
        body: { action: 'queue', scope: nextScope },
      })
      if (invokeError) throw new Error(await getFunctionErrorMessage(invokeError))
      setStores(data?.stores || [])
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'The business verification queue could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(scope) }, 0)
    return () => window.clearTimeout(timer)
  }, [load, scope])

  return (
    <section className="admin-queue-page">
      <header className="admin-queue-heading">
        <div>
          <p className="admin-eyebrow">MARKETSPACE MODERATION</p>
          <h2>Business verification</h2>
          <p>A store earns the Business verified badge only when its document, video call and endorsement have all passed.</p>
        </div>
        <button type="button" className="secondary-btn" onClick={() => { setLoading(true); void load(scope) }}>
          Refresh
        </button>
      </header>

      <div className="admin-verification-tabs" role="group" aria-label="Business verification status">
        {(['pending', 'verified'] as const).map(value => (
          <button
            key={value}
            type="button"
            aria-pressed={scope === value}
            className={scope === value ? 'active' : ''}
            onClick={() => { setLoading(true); setScope(value) }}
          >
            {value === 'pending' ? 'In progress' : 'Verified'}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="store-wizard-alert error">{error}</p>}
      {loading ? (
        <section className="section-card"><p>Loading business verification…</p></section>
      ) : stores.length === 0 ? (
        <section className="section-card">
          <p>{scope === 'pending' ? 'No stores are waiting for business verification.' : 'No stores are business verified yet.'}</p>
        </section>
      ) : (
        <div className="admin-verification-list">
          {stores.map(item => (
            <StoreVerificationCard key={item.store_id} item={item} onChanged={() => void load(scope)} />
          ))}
        </div>
      )}
    </section>
  )
}
