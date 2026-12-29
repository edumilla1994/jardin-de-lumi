export type SfxName =
  | 'tap'
  | 'success'
  | 'soft'
  | 'sparkle'
  | 'retry'
  | 'whoosh'
  | 'dado'
  | 'chime'
  | 'splash'
  | 'boing'

let audioContext: AudioContext | null = null
let unlocked = false
let unlockAttempts = 0

/** Crea (una sola vez) el AudioContext compartido por la voz y los efectos. */
export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (!audioContext) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      audioContext = new Ctor()
    }
    return audioContext
  } catch {
    return null
  }
}

/**
 * Desbloquea el audio dentro de un gesto del usuario (tap/click/tecla).
 * En iPad/Android el AudioContext nace "suspended" y solo se activa con un gesto
 * real; reproducir un buffer silencioso en el mismo gesto es el desbloqueo más
 * compatible (incluido iOS Safari). Se intenta en varios eventos del mismo toque
 * (pointerdown, touchstart, touchend, click) hasta que el contexto quede "running".
 */
export function unlockAudio(): AudioContext | null {
  const ctx = getAudioContext()
  if (!ctx) return null
  try {
    const state = ctx.state as string
    if (state === 'suspended' || state === 'interrupted') {
      const result = ctx.resume() as Promise<void> | undefined
      if (result && typeof result.then === 'function') {
        result
          .then(() => {
            if (ctx.state === 'running') unlocked = true
          })
          .catch(() => undefined)
      }
    } else if (state === 'running') {
      unlocked = true
    }
    if (!unlocked && unlockAttempts < 24) {
      unlockAttempts += 1
      const silent = ctx.createBuffer(1, 1, 22050)
      const source = ctx.createBufferSource()
      source.buffer = silent
      source.connect(ctx.destination)
      source.start(0)
    }
  } catch {
    // Sin consecuencia: la voz tiene además un respaldo HTML.
  }
  return ctx
}

/** Útil para diagnóstico: si el contexto ya está corriendo, el audio saldrá. */
export function audioState(): string {
  if (!audioContext) return 'sin-contexto'
  return `${audioContext.state}${unlocked ? ':desbloqueado' : ''}`
}

function tone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.05,
): void {
  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = ctx.currentTime + startOffset
    osc.type = type
    osc.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + duration + 0.03)
  } catch {
    // Sonido opcional.
  }
}

/** Sonidos suaves sintetizados con Web Audio (sin archivos externos). */
export function playSfx(name: SfxName, enabled: boolean): void {
  if (!enabled) return
  // Se llama desde manejadores onClick: aprovecha el gesto para desbloquear el audio.
  const ctx = unlockAudio()
  if (!ctx) return

  switch (name) {
    case 'tap':
      tone(ctx, 520, 0, 0.09, 'sine', 0.035)
      break
    case 'soft':
      tone(ctx, 392, 0, 0.16, 'sine', 0.03)
      tone(ctx, 330, 0.08, 0.18, 'sine', 0.025)
      break
    case 'retry':
      tone(ctx, 349, 0, 0.14, 'triangle', 0.028)
      tone(ctx, 294, 0.11, 0.2, 'triangle', 0.024)
      break
    case 'success':
      tone(ctx, 523.25, 0, 0.16, 'sine', 0.04)
      tone(ctx, 659.25, 0.11, 0.17, 'sine', 0.04)
      tone(ctx, 783.99, 0.22, 0.28, 'sine', 0.04)
      break
    case 'sparkle':
      tone(ctx, 880, 0, 0.12, 'sine', 0.03)
      tone(ctx, 1174.66, 0.08, 0.14, 'sine', 0.025)
      tone(ctx, 1567.98, 0.17, 0.22, 'sine', 0.02)
      break
    case 'whoosh':
      tone(ctx, 261.63, 0, 0.22, 'sine', 0.025)
      tone(ctx, 329.63, 0.12, 0.24, 'sine', 0.025)
      break
    case 'dado':
      tone(ctx, 392, 0, 0.07, 'triangle', 0.026)
      tone(ctx, 523.25, 0.055, 0.07, 'triangle', 0.024)
      tone(ctx, 440, 0.11, 0.08, 'triangle', 0.024)
      tone(ctx, 587.33, 0.17, 0.13, 'sine', 0.028)
      break
    case 'chime':
      tone(ctx, 1046.5, 0, 0.12, 'sine', 0.016)
      tone(ctx, 1318.5, 0.05, 0.17, 'sine', 0.014)
      break
    case 'splash':
      tone(ctx, 659.25, 0, 0.08, 'sine', 0.026)
      tone(ctx, 493.88, 0.05, 0.1, 'sine', 0.02)
      tone(ctx, 392, 0.11, 0.16, 'sine', 0.018)
      break
    case 'boing':
      tone(ctx, 261.63, 0, 0.1, 'triangle', 0.03)
      tone(ctx, 392, 0.07, 0.12, 'triangle', 0.028)
      tone(ctx, 329.63, 0.14, 0.16, 'sine', 0.024)
      break
  }
}
