import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { validatePassword } from '../utils/passwordValidation'

type Phase = 'checking' | 'ready' | 'invalid' | 'done'

const cardStyle = {
  maxWidth: '420px',
  margin: '48px auto',
  padding: '28px 24px',
  borderRadius: '20px',
  border: '1px solid var(--border)',
  background: 'var(--surface)',
  color: 'var(--text)',
} as const

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '10px',
  border: '1px solid var(--border)',
  background: 'var(--surface)',
  color: 'var(--text)',
  fontSize: '0.95rem',
  boxSizing: 'border-box',
} as const

/**
 * Opened from the reset link in the email. Supabase turns the link into a short-lived
 * recovery session; this page lets the person choose a new password for it.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const rules = validatePassword(password)

  useEffect(() => {
    let active = true
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) setPhase(current => (current === 'done' ? current : 'ready'))
    })
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) setPhase(current => (current === 'checking' ? 'ready' : current))
    })
    // If no recovery session appears, the link is missing, expired or already used.
    const timer = window.setTimeout(() => {
      if (active) setPhase(current => (current === 'checking' ? 'invalid' : current))
    }, 4000)
    return () => {
      active = false
      window.clearTimeout(timer)
      listener.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    setError('')
    if (!rules.isValid) {
      setError('Choose a password that satisfies all the rules below.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (updateError) {
      setError(updateError.message || 'Your password could not be changed. Request a new reset link and try again.')
      return
    }
    setPassword('')
    setConfirm('')
    setPhase('done')
  }

  if (phase === 'checking') {
    return <div style={cardStyle}><p style={{ margin: 0 }}>Checking your reset link…</p></div>
  }

  if (phase === 'invalid') {
    return (
      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>This reset link is not valid</h2>
        <p>The link may have expired or already been used. Go back to the sign-in page and choose “Forgot password” to get a new one.</p>
        <Link to="/login">Back to sign in</Link>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>Password changed</h2>
        <p>Your password has been updated and you are signed in.</p>
        <button type="button" className="action-btn" onClick={() => navigate('/profile')}>Continue to my profile</button>
      </div>
    )
  }

  return (
    <form style={cardStyle} onSubmit={handleSubmit} noValidate>
      <h2 style={{ marginTop: 0 }}>Choose a new password</h2>
      <label style={{ display: 'block', marginBottom: '12px' }}>
        New password
        <input
          type={show ? 'text' : 'password'}
          value={password}
          onChange={event => setPassword(event.target.value)}
          autoComplete="new-password"
          maxLength={72}
          required
          style={inputStyle}
        />
      </label>
      <label style={{ display: 'block', marginBottom: '12px' }}>
        Confirm new password
        <input
          type={show ? 'text' : 'password'}
          value={confirm}
          onChange={event => setConfirm(event.target.value)}
          autoComplete="new-password"
          maxLength={72}
          required
          style={inputStyle}
        />
      </label>
      <label style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px', fontSize: '0.9rem' }}>
        <input type="checkbox" checked={show} onChange={event => setShow(event.target.checked)} /> Show passwords
      </label>
      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 14px', fontSize: '0.85rem', display: 'grid', gap: '4px' }}>
        <li>{rules.hasMinLength ? '✓' : '✗'} 8 or more characters</li>
        <li>{rules.hasUpper ? '✓' : '✗'} An uppercase letter (A-Z)</li>
        <li>{rules.hasLower ? '✓' : '✗'} A lowercase letter (a-z)</li>
        <li>{rules.hasDigit ? '✓' : '✗'} A digit (0-9)</li>
        <li>{rules.hasSymbol ? '✓' : '✗'} A special character (!@#$)</li>
      </ul>
      {error && <p role="alert" style={{ color: '#dc2626', fontSize: '0.88rem', margin: '0 0 12px' }}>{error}</p>}
      <button type="submit" className="action-btn" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
    </form>
  )
}
