import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { playSfx } from '../../lib/audio'
import type { MiniGameComponentProps } from './types'

const FLIES = [
  { name: 'coral', color: '#ff8370', glow: 'rgba(255, 131, 112, 0.7)' },
  { name: 'amarilla', color: '#ffc857', glow: 'rgba(255, 200, 87, 0.7)' },
  { name: 'verde', color: '#8fe3c0', glow: 'rgba(143, 227, 192, 0.7)' },
  { name: 'lila', color: '#c7b6ff', glow: 'rgba(199, 182, 255, 0.7)' },
]

function makeSequence(): number[] {
  const seq: number[] = []
  let previous = -1
  for (let i = 0; i < 3; i++) {
    let next = Math.floor(Math.random() * FLIES.length)
    if (next === previous) next = (next + 1) % FLIES.length
    seq.push(next)
    previous = next
  }
  return seq
}

/** Simón de luciérnagas: mira tres luces y repítelas en el mismo orden. */
export function SimonFireflies({ sound, reducedMotion, onDone }: MiniGameComponentProps) {
  const [sequence] = useState<number[]>(() => makeSequence())
  const [phase, setPhase] = useState<'showing' | 'input' | 'done'>('showing')
  const [lit, setLit] = useState<number | null>(null)
  const [step, setStep] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [round, setRound] = useState(0)
  const finishTimer = useRef<number | null>(null)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    const pending: number[] = []
    setPhase('showing')
    setLit(null)
    setStep(0)
    const onMs = reducedMotion ? 380 : 620
    const offMs = reducedMotion ? 150 : 260
    let delay = reducedMotion ? 180 : 520
    sequence.forEach((color) => {
      pending.push(window.setTimeout(() => setLit(color), delay))
      delay += onMs
      pending.push(
        window.setTimeout(() => {
          setLit(null)
        }, delay),
      )
      delay += offMs
    })
    pending.push(
      window.setTimeout(() => {
        setPhase('input')
      }, delay + 80),
    )
    return () => {
      pending.forEach((id) => window.clearTimeout(id))
    }
  }, [round, sequence, reducedMotion])

  useEffect(() => {
    return () => {
      if (finishTimer.current !== null) window.clearTimeout(finishTimer.current)
    }
  }, [])

  const tap = (color: number) => {
    if (phase !== 'input') return
    if (color === sequence[step]) {
      const next = step + 1
      setStep(next)
      playSfx('tap', sound)
      if (next >= sequence.length) {
        setPhase('done')
        playSfx('success', sound)
        const note =
          attempts === 0
            ? `Siguió la secuencia de ${sequence.length} luciérnagas`
            : `Siguió la secuencia de ${sequence.length} luciérnagas tras ${attempts} ${attempts === 1 ? 'intento extra' : 'intentos extra'}`
        finishTimer.current = window.setTimeout(() => onDoneRef.current(note), reducedMotion ? 380 : 680)
      }
    } else {
      playSfx('retry', sound)
      setAttempts((n) => n + 1)
      setRound((n) => n + 1)
    }
  }

  const statusText =
    phase === 'showing'
      ? 'Mira las luciérnagas…'
      : phase === 'input'
        ? 'Repite el orden'
        : '¡Muy bien!'

  return (
    <div
      className="mg-simon"
      data-testid="mini-simon"
      data-sequence={sequence.join('')}
    >
      <h2 className="mg-title">Sigue a las luciérnagas</h2>
      <p className="mg-lead" aria-live="polite" data-testid="mini-simon-status">
        {statusText}
      </p>
      <div className="mg-simon__grid" role="group" aria-label="Luciérnagas de colores">
        {FLIES.map((fly, index) => (
          <button
            key={fly.name}
            type="button"
            className={`mg-simon__btn ${lit === index ? 'is-lit' : ''} ${phase === 'done' ? 'is-done' : ''}`}
            style={
              {
                '--fly': fly.color,
                '--fly-glow': fly.glow,
              } as CSSProperties
            }
            onClick={() => tap(index)}
            disabled={phase !== 'input'}
            aria-label={`Luciérnaga ${fly.name}`}
            data-testid={`mini-simon-btn-${index}`}
          >
            <span aria-hidden="true">✦</span>
          </button>
        ))}
      </div>
      <div className="mg-simon__dots" aria-hidden="true">
        {sequence.map((_, index) => (
          <span key={index} className={`mg-simon__dot ${index < step ? 'is-on' : ''}`} />
        ))}
      </div>
    </div>
  )
}
