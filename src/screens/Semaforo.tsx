import { useEffect, useRef, useState } from 'react'
import type { AppSettings } from '../types'
import { STRATEGY_LABELS } from '../data/rounds'
import { playSfx } from '../lib/audio'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from '../components/Lumi'
import { BreathingModal } from '../components/BreathingModal'

interface SemaforoProps {
  settings: AppSettings
  onHome: () => void
  onCompleted: () => void
  onStrategy: (id: string) => void
  onOpen3D?: () => void
}

type Phase =
  | 'intro'
  | 'waiting'
  | 'green'
  | 'early'
  | 'counting'
  | 'retry'
  | 'missed'
  | 'success'
  | 'done'

const WAIT_MS = [3500, 4500, 5500]
const GREEN_MS = [5500, 5200, 5000]
const TOTAL_ROUNDS = 3

export function Semaforo({ settings, onHome, onCompleted, onStrategy, onOpen3D }: SemaforoProps) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [round, setRound] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [collected, setCollected] = useState(0)
  const [strategiesUsed, setStrategiesUsed] = useState<string[]>([])
  const [retryMessage, setRetryMessage] = useState('Cuando quieras, lo intentamos otra vez.')
  const [count, setCount] = useState<number | null>(null)
  const [breathOpen, setBreathOpen] = useState(false)
  const [breathReturn, setBreathReturn] = useState(false)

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

  const light: 'off' | 'red' | 'green' =
    phase === 'waiting' || phase === 'early' || phase === 'counting' || phase === 'retry' || phase === 'missed'
      ? 'red'
      : phase === 'green'
        ? 'green'
        : 'off'

  return (
    <section className="screen game game--semaforo" aria-labelledby="semaforo-title">
      <div className="stage stage--semaforo">
        {phase === 'intro' && (
          <div className="game-intro" data-testid="semaforo-intro">
            <div className="game-intro__art">
              <Lumi size={150} mood="happy" className="lumi-float" title="Lumi te acompaña" />
            </div>
            <p className="eyebrow eyebrow--ink">Esperar con calma</p>
            <h1 id="semaforo-title" className="game-title game-title--xl">
              El semáforo de la calma
            </h1>
            <p className="game-sub game-sub--center">
              Cuando la luz esté <strong>roja</strong>, espera sin tocar. Cuando esté{' '}
              <strong>verde</strong>, toca el botón. Si te apuras, no pasa nada: respiramos y
              volvemos a intentar.
            </p>
            <div className="game-intro__actions">
              <button type="button" className="btn btn--primary btn--xl" onClick={startGame} data-testid="semaforo-start">
                Empezar
              </button>
            </div>
            {onOpen3D && (
              <button
                type="button"
                className="link-btn link-btn--ink"
                style={{ marginTop: 12 }}
                onClick={onOpen3D}
                data-testid="open-3d-semaforo"
              >
                ✨ Volver al 3D
              </button>
            )}
          </div>
        )}

        {(phase === 'waiting' || phase === 'green') && (
          <>
            <header className="game-head">
              <div>
                <p className="eyebrow eyebrow--ink">Esperar con calma</p>
                <h1 id="semaforo-title" className="game-title">
                  El semáforo de la calma
                </h1>
              </div>
              <div className="game-head__side">
                <div className="game-head__score">
                  <span className="score-pill score-pill--coral" data-testid="semaforo-progress">
                    Luz {round + 1} de {TOTAL_ROUNDS}
                  </span>
                  <span className="score-pill score-pill--lumi" data-testid="semaforo-fireflies">
                    ✦ {collected}/{TOTAL_ROUNDS}
                  </span>
                </div>
                {onOpen3D && (
                  <button
                    type="button"
                    className="turnos3d-link"
                    onClick={onOpen3D}
                    data-testid="open-3d-semaforo"
                  >
                    <span aria-hidden="true">✨</span> Volver al 3D
                  </button>
                )}
              </div>
            </header>

            <div className="semaforo-layout">
              <div className={`traffic traffic--${light}`} aria-hidden="true">
                <div className="traffic__body">
                  <div className={`traffic__bulb traffic__bulb--red ${light === 'red' ? 'is-on' : ''}`} />
                  <div className="traffic__bulb traffic__bulb--amber" />
                  <div className={`traffic__bulb traffic__bulb--green ${light === 'green' ? 'is-on' : ''}`} />
                </div>
                <div className="traffic__pole" />
                <Lumi
                  size={96}
                  mood={phase === 'green' ? 'cheer' : 'calm'}
                  className="traffic__buddy"
                />
              </div>

              <div className="semaforo-side">
                <div
                  className={`signal-card ${phase === 'green' ? 'signal-card--go' : 'signal-card--wait'}`}
                  aria-live="polite"
                  data-testid="semaforo-signal"
                >
                  <span className="signal-card__icon" aria-hidden="true">
                    {phase === 'green' ? '👉' : '✋'}
                  </span>
                  <div>
                    <p className="signal-card__title">{phase === 'green' ? '¡AHORA!' : 'ESPERA'}</p>
                    <p className="signal-card__sub">
                      {phase === 'green'
                        ? 'La luz verde está encendida. ¡Toca el botón!'
                        : 'La luz roja está encendida. Espera sin tocar…'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className={`semaforo-btn ${phase === 'green' ? 'is-go' : 'is-wait'}`}
                  onClick={handleTap}
                  aria-label={
                    phase === 'green'
                      ? 'Toca ahora: la luz verde está encendida'
                      : 'Botón para tocar cuando la luz esté verde'
                  }
                  data-testid="semaforo-tap"
                >
                  TOCA
                </button>
                <p className="helper helper--center">
                  {phase === 'green' ? '¡Es tu momento!' : 'Lumi está esperando contigo.'}
                </p>
              </div>
            </div>
          </>
        )}

        {phase === 'early' && (
          <div className="calm-inline calm-inline--wide" role="group" aria-labelledby="semaforo-early-title" data-testid="semaforo-early">
            <div className="calm-inline__head">
              <Lumi size={82} mood="wow" />
              <div>
                <h2 id="semaforo-early-title">Casi. La luz estaba roja.</h2>
                <p>Esperar es difícil. ¿Qué te ayuda a esperar?</p>
              </div>
            </div>
            <div className="choice-row">
              <button
                type="button"
                className="choice-btn choice-btn--mint"
                onClick={() => chooseStrategy('respirar')}
                data-testid="semaforo-strategy-respirar"
              >
                <span className="choice-btn__icon" aria-hidden="true">🌬️</span>
                Respirar con Lumi
              </button>
              <button
                type="button"
                className="choice-btn choice-btn--sun"
                onClick={() => chooseStrategy('contar')}
                data-testid="semaforo-strategy-contar"
              >
                <span className="choice-btn__icon" aria-hidden="true">1️⃣</span>
                Contar hasta 3
              </button>
              <button
                type="button"
                className="choice-btn choice-btn--coral"
                onClick={() => chooseStrategy('decir_puedo')}
                data-testid="semaforo-strategy-decir"
              >
                <span className="choice-btn__icon" aria-hidden="true">💪</span>
                Decir «¡puedo esperar!»
              </button>
            </div>
          </div>
        )}

        {phase === 'counting' && (
          <div className="count-card" aria-live="polite" data-testid="semaforo-counting">
            <p className="count-card__label">Cuenta conmigo…</p>
            <div className="count-card__number" key={count}>
              {count}
            </div>
            <p className="count-card__hint">Respira mientras cuentas.</p>
          </div>
        )}

        {phase === 'retry' && (
          <div className="retry-card" data-testid="semaforo-retry">
            <Lumi size={96} mood="calm" />
            <h2>{retryMessage}</h2>
            <p>Vamos otra vez. Recuerda: primero espera la luz verde.</p>
            <button type="button" className="btn btn--primary btn--xl" onClick={retry} data-testid="semaforo-retry-btn">
              Intentar otra vez
            </button>
          </div>
        )}

        {phase === 'missed' && (
          <div className="retry-card" data-testid="semaforo-missed">
            <Lumi size={96} mood="happy" />
            <h2>Se acabó la luz verde.</h2>
            <p>No pasa nada. A veces el tiempo se va volando. Lo intentamos otra vez.</p>
            <button type="button" className="btn btn--primary btn--xl" onClick={retry} data-testid="semaforo-missed-btn">
              Intentar otra vez
            </button>
          </div>
        )}

        {phase === 'success' && (
          <div className="retry-card retry-card--success" data-testid="semaforo-success">
            <div className="success-pop" aria-hidden="true">
              ✦
            </div>
            <Lumi size={108} mood="cheer" />
            <h2>¡Lo lograste!</h2>
            <p>Esperaste y tocaste a tiempo. Ganaste una luciérnaga.</p>
            <button type="button" className="btn btn--primary btn--xl" onClick={nextRound} data-testid="semaforo-next">
              {round + 1 < TOTAL_ROUNDS ? 'Siguiente' : 'Terminar'}
            </button>
          </div>
        )}

        {phase === 'done' && (
          <div className="finish" data-testid="semaforo-done">
            <div className="finish__art">
              <Lumi size={170} mood="cheer" className="lumi-float" title="Lumi celebrando" />
            </div>
            <p className="eyebrow eyebrow--ink">¡Tres luciérnagas!</p>
            <h1 id="semaforo-title" className="finish__title">
              Practicaste esperar con calma
            </h1>
            <p className="finish__text">
              Esperar no siempre es fácil. Lo intentaste, respiraste y volviste a probar.
            </p>
            <ul className="chips">
              <li className="chip">Esperé la luz verde</li>
              {strategiesUsed.map((id) => (
                <li key={id} className="chip chip--highlight">
                  {STRATEGY_LABELS[id] ?? id}
                </li>
              ))}
            </ul>
            <div className="finish__actions">
              <button type="button" className="btn btn--primary" onClick={resetGame} data-testid="semaforo-replay">
                Jugar otra vez
              </button>
              {onOpen3D && (
                <button type="button" className="btn btn--quiet" onClick={onOpen3D} data-testid="open-3d-semaforo">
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
