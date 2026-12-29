import { useEffect, useRef, useState } from 'react'
import type { AppSettings, EmotionId, Intensity } from '../types'
import { EMOTIONS, EMOTION_IDS } from '../data/emotions'
import { EMOTION_ROUNDS, INTENSITY_OPTIONS } from '../data/rounds'
import { playSfx } from '../lib/audio'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from '../components/Lumi'
import { EmotionFace } from '../components/EmotionFace'
import {
  createEmociones3D,
  type ComfortKind,
  type Emociones3DController,
  type Emociones3DPhase,
} from '../lib/emociones3d/engine'
import './jardin3d.css'

interface Emociones3DProps {
  settings: AppSettings
  onHome: () => void
  onOpen2D: () => void
  onCompleted: (summary: { rounds: number; firstTry: number; hints: number }) => void
  onSelfCheck: (emotions: EmotionId[], intensity: Intensity) => void
  onNote?: (label: string) => void
}

type Phase = Emociones3DPhase

// Gestos para acompañar al amigo-burbuja: solo íconos y una frase muy corta.
const KIND_OPTIONS: {
  id: ComfortKind
  icon: string
  caption: string
  note: string
  aria: string
}[] = [
  {
    id: 'escuchar',
    icon: '👂',
    caption: 'Te escucho.',
    note: 'lo escuchó',
    aria: 'Escuchar al amigo-burbuja',
  },
  {
    id: 'quedarse',
    icon: '🤗',
    caption: 'Me quedo contigo.',
    note: 'se quedó con él',
    aria: 'Quedarte con el amigo-burbuja',
  },
  {
    id: 'respirar',
    icon: '🌬️',
    caption: 'Respira conmigo.',
    note: 'respiró con él',
    aria: 'Respirar con el amigo-burbuja',
  },
]

function useReducedMotionPreference(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

/** "Detectives de emociones" en 3D: un amigo-burbuja expresa cada emoción en el claro del jardín. */
export default function Emociones3D({
  settings,
  onHome,
  onOpen2D,
  onCompleted,
  onSelfCheck,
  onNote,
}: Emociones3DProps) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [roundIndex, setRoundIndex] = useState(0)
  const [selected, setSelected] = useState<EmotionId | null>(null)
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle')
  const [tries, setTries] = useState(0)
  const [hintShown, setHintShown] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const [firstTryCount, setFirstTryCount] = useState(0)
  const [hintsCount, setHintsCount] = useState(0)
  const [selfSelected, setSelfSelected] = useState<EmotionId[]>([])
  const [intensity, setIntensity] = useState<Intensity | null>(null)
  const [kindReply, setKindReply] = useState<ComfortKind | null>(null)

  const [sceneReady, setSceneReady] = useState(false)
  const [webglError, setWebglError] = useState(false)

  const hostRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<Emociones3DController | null>(null)
  const completedRef = useRef(false)
  const kindNotedRef = useRef(false)
  const voiceRef = useRef(settings.voice)
  const soundRef = useRef(settings.sound)
  const reducedMotion = useReducedMotionPreference()
  const reducedRef = useRef(reducedMotion)

  useEffect(() => {
    voiceRef.current = settings.voice
    soundRef.current = settings.sound
  }, [settings.voice, settings.sound])

  useEffect(() => {
    reducedRef.current = reducedMotion
    engineRef.current?.setReducedMotion(reducedMotion)
  }, [reducedMotion])

  useEffect(() => {
    return () => stopVoice()
  }, [])

  // Montaje del jardín 3D
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let controller: Emociones3DController | null = null
    try {
      controller = createEmociones3D(host, {
        reducedMotion: reducedRef.current,
        onReady: () => setSceneReady(true),
        onContextLost: () => setWebglError(true),
        onSfx: (name) => playSfx(name, soundRef.current),
      })
      engineRef.current = controller
    } catch (error) {
      console.error('No se pudo iniciar el claro de emociones en 3D:', error)
      setWebglError(true)
    }
    return () => {
      controller?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!webglError) return
    engineRef.current?.dispose()
    engineRef.current = null
  }, [webglError])

  // Sincroniza estado del juego con la escena 3D
  useEffect(() => {
    const engine = engineRef.current
    if (!engine) return
    engine.update({
      phase,
      emotion: phase === 'round' ? EMOTION_ROUNDS[roundIndex].emotion : null,
      status,
      selfEmotions: selfSelected,
      intensity,
    })
  }, [phase, roundIndex, status, selfSelected, intensity, sceneReady])

  const round = EMOTION_ROUNDS[roundIndex]

  const startGame = () => {
    playSfx('tap', soundRef.current)
    setPhase('round')
    setRoundIndex(0)
    setSelected(null)
    setStatus('idle')
    setTries(0)
    setHintShown(false)
    setUsedHint(false)
    setFirstTryCount(0)
    setHintsCount(0)
    setSelfSelected([])
    setIntensity(null)
    setKindReply(null)
    kindNotedRef.current = false
    playVoice('emocion_ronda_0', voiceRef.current)
  }

  const pickOption = (option: EmotionId) => {
    if (status === 'correct') return
    if (option === round.emotion) {
      setSelected(option)
      setStatus('correct')
      if (tries === 0 && !usedHint) setFirstTryCount((n) => n + 1)
      playSfx('success', soundRef.current)
      playVoice(`emocion_feedback_${roundIndex}`, voiceRef.current)
      return
    }
    const nextTries = tries + 1
    setSelected(option)
    setStatus('wrong')
    setTries(nextTries)
    playSfx('retry', soundRef.current)
    if (nextTries >= 2 && !hintShown) {
      setHintShown(true)
      if (!usedHint) {
        setUsedHint(true)
        setHintsCount((n) => n + 1)
      }
      playVoice(`emocion_pista_${roundIndex}`, voiceRef.current)
    } else {
      playVoice('emocion_error', voiceRef.current)
    }
  }

  const comfortCreature = (kind: ComfortKind) => {
    if (status !== 'correct') return
    setKindReply(kind)
    engineRef.current?.comfort(kind)
    if (!kindNotedRef.current) {
      kindNotedRef.current = true
      const option = KIND_OPTIONS.find((item) => item.id === kind)
      if (option) onNote?.(`Acompañó al amigo-burbuja: ${option.note}`)
    }
  }

  const showHint = () => {
    if (status === 'correct' || hintShown) return
    setHintShown(true)
    if (!usedHint) {
      setUsedHint(true)
      setHintsCount((n) => n + 1)
    }
    playSfx('soft', soundRef.current)
    playVoice(`emocion_pista_${roundIndex}`, voiceRef.current)
  }

  const nextRound = () => {
    playSfx('tap', soundRef.current)
    if (roundIndex + 1 < EMOTION_ROUNDS.length) {
      setRoundIndex(roundIndex + 1)
      setSelected(null)
      setStatus('idle')
      setTries(0)
      setHintShown(false)
      setUsedHint(false)
      setKindReply(null)
      kindNotedRef.current = false
      playVoice(`emocion_ronda_${roundIndex + 1}`, voiceRef.current)
    } else {
      setPhase('self')
      playSfx('sparkle', soundRef.current)
      playVoice('emocion_autoevaluacion', voiceRef.current)
    }
  }

  const toggleSelf = (id: EmotionId) => {
    playSfx('tap', soundRef.current)
    setSelfSelected((prev) => {
      if (prev.includes(id)) return prev.filter((e) => e !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const finishSelf = () => {
    if (selfSelected.length === 0 || !intensity) return
    if (!completedRef.current) {
      completedRef.current = true
      onSelfCheck(selfSelected, intensity)
      onCompleted({
        rounds: EMOTION_ROUNDS.length,
        firstTry: firstTryCount,
        hints: hintsCount,
      })
    }
    playSfx('success', soundRef.current)
    setPhase('done')
    playVoice('emocion_fin', voiceRef.current)
  }

  const resetGame = () => {
    completedRef.current = false
    playSfx('tap', soundRef.current)
    setPhase('intro')
    setRoundIndex(0)
    setSelected(null)
    setStatus('idle')
    setTries(0)
    setHintShown(false)
    setUsedHint(false)
    setFirstTryCount(0)
    setHintsCount(0)
    setSelfSelected([])
    setIntensity(null)
    setKindReply(null)
    kindNotedRef.current = false
  }

  return (
    <section className="emociones3d" aria-labelledby="emociones3d-title">
      <div className={`t3d-stage ${sceneReady && !webglError ? 'is-ready' : ''}`}>
        <div ref={hostRef} className="t3d-canvas-host" />
        <div className="t3d-grade" aria-hidden="true" />

        {!sceneReady && !webglError && (
          <div className="t3d-loading" role="status">
            <span className="t3d-loading__spark" aria-hidden="true">
              ✦
            </span>
            <p>Preparando el claro de las emociones…</p>
          </div>
        )}

        {webglError && (
          <div className="t3d-fallback" role="alert">
            <Lumi size={128} mood="calm" />
            <h1 id="emociones3d-title" className="t3d-fallback__title">
              No pudimos abrir el jardín en 3D
            </h1>
            <p>Este dispositivo no pudo dibujar la escena. Puedes jugar en la versión ilustrada.</p>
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
                <p className="t3d-eyebrow">Caras y emociones · versión 3D</p>
                <h1 id="emociones3d-title" className="t3d-title">
                  Detectives de emociones
                </h1>
              </div>
              <div className="t3d-head__side">
                {phase === 'round' && (
                  <div className="t3d-scores" data-testid="emociones3d-progress">
                    <span className="t3d-pill t3d-pill--sun">
                      Ronda {roundIndex + 1} de {EMOTION_ROUNDS.length}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  className="t3d-mode-link"
                  onClick={onOpen2D}
                  data-testid="emociones3d-open2d"
                >
                  Modo 2D
                </button>
              </div>
            </header>

            {phase === 'intro' && (
              <div className="t3d-sheet t3d-finish" data-testid="emociones3d-intro">
                <p className="eyebrow eyebrow--ink">Caras y emociones</p>
                <h2 className="t3d-finish__title">Detectives de emociones</h2>
                <p className="t3d-finish__text">
                  Mira la cara y la historia. ¿Qué emoción siente? Después, te toca a ti:
                  ¿cómo te sientes tú en este momento?
                </p>
                <div className="t3d-finish__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--xl"
                    onClick={startGame}
                    data-testid="emociones3d-start"
                  >
                    Empezar
                  </button>
                </div>
              </div>
            )}

            {phase === 'round' && (
              <div className="t3d-sheet t3d-emociones" data-testid="emociones3d-round">
                {status !== 'correct' ? (
                  <>
                    <div className="t3d-story">
                      <span className="t3d-story__label">Historia</span>
                      <p data-testid="emociones3d-situation">{round.situation}</p>
                    </div>
                    <div
                      className="options-grid t3d-options"
                      role="group"
                      aria-label="Elige una emoción"
                    >
                      {round.options.map((option) => {
                        const isPickedWrong = status === 'wrong' && selected === option
                        return (
                          <button
                            key={option}
                            type="button"
                            className={`option-btn ${isPickedWrong ? 'is-wrong' : ''}`}
                            onClick={() => pickOption(option)}
                            data-testid={`emocion-opcion-${option}`}
                            style={{ ['--option-soft' as string]: EMOTIONS[option].soft }}
                          >
                            <EmotionFace emotion={option} size={54} />
                            <span>{EMOTIONS[option].label}</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="t3d-sheet__foot">
                      {status === 'idle' &&
                        (hintShown ? (
                          <p className="t3d-hint" data-testid="emociones3d-hint-text">
                            <strong>Pista:</strong> {round.hint}
                          </p>
                        ) : (
                          <button
                            type="button"
                            className="t3d-inline-link"
                            onClick={showHint}
                            data-testid="emociones3d-hint"
                          >
                            Necesito una pista
                          </button>
                        ))}
                      {status === 'wrong' && (
                        <p className="t3d-hint t3d-hint--wrong" data-testid="emociones3d-wrong">
                          <strong>Mira otra vez.</strong> Puedes intentarlo de nuevo.
                          {hintShown && <span className="t3d-hint__extra">Pista: {round.hint}</span>}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="t3d-feedback" data-testid="emociones3d-feedback">
                    <EmotionFace emotion={round.emotion} size={58} />
                    <div className="t3d-feedback__body">
                      <strong>¡Sí! {EMOTIONS[round.emotion].label}</strong>
                      <p>{round.feedback}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={nextRound}
                      data-testid="emociones3d-next"
                    >
                      {roundIndex + 1 < EMOTION_ROUNDS.length
                        ? 'Siguiente'
                        : 'Ahora te toca a ti'}
                    </button>
                    <div
                      className="t3d-kind"
                      role="group"
                      aria-label="Acompañar al amigo-burbuja"
                      data-testid="emociones3d-kind"
                    >
                      <span className="t3d-kind__label" aria-hidden="true">
                        Acompáñalo
                      </span>
                      {KIND_OPTIONS.map((option) => {
                        const active = kindReply === option.id
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={`t3d-kind__btn ${active ? 'is-active' : ''}`}
                            aria-pressed={active}
                            aria-label={option.aria}
                            title={option.aria}
                            onClick={() => comfortCreature(option.id)}
                            data-testid={`emociones3d-kind-${option.id}`}
                          >
                            <span aria-hidden="true">{option.icon}</span>
                          </button>
                        )
                      })}
                      <span className="t3d-kind__caption" role="status">
                        {kindReply
                          ? KIND_OPTIONS.find((option) => option.id === kindReply)?.caption
                          : '\u00a0'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {phase === 'self' && (
              <div className="t3d-sheet t3d-self" data-testid="emociones3d-self">
                <h2 className="t3d-self__title">¿Cómo te sientes TÚ ahora?</h2>
                <p className="t3d-self__sub">
                  No hay respuestas correctas ni incorrectas. Elige una o dos emociones.
                </p>
                <div
                  className="emotion-picker t3d-self__picker"
                  role="group"
                  aria-label="Elige cómo te sientes ahora"
                >
                  {EMOTION_IDS.map((id) => {
                    const active = selfSelected.includes(id)
                    const order = selfSelected.indexOf(id) + 1
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`emotion-mini t3d-self__btn ${active ? 'is-active' : ''}`}
                        onClick={() => toggleSelf(id)}
                        aria-pressed={active}
                        data-testid={`self-${id}`}
                        style={{ ['--option-soft' as string]: EMOTIONS[id].soft }}
                      >
                        <EmotionFace emotion={id} size={54} />
                        <span>{EMOTIONS[id].label}</span>
                        {active && (
                          <span className="t3d-self__check" aria-hidden="true">
                            {order}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                {selfSelected.length > 0 && (
                  <div className="t3d-self__intensity" data-testid="self-intensity">
                    <span className="t3d-self__label">¿Qué tan grande es?</span>
                    <div className="t3d-intensity" role="group" aria-label="Intensidad de la emoción">
                      {INTENSITY_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`t3d-intensity__btn ${intensity === opt.id ? 'is-active' : ''}`}
                          onClick={() => {
                            playSfx('tap', soundRef.current)
                            setIntensity(opt.id)
                          }}
                          aria-pressed={intensity === opt.id}
                          data-testid={`intensity-${opt.id}`}
                        >
                          <span className={`t3d-intensity__dot t3d-intensity__dot--${opt.id}`} aria-hidden="true" />
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="t3d-self__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={finishSelf}
                    disabled={selfSelected.length === 0 || !intensity}
                    data-testid="self-finish"
                  >
                    Listo
                  </button>
                </div>
              </div>
            )}

            {phase === 'done' && (
              <div className="t3d-sheet t3d-finish" data-testid="emociones3d-done">
                <div className="t3d-finish__faces">
                  {selfSelected.map((id) => (
                    <EmotionFace key={id} emotion={id} size={72} title={EMOTIONS[id].label} />
                  ))}
                </div>
                <p className="eyebrow eyebrow--ink">Gracias por compartir</p>
                <h2 className="t3d-finish__title">Nombrar lo que siento me ayuda</h2>
                <p className="t3d-finish__text">
                  Exploraste {EMOTION_ROUNDS.length} emociones y reconociste cómo te sientes ahora.
                  Si quieres, cuéntale a tu terapeuta por qué te sientes así.
                </p>
                <div className="t3d-finish__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={resetGame}
                    data-testid="emociones3d-replay"
                  >
                    Explorar otra vez
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={onHome}>
                    Volver al jardín
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
