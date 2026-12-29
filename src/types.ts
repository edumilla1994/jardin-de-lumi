export type Screen =
  | 'home'
  | 'turnos'
  | 'turnos3d'
  | 'emociones'
  | 'emociones3d'
  | 'semaforo'
  | 'semaforo3d'
  | 'guia'

export type EmotionId = 'alegria' | 'tristeza' | 'enojo' | 'miedo' | 'sorpresa' | 'calma'

export type Intensity = 'poca' | 'media' | 'mucha'

export interface SelfCheck {
  emotions: EmotionId[]
  intensity: Intensity
  at: string
}

export interface AppEvent {
  game: 'turnos' | 'emociones' | 'semaforo' | 'calma'
  label: string
  at: string
}

export interface AppStats {
  fireflies: number
  turnosCompleted: number
  emocionesCompleted: number
  emocionesRounds: number
  emocionesFirstTry: number
  emocionesHints: number
  semaforoCompleted: number
  strategies: Record<string, number>
  selfChecks: SelfCheck[]
  events: AppEvent[]
}

export interface AppSettings {
  sound: boolean
  voice: boolean
}

export interface StoredState {
  settings: AppSettings
  stats: AppStats
}
