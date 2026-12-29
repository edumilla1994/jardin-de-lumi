import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { AppSettings, EmotionId, Intensity, Screen, SelfCheck, StoredState } from './types'
import { EMOTIONS } from './data/emotions'
import { INTENSITY_LABEL } from './data/rounds'
import { createDefaultStats, loadState, newEvent, saveState } from './lib/storage'
import { playSfx, unlockAudio } from './lib/audio'
import { preloadVoices, stopVoice } from './lib/voice'
import { GardenBackdrop } from './components/GardenBackdrop'
import { TopBar } from './components/TopBar'
import { BreathingModal } from './components/BreathingModal'
import { Home } from './screens/Home'
import { Turnos } from './screens/Turnos'
import { Emociones } from './screens/Emociones'
import { Semaforo } from './screens/Semaforo'
import { Guia } from './screens/Guia'

// Las pantallas 3D (Three.js) se cargan solo cuando se abren: el resto de la app sigue liviano.
const Turnos3D = lazy(() => import('./screens/Turnos3D'))
const Emociones3D = lazy(() => import('./screens/Emociones3D'))
const Semaforo3D = lazy(() => import('./screens/Semaforo3D'))

function appendEvent(stats: StoredState['stats'], game: 'turnos' | 'emociones' | 'semaforo' | 'calma', label: string) {
  return [...stats.events, newEvent(game, label)].slice(-25)
}

export default function App() {
  const [stored, setStored] = useState<StoredState>(() => loadState())
  const [screen, setScreen] = useState<Screen>('home')
  const [calmOpen, setCalmOpen] = useState(false)

  useEffect(() => {
    saveState(stored)
  }, [stored])

  useEffect(() => {
    // Descarga y decodifica las narraciones al abrir la app para que suenen al instante.
    preloadVoices()
  }, [])

  const navigate = useCallback((next: Screen) => {
    // navigate se ejecuta dentro de un onClick: es el mejor momento para desbloquear el audio.
    unlockAudio()
    stopVoice()
    setCalmOpen(false)
    setScreen(next)
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  const toggleSound = () => {
    const next = !stored.settings.sound
    unlockAudio()
    setStored((prev) => ({ ...prev, settings: { ...prev.settings, sound: next } }))
    if (next) playSfx('tap', true)
  }

  const toggleVoice = () => {
    const next = !stored.settings.voice
    unlockAudio()
    if (!next) stopVoice()
    setStored((prev) => ({ ...prev, settings: { ...prev.settings, voice: next } }))
  }

  const recordStrategy = useCallback((id: string) => {
    setStored((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        strategies: {
          ...prev.stats.strategies,
          [id]: (prev.stats.strategies[id] ?? 0) + 1,
        },
      },
    }))
  }, [])

  const completeTurnos = useCallback(() => {
    setStored((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        fireflies: prev.stats.fireflies + 2,
        turnosCompleted: prev.stats.turnosCompleted + 1,
        events: appendEvent(prev.stats, 'turnos', 'Turnos con Lumi: llegaron juntos a la colina'),
      },
    }))
  }, [])

  const recordSelfCheck = useCallback((emotions: EmotionId[], intensity: Intensity) => {
    const check: SelfCheck = { emotions, intensity, at: new Date().toISOString() }
    const labels = emotions.map((e) => EMOTIONS[e].label).join(' + ')
    setStored((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        selfChecks: [...prev.stats.selfChecks, check].slice(-12),
        events: appendEvent(
          prev.stats,
          'emociones',
          `Nombró cómo se siente: ${labels} (${INTENSITY_LABEL[intensity]})`,
        ),
      },
    }))
  }, [])

  const completeEmociones = useCallback(
    ({ rounds, firstTry, hints }: { rounds: number; firstTry: number; hints: number }) => {
      setStored((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          fireflies: prev.stats.fireflies + 2,
          emocionesCompleted: prev.stats.emocionesCompleted + 1,
          emocionesRounds: prev.stats.emocionesRounds + rounds,
          emocionesFirstTry: prev.stats.emocionesFirstTry + firstTry,
          emocionesHints: prev.stats.emocionesHints + hints,
          events: appendEvent(
            prev.stats,
            'emociones',
            `Detectives de emociones: exploró ${rounds} emociones y nombró cómo se siente`,
          ),
        },
      }))
    },
    [],
  )

  const completeSemaforo = useCallback(() => {
    setStored((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        fireflies: prev.stats.fireflies + 3,
        semaforoCompleted: prev.stats.semaforoCompleted + 1,
        events: appendEvent(
          prev.stats,
          'semaforo',
          'Semáforo de la calma: ganó 3 luciérnagas esperando la luz verde',
        ),
      },
    }))
  }, [])

  const resetStats = useCallback(() => {
    setStored((prev) => ({ ...prev, stats: createDefaultStats() }))
  }, [])

  // Notas breves de los juegos 3D (gestos de acompañamiento, etc.) para el resumen de la Guía
  const recordEvent = useCallback(
    (game: 'turnos' | 'emociones' | 'semaforo' | 'calma', label: string) => {
      setStored((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          events: appendEvent(prev.stats, game, label),
        },
      }))
    },
    [],
  )

  const settings: AppSettings = stored.settings

  return (
    <div className={`app app--${screen}`}>
      <GardenBackdrop />
      <TopBar
        screen={screen}
        settings={settings}
        onHome={() => navigate('home')}
        onOpenGuide={() => navigate('guia')}
        onToggleSound={toggleSound}
        onToggleVoice={toggleVoice}
      />

      <main className="app__main">
        {screen === 'home' && (
          <Home stats={stored.stats} onStart={navigate} onOpenGuide={() => navigate('guia')} />
        )}
        {screen === 'turnos' && (
          <Turnos
            settings={settings}
            onHome={() => navigate('home')}
            onCompleted={completeTurnos}
            onStrategy={recordStrategy}
            onOpen3D={() => navigate('turnos3d')}
          />
        )}
        {screen === 'turnos3d' && (
          <Suspense
            fallback={
              <div className="t3d-suspense" role="status">
                Preparando el jardín en 3D…
              </div>
            }
          >
            <Turnos3D
              settings={settings}
              onHome={() => navigate('home')}
              onOpen2D={() => navigate('turnos')}
              onCompleted={completeTurnos}
              onStrategy={recordStrategy}
              onNote={(label) => recordEvent('turnos', label)}
            />
          </Suspense>
        )}
        {screen === 'emociones3d' && (
          <Suspense
            fallback={
              <div className="t3d-suspense" role="status">
                Preparando el claro de las emociones…
              </div>
            }
          >
            <Emociones3D
              settings={settings}
              onHome={() => navigate('home')}
              onOpen2D={() => navigate('emociones')}
              onCompleted={completeEmociones}
              onSelfCheck={recordSelfCheck}
              onNote={(label) => recordEvent('emociones', label)}
            />
          </Suspense>
        )}
        {screen === 'semaforo3d' && (
          <Suspense
            fallback={
              <div className="t3d-suspense" role="status">
                Encendiendo el semáforo del jardín…
              </div>
            }
          >
            <Semaforo3D
              settings={settings}
              onHome={() => navigate('home')}
              onOpen2D={() => navigate('semaforo')}
              onCompleted={completeSemaforo}
              onStrategy={recordStrategy}
            />
          </Suspense>
        )}
        {screen === 'emociones' && (
          <Emociones
            settings={settings}
            onHome={() => navigate('home')}
            onCompleted={completeEmociones}
            onSelfCheck={recordSelfCheck}
            onOpen3D={() => navigate('emociones3d')}
          />
        )}
        {screen === 'semaforo' && (
          <Semaforo
            settings={settings}
            onHome={() => navigate('home')}
            onCompleted={completeSemaforo}
            onStrategy={recordStrategy}
            onOpen3D={() => navigate('semaforo3d')}
          />
        )}
        {screen === 'guia' && (
          <Guia
            settings={settings}
            stats={stored.stats}
            onResetStats={resetStats}
            onHome={() => navigate('home')}
          />
        )}
      </main>

      {screen !== 'guia' && (
        <button
          type="button"
          className="calm-fab"
          onClick={() => {
            playSfx('soft', settings.sound)
            setCalmOpen(true)
          }}
          data-testid="calm-fab"
        >
          <span className="calm-fab__leaf" aria-hidden="true">
            🍃
          </span>
          <span>Rincón de calma</span>
        </button>
      )}

      <BreathingModal
        open={calmOpen}
        settings={settings}
        onClose={() => setCalmOpen(false)}
      />
    </div>
  )
}
