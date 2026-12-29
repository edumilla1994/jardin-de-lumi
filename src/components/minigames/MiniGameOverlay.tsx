import { useEffect, useRef } from 'react'
import { ActionDie } from './ActionDie'
import { ChoiceCard } from './ChoiceCard'
import { MemoryCards } from './MemoryCards'
import { SimonFireflies } from './SimonFireflies'
import type { MiniGameKind } from './types'

interface MiniGameOverlayProps {
  kind: MiniGameKind
  sound: boolean
  reducedMotion: boolean
  /** Se llama al terminar o saltar; la nota se guarda en la Guía. */
  onDone: (note: string) => void
  /** Solo la usa la carta de decisión cuando el niño prefiere volver al jardín. */
  onHome: () => void
}

const META: Record<MiniGameKind, { badge: string; dialogLabel: string }> = {
  memory: { badge: 'Carta sorpresa', dialogLabel: 'Minijuego: parejas del jardín' },
  dice: { badge: 'Carta sorpresa', dialogLabel: 'Minijuego: dado de retos' },
  simon: { badge: 'Carta sorpresa', dialogLabel: 'Minijuego: luciérnagas de colores' },
  choice: { badge: 'Carta del jardín', dialogLabel: 'Carta: ¿Quieres seguir jugando?' },
}

/** Capa de minijuego dentro del escenario 3D. */
export function MiniGameOverlay({
  kind,
  sound,
  reducedMotion,
  onDone,
  onHome,
}: MiniGameOverlayProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const meta = META[kind]

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true })
  }, [kind])

  return (
    <div
      className={`t3d-mini t3d-mini--${kind}`}
      role="dialog"
      aria-modal="true"
      aria-label={meta.dialogLabel}
      data-testid="mini-overlay"
      data-mini-kind={kind}
    >
      <div className="t3d-mini__scrim" aria-hidden="true" />
      <div className="t3d-mini__card" ref={cardRef} tabIndex={-1}>
        <div className="t3d-mini__head">
          <span className="t3d-mini__badge">
            <span aria-hidden="true">✦</span> {meta.badge}
          </span>
          {kind !== 'choice' && (
            <button
              type="button"
              className="t3d-mini__skip"
              onClick={() => onDone('Saltó la carta sorpresa')}
              data-testid="mini-skip"
            >
              Saltar
            </button>
          )}
        </div>

        {kind === 'memory' && (
          <MemoryCards sound={sound} reducedMotion={reducedMotion} onDone={onDone} />
        )}
        {kind === 'dice' && (
          <ActionDie sound={sound} reducedMotion={reducedMotion} onDone={onDone} />
        )}
        {kind === 'simon' && (
          <SimonFireflies sound={sound} reducedMotion={reducedMotion} onDone={onDone} />
        )}
        {kind === 'choice' && (
          <ChoiceCard
            sound={sound}
            reducedMotion={reducedMotion}
            onDone={onDone}
            onHome={onHome}
          />
        )}
      </div>
    </div>
  )
}
