import type {
  AppEvent,
  AppSettings,
  AppStats,
  EmotionId,
  Intensity,
  SelfCheck,
  StoredState,
} from '../types'

const STORAGE_KEY = 'jardin-de-lumi-v1'

export const DEFAULT_SETTINGS: AppSettings = {
  sound: true,
  voice: true,
}

export function createDefaultStats(): AppStats {
  return {
    fireflies: 0,
    turnosCompleted: 0,
    emocionesCompleted: 0,
    emocionesRounds: 0,
    emocionesFirstTry: 0,
    emocionesHints: 0,
    semaforoCompleted: 0,
    strategies: {},
    selfChecks: [],
    events: [],
  }
}

export function createDefaultState(): StoredState {
  return { settings: { ...DEFAULT_SETTINGS }, stats: createDefaultStats() }
}

const EMOTION_IDS = new Set<EmotionId>([
  'alegria',
  'tristeza',
  'enojo',
  'miedo',
  'sorpresa',
  'calma',
])

const INTENSITIES = new Set<Intensity>(['poca', 'media', 'mucha'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function cleanSelfChecks(raw: unknown): SelfCheck[] {
  if (!Array.isArray(raw)) return []
  const out: SelfCheck[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    const emotions = Array.isArray(item.emotions)
      ? item.emotions.filter(
          (e): e is EmotionId => typeof e === 'string' && EMOTION_IDS.has(e as EmotionId),
        )
      : []
    const intensity = typeof item.intensity === 'string' && INTENSITIES.has(item.intensity as Intensity)
      ? (item.intensity as Intensity)
      : null
    if (emotions.length === 0 || !intensity) continue
    out.push({
      emotions,
      intensity,
      at: typeof item.at === 'string' ? item.at : new Date().toISOString(),
    })
  }
  return out.slice(-12)
}

function cleanEvents(raw: unknown): AppEvent[] {
  if (!Array.isArray(raw)) return []
  const games = new Set(['turnos', 'emociones', 'semaforo', 'calma'])
  const out: AppEvent[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    const game = typeof item.game === 'string' && games.has(item.game) ? item.game : 'calma'
    const label = typeof item.label === 'string' ? item.label.slice(0, 140) : ''
    if (!label) continue
    out.push({
      game: game as AppEvent['game'],
      label,
      at: typeof item.at === 'string' ? item.at : new Date().toISOString(),
    })
  }
  return out.slice(-25)
}

/** Carga el estado guardado en esta tablet; si algo está corrupto, vuelve a valores seguros. */
export function loadState(): StoredState {
  const base = createDefaultState()
  if (typeof window === 'undefined') return base
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return base

    if (isRecord(parsed.settings)) {
      base.settings.sound = typeof parsed.settings.sound === 'boolean' ? parsed.settings.sound : true
      base.settings.voice = typeof parsed.settings.voice === 'boolean' ? parsed.settings.voice : true
    }

    if (isRecord(parsed.stats)) {
      const s = parsed.stats
      base.stats.fireflies = Math.max(0, Math.floor(asNumber(s.fireflies)))
      base.stats.turnosCompleted = Math.max(0, Math.floor(asNumber(s.turnosCompleted)))
      base.stats.emocionesCompleted = Math.max(0, Math.floor(asNumber(s.emocionesCompleted)))
      base.stats.emocionesRounds = Math.max(0, Math.floor(asNumber(s.emocionesRounds)))
      base.stats.emocionesFirstTry = Math.max(0, Math.floor(asNumber(s.emocionesFirstTry)))
      base.stats.emocionesHints = Math.max(0, Math.floor(asNumber(s.emocionesHints)))
      base.stats.semaforoCompleted = Math.max(0, Math.floor(asNumber(s.semaforoCompleted)))
      if (isRecord(s.strategies)) {
        for (const [key, value] of Object.entries(s.strategies)) {
          if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
            base.stats.strategies[key] = Math.floor(value)
          }
        }
      }
      base.stats.selfChecks = cleanSelfChecks(s.selfChecks)
      base.stats.events = cleanEvents(s.events)
    }
    return base
  } catch {
    return base
  }
}

export function saveState(state: StoredState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Si el navegador bloquea localStorage (modo privado), la app sigue funcionando en memoria.
  }
}

export function newEvent(game: AppEvent['game'], label: string): AppEvent {
  return { game, label, at: new Date().toISOString() }
}
