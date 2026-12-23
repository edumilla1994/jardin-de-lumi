import type { EmotionId, Intensity } from '../types'

export interface EmotionRound {
  id: string
  emotion: EmotionId
  situation: string
  hint: string
  feedback: string
  options: EmotionId[]
}

export const EMOTION_ROUNDS: EmotionRound[] = [
  {
    id: 'helado',
    emotion: 'tristeza',
    situation: 'A Mateo se le cayó su helado al suelo.',
    hint: 'Mira su boca hacia abajo y la lagrimita.',
    feedback:
      'Mateo se siente triste. Es normal sentirse triste cuando algo que queríamos se pierde.',
    options: ['alegria', 'tristeza', 'enojo', 'calma'],
  },
  {
    id: 'regalo',
    emotion: 'alegria',
    situation: 'Lucía abrió el regalo que tanto quería.',
    hint: 'Mira sus ojos y su sonrisa grande.',
    feedback:
      'Lucía se siente alegre. La alegría nos da ganas de sonreír y compartir con otros.',
    options: ['sorpresa', 'alegria', 'miedo', 'tristeza'],
  },
  {
    id: 'torre',
    emotion: 'enojo',
    situation: 'Alguien empujó a Sofi y se le cayó la torre que estaba armando.',
    hint: 'Mira sus cejas hacia abajo y su boca apretada.',
    feedback:
      'Sofi se siente enojada. El enojo aparece cuando algo nos parece injusto. Puede respirar y decir: «me molesta».',
    options: ['calma', 'miedo', 'enojo', 'alegria'],
  },
  {
    id: 'ruido',
    emotion: 'miedo',
    situation: 'Tomás escuchó un ruido muy fuerte mientras estaba en su cuarto.',
    hint: 'Mira sus ojos muy abiertos y la gotita de sudor.',
    feedback:
      'Tomás se siente con miedo. El miedo nos avisa cuando algo parece peligroso. Puede pedir compañía.',
    options: ['sorpresa', 'tristeza', 'alegria', 'miedo'],
  },
  {
    id: 'fiesta',
    emotion: 'sorpresa',
    situation: 'A Lumi le prepararon una fiesta sin avisarle.',
    hint: 'Mira sus ojos redondos y su boca en forma de «o».',
    feedback:
      'Lumi se siente sorprendido. La sorpresa llega cuando algo inesperado pasa.',
    options: ['miedo', 'sorpresa', 'enojo', 'calma'],
  },
  {
    id: 'nubes',
    emotion: 'calma',
    situation: 'Elena respiró despacio y miró las nubes por la ventana.',
    hint: 'Mira sus ojos cerrados y su sonrisa tranquila.',
    feedback:
      'Elena se siente en calma. La calma aparece cuando el cuerpo está tranquilo y respiramos despacio.',
    options: ['alegria', 'tristeza', 'sorpresa', 'calma'],
  },
]

export const INTENSITY_OPTIONS: { id: Intensity; label: string; helper: string }[] = [
  { id: 'poca', label: 'Poquito', helper: 'como una semillita' },
  { id: 'media', label: 'Bastante', helper: 'como una flor abierta' },
  { id: 'mucha', label: 'Mucho', helper: 'como un sol grande' },
]

export const INTENSITY_LABEL: Record<Intensity, string> = {
  poca: 'poquito',
  media: 'bastante',
  mucha: 'mucho',
}

export const STRATEGY_LABELS: Record<string, string> = {
  respirar: 'Respirar con Lumi',
  contar: 'Contar hasta 3',
  nombrar_emocion: 'Decir cómo me siento',
  esperar: 'Esperar y seguir',
  decir_puedo: 'Decir «¡puedo esperar!»',
  pedir_ayuda: 'Pedir ayuda',
}
