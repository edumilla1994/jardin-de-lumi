import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppSettings, EmotionId } from '../types'
import { EMOTIONS, EMOTION_IDS } from '../data/emotions'
import { playSfx } from '../lib/audio'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from '../components/Lumi'
import { EmotionFace } from '../components/EmotionFace'
import { BreathingModal } from '../components/BreathingModal'
import { MiniGameOverlay } from '../components/minigames/MiniGameOverlay'
import type { MiniGameKind } from '../components/minigames/types'
import { createTurnos3D, type DieWho, type Turnos3DController } from '../lib/turnos3d/engine'
import './jardin3d.css'

interface Turnos3DProps {
  settings: AppSettings
  onHome: () => void
  onOpen2D: () => void
  onCompleted: () => void
  onStrategy: (id: string) => void
  onNote?: (label: string) => void
}

const GOAL = 10
const CHILD_STEPS = [2, 1, 2, 1, 2, 1, 2, 1, 2, 1]
const LUMI_STEPS = [2, 2, 1, 1, 2, 1, 2, 1, 2, 1]

// Cartas sorpresa después del 1.º, 3.º, 5.º y 7.º turno del niño.
const TURN_MINIGAMES: Record<number, MiniGameKind> = {
  1: 'memory',
  3: 'dice',
  5: 'choice',
  7: 'simon',
}

type Turn = 'child' | 'lumi'
type Phase =
  | 'child-ready'
  | 'lumi-prompt'
  | 'lumi-moving'
  | 'calm'
  | 'calm-emotion'
  | 'finished'

interface RollState {
  who: Turn
  value: number
  stage: 'rolling' | 'result'
}

function DieIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.6" fill="rgba(255,255,255,0.32)" />
      <circle cx="8.3" cy="8.3" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15.7" cy="8.3" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="8.3" cy="15.7" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15.7" cy="15.7" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  )
}

function useReducedMotionPreference(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])

  return reduced
}

/**
 * "Turnos con Lumi" en 3D: el viaje nocturno por el sendero de piedras hasta la colina.
 * El dado decide cuántas piedras avanza cada personaje; el recorrido conserva la
 * dinámica terapéutica del juego original (turnos, espera y estrategia de calma).
 */
export default function Turnos3D({
  settings,
  onHome,
  onOpen2D,
  onCompleted,
  onStrategy,
  onNote,
}: Turnos3DProps) {
  const [childPos, setChildPos] = useState(0)
  const [lumiPos, setLumiPos] = useState(0)
  const [turn, setTurn] = useState<Turn>('child')
  const [phase, setPhase] = useState<Phase>('child-ready')
  const [activeMini, setActiveMini] = useState<MiniGameKind | null>(null)
  const [childTurn, setChildTurn] = useState(0)
  const [lumiTurn, setLumiTurn] = useState(0)
  const [calmEventDone, setCalmEventDone] = useState(false)
  const [calmUsed, setCalmUsed] = useState(false)
  const [calmPicked, setCalmPicked] = useState<EmotionId | null>(null)
  const [breathOpen, setBreathOpen] = useState(false)
  const [breathReturn, setBreathReturn] = useState(false)
  const [lastMove, setLastMove] = useState<'child' | 'lumi' | null>(null)
  const [roll, setRoll] = useState<RollState | null>(null)
  const [finishing, setFinishing] = useState(false)

  const [sceneReady, setSceneReady] = useState(false)
  const [webglError, setWebglError] = useState(false)

  const hostRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<Turnos3DController | null>(null)
  const timers = useRef<number[]>([])
  const positionsRef = useRef({ child: 0, lumi: 0 })
  const completedRef = useRef(false)
  const voiceRef = useRef(settings.voice)
  const soundRef = useRef(settings.sound)
  const reducedMotion = useReducedMotionPreference()
  const reducedRef = useRef(reducedMotion)
  const dieActionRef = useRef<() => void>(() => {})
  const dieSettledRef = useRef<(value: number, who: DieWho) => void>(() => {})
  const applyRollRef = useRef<(who: Turn, value: number) => void>(() => {})

  useEffect(() => {
    voiceRef.current = settings.voice
  }, [settings.voice])

  useEffect(() => {
    soundRef.current = settings.sound
  }, [settings.sound])

  useEffect(() => {
    positionsRef.current = { child: childPos, lumi: lumiPos }
  }, [childPos, lumiPos])

  useEffect(() => {
    playVoice('turnos_intro', voiceRef.current)
    return () => {
      stopVoice()
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    }
  }, [])

  // Montaje del jardín 3D
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let controller: Turnos3DController | null = null
    try {
      controller = createTurnos3D(host, {
        reducedMotion: reducedRef.current,
        onReady: () => setSceneReady(true),
        onContextLost: () => setWebglError(true),
        onDieTap: () => dieActionRef.current(),
        onDieSettled: (value, who) => dieSettledRef.current(value, who),
        onSfx: (name) => playSfx(name, soundRef.current),
      })
      engineRef.current = controller
    } catch (error) {
      console.error('No se pudo iniciar el jardín 3D:', error)
      setWebglError(true)
    }
    return () => {
      controller?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    reducedRef.current = reducedMotion
    engineRef.current?.setReducedMotion(reducedMotion)
  }, [reducedMotion])

  useEffect(() => {
    if (!webglError) return
    engineRef.current?.dispose()
    engineRef.current = null
  }, [webglError])

  // Sincroniza el estado del juego con la escena 3D
  useEffect(() => {
    const engine = engineRef.current
    if (!engine) return
    const lumiMood =
      phase === 'calm' || phase === 'calm-emotion'
        ? 'wow'
        : phase === 'finished'
          ? 'cheer'
          : 'happy'
    const interactive =
      !activeMini &&
      !finishing &&
      roll === null &&
      (phase === 'child-ready' || phase === 'lumi-prompt')
    engine.update({
      childPos,
      lumiPos,
      turn,
      phase,
      lumiMood,
      interactive,
      rollValue: roll?.value ?? null,
      rollResult: roll?.stage === 'result',
    })
  }, [childPos, lumiPos, turn, phase, sceneReady, roll, finishing, activeMini])

  useEffect(() => {
    if (phase === 'finished') engineRef.current?.celebrate()
  }, [phase])

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  const finishGame = useCallback(() => {
    setPhase('finished')
    setTurn('lumi')
    if (!completedRef.current) {
      completedRef.current = true
      onCompleted()
    }
    playSfx('success', settings.sound)
    playVoice('turnos_fin', voiceRef.current)
  }, [onCompleted, settings.sound])

  const goNextAfterLumi = useCallback(
    (child: number, lumi: number) => {
      if (child >= GOAL && lumi >= GOAL) {
        finishGame()
      } else if (child >= GOAL) {
        setTurn('lumi')
        setPhase('lumi-prompt')
      } else {
        setTurn('child')
        setPhase('child-ready')
      }
    },
    [finishGame],
  )

  /** Aplica el avance cuando el dado ya se detuvo y se mostró el resultado. */
  const applyRoll = (who: Turn, value: number) => {
    if (who === 'child') {
      const nextChild = Math.min(GOAL, childPos + value)
      const nextChildTurn = childTurn + 1
      setChildPos(nextChild)
      setChildTurn(nextChildTurn)
      setLastMove('child')
      playSfx('tap', settings.sound)
      if (nextChild >= GOAL && lumiPos >= GOAL) {
        setFinishing(true)
        schedule(() => {
          setFinishing(false)
          finishGame()
        }, 500)
      } else {
        setTurn('lumi')
        setPhase('lumi-prompt')
        const mini = TURN_MINIGAMES[nextChildTurn]
        if (mini) setActiveMini(mini)
      }
    } else {
      const nextLumi = Math.min(GOAL, lumiPos + value)
      setLumiPos(nextLumi)
      setLumiTurn((n) => n + 1)
      setLastMove('lumi')
      setPhase('lumi-moving')
      schedule(() => {
        if (!calmEventDone && nextLumi >= 2 && childPos < GOAL) {
          setPhase('calm')
          playSfx('soft', settings.sound)
          playVoice('turnos_calma', voiceRef.current)
        } else {
          goNextAfterLumi(childPos, nextLumi)
        }
      }, 850)
    }
  }

  const requestRoll = (who: Turn) => {
    if (roll || finishing) return
    if (who === 'child' && phase !== 'child-ready') return
    if (who === 'lumi' && phase !== 'lumi-prompt') return
    const value =
      who === 'child'
        ? CHILD_STEPS[Math.min(childTurn, CHILD_STEPS.length - 1)]
        : LUMI_STEPS[Math.min(lumiTurn, LUMI_STEPS.length - 1)]
    setRoll({ who, value, stage: 'rolling' })
    playSfx('dado', settings.sound)
    engineRef.current?.rollDie(value, who)
  }

  const handleDieSettled = (value: number, who: DieWho) => {
    const turnWho = who as Turn
    setRoll({ who: turnWho, value, stage: 'result' })
    playSfx('sparkle', settings.sound)
    const voiceId =
      turnWho === 'child'
        ? value === 1
          ? 'dado_uno'
          : 'dado_dos'
        : value === 1
          ? 'dado_lumi_uno'
          : 'dado_lumi_dos'
    playVoice(voiceId, voiceRef.current)
    schedule(() => {
      setRoll(null)
      applyRollRef.current(turnWho, value)
    }, 620)
  }

  const finishCalm = () => {
    setCalmEventDone(true)
    setBreathReturn(false)
    const { child, lumi } = positionsRef.current
    goNextAfterLumi(child, lumi)
  }

  const chooseCalm = (id: 'respirar' | 'nombrar_emocion' | 'esperar') => {
    setCalmUsed(true)
    onStrategy(id)
    playSfx('tap', settings.sound)
    if (id === 'respirar') {
      setBreathReturn(true)
      setBreathOpen(true)
    } else if (id === 'nombrar_emocion') {
      setPhase('calm-emotion')
    } else {
      finishCalm()
    }
  }

  const pickCalmEmotion = (emotion: EmotionId) => {
    setCalmPicked(emotion)
    playSfx('soft', settings.sound)
    playVoice(`gracias_${emotion}`, voiceRef.current)
  }

  const resetGame = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
    completedRef.current = false
    setChildPos(0)
    setLumiPos(0)
    setTurn('child')
    setPhase('child-ready')
    setChildTurn(0)
    setLumiTurn(0)
    setCalmEventDone(false)
    setCalmUsed(false)
    setCalmPicked(null)
    setBreathOpen(false)
    setBreathReturn(false)
    setLastMove(null)
    setRoll(null)
    setFinishing(false)
    setActiveMini(null)
    playSfx('tap', settings.sound)
  }

  const finishMini = (note: string) => {
    if (note) onNote?.(`Turnos: ${note}`)
    setActiveMini(null)
    playSfx('tap', settings.sound)
  }

  const stopFromMini = () => {
    onNote?.('Turnos: prefirió parar aquí por ahora')
    onHome()
  }

  // Callbacks siempre frescos para el motor 3D
  applyRollRef.current = applyRoll
  dieSettledRef.current = handleDieSettled
  dieActionRef.current = () => {
    if (roll || finishing) return
    if (phase === 'child-ready') requestRoll('child')
    else if (phase === 'lumi-prompt') requestRoll('lumi')
  }

  const rollingNow = roll?.stage === 'rolling'
  const showingResult = roll?.stage === 'result'

  const bannerText = finishing
    ? '¡LO LOGRARON!'
    : phase === 'lumi-moving'
      ? 'LUMI VUELA POR EL SENDERO…'
      : rollingNow
        ? turn === 'child'
          ? 'GIRANDO EL DADO…'
          : 'LUMI LANZA EL DADO…'
        : showingResult
          ? turn === 'child'
            ? `¡SALIÓ ${roll.value}!`
            : `LUMI SACÓ ${roll.value}`
          : turn === 'child'
            ? '¡TU TURNO!'
            : 'TURNO DE LUMI'

  const hintContent = (() => {
    if (finishing) return 'Celebrando el esfuerzo de los dos…'
    if (phase === 'child-ready') {
      if (rollingNow) return 'Mira cómo gira el dado…'
      if (showingResult && roll) {
        return `¡Salió ${roll.value}! Avanza ${roll.value} ${roll.value === 1 ? 'piedra' : 'piedras'} por el sendero.`
      }
      return childTurn === 0
        ? 'Toca el dado o pulsa «Lanzar dado». Después le toca a Lumi.'
        : '¡Es tu turno! Toca el dado para avanzar.'
    }
    if (phase === 'lumi-prompt') {
      if (rollingNow) return 'Lumi está lanzando el dado…'
      if (showingResult && roll) {
        return `Lumi sacó ${roll.value} y avanzará ${roll.value} ${roll.value === 1 ? 'piedra' : 'piedras'}.`
      }
      return (
        <>
          Dilo en voz alta:{' '}
          <strong>{childPos >= GOAL ? '«¡Vamos, Lumi!»' : '«¡Te toca, Lumi!»'}</strong>
        </>
      )
    }
    if (phase === 'lumi-moving') {
      return lastMove === 'lumi'
        ? 'Lumi salió volando por el sendero… espera un momento.'
        : 'Lumi está moviendo su ficha… espera un momento.'
    }
    return ''
  })()

  return (
    <section className="turnos3d" aria-labelledby="turn3d-title">
      <div className={`t3d-stage ${sceneReady && !webglError ? 'is-ready' : ''}`}>
        <div ref={hostRef} className="t3d-canvas-host" />
        <div className="t3d-grade" aria-hidden="true" />

        {!sceneReady && !webglError && (
          <div className="t3d-loading" role="status">
            <span className="t3d-loading__spark" aria-hidden="true">
              ✦
            </span>
            <p>Preparando el jardín en 3D…</p>
          </div>
        )}

        {webglError && (
          <div className="t3d-fallback" role="alert">
            <Lumi size={128} mood="calm" />
            <h1 id="turn3d-title" className="t3d-fallback__title">
              No pudimos abrir el jardín en 3D
            </h1>
            <p>
              Este dispositivo no pudo dibujar la escena. Puedes jugar la misma aventura en la
              versión ilustrada.
            </p>
            <div className="t3d-fallback__actions">
              <button type="button" className="btn btn--primary" onClick={onOpen2D}>
                Jugar versión ilustrada
              </button>
              <button type="button" className="btn btn--quiet t3d-fallback__quiet" onClick={onHome}>
                Volver al jardín
              </button>
            </div>
          </div>
        )}

        {!webglError && (
          <>
            <header className="t3d-head">
              <div className="t3d-head__titles">
                <p className="t3d-eyebrow">Juego de turnos · versión 3D</p>
                <h1 id="turn3d-title" className="t3d-title">
                  Turnos con Lumi
                </h1>
              </div>
              <div className="t3d-head__side">
                <div className="t3d-scores" data-testid="turn3d-positions">
                  <span className="t3d-pill t3d-pill--child">
                    <span className="t3d-pill__dot" aria-hidden="true" />
                    Tú: {childPos}/10
                  </span>
                  <span className="t3d-pill t3d-pill--lumi">
                    <span className="t3d-pill__dot" aria-hidden="true" />
                    Lumi: {lumiPos}/10
                  </span>
                </div>
                <button
                  type="button"
                  className="t3d-mode-link"
                  onClick={onOpen2D}
                  data-testid="open-2d"
                >
                  Modo 2D
                </button>
              </div>
            </header>

            {phase === 'finished' ? (
              <div className="t3d-sheet t3d-finish" data-testid="turn3d-finish">
                <p className="eyebrow eyebrow--ink">¡Lo lograron juntos!</p>
                <h2 className="t3d-finish__title">Llegaron a la colina</h2>
                <p className="t3d-finish__text">
                  Esperaste tu turno, se lo diste a Lumi y siguieron aunque fue difícil.
                </p>
                <ul className="chips">
                  <li className="chip">Esperé mi turno</li>
                  <li className="chip">Le di el turno a Lumi</li>
                  {calmUsed && (
                    <li className="chip chip--highlight">Usé una estrategia de calma</li>
                  )}
                </ul>
                <div className="t3d-finish__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={resetGame}
                    data-testid="turn3d-replay"
                  >
                    Jugar otra vez
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={onHome}>
                    Volver al jardín
                  </button>
                </div>
              </div>
            ) : activeMini ? (
              <MiniGameOverlay
                kind={activeMini}
                sound={settings.sound}
                reducedMotion={reducedMotion}
                onDone={finishMini}
                onHome={stopFromMini}
              />
            ) : phase === 'calm' || phase === 'calm-emotion' ? (
              <div
                className="t3d-sheet t3d-calm"
                data-testid={phase === 'calm' ? 'turn3d-calm' : 'turn3d-calm-emotion'}
              >
                {phase === 'calm' && (
                  <div
                    className="calm-inline calm-turn"
                    role="group"
                    aria-labelledby="turn3d-calm-title"
                  >
                    <div className="calm-inline__head">
                      <Lumi size={82} mood="wow" />
                      <div>
                        <h2 id="turn3d-calm-title">A veces Lumi se adelanta…</h2>
                        <p>
                          No es tu turno todavía. ¿Qué puedes hacer si eso te da impaciencia o
                          enojo?
                        </p>
                      </div>
                    </div>
                    <div className="choice-row">
                      <button
                        type="button"
                        className="choice-btn choice-btn--mint"
                        onClick={() => chooseCalm('respirar')}
                        data-testid="turn3d-calm-respirar"
                      >
                        <span className="choice-btn__icon" aria-hidden="true">
                          🌬️
                        </span>
                        Respirar con Lumi
                      </button>
                      <button
                        type="button"
                        className="choice-btn choice-btn--sun"
                        onClick={() => chooseCalm('nombrar_emocion')}
                        data-testid="turn3d-calm-nombrar"
                      >
                        <span className="choice-btn__icon" aria-hidden="true">
                          💬
                        </span>
                        Decir cómo me siento
                      </button>
                      <button
                        type="button"
                        className="choice-btn choice-btn--coral"
                        onClick={() => chooseCalm('esperar')}
                        data-testid="turn3d-calm-esperar"
                      >
                        <span className="choice-btn__icon" aria-hidden="true">
                          🌱
                        </span>
                        Esperar y seguir
                      </button>
                    </div>
                  </div>
                )}

                {phase === 'calm-emotion' && (
                  <div
                    className="calm-inline calm-turn"
                    role="group"
                    aria-labelledby="turn3d-emotion-title"
                  >
                    {calmPicked ? (
                      <>
                        <div className="calm-inline__head">
                          <EmotionFace
                            emotion={calmPicked}
                            size={86}
                            title={EMOTIONS[calmPicked].label}
                          />
                          <div>
                            <h2 id="turn3d-emotion-title">Gracias por decirlo</h2>
                            <p>
                              Sentir {EMOTIONS[calmPicked].label.toLowerCase()} está bien. Nombrar
                              lo que sentimos nos ayuda a entenderlo.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn--primary"
                          onClick={finishCalm}
                          data-testid="turn3d-calm-emotion-continue"
                        >
                          Seguir jugando
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="calm-inline__head">
                          <Lumi size={70} mood="calm" />
                          <div>
                            <h2 id="turn3d-emotion-title">¿Cómo te sientes ahora?</h2>
                            <p>Toca la emoción que más se parezca a lo que sientes.</p>
                          </div>
                        </div>
                        <div
                          className="emotion-picker"
                          role="group"
                          aria-label="Elige cómo te sientes"
                        >
                          {EMOTION_IDS.map((id) => (
                            <button
                              key={id}
                              type="button"
                              className="emotion-mini"
                              onClick={() => pickCalmEmotion(id)}
                              data-testid={`turn3d-calm-emotion-${id}`}
                            >
                              <EmotionFace emotion={id} size={68} />
                              <span>{EMOTIONS[id].label}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="t3d-dock">
                <div className="t3d-dock__info">
                  <div
                    className={`t3d-banner t3d-banner--${turn} ${phase === 'lumi-moving' || rollingNow ? 'is-moving' : ''}`}
                    aria-live="polite"
                    data-testid="turn3d-banner"
                  >
                    <span className="t3d-banner__dot" aria-hidden="true" />
                    <span className="t3d-banner__text">{bannerText}</span>
                  </div>
                  <p className="t3d-dock__hint">{hintContent}</p>
                </div>
                <div className="t3d-dock__action">
                  {phase === 'child-ready' && !finishing && (
                    <button
                      type="button"
                      className={`btn btn--primary t3d-cta ${roll ? 'is-busy' : ''}`}
                      onClick={() => requestRoll('child')}
                      disabled={roll !== null}
                      data-testid="turn3d-child-move"
                    >
                      {roll === null ? (
                        <>
                          <DieIcon />
                          Lanzar dado
                        </>
                      ) : roll.stage === 'rolling' ? (
                        <>
                          <DieIcon />
                          Girando…
                        </>
                      ) : (
                        <>¡Salió {roll.value}!</>
                      )}
                    </button>
                  )}
                  {phase === 'lumi-prompt' && (
                    <button
                      type="button"
                      className={`btn btn--lumi t3d-cta ${roll ? 'is-busy' : ''}`}
                      onClick={() => requestRoll('lumi')}
                      disabled={roll !== null}
                      data-testid="turn3d-lumi-prompt"
                    >
                      {roll === null ? (
                        <>
                          <DieIcon />
                          {childPos >= GOAL ? '¡Vamos, Lumi!' : '¡Te toca, Lumi!'}
                        </>
                      ) : roll.stage === 'rolling' ? (
                        <>
                          <DieIcon />
                          Girando…
                        </>
                      ) : (
                        <>Lumi sacó {roll.value}</>
                      )}
                    </button>
                  )}
                  {(phase === 'lumi-moving' || (finishing && phase === 'child-ready')) && (
                    <span className="t3d-wait" role="status">
                      {finishing ? '¡Llegaron juntos!' : 'Lumi está moviendo su ficha…'}
                    </span>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <BreathingModal
        open={breathOpen}
        settings={settings}
        context="Respirar con Lumi"
        onClose={() => {
          setBreathOpen(false)
          if (breathReturn) finishCalm()
        }}
      />
    </section>
  )
}
