import { useState } from 'react'
import { playSfx } from '../../lib/audio'
import { Lumi } from '../Lumi'
import type { ChoiceCardProps } from './types'

/** Carta que pregunta si el niño quiere seguir jugando o prefiere parar por ahora. */
export function ChoiceCard({ sound, onDone, onHome }: ChoiceCardProps) {
  const [stopped, setStopped] = useState(false)

  if (stopped) {
    return (
      <div className="mg-choice mg-choice--paused" data-testid="mini-choice-paused">
        <div className="mg-choice__lumi">
          <Lumi size={98} mood="calm" />
        </div>
        <h2 className="mg-title">Está bien parar</h2>
        <p className="mg-lead">Lo hicieron muy bien. Pueden volver cuando quieran.</p>
        <div className="mg-choice__paused-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onDone('Quiso parar un momento y decidió seguir jugando')}
            data-testid="mini-choice-continue"
          >
            Seguir jugando
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => {
              playSfx('soft', sound)
              onHome()
            }}
            data-testid="mini-choice-home"
          >
            Volver al jardín
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mg-choice" data-testid="mini-choice">
      <div className="mg-choice__lumi">
        <Lumi size={104} mood="happy" />
      </div>
      <h2 className="mg-title">¿Quieres seguir jugando?</h2>
      <div className="mg-choice__cards" role="group" aria-label="¿Quieres seguir jugando?">
        <button
          type="button"
          className="mg-choice__btn mg-choice__btn--yes"
          onClick={() => onDone('Eligió seguir jugando')}
          data-testid="mini-choice-yes"
        >
          <span className="mg-choice__icon" aria-hidden="true">
            🌿
          </span>
          <span>Sí, sigamos</span>
        </button>
        <button
          type="button"
          className="mg-choice__btn mg-choice__btn--stop"
          onClick={() => {
            playSfx('tap', sound)
            setStopped(true)
          }}
          data-testid="mini-choice-stop"
        >
          <span className="mg-choice__icon" aria-hidden="true">
            🌙
          </span>
          <span>Parar aquí</span>
        </button>
      </div>
    </div>
  )
}
