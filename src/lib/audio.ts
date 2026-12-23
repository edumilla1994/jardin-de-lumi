export type SfxName = 'tap' | 'success' | 'soft' | 'sparkle' | 'retry' | 'whoosh'

let audioContext: AudioContext | null = null

/** AudioContext compartido por la voz y los efectos de sonido. */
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
    if (audioContext.state === 'suspended') {
      void audioContext.resume().catch(() => undefined)
    }
    return audioContext
  } catch {
    return null
  }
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
  const ctx = getAudioContext()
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
  }
}
