/**
 * Narración pregrabada del Jardín de Lumi.
 * Los audios están en public/audio/voz/<id>.mp3 (voz femenina es-PE-CamilaNeural,
 * generados con scripts/generar_voces.py). Se usa un único elemento <audio> para
 * que la tablet los reproduzca sin depender de las voces del sistema.
 */
let player: HTMLAudioElement | null = null
let currentId: string | null = null

function getPlayer(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof window.Audio === 'undefined') return null
  if (!player) {
    player = new window.Audio()
    player.preload = 'auto'
    player.addEventListener('ended', () => {
      currentId = null
    })
  }
  return player
}

export function playVoice(id: string, enabled: boolean): void {
  if (!enabled) return
  const audio = getPlayer()
  if (!audio) return
  try {
    audio.pause()
    audio.currentTime = 0
    audio.src = `/audio/voz/${id}.mp3`
    currentId = id
    const result = audio.play()
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        currentId = null
      })
    }
  } catch {
    currentId = null
  }
}

export function stopVoice(): void {
  if (!player) return
  try {
    player.pause()
    player.currentTime = 0
  } catch {
    // El audio es un apoyo opcional.
  }
  currentId = null
}

export function vozActual(): string | null {
  return currentId
}
