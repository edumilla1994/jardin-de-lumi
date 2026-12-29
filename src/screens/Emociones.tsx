import { useEffect, useRef, useState } from 'react'
import type { AppSettings, EmotionId, Intensity } from '../types'
import { EMOTIONS, EMOTION_IDS } from '../data/emotions'
import { EMOTION_ROUNDS, INTENSITY_OPTIONS } from '../data/rounds'
import { playSfx } from '../lib/audio'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from '../components/Lumi'
import { EmotionFace } from '../components/EmotionFace'

interface EmocionesProps {
  settings: AppSettings
  onHome: () => void
  onCompleted: (summary: { rounds: number; firstTry: number; hints: number }) => void
  onSelfCheck: (emotions: EmotionId[], intensity: Intensity) => void
  onOpen3D?: () => void
}

type Phase = 'intro' | 'round' | 'self' | 'done'

export function Emociones({ settings, onHome, onCompleted, onSelfCheck, onOpen3D }: EmocionesProps) {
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

  const completedRef = useRef(false)
  const voiceRef = useRef(settings.voice)
  const soundRef = useRef(settings.sound)

  useEffect(() => {
    voiceRef.current = settings.voice
    soundRef.current = settings.sound
  }, [settings.voice, settings.sound])

  useEffect(() => {
    return () => stopVoice()
  }, [])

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
    playVoice('emocion_ronda_0', voiceRef.current)
  }

  const pickOption = (option: EmotionId) => {
    if (status === 'correct') return
    if (option === round.emotion) {
      setSelected(option)
      setStatus('correct')
      if (tries === 0 && !usedHint) {
        setFirstTryCount((n) => n + 1)
      }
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
  }

  return (
    <section className="screen game game--emociones" aria-labelledby="emociones-title">
      <div className="stage stage--emociones">
        {phase === 'intro' && (
          <div className="game-intro">
            <div className="game-intro__art">
              <Lumi size={150} mood="wow" className="lumi-float" title="Lumi curioso" />
              <div className="game-intro__faces" aria-hidden="true">
                <EmotionFace emotion="alegria" size={82} />
                <EmotionFace emotion="enojo" size={82} />
                <EmotionFace emotion="tristeza" size={82} />
              </div>
            </div>
            <p className="eyebrow eyebrow--ink">Caras y emociones</p>
            <h1 id="emociones-title" className="game-title game-title--xl">
              Detectives de emociones
            </h1>
            <p className="game-sub game-sub--center">
              Mira la cara y la historia. ¿Qué emoción siente? Después, te toca a ti:
              ¿cómo te sientes tú en este momento?
            </p>
            <div className="game-intro__actions">
              <button type="button" className="btn btn--primary btn--xl" onClick={startGame} data-testid="emociones-start">
                Empezar
              </button>
              {onOpen3D && (
                <button
                  type="button"
                  className="link-btn link-btn--ink"
                  onClick={onOpen3D}
                  data-testid="open-3d-emociones"
                >
                  ✨ Volver al 3D
                </button>
              )}
            </div>
          </div>
        )}

        {phase === 'round' && (
          <>
            <header className="game-head">
              <div>
                <p className="eyebrow eyebrow--ink">Caras y emociones</p>
                <h1 id="emociones-title" className="game-title">
                  ¿Qué emoción siente?
                </h1>
              </div>
              <div className="game-head__side">
                <div className="game-head__score">
                  <span className="score-pill score-pill--sun" data-testid="emociones-progress">
                    Ronda {roundIndex + 1} de {EMOTION_ROUNDS.length}
                  </span>
                </div>
                {onOpen3D && (
                  <button
                    type="button"
                    className="turnos3d-link"
                    onClick={onOpen3D}
                    data-testid="open-3d-emociones"
                  >
                    <span aria-hidden="true">✨</span> Volver al 3D
                  </button>
                )}
              </div>
            </header>

            <div className="emotion-scene">
              <div className="emotion-scene__face">
                <EmotionFace
                  emotion={round.emotion}
                  size={230}
                  title="Cara que muestra una emoción"
                  className={status === 'wrong' ? 'face-shake' : ''}
                />
              </div>
              <div className="emotion-scene__story">
                <p className="emotion-scene__label">Historia</p>
                <p className="emotion-scene__situation" data-testid="emociones-situation">
                  {round.situation}
                </p>
                <p className="emotion-scene__question">¿Qué emoción siente?</p>
              </div>
            </div>

            {status !== 'correct' && (
              <div className="options-grid" role="group" aria-label="Elige una emoción">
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
                      <EmotionFace emotion={option} size={70} />
                      <span>{EMOTIONS[option].label}</span>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="emotion-feedback" aria-live="polite">
              {status === 'idle' &&
                (hintShown ? (
                  <div className="note note--soft" data-testid="emociones-hint-text">
                    <strong>Pista:</strong> {round.hint}
                  </div>
                ) : (
                  <button type="button" className="link-btn link-btn--ink" onClick={showHint} data-testid="emociones-hint">
                    Necesito una pista
                  </button>
                ))}
              {status === 'wrong' && (
                <div className="note note--soft" data-testid="emociones-wrong">
                  <strong>Mira otra vez.</strong> Puedes intentarlo de nuevo.
                  {hintShown && <p className="note__hint">Pista: {round.hint}</p>}
                </div>
              )}
              {status === 'correct' && (
                <div className="note note--success" data-testid="emociones-feedback">
                  <div className="note__row">
                    <EmotionFace emotion={round.emotion} size={72} />
                    <div>
                      <strong>¡Sí! {EMOTIONS[round.emotion].label}</strong>
                      <p>{round.feedback}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={nextRound}
                    data-testid="emociones-next"
                  >
                    {roundIndex + 1 < EMOTION_ROUNDS.length ? 'Siguiente' : 'Ahora te toca a ti'}
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {phase === 'self' && (
          <>
            <header className="game-head">
              <div>
                <p className="eyebrow eyebrow--ink">Ahora te toca a ti</p>
                <h1 id="emociones-title" className="game-title">
                  ¿Cómo te sientes TÚ ahora?
                </h1>
                <p className="game-sub">
                  No hay respuestas correctas ni incorrectas. Elige una o dos emociones.
                </p>
              </div>
              <div className="game-head__side">
                {onOpen3D && (
                  <button
                    type="button"
                    className="turnos3d-link"
                    onClick={onOpen3D}
                    data-testid="open-3d-emociones"
                  >
                    <span aria-hidden="true">✨</span> Volver al 3D
                  </button>
                )}
              </div>
            </header>

            <div className="self-grid" role="group" aria-label="Elige cómo te sientes ahora">
              {EMOTION_IDS.map((id) => {
                const active = selfSelected.includes(id)
                const order = selfSelected.indexOf(id) + 1
                return (
                  <button
                    key={id}
                    type="button"
                    className={`self-btn ${active ? 'is-active' : ''}`}
                    onClick={() => toggleSelf(id)}
                    aria-pressed={active}
                    data-testid={`self-${id}`}
                    style={{ ['--option-soft' as string]: EMOTIONS[id].soft }}
                  >
                    <EmotionFace emotion={id} size={82} />
                    <span>{EMOTIONS[id].label}</span>
                    {active && <span className="self-btn__check" aria-hidden="true">{order}</span>}
                  </button>
                )
              })}
            </div>

            {selfSelected.length > 0 && (
              <div className="intensity" data-testid="self-intensity">
                <p className="intensity__title">¿Qué tan grande es lo que sientes?</p>
                <div className="intensity__row" role="group" aria-label="Intensidad de la emoción">
                  {INTENSITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`intensity-btn intensity-btn--${opt.id} ${intensity === opt.id ? 'is-active' : ''}`}
                      onClick={() => {
                        playSfx('tap', soundRef.current)
                        setIntensity(opt.id)
                      }}
                      aria-pressed={intensity === opt.id}
                      data-testid={`intensity-${opt.id}`}
                    >
                      <span className="intensity-btn__dot" aria-hidden="true" />
                      <span className="intensity-btn__label">{opt.label}</span>
                      <span className="intensity-btn__helper">{opt.helper}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="self-actions">
              <button
                type="button"
                className="btn btn--primary btn--xl"
                onClick={finishSelf}
                disabled={selfSelected.length === 0 || !intensity}
                data-testid="self-finish"
              >
                Listo
              </button>
            </div>
          </>
        )}

        {phase === 'done' && (
          <div className="finish" data-testid="emociones-done">
            <div className="finish__art finish__art--faces">
              {selfSelected.map((id) => (
                <EmotionFace key={id} emotion={id} size={104} title={EMOTIONS[id].label} />
              ))}
            </div>
            <p className="eyebrow eyebrow--ink">Gracias por compartir</p>
            <h1 id="emociones-title" className="finish__title">
              Nombrar lo que siento me ayuda
            </h1>
            <p className="finish__text">
              Exploraste {EMOTION_ROUNDS.length} emociones y reconociste cómo te sientes ahora.
              Si quieres, cuéntale a tu terapeuta por qué te sientes así.
            </p>
            <div className="finish__actions">
              <button type="button" className="btn btn--primary" onClick={resetGame} data-testid="emociones-replay">
                Explorar otra vez
              </button>
              {onOpen3D && (
                <button type="button" className="btn btn--quiet" onClick={onOpen3D} data-testid="open-3d-emociones">
                  Volver al 3D
                </button>
              )}
              <button type="button" className="btn btn--quiet" onClick={onHome}>
                Volver al jardín
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
