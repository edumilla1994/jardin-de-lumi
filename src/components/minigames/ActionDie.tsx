import { useEffect, useRef, useState } from 'react'
import { playSfx } from '../../lib/audio'
import type { MiniGameComponentProps } from './types'

interface DieAction {
  icon: string
  label: string
  note: string
}

const ACTIONS: DieAction[] = [
  { icon: '🌬️', label: 'Respira hondo', note: 'respiró hondo' },
  { icon: '🐸', label: 'Da 3 saltitos', note: 'dio 3 saltitos' },
  { icon: '👏', label: 'Da 3 palmadas', note: 'dio 3 palmadas' },
  { icon: '🙆', label: 'Estírate alto', note: 'se estiró alto' },
  { icon: '🐢', label: 'Camina despacio', note: 'caminó despacio' },
  { icon: '😊', label: 'Haz una sonrisa', note: 'hizo una sonrisa' },
]

/** Rotación final para dejar cada cara mirando al frente (con vueltas extra). */
function rollRotation(index: number, spins: number): string {
  if (index >= 4) return `rotateX(${(index === 4 ? -90 : 90) + spins * 360}deg)`
  const y = [0, -90, -180, 90][index]
  return `rotateY(${y + spins * 360}deg)`
}

/** Dado de retos: al lanzarlo sale una acción breve para hacer en el momento. */
export function ActionDie({ sound, reducedMotion, onDone }: MiniGameComponentProps) {
  const [actionIndex, setActionIndex] = useState<number | null>(null)
  const [rolling, setRolling] = useState(false)
  const [rotation, setRotation] = useState('rotateY(0deg)')
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const roll = () => {
    if (rolling || actionIndex !== null) return
    const next = Math.floor(Math.random() * ACTIONS.length)
    setRolling(true)
    playSfx('dado', sound)
    setRotation(rollRotation(next, reducedMotion ? 1 : 2))
    timer.current = window.setTimeout(
      () => {
        setActionIndex(next)
        setRolling(false)
        playSfx('chime', sound)
      },
      reducedMotion ? 160 : 980,
    )
  }

  const action = actionIndex !== null ? ACTIONS[actionIndex] : null

  return (
    <div className="mg-dice" data-testid="mini-dice">
      <h2 className="mg-title">Dado de retos</h2>
      <p className="mg-lead">{action ? '¡Te salió esto!' : 'Toca el dado para girarlo'}</p>
      <div className="mg-dice__stage">
        <button
          type="button"
          className={`mg-dice__btn ${rolling ? 'is-rolling' : ''}`}
          onClick={roll}
          disabled={rolling || action !== null}
          aria-label="Lanzar el dado de retos"
          data-testid="mini-dice-roll"
        >
          <span className="mg-dice__scene">
            <span className="mg-dice__cube" style={{ transform: rotation }} aria-hidden="true">
              {ACTIONS.map((item, index) => (
                <span key={item.note} className={`mg-dice__face mg-dice__face--${index}`}>
                  {item.icon}
                </span>
              ))}
            </span>
          </span>
        </button>
      </div>
      {action ? (
        <div className="mg-dice__result" role="status" data-testid="mini-dice-result">
          <span className="mg-dice__emoji" aria-hidden="true">
            {action.icon}
          </span>
          <span className="mg-dice__label">{action.label}</span>
          <button
            type="button"
            className="btn btn--primary mg-done"
            onClick={() => onDone(`Dado de retos: ${action.note}`)}
            data-testid="mini-dice-done"
          >
            ¡Listo!
          </button>
        </div>
      ) : (
        <span className="mg-dice__hint" aria-live="polite">
          {rolling ? 'Girando…' : '\u00a0'}
        </span>
      )}
    </div>
  )
}
