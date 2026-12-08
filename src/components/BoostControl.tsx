import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, MouseEvent } from 'react'
import { MARKETPLACE_LOCATIONS } from '../features/marketplace/storeLocations'
import { supabase } from '../lib/supabaseClient'
import type { VisibilityBoost } from '../types'

type BoostControlProps = {
  targetType: VisibilityBoost['target_type']
  targetId: string
  targetTitle: string
  eligible: boolean
}

const DURATION_OPTIONS = [
  { hours: 24, label: '1 day' },
  { hours: 72, label: '3 days' },
  { hours: 168, label: '7 days' },
  { hours: 720, label: '30 days' },
]

export function BoostControl({
  targetType,
  targetId,
  targetTitle,
  eligible,
}: BoostControlProps) {
  const [expanded, setExpanded] = useState(false)
  const [reach, setReach] = useState(50)
  const [durationHours, setDurationHours] = useState(72)
  const [locationId, setLocationId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const triggerRef = useRef<HTMLButtonElement>(null)
  const busyRef = useRef(false)

  useEffect(() => {
    if (!expanded) {
      return
    }

    const previousOverflow = document.body.style.overflow
    const triggerButton = triggerRef.current

    function closeDialogWhenEscapeIsPressed(event: KeyboardEvent) {
      if (event.key !== 'Escape') {
        return
      }

      if (busyRef.current) {
        return
      }

      setExpanded(false)
    }

    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeDialogWhenEscapeIsPressed)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeDialogWhenEscapeIsPressed)

      if (triggerButton) {
        triggerButton.focus()
      }
    }
  }, [expanded])

  async function submitBoost() {
    busyRef.current = true
    setBusy(true)
    setError('')
    setNotice('')

    try {
      const { error: boostError } = await supabase.rpc('create_visibility_boost', {
        p_target_type: targetType,
        p_target_id: targetId,
        p_reach_percent: reach,
        p_duration_hours: durationHours,
        p_location_id: locationId || null,
      })

      if (boostError) {
        throw new Error(boostError.message)
      }

      setNotice('Boost started. Payment is simulated for this project.')
      setExpanded(false)

      const boostCreatedEvent = new Event('marketspace:boost-created')
      window.dispatchEvent(boostCreatedEvent)
    } catch (boostError) {
      if (boostError instanceof Error) {
        setError(boostError.message)
      } else {
        setError('The boost could not be started.')
      }
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  function handleOpenDialog() {
    setExpanded(true)
  }

  function handleCloseDialog() {
    if (busyRef.current) {
      return
    }

    setExpanded(false)
  }

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) {
      return
    }

    handleCloseDialog()
  }

  function handleDialogMouseDown(event: MouseEvent<HTMLElement>) {
    event.stopPropagation()
  }

  function handleReachChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedReach = Number(event.target.value)
    setReach(selectedReach)
  }

  function handleDurationChange(event: ChangeEvent<HTMLSelectElement>) {
    const selectedDuration = Number(event.target.value)
    setDurationHours(selectedDuration)
  }

  function handleLocationChange(event: ChangeEvent<HTMLSelectElement>) {
    const selectedLocationId = event.target.value
    setLocationId(selectedLocationId)
  }

  if (!eligible) {
    return null
  }

  return (
    <div className="visibility-boost-control">
      {!expanded ? (
        <button
          ref={triggerRef}
          type="button"
          className="secondary-btn compact-btn"
          onClick={handleOpenDialog}
        >
          Boost visibility
        </button>
      ) : (
        <div
          className="visibility-boost-backdrop"
          onMouseDown={handleBackdropMouseDown}
        >
          <section
            className="visibility-boost-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="visibility-boost-title"
            onMouseDown={handleDialogMouseDown}
          >
            <h2 id="visibility-boost-title">Boost {targetTitle}</h2>
            <p>
              Simulated payment: this boost starts immediately and ends after
              the selected duration.
            </p>

            <label>
              Reach: {reach}%
              <input
                autoFocus
                type="range"
                min="10"
                max="100"
                step="10"
                value={reach}
                onChange={handleReachChange}
              />
            </label>

            <label>
              Duration
              <select value={durationHours} onChange={handleDurationChange}>
                {DURATION_OPTIONS.map((option) => (
                  <option key={option.hours} value={option.hours}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Audience location (optional)
              <select value={locationId} onChange={handleLocationChange}>
                <option value="">All locations</option>
                {MARKETPLACE_LOCATIONS.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </label>

            {error && (
              <p role="alert" className="visibility-boost-error">
                {error}
              </p>
            )}

            <div className="visibility-boost-actions">
              <button
                type="button"
                className="primary-btn"
                disabled={busy}
                onClick={() => void submitBoost()}
              >
                {busy ? 'Starting…' : 'Confirm simulated boost'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                disabled={busy}
                onClick={handleCloseDialog}
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}

      {notice && !expanded && <span role="status">{notice}</span>}
    </div>
  )
}
