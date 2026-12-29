import { useMemo, useState } from 'react'
import type { AppSettings, AppStats } from '../types'
import { EMOTIONS } from '../data/emotions'
import { INTENSITY_LABEL, STRATEGY_LABELS } from '../data/rounds'
import { playSfx, unlockAudio } from '../lib/audio'
import { playVoice } from '../lib/voice'
import { EmotionFace } from '../components/EmotionFace'

interface GuiaProps {
  settings: AppSettings
  stats: AppStats
  onResetStats: () => void
  onHome: () => void
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
}

function buildSummary(stats: AppStats): string {
  const lines: string[] = ['Resumen — El Jardín de Lumi (sin datos personales)']
  lines.push(`Luciérnagas: ${stats.fireflies}`)
  lines.push(`Turnos con Lumi: ${stats.turnosCompleted} partida(s) completada(s)`)
  lines.push(
    `Caras y emociones: ${stats.emocionesCompleted} recorrido(s); ${stats.emocionesFirstTry} de ${
      stats.emocionesRounds
    } emociones reconocidas al primer intento; ${stats.emocionesHints} pista(s) usada(s)`,
  )
  const lastCheck = stats.selfChecks[stats.selfChecks.length - 1]
  if (lastCheck) {
    const labels = lastCheck.emotions.map((e) => EMOTIONS[e].label).join(' + ')
    lines.push(
      `Último «¿Cómo me siento?»: ${labels} — intensidad ${INTENSITY_LABEL[lastCheck.intensity]} (${formatTime(
        lastCheck.at,
      )})`,
    )
  }
  lines.push(`Semáforo de la calma: ${stats.semaforoCompleted} partida(s) completada(s)`)
  const strategies = Object.entries(stats.strategies).filter(([, n]) => n > 0)
  lines.push(
    `Estrategias de calma usadas: ${
      strategies.length > 0
        ? strategies.map(([id, n]) => `${STRATEGY_LABELS[id] ?? id} (${n})`).join(', ')
        : 'ninguna todavía'
    }`,
  )
  if (stats.events.length > 0) {
    lines.push('Últimos momentos:')
    for (const event of stats.events.slice(-8)) {
      lines.push(`- ${formatTime(event.at)} · ${event.label}`)
    }
  }
  lines.push('Herramienta de apoyo psicoeducativo; no es evaluación ni diagnóstico.')
  return lines.join('\n')
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Intentar con el método clásico.
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

const GAME_GUIDES = [
  {
    id: 'turnos',
    title: 'Turnos con Lumi',
    goal: 'Respetar turnos: esperar el propio, entregar el turno al otro y tolerar que el otro avance primero.',
    how: [
      'Empiezan en la primera piedra. En su turno, el niño toca el dado (o «Lanzar dado») para ver cuántas piedras avanza. La versión ilustrada (enlace «Modo 2D») tiene la misma dinámica con botón «Avanzar».',
      'Cuando aparece «Turno de Lumi», le dice en voz alta «¡Te toca, Lumi!» y toca el botón o el dado.',
      'Una vez Lumi se adelanta a propósito: aparece una tarjeta de calma con tres opciones (respirar, decir cómo se siente o esperar y seguir). Cualquiera sirve; lo importante es elegir y conversar.',
      'Llegan juntos a la colina: nadie pierde.',
      'Entre algunos turnos aparece una carta sorpresa con minijuegos breves, sin puntaje ni penalización: parejas de emociones, un dado de retos con movimiento, luciérnagas que repiten un orden y una carta que pregunta «¿Quieres seguir jugando?». Si pide parar, se respeta: puede volver al jardín o seguir cuando quiera. Hay un botón «Saltar» por si prefiere no hacer el minijuego.',
      'Para cerrar, puedes proponerle en voz alta: «Cuando algo no salga como quiero, yo puedo…» y dejar que complete la frase con lo que le ayudó. No hace falta escribirlo: es una idea para conversar.',
    ],
    talk: [
      '¿Qué sentiste cuando Lumi se adelantó?',
      '¿Qué te ayudó a esperar tu turno?',
      '¿Cuál carta sorpresa te gustó más?',
      '¿Qué puedes decir cuando quieres que te den el turno?',
    ],
    watch: 'Cuánto le cuesta esperar, si pide el turno con palabras, si mira al otro o solo al botón, qué hace cuando aparece la tarjeta de calma y cómo responde a las cartas sorpresa (si participa, si pide saltar o parar).',
  },
  {
    id: 'emociones',
    title: 'Detectives de emociones',
    goal: 'Reconocer emociones en los demás a partir de caras e historias y nombrar la emoción propia del momento.',
    how: [
      'Versión 3D: un amigo-burbuja expresa la emoción en el claro del jardín; el niño elige entre las opciones y al final nombra cómo se siente y su intensidad. La versión ilustrada está en «Modo 2D».',
      'Seis rondas breves: mira la cara y la historia y elige la emoción. Si se equivoca, puede volver a mirar o pedir una pista; no hay penalización.',
      'Al final aparece «¿Cómo te sientes TÚ ahora?»: puede elegir una o dos emociones y qué tan grande es.',
      'No hay respuestas correctas o incorrectas en la parte propia; cualquier emoción es válida.',
      'Después de cada acierto puede acompañar al amigo-burbuja con un gesto (👂 escuchar, 🤗 quedarse, 🌬️ respirar) y ver cómo reacciona en 3D. Son solo íconos: no hay frases que leer.',
      'Si quieres, al terminar dile «Cuando me siento…, puedo…» y que complete la frase con algo que le ayude. Es una conversación, no una tarea escrita.',
    ],
    talk: [
      '¿Qué cara tenía? ¿A ti qué te pondría así?',
      '¿Dónde sientes esa emoción en tu cuerpo?',
      '¿Pueden sentirse dos emociones a la vez?',
      '¿Qué necesita alguien cuando se siente así?',
    ],
    watch: 'Qué emociones reconoce con más facilidad, si confunde algunas, si puede nombrar la propia, si se permite elegir dos emociones, cómo reacciona cuando no sabe y si espontáneamente acompaña al personaje tras acertar.',
  },
  {
    id: 'semaforo',
    title: 'El semáforo de la calma',
    goal: 'Practicar la espera y tolerar la frustración usando estrategias de autorregulación.',
    how: [
      'Versión 3D: un semáforo mágico tiñe el jardín de rojo o verde; se puede tocar el botón o el propio semáforo, y cada logro libera una luciérnaga. La versión ilustrada está en «Modo 2D».',
      'Tres luces: cuando está roja, espera sin tocar; cuando cambia a verde, toca el botón.',
      'El aro de respiración del jardín marca el ritmo (crece al inhalar, se encoge al exhalar) mientras la luz está roja; se puede seguir o solo mirar.',
      'Si toca en rojo, aparece una tarjeta con tres estrategias: respirar con Lumi, contar hasta 3 o decir «¡puedo esperar!». Elige una y vuelve a intentarlo sin perder nada.',
      'Si se acaba el verde sin tocar, también se intenta de nuevo con calma.',
      'Cada logro suma una luciérnaga; al final se conversa qué le ayudó.',
      'Al cerrar, puedes decirle en voz alta «Cuando tenga que esperar, yo puedo…» y que complete la frase con su estrategia favorita.',
    ],
    talk: [
      '¿Qué pasó cuando tocaste antes de tiempo?',
      '¿Qué estrategia te ayudó más: respirar, contar o decir «puedo esperar»?',
      '¿Qué puedes hacer cuando algo no sale como quieres?',
      '¿En qué momentos de tu vida te cuesta esperar?',
    ],
    watch: 'Tiempo que tolera la espera, impulsividad, qué estrategia elige espontáneamente, si puede retomar después de un error y cómo reacciona al final.',
  },
]

export function Guia({ settings, stats, onResetStats, onHome }: GuiaProps) {
  const [copied, setCopied] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [audioMsg, setAudioMsg] = useState('')

  const handleTestAudio = () => {
    unlockAudio()
    if (!settings.sound && !settings.voice) {
      setAudioMsg('Sonido y voz están desactivados arriba (los interruptores están grises). Actívalos y vuelve a probar.')
      return
    }
    if (settings.sound) playSfx('success', true)
    if (settings.voice) playVoice('calma_inicio', true)
    else playSfx('sparkle', true)
    setAudioMsg(
      'Reproduciendo la prueba. Si no escuchas, revisa el volumen multimedia de la tablet y que los interruptores de Sonido y Voz estén activados (color dorado).',
    )
  }
  const summaryText = useMemo(() => buildSummary(stats), [stats])
  const strategies = Object.entries(stats.strategies).filter(([, n]) => n > 0)
  const recentChecks = stats.selfChecks.slice(-3).reverse()
  const hasData =
    stats.fireflies > 0 ||
    stats.turnosCompleted > 0 ||
    stats.emocionesCompleted > 0 ||
    stats.semaforoCompleted > 0 ||
    stats.selfChecks.length > 0 ||
    stats.events.length > 0

  const handleCopy = async () => {
    const ok = await copyText(summaryText)
    setCopied(ok)
    if (ok) window.setTimeout(() => setCopied(false), 2400)
  }

  return (
    <section className="screen guide" aria-labelledby="guia-title" data-testid="guia">
      <div className="guide__intro">
        <p className="eyebrow">Para acompañar</p>
        <h1 id="guia-title" className="guide__title">
          Guía para la terapeuta
        </h1>
        <p className="guide__lead">
          El Jardín de Lumi es una herramienta de apoyo para niños y niñas de 7 a 10 años. Se usa
          en sesión, con un adulto como guía. No es una prueba psicométrica ni emite diagnósticos:
          es una excusa para practicar y conversar.
        </p>
      </div>

      <div className="guide__stage">
        <div className="guide__callout">
          <strong>Antes de empezar.</strong> Dile al niño que es un juego, no una evaluación. Déjalo
          elegir la puerta que prefiera. Si se frustra mucho o se altera, ofrece el «Rincón de
          calma» y detén la actividad: el objetivo es practicar, no completar. Puedes repetir el
          mismo juego si el niño lo pide.
        </div>

        <div className="guide-games">
          {GAME_GUIDES.map((game) => (
            <article key={game.id} className={`guide-game guide-game--${game.id}`}>
              <h2>{game.title}</h2>
              <p className="guide-game__goal">
                <strong>Para qué sirve:</strong> {game.goal}
              </p>
              <h3>Cómo se juega</h3>
              <ol>
                {game.how.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <h3>Para conversar</h3>
              <ul className="guide-game__talk">
                {game.talk.map((q, i) => (
                  <li key={i}>«{q}»</li>
                ))}
              </ul>
              <h3>Qué puedes observar</h3>
              <p>{game.watch}</p>
            </article>
          ))}
        </div>

        <div className="guide__extra">
          <h2>El Rincón de calma</h2>
          <p>
            El botón <strong>«Rincón de calma»</strong> está siempre disponible en la esquina
            inferior derecha. Abre tres respiraciones guiadas (inhalar por la nariz y exhalar
            despacio) con Lumi. Puedes usarlo antes de empezar, en cualquier momento del juego o
            cuando el niño lo pida. También funciona como pausa para ti.
          </p>
          <h2>Límites y cuidado</h2>
          <ul>
            <li>Herramienta de apoyo psicoeducativo: no evalúa, no diagnostica ni reemplaza tu juicio clínico.</li>
            <li>Edad sugerida: 7 a 10 años, con lectura acompañada si es necesario.</li>
            <li>Los datos del resumen se guardan <strong>solo en esta tablet</strong> (almacenamiento local del navegador); no se envían a internet ni incluyen nombres.</li>
            <li>Si el niño expresa malestar intenso o señales de riesgo, detén el juego y sigue tu protocolo profesional.</li>
            <li>La voz es una narración grabada con voz femenina natural en español peruano (Camila); el sonido y la voz son opcionales. En la barra superior, cada uno tiene un interruptor: dorado = activado, gris = desactivado.</li>
          </ul>
          <div className="audio-test">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={handleTestAudio}
              data-testid="guide-test-audio"
            >
              Probar sonido y voz
            </button>
            {audioMsg && (
              <p className="audio-test__msg" role="status" data-testid="guide-test-audio-msg">
                {audioMsg}
              </p>
            )}
          </div>
        </div>

        <section className="guide-summary" aria-labelledby="resumen-title">
          <div className="guide-summary__head">
            <div>
              <p className="eyebrow eyebrow--ink">Sesión en esta tablet</p>
              <h2 id="resumen-title">Resumen para tu registro</h2>
            </div>
            <div className="guide-summary__actions">
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleCopy}
                disabled={!hasData}
                data-testid="guide-copy"
              >
                {copied ? '¡Copiado!' : 'Copiar resumen'}
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => setConfirming(true)}
                disabled={!hasData}
                data-testid="guide-reset"
              >
                Borrar datos
              </button>
            </div>
          </div>

          {!hasData ? (
            <p className="guide-summary__empty">
              Todavía no hay actividades completadas en esta tablet. Cuando el niño termine un
              juego o nombre cómo se siente, verás aquí el resumen para copiar a tu nota de sesión.
            </p>
          ) : (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-card__label">Luciérnagas</span>
                  <strong className="stat-card__value">{stats.fireflies}</strong>
                  <span className="stat-card__hint">Turnos +2 · Emociones +2 · Semáforo +3</span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__label">Turnos con Lumi</span>
                  <strong className="stat-card__value">{stats.turnosCompleted}</strong>
                  <span className="stat-card__hint">partidas completadas</span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__label">Detectives de emociones</span>
                  <strong className="stat-card__value">
                    {stats.emocionesFirstTry}/{stats.emocionesRounds}
                  </strong>
                  <span className="stat-card__hint">
                    reconocidas al primer intento · {stats.emocionesHints} pista(s)
                  </span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__label">Semáforo de la calma</span>
                  <strong className="stat-card__value">{stats.semaforoCompleted}</strong>
                  <span className="stat-card__hint">partidas completadas</span>
                </div>
              </div>

              <div className="guide-summary__cols">
                <div>
                  <h3>Estrategias de calma usadas</h3>
                  {strategies.length === 0 ? (
                    <p className="muted">Aún no se registraron estrategias.</p>
                  ) : (
                    <ul className="strategy-list">
                      {strategies.map(([id, count]) => (
                        <li key={id}>
                          <span>{STRATEGY_LABELS[id] ?? id}</span>
                          <strong>×{count}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3>Últimos «¿Cómo me siento?»</h3>
                  {recentChecks.length === 0 ? (
                    <p className="muted">Aún no hay un registro de emoción propia.</p>
                  ) : (
                    <ul className="check-list">
                      {recentChecks.map((check) => (
                        <li key={check.at}>
                          <span className="check-list__faces">
                            {check.emotions.map((e) => (
                              <EmotionFace key={e} emotion={e} size={46} title={EMOTIONS[e].label} />
                            ))}
                          </span>
                          <span>
                            <strong>{check.emotions.map((e) => EMOTIONS[e].label).join(' + ')}</strong>
                            <br />
                            <span className="muted">
                              {INTENSITY_LABEL[check.intensity]} · {formatTime(check.at)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {stats.events.length > 0 && (
                <div className="events">
                  <h3>Últimos momentos</h3>
                  <ul>
                    {stats.events
                      .slice(-6)
                      .reverse()
                      .map((event, i) => (
                        <li key={`${event.at}-${i}`}>
                          <span className="events__time">{formatTime(event.at)}</span>
                          <span>{event.label}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
              <p className="guide-summary__note">
                Este resumen es descriptivo y se guarda solo en esta tablet. No contiene nombres ni
                diagnósticos; cópialo a tu nota clínica si te sirve. «Borrar datos» reinicia el
                contador para una nueva sesión.
              </p>
            </>
          )}
        </section>

        <div className="guide__back">
          <button type="button" className="btn btn--primary" onClick={onHome}>
            Volver al jardín
          </button>
        </div>
      </div>

      {confirming && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="modal__backdrop" onClick={() => setConfirming(false)} />
          <div className="confirm-card">
            <h2 id="confirm-title">¿Borrar el resumen de esta tablet?</h2>
            <p>
              Se borrarán las luciérnagas, las partidas completadas y los registros de emoción. No
              se puede deshacer.
            </p>
            <div className="confirm-card__actions">
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  onResetStats()
                  setConfirming(false)
                }}
                data-testid="guide-reset-confirm"
              >
                Sí, borrar
              </button>
              <button type="button" className="btn btn--quiet" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
