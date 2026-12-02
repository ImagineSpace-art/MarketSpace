import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { pickVisibleTarget, type TourStep } from './tourSteps'

type GuidedTourProps = {
    steps: TourStep[]
    onClose: () => void
}

type Box = { top: number; left: number; width: number; height: number }

const PAD = 6
const CARD_WIDTH = 320

export function GuidedTour({ steps, onClose }: GuidedTourProps) {
    // Skip steps whose element is not on screen (for example links hidden on phones).
    const available = useMemo(() => steps.filter(step => pickVisibleTarget(step.target)), [steps])
    const [index, setIndex] = useState(0)
    const [box, setBox] = useState<Box | null>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const step = available[index]

    const measure = useCallback(() => {
        const el = step ? pickVisibleTarget(step.target) : null
        if (!el) { setBox(null); return }
        const r = el.getBoundingClientRect()
        setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 })
    }, [step])

    useLayoutEffect(() => {
        const el = step ? pickVisibleTarget(step.target) : null
        el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        measure()
    }, [step, measure])

    useEffect(() => {
        window.addEventListener('resize', measure)
        window.addEventListener('scroll', measure, true)
        return () => {
            window.removeEventListener('resize', measure)
            window.removeEventListener('scroll', measure, true)
        }
    }, [measure])

    const isLast = index >= available.length - 1
    const next = useCallback(() => { if (isLast) onClose(); else setIndex(i => i + 1) }, [isLast, onClose])
    const back = useCallback(() => setIndex(i => Math.max(0, i - 1)), [])

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose()
            else if (event.key === 'ArrowRight' || event.key === 'Enter') { event.preventDefault(); next() }
            else if (event.key === 'ArrowLeft') back()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [next, back, onClose])

    useEffect(() => { cardRef.current?.focus() }, [index])

    useEffect(() => { if (!available.length) onClose() }, [available.length, onClose])
    if (!step) return null

    const vw = window.innerWidth
    const vh = window.innerHeight
    const cardWidth = Math.min(CARD_WIDTH, vw - 24)
    let cardTop = 80
    let cardLeft = Math.max(12, (vw - cardWidth) / 2)
    if (box) {
        const below = box.top + box.height + 12
        cardTop = below + 190 < vh ? below : Math.max(12, box.top - 190 - 12)
        cardLeft = Math.min(Math.max(12, box.left + box.width / 2 - cardWidth / 2), vw - cardWidth - 12)
    }

    return (
        <div className="guided-tour" role="dialog" aria-modal="true" aria-label="MarketSpace tour">
            <div className="guided-tour-blocker" onClick={onClose} />
            {box && <div className="guided-tour-spotlight" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} />}
            <div ref={cardRef} tabIndex={-1} className="guided-tour-card" style={{ top: cardTop, left: cardLeft, width: cardWidth }}>
                <div className="guided-tour-count">Step {index + 1} of {available.length}</div>
                <h3 className="guided-tour-title">{step.title}</h3>
                <p className="guided-tour-body">{step.body}</p>
                <div className="guided-tour-actions">
                    <button type="button" className="guided-tour-skip" onClick={onClose}>Skip tour</button>
                    <span style={{ flex: 1 }} />
                    {index > 0 && <button type="button" className="guided-tour-btn" onClick={back}>Back</button>}
                    <button type="button" className="guided-tour-btn primary" onClick={next}>{isLast ? 'Done' : 'Next'}</button>
                </div>
            </div>
        </div>
    )
}
