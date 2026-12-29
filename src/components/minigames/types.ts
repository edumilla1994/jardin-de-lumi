export type MiniGameKind = 'memory' | 'dice' | 'choice' | 'simon'

export interface MiniGameComponentProps {
  sound: boolean
  reducedMotion: boolean
  /** Nota breve para la Guía (se guarda con el prefijo del juego). */
  onDone: (note: string) => void
}

export interface ChoiceCardProps extends MiniGameComponentProps {
  onHome: () => void
}
