import { useEffect, type CSSProperties } from 'react'
import { ZAMBIA_DIAL_CODE, localPhoneDigits, toFullPhone } from '../utils/inputValidation'

type PhoneInputProps = {
  /** Full number such as +260971234567, or an empty string. */
  value: string
  /** Called with the full number, or an empty string when nothing is typed. */
  onChange: (fullNumber: string) => void
  required?: boolean
  placeholder?: string
  ariaLabel?: string
  className?: string
  /** Style for the digit box, so each form keeps its own look. */
  style?: CSSProperties
}

/**
 * Phone number field with +260 already filled in. The person types only the
 * nine digits that follow, and a leading 0 is not accepted.
 */
export default function PhoneInput({ value, onChange, required, placeholder = '971234567', ariaLabel = 'Phone number, nine digits after +260', className, style }: PhoneInputProps) {
  // A number saved earlier in another format (0971234567, +260 97 1234567) is rewritten once.
  useEffect(() => {
    const canonical = toFullPhone(value)
    if (value && value !== canonical) onChange(canonical)
  }, [value, onChange])

  return (
    <div style={{ display: 'flex', alignItems: 'stretch', gap: '6px', width: '100%' }}>
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex', alignItems: 'center', padding: '0 12px', borderRadius: '8px',
          border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)',
          fontWeight: 700, fontSize: '0.92rem', whiteSpace: 'nowrap',
        }}
      >
        {ZAMBIA_DIAL_CODE}
      </span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={localPhoneDigits(value)}
        onChange={event => onChange(toFullPhone(event.target.value))}
        maxLength={14}
        pattern="[1-9][0-9]{8}"
        title="Enter the nine digits after +260. The number cannot start with 0."
        placeholder={placeholder}
        aria-label={ariaLabel}
        required={required}
        className={className}
        style={{ ...style, flex: 1, minWidth: 0, width: 'auto' }}
      />
    </div>
  )
}
