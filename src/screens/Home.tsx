import type { AppStats, Screen } from '../types'
import { Lumi } from '../components/Lumi'
import { EmotionFace } from '../components/EmotionFace'

interface HomeProps {
  stats: AppStats
  onStart: (screen: Screen) => void
  onOpenGuide: () => void
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h13" />
      <path d="m12.5 6 6 6-6 6" />
    </svg>
  )
}

function TurnosArt() {
  return (
    <svg viewBox="0 0 240 150" width="100%" height="100%" aria-hidden="true">
      <path d="M0 128 C50 96 110 118 160 92 C190 76 215 66 240 62 L240 150 L0 150 Z" fill="#BFEFD8" />
      <path
        d="M28 116 C58 96 80 112 104 96 C128 80 146 94 170 76 C186 64 198 60 212 56"
        fill="none"
        stroke="#2D8A6A"
        strokeWidth="4"
        strokeDasharray="2 12"
        strokeLinecap="round"
        opacity="0.7"
      />
      {[30, 78, 126, 174].map((cx, i) => (
        <ellipse
          key={cx}
          cx={cx}
          cy={[118, 102, 90, 72][i]}
          rx="15"
          ry="8"
          fill="#FFFDF7"
          stroke="#1E6B52"
          strokeWidth="2.5"
        />
      ))}
      <g>
        <circle cx="58" cy="95" r="15" fill="#FFC857" stroke="#1F3B35" strokeWidth="3" />
        <circle cx="53" cy="90" r="4.5" fill="#FFF4C8" />
        <path d="M52 105 Q58 110 64 105" fill="none" stroke="#1F3B35" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g>
        <circle cx="148" cy="66" r="22" fill="#FFE58F" opacity="0.35" />
        <circle cx="148" cy="66" r="13" fill="#FFD96A" stroke="#1F3B35" strokeWidth="3" />
        <circle cx="143" cy="63" r="2.2" fill="#1F3B35" />
        <circle cx="153" cy="63" r="2.2" fill="#1F3B35" />
        <path d="M144 70 Q148 74 152 70" fill="none" stroke="#1F3B35" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <g>
        <path d="M206 58 L206 22" stroke="#1E5C4C" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M206 23 L228 29 L206 36 Z" fill="#FF8370" />
      </g>
    </svg>
  )
}

function CarasArt() {
  return (
    <div className="caras-art" aria-hidden="true">
      <EmotionFace emotion="tristeza" size={74} className="caras-art__one" />
      <EmotionFace emotion="alegria" size={90} className="caras-art__two" />
      <EmotionFace emotion="sorpresa" size={74} className="caras-art__three" />
    </div>
  )
}

function SemaforoArt() {
  return (
    <svg viewBox="0 0 240 150" width="100%" height="100%" aria-hidden="true">
      <circle cx="120" cy="76" r="58" fill="#FFE3DC" opacity="0.8" />
      <rect x="97" y="16" width="46" height="112" rx="22" fill="#1E4C45" />
      <rect x="104" y="23" width="32" height="98" rx="16" fill="#143A34" />
      <circle cx="120" cy="42" r="11" fill="#FF8370" opacity="0.35" />
      <circle cx="120" cy="71" r="11" fill="#FFC857" opacity="0.35" />
      <circle cx="120" cy="100" r="13" fill="#93E4C2" />
      <circle cx="120" cy="100" r="19" fill="#93E4C2" opacity="0.25" />
      <path d="M120 95 C116 89 108 90 108 96 C108 101 120 107 120 107 C120 107 132 101 132 96 C132 90 124 89 120 95 Z" fill="#1E5C4C" />
      <g stroke="#1E6B52" strokeWidth="3.5" strokeLinecap="round" opacity="0.7">
        <path d="M50 42 Q40 48 44 58" fill="none" />
        <path d="M184 94 Q196 100 192 112" fill="none" />
      </g>
      <circle cx="58" cy="102" r="7" fill="#FFC857" opacity="0.85" />
      <circle cx="188" cy="44" r="5" fill="#FFC857" opacity="0.75" />
    </svg>
  )
}

export function Home({ stats, onStart, onOpenGuide }: HomeProps) {
  return (
    <section className="screen home" aria-labelledby="home-title">
      <div className="home__hero">
        <div className="home__mascot">
          <Lumi size={220} mood="happy" className="lumi-float" title="Lumi, una luciérnaga amiga" />
          <div className="bubble bubble--home">
            <p>¡Hola! Soy Lumi.</p>
            <p>¿Qué quieres explorar hoy?</p>
          </div>
        </div>

        <p className="eyebrow">Un jardín para sentir y compartir</p>
        <h1 id="home-title" className="home__title">
          El Jardín de <span>Lumi</span>
        </h1>
        <p className="home__lead">
          Tres juegos tranquilos para practicar turnos, emociones y calma.
          Para explorar junto a tu terapeuta.
        </p>

        <div className="home__meta">
          <span className="pill pill--firefly" data-testid="stat-fireflies">
            <span className="pill__spark" aria-hidden="true">✦</span>
            Luciérnagas: <strong>{stats.fireflies}</strong>
          </span>
          <button
            type="button"
            className="pill pill--3d"
            onClick={() => onStart('turnos3d')}
            data-testid="door-turnos3d"
          >
            <span className="pill__spark" aria-hidden="true">
              ✨
            </span>
            Turnos en 3D
          </button>
          <button type="button" className="link-btn" onClick={onOpenGuide}>
            Guía para la terapeuta
          </button>
        </div>
      </div>

      <div className="doors">
        <button
          type="button"
          className="door door--turnos"
          onClick={() => onStart('turnos')}
          data-testid="door-turnos"
        >
          <span className="door__art">
            <TurnosArt />
          </span>
          <span className="door__kicker">Juego de turnos</span>
          <span className="door__title">Turnos con Lumi</span>
          <span className="door__desc">
            Espera tu turno, dáselo a Lumi y lleguen juntos a la colina.
          </span>
          <span className="door__cta">
            Entrar <ArrowIcon />
          </span>
        </button>

        <button
          type="button"
          className="door door--emociones"
          onClick={() => onStart('emociones')}
          data-testid="door-emociones"
        >
          <span className="door__art">
            <CarasArt />
          </span>
          <span className="door__kicker">Caras y emociones</span>
          <span className="door__title">Detectives de emociones</span>
          <span className="door__desc">
            Descubre cómo se sienten los demás y cómo te sientes tú ahora.
          </span>
          <span className="door__cta">
            Entrar <ArrowIcon />
          </span>
        </button>

        <button
          type="button"
          className="door door--semaforo"
          onClick={() => onStart('semaforo')}
          data-testid="door-semaforo"
        >
          <span className="door__art">
            <SemaforoArt />
          </span>
          <span className="door__kicker">Esperar con calma</span>
          <span className="door__title">El semáforo de la calma</span>
          <span className="door__desc">
            Practica esperar cuando algo no sale como quieres. Respira y vuelve a intentar.
          </span>
          <span className="door__cta">
            Entrar <ArrowIcon />
          </span>
        </button>
      </div>
    </section>
  )
}
