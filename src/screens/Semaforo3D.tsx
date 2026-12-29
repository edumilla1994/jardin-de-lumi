import { useEffect, useRef, useState } from 'react'
import type { AppSettings } from '../types'
import { STRATEGY_LABELS } from '../data/rounds'
import { playSfx } from '../lib/audio'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from '../components/Lumi'
import { BreathingModal } from '../components/BreathingModal'
import {
  createSemaforo3D,
  type Semaforo3DController,
  type Semaforo3DPhase,
} from '../lib/semaforo3d/engine'
import './jardin3d.css'

interface Semaforo3DProps {
  settings: AppSettings
  onHome: () => void
  onOpen2D: () => void
  onCompleted: () => void
  onStrategy: (id: string) => void
}

type Phase = Semaforo3DPhase

const WAIT_MS = [3500, 4500, 5500]
const GREEN_MS = [5500, 5200, 5000]
const TOTAL_ROUNDS = 3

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

/** "El semáforo de la calma" en 3D: un semáforo mágico en el jardín que tiñe la noche de rojo o verde. */
export default function Semaforo3D({
  settings,
  onHome,
  onOpen2D,
  onCompleted,
  onStrategy,
}: Semaforo3DProps) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [round, setRound] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [collected, setCollected] = useState(0)
  const [strategiesUsed, setStrategiesUsed] = useState<string[]>([])
  const [retryMessage, setRetryMessage] = useState('Cuando quieras, lo intentamos otra vez.')
  const [count, setCount] = useState<number | null>(null)
  const [breathOpen, setBreathOpen] = useState(false)
  const [breathReturn, setBreathReturn] = useState(false)

  const [sceneReady, setSceneReady] = useState(false)
  const [webglError, setWebglError] = useState(false)

  const hostRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<Semaforo3DController | null>(null)
  const tapRef = useRef<() => void>(() => {})
  const completedRef = useRef(false)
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
    let controller: Semaforo3DController | null = null
    try {
      controller = createSemaforo3D(host, {
        reducedMotion: reducedRef.current,
        onReady: () => setSceneReady(true),
        onContextLost: () => setWebglError(true),
        onSfx: (name) => playSfx(name, soundRef.current),
        onTap: () => tapRef.current(),
      })
      engineRef.current = controller
    } catch (error) {
      console.error('No se pudo iniciar el jardín 3D del semáforo:', error)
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

  // Sincroniza estado con la escena 3D
  useEffect(() => {
    const engine = engineRef.current
    if (!engine) return
    engine.update({ phase, round, collected })
  }, [phase, round, collected, sceneReady])

  useEffect(() => {
    if (phase !== 'waiting') return
    const timer = window.setTimeout(() => {
      setPhase('green')
      playSfx('sparkle', soundRef.current)
      playVoice('semaforo_ahora', voiceRef.current)
    }, WAIT_MS[Math.min(round, WAIT_MS.length - 1)])
    return () => window.clearTimeout(timer)
  }, [phase, round, attempt])

  useEffect(() => {
    if (phase !== 'green') return
    const timer = window.setTimeout(() => {
      setPhase('missed')
      playSfx('retry', soundRef.current)
      playVoice('semaforo_perdido', voiceRef.current)
    }, GREEN_MS[Math.min(round, GREEN_MS.length - 1)])
    return () => window.clearTimeout(timer)
  }, [phase, round, attempt])

  useEffect(() => {
    if (phase !== 'counting') return
    setCount(3)
    playSfx('tap', soundRef.current)
    const t1 = window.setTimeout(() => {
      setCount(2)
      playSfx('tap', soundRef.current)
    }, 800)
    const t2 = window.setTimeout(() => {
      setCount(1)
      playSfx('tap', soundRef.current)
    }, 1600)
    const t3 = window.setTimeout(() => {
      setCount(null)
      setRetryMessage('Contar hasta 3 te ayuda a esperar.')
      setPhase('retry')
    }, 2500)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
  }, [phase])

  const rememberStrategy = (id: string) => {
    onStrategy(id)
    setStrategiesUsed((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const startGame = () => {
    playSfx('tap', soundRef.current)
    setPhase('waiting')
    setRound(0)
    setAttempt((n) => n + 1)
    setCollected(0)
    setStrategiesUsed([])
    setCount(null)
    playVoice('semaforo_intro', voiceRef.current)
  }

  const handleTap = () => {
    if (phase === 'waiting') {
      playSfx('retry', soundRef.current)
      setPhase('early')
      playVoice('semaforo_temprano', voiceRef.current)
      return
    }
    if (phase === 'green') {
      playSfx('success', soundRef.current)
      setCollected((n) => n + 1)
      setPhase('success')
      playVoice('semaforo_logro', voiceRef.current)
    }
  }

  const chooseStrategy = (id: 'respirar' | 'contar' | 'decir_puedo') => {
    rememberStrategy(id)
    playSfx('tap', soundRef.current)
    if (id === 'respirar') {
      setBreathReturn(true)
      setBreathOpen(true)
    } else if (id === 'contar') {
      setRetryMessage('Contar hasta 3 te ayuda a esperar.')
      setPhase('counting')
    } else {
      setRetryMessage('Decir «¡puedo esperar!» te da fuerza por dentro.')
      setPhase('retry')
      playVoice('semaforo_decir', voiceRef.current)
    }
  }

  const retry = () => {
    playSfx('tap', soundRef.current)
    setPhase('waiting')
    setAttempt((n) => n + 1)
    playVoice('semaforo_respira', voiceRef.current)
  }

  const nextRound = () => {
    playSfx('tap', soundRef.current)
    if (round + 1 < TOTAL_ROUNDS) {
      setRound(round + 1)
      setPhase('waiting')
      setAttempt((n) => n + 1)
      playVoice('semaforo_siguiente', voiceRef.current)
    } else {
      setPhase('done')
      if (!completedRef.current) {
        completedRef.current = true
        onCompleted()
      }
      playSfx('success', soundRef.current)
      playVoice('semaforo_fin', voiceRef.current)
    }
  }

  const resetGame = () => {
    completedRef.current = false
    playSfx('tap', soundRef.current)
    setPhase('intro')
    setRound(0)
    setCollected(0)
    setStrategiesUsed([])
    setCount(null)
    setRetryMessage('Cuando quieras, lo intentamos otra vez.')
  }

  // El motor 3D llama a handleTap cuando tocas el semáforo
  tapRef.current = handleTap

  const isGo = phase === 'green'
  const isPlaying = phase === 'waiting' || phase === 'green'

  return (
    <section className="semaforo3d" aria-labelledby="semaforo3d-title">
      <div className={`t3d-stage ${sceneReady && !webglError ? 'is-ready' : ''}`}>
        <div ref={hostRef} className="t3d-canvas-host" />
        <div className="t3d-grade" aria-hidden="true" />

        {!sceneReady && !webglError && (
          <div className="t3d-loading" role="status">
            <span className="t3d-loading__spark" aria-hidden="true">
              ✦
            </span>
            <p>Encendiendo el semáforo del jardín…</p>
          </div>
        )}

        {webglError && (
          <div className="t3d-fallback" role="alert">
            <Lumi size={128} mood="calm" />
            <h1 id="semaforo3d-title" className="t3d-fallback__title">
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
                <p className="t3d-eyebrow">Esperar con calma · versión 3D</p>
                <h1 id="semaforo3d-title" className="t3d-title">
                  El semáforo de la calma
                </h1>
              </div>
              <div className="t3d-head__side">
                {phase !== 'intro' && phase !== 'done' && (
                  <div className="t3d-scores">
                    <span className="t3d-pill t3d-pill--coral" data-testid="semaforo3d-progress">
                      Luz {round + 1} de {TOTAL_ROUNDS}
                    </span>
                    <span className="t3d-pill t3d-pill--lumi" data-testid="semaforo3d-fireflies">
                      ✦ {collected}/{TOTAL_ROUNDS}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  className="t3d-mode-link"
                  onClick={onOpen2D}
                  data-testid="semaforo3d-open2d"
                >
                  Modo 2D
                </button>
              </div>
            </header>

            {phase === 'intro' && (
              <div className="t3d-sheet t3d-finish" data-testid="semaforo3d-intro">
                <p className="eyebrow eyebrow--ink">Esperar con calma</p>
                <h2 className="t3d-finish__title">El semáforo de la calma</h2>
                <p className="t3d-finish__text">
                  Cuando la luz esté roja, espera sin tocar. Cuando esté verde, toca el semáforo
                  o el botón. Si te apuras, no pasa nada: respiramos y volvemos a intentar.
                </p>
                <div className="t3d-finish__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--xl"
                    onClick={startGame}
                    data-testid="semaforo3d-start"
                  >
                    Empezar
                  </button>
                </div>
              </div>
            )}

            {isPlaying && (
              <div className="t3d-sheet t3d-semaforo-dock" data-testid="semaforo3d-controls">
                <div className="t3d-semaforo-info">
                  <div
                    className={`signal-card ${isGo ? 'signal-card--go' : 'signal-card--wait'}`}
                    aria-live="polite"
                    data-testid="semaforo3d-signal"
                  >
                    <span className="signal-card__icon" aria-hidden="true">
                      {isGo ? '👉' : '✋'}
                    </span>
                    <div>
                      <p className="signal-card__title">{isGo ? '¡AHORA!' : 'ESPERA'}</p>
                      <p className="signal-card__sub">
                        {isGo
                          ? 'La luz verde está encendida. ¡Toca el semáforo o el botón!'
                          : 'La luz roja está encendida. Espera sin tocar…'}
                      </p>
                    </div>
                  </div>
                  <p className="t3d-semaforo-help">
                    {isGo ? '¡Es tu momento!' : 'Lumi está esperando contigo. Respira despacio.'}
                  </p>
                </div>
                <button
                  type="button"
                  className={`semaforo-btn ${isGo ? 'is-go' : 'is-wait'}`}
                  onClick={handleTap}
                  aria-label={
                    isGo
                      ? 'Toca ahora: la luz verde está encendida'
                      : 'Botón para tocar cuando la luz esté verde'
                  }
                  data-testid="semaforo3d-tap"
                >
                  TOCA
                </button>
              </div>
            )}

            {phase === 'early' && (
              <div
                className="t3d-sheet t3d-calm"
                data-testid="semaforo3d-early"
              >
                <div
                  className="calm-inline calm-turn"
                  role="group"
                  aria-labelledby="semaforo3d-early-title"
                >
                  <div className="calm-inline__head">
                    <Lumi size={82} mood="wow" />
                    <div>
                      <h2 id="semaforo3d-early-title">Casi. La luz estaba roja.</h2>
                      <p>Esperar es difícil. ¿Qué te ayuda a esperar?</p>
                    </div>
                  </div>
                  <div className="choice-row">
                    <button
                      type="button"
                      className="choice-btn choice-btn--mint"
                      onClick={() => chooseStrategy('respirar')}
                      data-testid="semaforo3d-strategy-respirar"
                    >
                      <span className="choice-btn__icon" aria-hidden="true">
                        🌬️
                      </span>
                      Respirar con Lumi
                    </button>
                    <button
                      type="button"
                      className="choice-btn choice-btn--sun"
                      onClick={() => chooseStrategy('contar')}
                      data-testid="semaforo3d-strategy-contar"
                    >
                      <span className="choice-btn__icon" aria-hidden="true">
                        1️⃣
                      </span>
                      Contar hasta 3
                    </button>
                    <button
                      type="button"
                      className="choice-btn choice-btn--coral"
                      onClick={() => chooseStrategy('decir_puedo')}
                      data-testid="semaforo3d-strategy-decir"
                    >
                      <span className="choice-btn__icon" aria-hidden="true">
                        💪
                      </span>
                      Decir «¡puedo esperar!»
                    </button>
                  </div>
                </div>
              </div>
            )}

            {phase === 'counting' && (
              <div className="t3d-sheet t3d-count" aria-live="polite" data-testid="semaforo3d-counting">
                <p className="count-card__label">Cuenta conmigo…</p>
                <div className="count-card__number" key={count}>
                  {count}
                </div>
                <p className="count-card__hint">Respira mientras cuentas.</p>
              </div>
            )}

            {phase === 'retry' && (
              <div className="t3d-sheet t3d-moment" data-testid="semaforo3d-retry">
                <Lumi size={84} mood="calm" />
                <div className="t3d-moment__body">
                  <h2>{retryMessage}</h2>
                  <p>Vamos otra vez. Recuerda: primero espera la luz verde.</p>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={retry}
                    data-testid="semaforo3d-retry-btn"
                  >
                    Intentar otra vez
                  </button>
                </div>
              </div>
            )}

            {phase === 'missed' && (
              <div className="t3d-sheet t3d-moment" data-testid="semaforo3d-missed">
                <Lumi size={84} mood="happy" />
                <div className="t3d-moment__body">
                  <h2>Se acabó la luz verde.</h2>
                  <p>No pasa nada. A veces el tiempo se va volando. Lo intentamos otra vez.</p>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={retry}
                    data-testid="semaforo3d-missed-btn"
                  >
                    Intentar otra vez
                  </button>
                </div>
              </div>
            )}

            {phase === 'success' && (
              <div
                className="t3d-sheet t3d-moment t3d-moment--success"
                data-testid="semaforo3d-success"
              >
                <Lumi size={88} mood="cheer" />
                <div className="t3d-moment__body">
                  <h2>¡Lo lograste!</h2>
                  <p>Esperaste y tocaste a tiempo. Ganaste una luciérnaga.</p>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={nextRound}
                    data-testid="semaforo3d-next"
                  >
                    {round + 1 < TOTAL_ROUNDS ? 'Siguiente' : 'Terminar'}
                  </button>
                </div>
              </div>
            )}

            {phase === 'done' && (
              <div className="t3d-sheet t3d-finish" data-testid="semaforo3d-done">
                <p className="eyebrow eyebrow--ink">¡Tres luciérnagas!</p>
                <h2 className="t3d-finish__title">Practicaste esperar con calma</h2>
                <p className="t3d-finish__text">
                  Esperar no siempre es fácil. Lo intentaste, respiraste y volviste a probar.
                </p>
                <ul className="chips t3d-finish__chips">
                  <li className="chip">Esperé la luz verde</li>
                  {strategiesUsed.map((id) => (
                    <li key={id} className="chip chip--highlight">
                      {STRATEGY_LABELS[id] ?? id}
                    </li>
                  ))}
                </ul>
                <div className="t3d-finish__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={resetGame}
                    data-testid="semaforo3d-replay"
                  >
                    Jugar otra vez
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

      <BreathingModal
        open={breathOpen}
        settings={settings}
        context="Respirar con Lumi"
        onClose={() => {
          setBreathOpen(false)
          if (breathReturn) {
            setBreathReturn(false)
            setRetryMessage('Respirar despacio te ayuda a esperar.')
            setPhase('retry')
          }
        }}
      />
    </section>
  )
}
