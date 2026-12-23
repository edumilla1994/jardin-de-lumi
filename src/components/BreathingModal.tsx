import { useEffect, useState } from 'react'
import type { AppSettings } from '../types'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from './Lumi'

interface BreathingModalProps {
  open: boolean
  settings: AppSettings
  onClose: () => void
  /** Texto opcional para el título, p. ej. cuando se abre desde un juego. */
  context?: string
}

const INHALE_MS = 3800
const EXHALE_MS = 4800
const CYCLES = 3

/** Rincón de calma: tres respiraciones guiadas con un círculo que crece y se encoge. */
export function BreathingModal({ open, settings, onClose, context }: BreathingModalProps) {
  const [cycle, setCycle] = useState(1)
  const [phase, setPhase] = useState<'in' | 'out'>('in')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!open) return
    setCycle(1)
    setPhase('in')
    setDone(false)
    playVoice('calma_inicio', settings.voice)
    return () => stopVoice()
  }, [open, settings.voice])

  useEffect(() => {
    if (!open || done) return
    const timer = window.setTimeout(() => {
      if (phase === 'in') {
        setPhase('out')
        playVoice('calma_exhala', settings.voice)
      } else if (cycle >= CYCLES) {
        setDone(true)
        playVoice('calma_logro', settings.voice)
      } else {
        setCycle((c) => c + 1)
        setPhase('in')
        playVoice('calma_inhala', settings.voice)
      }
    }, phase === 'in' ? INHALE_MS : EXHALE_MS)
    return () => window.clearTimeout(timer)
  }, [open, phase, cycle, done, settings.voice])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="calm-title">
      <div className="modal__backdrop" onClick={onClose} />
      <div className="calm-card">
        <div className="calm-card__head">
          <Lumi size={92} mood="calm" title="Lumi respira contigo" />
          <div>
            <p className="calm-card__kicker">{context ?? 'Un momento de calma'}</p>
            <h2 id="calm-title">Rincón de calma</h2>
          </div>
        </div>

        <div className="calm-card__stage">
          <div
            key={`${cycle}-${phase}`}
            className={`breath-orb ${phase === 'in' ? 'breath-orb--in' : 'breath-orb--out'}`}
            aria-hidden="true"
          >
            <span className="breath-orb__spark breath-orb__spark--one" />
            <span className="breath-orb__spark breath-orb__spark--two" />
            <span className="breath-orb__spark breath-orb__spark--three" />
          </div>
          <p className="calm-card__phase" aria-live="polite">
            {done ? 'Muy bien' : phase === 'in' ? 'Inhala por la nariz…' : 'Exhala despacio…'}
          </p>
          <p className="calm-card__count">
            {done ? 'Tres respiraciones completas' : `Respiración ${cycle} de ${CYCLES}`}
          </p>
        </div>

        <p className="calm-card__hint">
          {done
            ? 'Respirar despacio ayuda a que el cuerpo se sienta más tranquilo. Puedes volver cuando quieras.'
            : 'Sigue el círculo: cuando crece, inhalas; cuando se encoge, exhalas.'}
        </p>

        <div className="calm-card__actions">
          {done ? (
            <button type="button" className="btn btn--primary" onClick={onClose} data-testid="breath-close">
              Listo
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setCycle(1)
                  setPhase('in')
                  setDone(false)
                }}
              >
                Volver a empezar
              </button>
              <button type="button" className="btn btn--quiet" onClick={onClose} data-testid="breath-close">
                Terminar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
