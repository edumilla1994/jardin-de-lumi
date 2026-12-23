import { getAudioContext } from './audio'

/**
 * Narración pregrabada del Jardín de Lumi con reproducción instantánea.
 *
 * Estrategia:
 * 1. Al cargar la app se descargan todos los MP3 (43 clips, ~1.5 MB) en segundo
 *    plano y se guardan como ArrayBuffer en memoria (además quedan en la caché PWA).
 * 2. En el primer toque se desbloquea el AudioContext (gesto del usuario) y se
 *    decodifican todos los clips a AudioBuffer.
 * 3. playVoice() reproduce desde memoria con AudioBufferSourceNode: latencia de
 *    milisegundos, sin volver a pedir el archivo ni depender de la red.
 * 4. Si Web Audio no está disponible o falla una decodificación, cae con elegancia
 *    a un elemento <audio> HTML.
 */
export const VOICE_IDS = [
  'turnos_intro',
  'turnos_calma',
  'turnos_fin',
  'gracias_alegria',
  'gracias_tristeza',
  'gracias_enojo',
  'gracias_miedo',
  'gracias_sorpresa',
  'gracias_calma',
  'emocion_ronda_0',
  'emocion_ronda_1',
  'emocion_ronda_2',
  'emocion_ronda_3',
  'emocion_ronda_4',
  'emocion_ronda_5',
  'emocion_error',
  'emocion_pista_0',
  'emocion_pista_1',
  'emocion_pista_2',
  'emocion_pista_3',
  'emocion_pista_4',
  'emocion_pista_5',
  'emocion_feedback_0',
  'emocion_feedback_1',
  'emocion_feedback_2',
  'emocion_feedback_3',
  'emocion_feedback_4',
  'emocion_feedback_5',
  'emocion_autoevaluacion',
  'emocion_fin',
  'semaforo_intro',
  'semaforo_ahora',
  'semaforo_temprano',
  'semaforo_decir',
  'semaforo_perdido',
  'semaforo_logro',
  'semaforo_respira',
  'semaforo_siguiente',
  'semaforo_fin',
  'calma_inicio',
  'calma_exhala',
  'calma_inhala',
  'calma_logro',
] as const

/** Clips que se descargan/decodifican primero (los que suenan al entrar a cada juego). */
const PRIORIDAD = [
  'turnos_intro',
  'emocion_ronda_0',
  'semaforo_intro',
  'semaforo_ahora',
  'calma_inicio',
  'calma_inhala',
  'calma_exhala',
  'turnos_calma',
  'turnos_fin',
  'semaforo_temprano',
  'semaforo_logro',
  'semaforo_fin',
  'emocion_autoevaluacion',
  'emocion_fin',
]

const rawData = new Map<string, ArrayBuffer>()
const rawLoading = new Map<string, Promise<ArrayBuffer | null>>()
const buffers = new Map<string, AudioBuffer>()
const decoding = new Map<string, Promise<AudioBuffer | null>>()

let currentSource: AudioBufferSourceNode | null = null
let fallbackAudio: HTMLAudioElement | null = null
let voiceGain: GainNode | null = null
let currentId: string | null = null
let pendingId: string | null = null
let preloadStarted = false
let preloadFinished = false
let unlockBound = false
let gestureSeen = false
let decodingAll = false
let announced = false

function ensureUnlockListeners(): void {
  if (unlockBound || typeof window === 'undefined') return
  unlockBound = true
  const unlock = () => {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined)
    }
    if (!gestureSeen) {
      gestureSeen = true
      // Desbloqueo clásico de iOS Safari: un buffer silencioso dentro del gesto.
      try {
        if (ctx) {
          const silent = ctx.createBuffer(1, 1, 22050)
          const source = ctx.createBufferSource()
          source.buffer = silent
          source.connect(ctx.destination)
          source.start(0)
        }
      } catch {
        // Sin consecuencia: la voz tiene además un fallback HTML.
      }
      void decodeAllWhenPossible()
    }
  }
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true })
  window.addEventListener('touchstart', unlock, { capture: true, passive: true })
  window.addEventListener('keydown', unlock, { capture: true })
}

function fetchVoiceData(id: string): Promise<ArrayBuffer | null> {
  const existing = rawData.get(id)
  if (existing) return Promise.resolve(existing)
  const inFlight = rawLoading.get(id)
  if (inFlight) return inFlight
  const promise = fetch(`/audio/voz/${id}.mp3`)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.arrayBuffer()
    })
    .then((data) => {
      rawData.set(id, data)
      return data
    })
    .catch(() => null)
    .finally(() => {
      rawLoading.delete(id)
    })
  rawLoading.set(id, promise)
  return promise
}

function decodeBuffer(ctx: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    let settled = false
    const ok = (buffer: AudioBuffer) => {
      if (!settled) {
        settled = true
        resolve(buffer)
      }
    }
    const fail = (error: unknown) => {
      if (!settled) {
        settled = true
        reject(error instanceof Error ? error : new Error('No se pudo decodificar el audio'))
      }
    }
    try {
      const maybe = ctx.decodeAudioData(data, ok, fail)
      if (maybe && typeof maybe.then === 'function') {
        maybe.then(ok).catch(fail)
      }
    } catch (error) {
      fail(error)
    }
  })
}

function loadVoice(id: string): Promise<AudioBuffer | null> {
  const existing = buffers.get(id)
  if (existing) return Promise.resolve(existing)
  const inFlight = decoding.get(id)
  if (inFlight) return inFlight
  const ctx = getAudioContext()
  if (!ctx) return Promise.resolve(null)
  const promise = fetchVoiceData(id)
    .then((data) => (data ? decodeBuffer(ctx, data) : null))
    .then((buffer) => {
      if (buffer) buffers.set(id, buffer)
      return buffer
    })
    .catch(() => null)
    .finally(() => {
      // decodeAudioData consume el ArrayBuffer; se libera para no duplicar memoria.
      rawData.delete(id)
      decoding.delete(id)
    })
  decoding.set(id, promise)
  return promise
}

async function runPool<T>(items: T[], limit: number, worker: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next]
      next += 1
      await worker(item)
    }
  })
  await Promise.all(runners)
}

function announceReady(): void {
  if (announced || typeof window === 'undefined') return
  if (VOICE_IDS.every((id) => buffers.has(id))) {
    announced = true
    window.dispatchEvent(new CustomEvent('lumi-voz-lista'))
  }
}

async function decodeAllWhenPossible(): Promise<void> {
  if (decodingAll) return
  decodingAll = true
  try {
    // Espera a que termine la descarga inicial de los clips prioritarios.
    while (!preloadFinished) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 40))
    }
    const pending = VOICE_IDS.filter((id) => !buffers.has(id))
    await runPool([...pending], 4, async (id) => {
      await loadVoice(id)
      announceReady()
    })
  } finally {
    decodingAll = false
  }
  announceReady()
}

/** Lanza la descarga en segundo plano de todas las narraciones (idempotente). */
export function preloadVoices(ids: readonly string[] = VOICE_IDS): void {
  ensureUnlockListeners()
  if (preloadStarted) return
  preloadStarted = true
  const rank = (id: string) => {
    const index = PRIORIDAD.indexOf(id)
    return index === -1 ? PRIORIDAD.length : index
  }
  const ordered = [...ids].sort((a, b) => rank(a) - rank(b))
  void (async () => {
    await runPool(ordered, 8, async (id) => {
      await fetchVoiceData(id)
    })
    preloadFinished = true
    if (gestureSeen) {
      await decodeAllWhenPossible()
    }
    announceReady()
  })()
}

function startBuffer(id: string, buffer: AudioBuffer): void {
  const ctx = getAudioContext()
  if (!ctx) {
    playFallback(id)
    return
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined)
  }
  try {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    if (!voiceGain) {
      voiceGain = ctx.createGain()
      voiceGain.gain.value = 1
      voiceGain.connect(ctx.destination)
    }
    source.connect(voiceGain)
    currentSource = source
    currentId = id
    source.onended = () => {
      if (currentSource === source) {
        currentSource = null
        if (currentId === id) currentId = null
      }
    }
    source.start(0)
  } catch {
    playFallback(id)
  }
}

function playFallback(id: string): void {
  if (typeof window === 'undefined' || typeof window.Audio === 'undefined') return
  try {
    if (!fallbackAudio) fallbackAudio = new window.Audio()
    fallbackAudio.pause()
    fallbackAudio.currentTime = 0
    fallbackAudio.src = `/audio/voz/${id}.mp3`
    currentId = id
    const result = fallbackAudio.play()
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        if (currentId === id) currentId = null
      })
    }
  } catch {
    currentId = null
  }
}

/** Reproduce una narración: instantáneo si el buffer ya está en memoria. */
export function playVoice(id: string, enabled: boolean): void {
  if (!enabled) return
  ensureUnlockListeners()
  stopVoice()
  const buffer = buffers.get(id)
  if (buffer) {
    startBuffer(id, buffer)
    return
  }
  const ctx = getAudioContext()
  if (!ctx) {
    playFallback(id)
    return
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined)
  }
  pendingId = id
  void loadVoice(id).then((loaded) => {
    if (pendingId !== id) return
    pendingId = null
    if (loaded) startBuffer(id, loaded)
    else playFallback(id)
  })
}

export function stopVoice(): void {
  pendingId = null
  if (currentSource) {
    const source = currentSource
    currentSource = null
    try {
      source.onended = null
      source.stop()
    } catch {
      // ya había terminado
    }
    try {
      source.disconnect()
    } catch {
      // nada
    }
  }
  if (fallbackAudio) {
    try {
      fallbackAudio.pause()
      fallbackAudio.currentTime = 0
    } catch {
      // nada
    }
  }
  currentId = null
}

export function vozActual(): string | null {
  return currentId
}
