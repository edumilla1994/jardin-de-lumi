import { useEffect, useRef, useState } from 'react'
import type { EmotionId } from '../../types'
import { EMOTIONS } from '../../data/emotions'
import { playSfx } from '../../lib/audio'
import { EmotionFace } from '../EmotionFace'
import type { MiniGameComponentProps } from './types'

interface MemoryCard {
  key: string
  emotion: EmotionId
}

const PAIRS: EmotionId[] = ['alegria', 'calma', 'sorpresa']

function shuffledDeck(): MemoryCard[] {
  const deck: MemoryCard[] = PAIRS.flatMap((emotion) => [
    { key: `${emotion}-a`, emotion },
    { key: `${emotion}-b`, emotion },
  ])
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

/** Micro-juego de memoria: encuentra las tres parejas de emociones. */
export function MemoryCards({ sound, reducedMotion, onDone }: MiniGameComponentProps) {
  const [cards] = useState<MemoryCard[]>(() => shuffledDeck())
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [misses, setMisses] = useState(0)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  const reducedDelay = (ms: number) => (reducedMotion ? Math.round(ms * 0.55) : ms)

  const flip = (index: number) => {
    if (busy || matched.includes(index) || flipped.includes(index)) return
    playSfx('tap', sound)
    if (flipped.length === 0) {
      setFlipped([index])
      return
    }
    const first = flipped[0]
    const pair = [first, index]
    setFlipped(pair)
    setBusy(true)
    if (cards[first].emotion === cards[index].emotion) {
      later(() => {
        const nextMatched = [...matched, ...pair]
        setMatched(nextMatched)
        setFlipped([])
        setBusy(false)
        playSfx('soft', sound)
        if (nextMatched.length === cards.length) {
          const note =
            misses === 0
              ? 'Encontró las 3 parejas de emociones al primer intento'
              : `Encontró las 3 parejas de emociones (${misses} ${misses === 1 ? 'intento fallido' : 'intentos fallidos'})`
          later(() => onDone(note), 520)
        }
      }, reducedDelay(340))
    } else {
      setMisses((n) => n + 1)
      later(() => {
        setFlipped([])
        setBusy(false)
        playSfx('retry', sound)
      }, reducedDelay(880))
    }
  }

  return (
    <div className="mg-memory" data-testid="mini-memory">
      <h2 className="mg-title">Encuentra las parejas</h2>
      <p className="mg-lead">Toca dos cartas iguales</p>
      <div className="mg-memory__grid" role="group" aria-label="Cartas de emociones">
        {cards.map((card, index) => {
          const faceUp = flipped.includes(index) || matched.includes(index)
          const isMatched = matched.includes(index)
          const label = faceUp ? EMOTIONS[card.emotion].label : `Carta ${index + 1}`
          return (
            <button
              key={card.key}
              type="button"
              className={`mg-card ${faceUp ? 'is-flipped' : ''} ${isMatched ? 'is-matched' : ''}`}
              onClick={() => flip(index)}
              disabled={busy || isMatched}
              aria-label={label}
              data-testid={`mini-memory-card-${index}`}
              data-emotion={card.emotion}
            >
              <span className="mg-card__inner">
                <span className="mg-card__face mg-card__back" aria-hidden="true">
                  <span>✦</span>
                </span>
                <span className="mg-card__face mg-card__front">
                  <EmotionFace emotion={card.emotion} size={58} />
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
