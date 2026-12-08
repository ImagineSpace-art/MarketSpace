import { useState } from 'react'
import type { ChangeEvent, MouseEvent } from 'react'

type DestructiveActionDialogProps = {
  title: string
  description: string
  confirmLabel: string
  confirmationText?: string
  onCancel: () => void
  onConfirm: () => Promise<void>
}

export function DestructiveActionDialog({
  title,
  description,
  confirmLabel,
  confirmationText,
  onCancel,
  onConfirm,
}: DestructiveActionDialogProps) {
  const [typedConfirmation, setTypedConfirmation] = useState('')
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState('')

  let isConfirmationValid = true

  if (confirmationText) {
    const expectedText = confirmationText.trim().toLowerCase()
    const enteredText = typedConfirmation.trim().toLowerCase()

    isConfirmationValid = enteredText === expectedText
  }

  async function handleConfirm() {
    if (!isConfirmationValid) {
      return
    }

    if (isWorking) {
      return
    }

    setIsWorking(true)
    setError('')

    try {
      await onConfirm()
    } catch (actionError) {
      if (actionError instanceof Error) {
        setError(actionError.message)
      } else {
        setError('The action could not be completed.')
      }
    } finally {
      setIsWorking(false)
    }
  }

  function handleBackdropMouseDown() {
    if (isWorking) {
      return
    }

    onCancel()
  }

  function handleDialogMouseDown(event: MouseEvent<HTMLElement>) {
    event.stopPropagation()
  }

  function handleConfirmationChange(event: ChangeEvent<HTMLInputElement>) {
    setTypedConfirmation(event.target.value)
  }

  return (
    <div
      className="store-lifecycle-backdrop"
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        className="store-lifecycle-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="destructive-action-title"
        aria-describedby="destructive-action-description"
        onMouseDown={handleDialogMouseDown}
      >
        <span
          className="material-icons store-lifecycle-dialog-icon"
          aria-hidden="true"
        >
          warning
        </span>

        <h2 id="destructive-action-title">{title}</h2>
        <p id="destructive-action-description">{description}</p>

        {confirmationText && (
          <label
            className="store-lifecycle-delete-confirm"
            htmlFor="destructive-action-confirmation"
          >
            Type <strong>{confirmationText}</strong> to confirm
            <input
              id="destructive-action-confirmation"
              value={typedConfirmation}
              onChange={handleConfirmationChange}
              autoComplete="off"
              autoFocus
            />
          </label>
        )}

        {error && (
          <p className="destructive-action-error" role="alert">
            {error}
          </p>
        )}

        <div className="store-lifecycle-dialog-actions">
          <button
            type="button"
            className="secondary-btn"
            disabled={isWorking}
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            type="button"
            className="danger-btn"
            disabled={isWorking || !isConfirmationValid}
            onClick={() => void handleConfirm()}
            autoFocus={!confirmationText}
          >
            {isWorking ? 'Working…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
