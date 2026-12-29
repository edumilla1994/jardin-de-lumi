import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppSettings, EmotionId } from '../types'
import { EMOTIONS, EMOTION_IDS } from '../data/emotions'
import { playSfx } from '../lib/audio'
import { playVoice, stopVoice } from '../lib/voice'
import { Lumi } from '../components/Lumi'
import { EmotionFace } from '../components/EmotionFace'
import { BreathingModal } from '../components/BreathingModal'

interface TurnosProps {
  settings: AppSettings
  onHome: () => void
  onCompleted: () => void
  onStrategy: (id: string) => void
  onOpen3D?: () => void
}

const GOAL = 10
const STONES: { x: number; y: number }[] = [
  { x: 78, y: 288 },
  { x: 164, y: 252 },
  { x: 250, y: 268 },
  { x: 338, y: 224 },
  { x: 430, y: 238 },
  { x: 520, y: 190 },
  { x: 610, y: 200 },
  { x: 700, y: 148 },
  { x: 792, y: 154 },
  { x: 872, y: 112 },
  { x: 940, y: 92 },
]
const CHILD_STEPS = [2, 1, 2, 1, 2, 1, 2, 1, 2, 1]
const LUMI_STEPS = [2, 2, 1, 1, 2, 1, 2, 1, 2, 1]

type Turn = 'child' | 'lumi'
type Phase =
  | 'child-ready'
  | 'lumi-prompt'
  | 'lumi-moving'
  | 'calm'
  | 'calm-emotion'
  | 'finished'

function stonesPath(): string {
  return STONES.map((s, i) => `${i === 0 ? 'M' : 'L'} ${s.x} ${s.y}`).join(' ')
}

export function Turnos({ settings, onHome, onCompleted, onStrategy, onOpen3D }: TurnosProps) {
  const [childPos, setChildPos] = useState(0)
  const [lumiPos, setLumiPos] = useState(0)
  const [turn, setTurn] = useState<Turn>('child')
  const [phase, setPhase] = useState<Phase>('child-ready')
  const [childTurn, setChildTurn] = useState(0)
  const [lumiTurn, setLumiTurn] = useState(0)
  const [calmEventDone, setCalmEventDone] = useState(false)
  const [calmUsed, setCalmUsed] = useState(false)
  const [calmPicked, setCalmPicked] = useState<EmotionId | null>(null)
  const [breathOpen, setBreathOpen] = useState(false)
  const [breathReturn, setBreathReturn] = useState(false)
  const [lastMove, setLastMove] = useState<'child' | 'lumi' | null>(null)

  const timers = useRef<number[]>([])
  const positionsRef = useRef({ child: 0, lumi: 0 })
  const completedRef = useRef(false)
  const voiceRef = useRef(settings.voice)

  useEffect(() => {
    voiceRef.current = settings.voice
  }, [settings.voice])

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

  const handleChildMove = () => {
    if (phase !== 'child-ready') return
    const step = CHILD_STEPS[Math.min(childTurn, CHILD_STEPS.length - 1)]
    const nextChild = Math.min(GOAL, childPos + step)
    setChildPos(nextChild)
    setChildTurn((n) => n + 1)
    setLastMove('child')
    playSfx('tap', settings.sound)
    if (nextChild >= GOAL && lumiPos >= GOAL) {
      schedule(() => finishGame(), 500)
    } else {
      setTurn('lumi')
      setPhase('lumi-prompt')
    }
  }

  const handleLumiTurn = () => {
    if (phase !== 'lumi-prompt') return
    const step = LUMI_STEPS[Math.min(lumiTurn, LUMI_STEPS.length - 1)]
    const nextLumi = Math.min(GOAL, lumiPos + step)
    setLumiPos(nextLumi)
    setLumiTurn((n) => n + 1)
    setLastMove('lumi')
    setPhase('lumi-moving')
    playSfx('whoosh', settings.sound)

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
    playSfx('tap', settings.sound)
  }

  const childOnStone = STONES[childPos]
  const lumiOnStone = STONES[lumiPos]
  const trailPath = stonesPath()

  return (
    <section className="screen game game--turnos" aria-labelledby="turnos-title">
      <div className="stage stage--turnos">
        {phase === 'finished' ? (
          <div className="finish" data-testid="turnos-finish">
            <div className="finish__art">
              <Lumi size={170} mood="cheer" className="lumi-float" title="Lumi celebrando" />
            </div>
            <p className="eyebrow eyebrow--ink">¡Lo lograron juntos!</p>
            <h1 id="turnos-title" className="finish__title">
              Llegaron a la colina
            </h1>
            <p className="finish__text">
              Esperaste tu turno, se lo diste a Lumi y siguieron aunque fue difícil.
            </p>
            <ul className="chips">
              <li className="chip">Esperé mi turno</li>
              <li className="chip">Le di el turno a Lumi</li>
              {calmUsed && <li className="chip chip--highlight">Usé una estrategia de calma</li>}
            </ul>
            <div className="finish__actions">
              <button type="button" className="btn btn--primary" onClick={resetGame} data-testid="turnos-replay">
                Jugar otra vez
              </button>
              <button type="button" className="btn btn--quiet" onClick={onHome}>
                Volver al jardín
              </button>
            </div>
          </div>
        ) : (
          <>
            <header className="game-head">
              <div>
                <p className="eyebrow eyebrow--ink">Juego de turnos</p>
                <h1 id="turnos-title" className="game-title">
                  Turnos con Lumi
                </h1>
                <p className="game-sub">
                  Llegar a la colina es un trabajo en equipo: primero uno, luego el otro.
                </p>
              </div>
              <div className="game-head__side">
                <div className="game-head__score" data-testid="turn-positions">
                  <span className="score-pill score-pill--child">Tú: {childPos}/10</span>
                  <span className="score-pill score-pill--lumi">Lumi: {lumiPos}/10</span>
                </div>
                {onOpen3D && (
                  <button
                    type="button"
                    className="turnos3d-link"
                    onClick={onOpen3D}
                    data-testid="open-turnos3d"
                  >
                    <span aria-hidden="true">✨</span>
                    Volver al 3D
                  </button>
                )}
              </div>
            </header>

            <div
              className={`turn-banner turn-banner--${turn} ${phase === 'lumi-moving' ? 'is-moving' : ''}`}
              aria-live="polite"
              data-testid="turn-banner"
            >
              <span className="turn-banner__dot" aria-hidden="true" />
              <span className="turn-banner__text">
                {phase === 'lumi-moving'
                  ? 'Lumi está moviendo su ficha…'
                  : turn === 'child'
                    ? '¡TU TURNO!'
                    : 'TURNO DE LUMI'}
              </span>
              <span className="turn-banner__sub">
                {lastMove === 'child'
                  ? 'Avanzaste por el sendero'
                  : lastMove === 'lumi'
                    ? 'Lumi avanzó por el sendero'
                    : 'Empieza el juego'}
              </span>
            </div>

            {phase !== 'calm' && phase !== 'calm-emotion' && (
            <div className="turn-board">
              <svg
                className="turn-board__svg"
                viewBox="0 0 1000 360"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="turn-board-bg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EAF8F1" />
                    <stop offset="100%" stopColor="#D4EFE0" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="1000" height="360" rx="30" fill="url(#turn-board-bg)" />
                <path
                  d="M0 305 C180 268 330 318 520 286 C700 256 830 226 1000 208 L1000 360 L0 360 Z"
                  fill="#BFE8D1"
                  opacity="0.85"
                />
                <path
                  d="M760 205 C810 140 900 118 1000 128 L1000 320 C920 306 840 286 760 252 Z"
                  fill="#9BDDBB"
                />
                <path
                  d={trailPath}
                  fill="none"
                  stroke="#2A8064"
                  strokeWidth="5"
                  strokeDasharray="1 16"
                  strokeLinecap="round"
                  opacity="0.55"
                />
                {STONES.map((stone, i) => {
                  const reachedByChild = i <= childPos
                  const reachedByLumi = i <= lumiPos
                  const lit = reachedByChild || reachedByLumi
                  return (
                    <g key={i}>
                      <ellipse
                        cx={stone.x}
                        cy={stone.y + 4}
                        rx={27}
                        ry={17}
                        fill={lit ? '#FFD96A' : '#FFFDF7'}
                        stroke={lit ? '#B87E12' : '#2A8064'}
                        strokeWidth="3.5"
                        opacity={lit ? 0.95 : 1}
                      />
                      <text
                        x={stone.x}
                        y={stone.y + 10}
                        textAnchor="middle"
                        fontFamily="Fredoka, Nunito, sans-serif"
                        fontSize="18"
                        fontWeight="700"
                        fill={lit ? '#5C4308' : '#2B6B58'}
                      >
                        {i === 0 ? '★' : i}
                      </text>
                    </g>
                  )
                })}
                <g>
                  <path d="M948 86 L948 34" stroke="#1E5C4C" strokeWidth="6" strokeLinecap="round" />
                  <path d="M950 36 L990 47 L950 60 Z" fill="#FF8370" />
                  <circle cx="948" cy="34" r="6" fill="#FFC857" />
                </g>
                <g fill="#2A8064" opacity="0.55">
                  <path d="M42 236 q8 -18 16 0 M52 236 q6 -13 12 0" fill="none" stroke="#2A8064" strokeWidth="4" strokeLinecap="round" />
                  <path d="M610 314 q8 -18 16 0 M620 314 q6 -13 12 0" fill="none" stroke="#2A8064" strokeWidth="4" strokeLinecap="round" />
                </g>
                <g>
                  <circle cx="188" cy="182" r="7" fill="#FFC857" />
                  <circle cx="188" cy="182" r="2.5" fill="#FFF7D6" />
                  <circle cx="694" cy="86" r="5" fill="#FFFFFF" opacity="0.85" />
                  <circle cx="470" cy="84" r="4" fill="#FFFFFF" opacity="0.7" />
                </g>
              </svg>

              <div
                className="token token--child"
                style={{ left: `${(childOnStone.x / 1000) * 100}%`, top: `${(childOnStone.y / 360) * 100}%` }}
                data-testid="token-child"
              >
                <span className="token__bubble token__bubble--child">
                  <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
                    <circle cx="24" cy="24" r="19" fill="#FFC857" stroke="#1F3B35" strokeWidth="3" />
                    <circle cx="18" cy="21" r="2.4" fill="#1F3B35" />
                    <circle cx="30" cy="21" r="2.4" fill="#1F3B35" />
                    <path d="M18 29 Q24 35 30 29" fill="none" stroke="#1F3B35" strokeWidth="2.6" strokeLinecap="round" />
                    <circle cx="14" cy="27" r="3" fill="#FF8370" opacity="0.5" />
                    <circle cx="34" cy="27" r="3" fill="#FF8370" opacity="0.5" />
                  </svg>
                </span>
                <span className="token__label">Tú</span>
              </div>

              <div
                className="token token--lumi"
                style={{ left: `${(lumiOnStone.x / 1000) * 100}%`, top: `${(lumiOnStone.y / 360) * 100}%` }}
                data-testid="token-lumi"
              >
                <span className="token__bubble token__bubble--lumi">
                  <Lumi size={44} mood="happy" />
                </span>
                <span className="token__label token__label--lumi">Lumi</span>
              </div>
            </div>
            )}

            {phase === 'calm' && (
              <div className="calm-inline calm-turn" role="group" aria-labelledby="turnos-calm-title" data-testid="turnos-calm">
                <div className="calm-inline__head">
                  <Lumi size={82} mood="wow" />
                  <div>
                    <h2 id="turnos-calm-title">A veces Lumi se adelanta…</h2>
                    <p>
                      No es tu turno todavía. ¿Qué puedes hacer si eso te da impaciencia o enojo?
                    </p>
                  </div>
                </div>
                <div className="choice-row">
                  <button
                    type="button"
                    className="choice-btn choice-btn--mint"
                    onClick={() => chooseCalm('respirar')}
                    data-testid="calm-respirar"
                  >
                    <span className="choice-btn__icon" aria-hidden="true">🌬️</span>
                    Respirar con Lumi
                  </button>
                  <button
                    type="button"
                    className="choice-btn choice-btn--sun"
                    onClick={() => chooseCalm('nombrar_emocion')}
                    data-testid="calm-nombrar"
                  >
                    <span className="choice-btn__icon" aria-hidden="true">💬</span>
                    Decir cómo me siento
                  </button>
                  <button
                    type="button"
                    className="choice-btn choice-btn--coral"
                    onClick={() => chooseCalm('esperar')}
                    data-testid="calm-esperar"
                  >
                    <span className="choice-btn__icon" aria-hidden="true">🌱</span>
                    Esperar y seguir
                  </button>
                </div>
              </div>
            )}

            {phase === 'calm-emotion' && (
              <div className="calm-inline calm-turn" role="group" aria-labelledby="turnos-emotion-title" data-testid="turnos-calm-emotion">
                {calmPicked ? (
                  <>
                    <div className="calm-inline__head">
                      <EmotionFace emotion={calmPicked} size={86} title={EMOTIONS[calmPicked].label} />
                      <div>
                        <h2 id="turnos-emotion-title">Gracias por decirlo</h2>
                        <p>
                          Sentir {EMOTIONS[calmPicked].label.toLowerCase()} está bien. Nombrar lo
                          que sentimos nos ayuda a entenderlo.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={finishCalm}
                      data-testid="calm-emotion-continue"
                    >
                      Seguir jugando
                    </button>
                  </>
                ) : (
                  <>
                    <div className="calm-inline__head">
                      <Lumi size={70} mood="calm" />
                      <div>
                        <h2 id="turnos-emotion-title">¿Cómo te sientes ahora?</h2>
                        <p>Toca la emoción que más se parezca a lo que sientes.</p>
                      </div>
                    </div>
                    <div className="emotion-picker" role="group" aria-label="Elige cómo te sientes">
                      {EMOTION_IDS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          className="emotion-mini"
                          onClick={() => pickCalmEmotion(id)}
                          data-testid={`calm-emotion-${id}`}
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

            <div className="turn-action">
              {phase === 'child-ready' && (
                <>
                  <button
                    type="button"
                    className="btn btn--primary btn--xl"
                    onClick={handleChildMove}
                    data-testid="turn-child-move"
                  >
                    Avanzar
                  </button>
                  <p className="helper">
                    {childTurn === 0
                      ? 'Toca el botón para avanzar. Luego le tocará a Lumi.'
                      : '¡Es tu turno! Toca el botón para avanzar.'}
                  </p>
                </>
              )}

              {phase === 'lumi-prompt' && (
                <>
                  <button
                    type="button"
                    className="btn btn--lumi btn--xl"
                    onClick={handleLumiTurn}
                    data-testid="turn-lumi-prompt"
                  >
                    {childPos >= GOAL ? '¡Vamos, Lumi!' : '¡Te toca, Lumi!'}
                  </button>
                  <p className="helper">
                    Dilo en voz alta:{' '}
                    <strong>{childPos >= GOAL ? '«¡Vamos, Lumi!»' : '«¡Te toca, Lumi!»'}</strong>
                  </p>
                </>
              )}

              {phase === 'lumi-moving' && (
                <p className="turn-wait" aria-live="polite">
                  Lumi está moviendo su ficha… espera un momento.
                </p>
              )}
            </div>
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
