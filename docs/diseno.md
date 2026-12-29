# El Jardín de Lumi — documento de diseño

Fecha: 2026-12-22
Encargo: audio de Caro (psicóloga) pidiendo juegos para niños de 7 a 10 años, para trabajar frustración, respeto de turnos y reconocimiento de emociones, fáciles de abrir en su tablet y de usar con pacientes.

## 1. Intención y por qué

Caro atiende a un niño de 7 a 10 años y necesita recursos concretos para trabajar en sesión:

- **Frustración**: tolerar que las cosas no salgan como quiere, esperar, perder un turno o equivocarse sin abandonar la actividad.
- **Turnos**: esperar el propio turno, cederlo y reconocer cuándo le toca al otro.
- **Emociones**: identificar emociones en otros a partir de caras e historias y nombrar la propia emoción en el momento.

Además pidió que sea **fácil de instalar en la tablet** («que le doy clic y se instala») y que se le explique cómo se juega. La web instalable (PWA) resuelve ambas: se abre desde un enlace, se agrega a la pantalla de inicio y queda como app.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**
- Tres mini-juegos breves (2–5 min cada uno) utilizables en una sesión de 45–60 min con un adulto acompañante.
- Práctica activa: el niño decide, toca, espera, elige estrategias y conversa.
- Que Caro tenga una guía con preguntas para conversar y un resumen copiable para su nota de sesión.
- Que funcione en tablet horizontal y vertical, con o sin voz, sin conexión tras la primera carga.
- Cero costo de infraestructura y sin datos personales saliendo de la tablet.

**No objetivos**
- No es una app de terapia autónoma ni un test psicométrico.
- No evalúa, no diagnostica, no asigna puntajes clínicos.
- No requiere cuenta ni backend; no busca reemplazar la conversación terapéutica.

**Anti-objetivos**
- Convertir la frustración en competencia, castigo o pérdida de puntos.
- Exigir lectura avanzada o vocabulario clínico.
- Depender de las voces del sistema de la tablet (calidad desigual e impredecible).
- Recopilar nombres, respuestas ni estadísticas fuera del dispositivo.

## 3. Enfoque terapéutico

- **Tolerancia a la frustración**: exposición gradual y controlada a pequeñas esperas y contingencias (Lumi se adelanta una vez; la luz roja exige inhibir la respuesta). El error no penaliza: activa una tarjeta de estrategias y permite reintentar.
- **Regulación emocional**: nombrar la emoción, respirar (tres ciclos guiados) y usar frases de autoapoyo («¡puedo esperar!»).
- **Respeto de turnos**: el juego convierte el turno en una acción verbalizada y visible («¡Te toca, Lumi!»), con señalización clara y un final cooperativo (nadie pierde; llegan juntos a la colina).
- **Variedad y autonomía**: en Turnos con Lumi aparecen cartas sorpresa con minijuegos breves sin puntaje (parejas de emociones, dado de retos, Simón de luciérnagas) y una carta que pregunta «¿Quieres seguir jugando?». Se puede saltar un minijuego o parar sin penalización; lo importante es participar y elegir, no rendir.
- **Conciencia emocional**: seis emociones básicas (alegría, tristeza, enojo, miedo, sorpresa, calma) con personajes-burbuja propios; la autoevaluación admite dos emociones a la vez e intensidad (poquito/bastante/mucho), para validar la ambivalencia.
- **Encuadre lúdico**: Lumi es un personaje-guía cálido; los mensajes son breves, respetuosos y sin etiquetar («Sentir enojo está bien…»).

## 4. Alternativas consideradas

| Decisión | Alternativas | Elección y por qué |
|---|---|---|
| Tecnología | Phaser 4 + canvas / React + DOM + SVG | **React + Vite + TS**: los juegos son de tarjetas grandes, textos, accesibilidad y interacción táctil; DOM/SVG da mejor legibilidad, responsive real, foco por teclado y pruebas más fiables. Phaser se justifica en juegos de acción/arcade con física; aquí no aportaba. |
| Voz | Web Speech API del navegador / audio pregrabado (Edge TTS, Kokoro, Piper) | **MP3 pregrabados con Edge TTS `es-PE-CamilaNeural`**: voz femenina peruana natural, idéntica en cualquier tablet, sin depender de voces instaladas ni de internet en tiempo de ejecución. Alternativas abiertas evaluadas: Kokoro (3 voces, calidad media en español), Piper (menos natural), Canora Spanish (mejor UTMOS, pero requiere montar el modelo); Edge Camila es natural, gratuita y ya conocida en los proyectos de Eduardo. |
| Instalación en tablet | APK / app nativa / PWA | **PWA**: un enlace, «Agregar a pantalla principal», pantalla completa y caché offline; sin tiendas ni permisos. |
| Datos | Backend / localStorage | **Solo localStorage** en la tablet, sin nombres; botón para copiar resumen o borrar datos. |

## 5. Diseño de los juegos

### Turnos con Lumi
- Sendero de 10 piedras; ficha «Tú» (sol) y ficha «Lumi».
- Alternancia explícita: botón «Avanzar» en turno del niño; botón «¡Te toca, Lumi!» para ceder el turno (aprendizaje del turno verbalizado). Si el niño llega primero, espera y anima a Lumi.
- Evento único de frustración: tras el primer avance de Lumi este se adelanta y aparece la tarjeta: respirar con Lumi / decir cómo me siento / esperar y seguir. Cualquier opción es válida y se registra para el resumen.
- Cierre cooperativo con chips de logros («Esperé mi turno», «Le di el turno a Lumi», «Usé una estrategia de calma»).

### Detectives de emociones
- 6 rondas: cara + historia + 4 opciones con personajes-burbuja. Error ⇒ «Mira otra vez», pista opcional; acierto ⇒ explicación psicoeducativa breve.
- Autoevaluación: «¿Cómo te sientes TÚ ahora?» con hasta dos emociones e intensidad. No hay respuestas incorrectas.
- Registro local: emociones reconocidas al primer intento, pistas usadas y última autoevaluación.

### El semáforo de la calma
- Tres rondas con espera creciente (3.5 s, 4.5 s, 5.5 s). Luz roja = esperar; verde = tocar.
- Toque temprano ⇒ tarjeta de estrategias (respirar, contar hasta 3, decir «¡puedo esperar!») ⇒ reintentar la misma luz. Si se acaba el verde ⇒ «No pasa nada, lo intentamos otra vez».
- Cada logro suma una luciérnaga; cierre con estrategias usadas.

### Rincón de calma (transversal)
Tres respiraciones guiadas (inhalar 3.8 s, exhalar 4.8 s) con círculo animado, texto, voz y botón para terminar antes. Disponible en todo momento en la esquina inferior derecha y desde las tarjetas de estrategia.

### Guía para la terapeuta
Objetivo, cómo jugar, preguntas para conversar y qué observar en cada juego; recomendaciones de uso; límites; resumen local con luciérnagas, partidas completadas, reconocimiento emocional al primer intento, estrategias usadas, última autoevaluación y eventos recientes; botones para copiar el resumen y borrar los datos.

## 6. Sistema visual

- **Concepto**: jardín al anochecer con luciérnagas; Lumi es una luciérnaga con brote verde. Cálido, seguro, no infantilizado en exceso.
- **Paleta**: fondo noche `#0B2826`–`#1C564B`; papel cálido `#FFF9EC`; sol `#FFC857`; menta `#8FE3C0`; coral `#FF8370`; lavanda `#C7B6FF`; tinta `#16332F`.
- **Tipografía**: Fredoka Variable (títulos y botones, redondeada) + Nunito Variable (texto, alta legibilidad).
- **Formas**: puertas en arco en el inicio; escenario tipo página de cuento; personajes-burbuja de emociones con rasgos distintivos; no se usan tarjetas SaaS genéricas ni gradientes decorativos sin propósito.
- **Accesibilidad**: botones ≥ 48 px, foco visible, texto grande, información no dependiente solo del color (semáforo con icono, texto y luz), `prefers-reduced-motion`, voz y sonido desactivables, contraste alto.

## 7. Voz

- 43 clips MP3 en `public/audio/voz/` generados con `scripts/generar_voces.py` desde `scripts/voz_guiones.json`.
- Voz por defecto `es-PE-CamilaNeural` a `-4%` de velocidad. Muestras comparativas de otras voces femeninas (Dalia MX, Salomé CO, Elena AR, Ximena ES) en `Desktop\CARO\Nueva carpeta (5)\muestras_voces\`.
- **Reproducción instantánea**: al cargar la app se descargan los 43 MP3 en segundo plano (empezando por los clips de entrada a cada juego); en el primer gesto se desbloquea el `AudioContext` (con buffer silencioso para iOS) y se decodifican a `AudioBuffer` en memoria. `playVoice()` crea un `AudioBufferSourceNode` y llama `start(0)`: no se vuelve a pedir el archivo ni se espera a la red. Latencia medida: ~70 ms en la primera voz (incluye render de React) y 2–5 ms en las siguientes; funciona offline desde memoria. Si Web Audio no está disponible o falla la decodificación, se usa un elemento `<audio>` como respaldo. Los efectos de sonido breves comparten el mismo `AudioContext`.
- **Desbloqueo robusto en tablet**: en iPadOS/Safari no todos los eventos cuentan como activación del usuario; `unlockAudio()` se invoca en `pointerdown`, `touchstart`, `touchend`, `click` y `keydown` (captura global) y además directamente dentro de los manejadores `onClick` (navegación entre pantallas, efectos de sonido y botón de prueba). Repite `resume()` + buffer silencioso hasta que el contexto está `running`. Esto cubre iPad, Android y navegadores integrados (WhatsApp).
- **Interruptores claros**: Sonido y Voz son interruptores visuales (dorado = activado, gris = desactivado) y la preferencia se guarda; antes el texto «Voz: sí» podía parecer una etiqueta y tocarlo la desactivaba sin que se notara. En la guía hay un botón «Probar sonido y voz».
- **Actualización automática**: cuando un service worker nuevo toma control, la app se recarga una vez para no quedarse con una versión antigua en la tablet.

## 8. Privacidad, ética y seguridad

- Sin backend ni telemetría; almacenamiento local con validación defensiva; resumen sin nombres.
- No se reproducen pruebas psicométricas protegidas ni criterios DSM/CIE.
- Lenguaje cuidadoso: las emociones no son buenas o malas; los errores no se castigan; la frustración se acompaña.
- En la guía: límites claros, edad sugerida, recomendación de detener si hay malestar intenso y líneas de ayuda en Perú (113 opción 5; 100).

## 9. Cómo se construyó

- Scaffold manual Vite 8 + React 19 + TypeScript 7 (la plantilla oficial no se pudo usar por un cambio de npm 12 al pasar argumentos).
- Ilustraciones SVG dibujadas en el código; íconos PWA generados con Pillow.
- Pruebas E2E con Playwright (Chrome headless) en 1024×768; capturas revisadas visualmente en horizontal y vertical.
- Despliegue: GitHub (`edumilla1994/jardin-de-lumi`) + Vercel (build Vite, salida `dist`).

## 10. Criterios de éxito

1. Un niño de 7 a 10 años puede jugar los tres juegos con acompañamiento mínimo de lectura.
2. Caro puede abrir la URL en su tablet, agregarla a la pantalla de inicio y usarla en sesión sin instalar nada más.
3. Los tres objetivos (turnos, emociones, frustración) se practican y se pueden conversar con las preguntas de la guía.
4. El resumen de sesión se copia a la nota clínica sin datos personales.
5. La app no falla sin conexión tras la primera carga y la voz suena natural en español peruano.

## 11. Los tres juegos en 3D

Los tres mini-juegos abren en **3D por defecto** y conservan su **Modo 2D** ilustrado como alternativa (enlace en la cabecera y respaldo sin WebGL). Comparten un jardín nocturno procedural con Three.js en chunks diferidos: **Turnos con Lumi** (dado 3D que se toca o desliza), **Detectives de emociones** (un amigo-burbuja con seis expresiones y orbes de autoevaluación) y **El semáforo de la calma** (semáforo mágico que tiñe el jardín, se puede tocar y libera luciérnagas). Se mantienen la lógica terapéutica, las voces, la tarjeta de calma y el registro en el resumen. Detalle de diseño, investigación y arquitectura en [`juegos3d.md`](juegos3d.md).
