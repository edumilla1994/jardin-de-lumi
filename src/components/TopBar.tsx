import type { AppSettings, Screen } from '../types'
import { Lumi } from './Lumi'

interface TopBarProps {
  screen: Screen
  settings: AppSettings
  onHome: () => void
  onOpenGuide: () => void
  onToggleSound: () => void
  onToggleVoice: () => void
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" stroke="none" />
      {on ? (
        <>
          <path d="M16 8.5a5 5 0 0 1 0 7" />
          <path d="M19 6a8.5 8.5 0 0 1 0 12" />
        </>
      ) : (
        <>
          <path d="M16.5 9.5l5 5" />
          <path d="M21.5 9.5l-5 5" />
        </>
      )}
    </svg>
  )
}

function VoiceIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5h16v11H10l-4.5 3.5v-3.5H4v-11Z" />
      <path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" strokeWidth="2.6" />
    </svg>
  )
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5c2.5-.8 5.2-.5 8 1 2.8-1.5 5.5-1.8 8-1v13c-2.5-.8-5.2-.5-8 1-2.8-1.5-5.5-1.8-8-1v-13Z" />
      <path d="M12 6.5v13" />
    </svg>
  )
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </svg>
  )
}

export function TopBar({
  screen,
  settings,
  onHome,
  onOpenGuide,
  onToggleSound,
  onToggleVoice,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        {screen !== 'home' && (
          <button type="button" className="topbtn topbtn--back" onClick={onHome}>
            <BackIcon />
            <span>Jardín</span>
          </button>
        )}
        <button type="button" className="brand" onClick={onHome} aria-label="Ir al inicio del Jardín de Lumi">
          <span className="brand__mark">
            <Lumi size={40} mood="happy" />
          </span>
          <span className="brand__name">El Jardín de Lumi</span>
        </button>
      </div>

      <div className="topbar__right">
        <button
          type="button"
          className={`topbtn topbtn--toggle ${settings.sound ? 'is-on' : 'is-off'}`}
          onClick={onToggleSound}
          aria-pressed={settings.sound}
          aria-label={`Sonido ${settings.sound ? 'activado' : 'desactivado'}. Toca para ${settings.sound ? 'silenciar' : 'activar'}.`}
          title={settings.sound ? 'Sonido activado (toca para silenciar)' : 'Sonido desactivado (toca para activar)'}
          data-testid="toggle-sound"
        >
          <SpeakerIcon on={settings.sound} />
          <span className="topbtn__label">Sonido</span>
          <span className="switch" aria-hidden="true">
            <span className="switch__dot" />
          </span>
        </button>
        <button
          type="button"
          className={`topbtn topbtn--toggle ${settings.voice ? 'is-on' : 'is-off'}`}
          onClick={onToggleVoice}
          aria-pressed={settings.voice}
          aria-label={`Voz ${settings.voice ? 'activada' : 'desactivada'}. Toca para ${settings.voice ? 'desactivar' : 'activar'}.`}
          title={settings.voice ? 'Voz activada (toca para desactivar)' : 'Voz desactivada (toca para activar)'}
          data-testid="toggle-voice"
        >
          <VoiceIcon />
          <span className="topbtn__label">Voz</span>
          <span className="switch" aria-hidden="true">
            <span className="switch__dot" />
          </span>
        </button>
        <button
          type="button"
          className={`topbtn topbtn--guide ${screen === 'guia' ? 'is-active' : ''}`}
          onClick={onOpenGuide}
          aria-current={screen === 'guia' ? 'page' : undefined}
          data-testid="open-guide"
        >
          <BookIcon />
          <span>Guía para Caro</span>
        </button>
      </div>
    </header>
  )
}
