import type { EmotionId } from '../types'

export interface Emotion {
  id: EmotionId
  label: string
  /** Color principal del personaje */
  color: string
  /** Color oscuro para rasgos y detalles (contraste sobre color) */
  deep: string
  /** Fondo suave para tarjetas */
  soft: string
}

export const EMOTIONS: Record<EmotionId, Emotion> = {
  alegria: {
    id: 'alegria',
    label: 'Alegría',
    color: '#FFC857',
    deep: '#9A6400',
    soft: '#FFF1C9',
  },
  tristeza: {
    id: 'tristeza',
    label: 'Tristeza',
    color: '#7CB8F5',
    deep: '#235A99',
    soft: '#E2F0FF',
  },
  enojo: {
    id: 'enojo',
    label: 'Enojo',
    color: '#FF8370',
    deep: '#A83526',
    soft: '#FFE2DC',
  },
  miedo: {
    id: 'miedo',
    label: 'Miedo',
    color: '#BFAEFF',
    deep: '#54409E',
    soft: '#EEE8FF',
  },
  sorpresa: {
    id: 'sorpresa',
    label: 'Sorpresa',
    color: '#6BD8CB',
    deep: '#0F6E64',
    soft: '#DDF8F4',
  },
  calma: {
    id: 'calma',
    label: 'Calma',
    color: '#93E4C2',
    deep: '#1B7255',
    soft: '#E0F8EE',
  },
}

export const EMOTION_IDS: EmotionId[] = [
  'alegria',
  'tristeza',
  'enojo',
  'miedo',
  'sorpresa',
  'calma',
]
