# El Jardín de Lumi

**En vivo:** https://jardin-de-lumi.vercel.app · **Repositorio:** https://github.com/edumilla1994/jardin-de-lumi

Aplicación web tranquila con **tres mini-juegos en 3D para niños y niñas de 7 a 10 años** que se usan en sesión junto a una psicóloga o psicólogo. Cada juego tiene su **Modo 2D** ilustrado como alternativa. Practica tres cosas concretas:

| Juego | Qué practica | Cómo |
|---|---|---|
| **Turnos con Lumi** | Respetar turnos: esperar el propio, dar el turno al otro y tolerar que el otro avance primero | **En 3D:** lanza el dado (tocándolo o deslizándolo) para avanzar por un jardín nocturno; entre turnos salen **cartas sorpresa** con minijuegos (parejas, dado de retos, luciérnagas) y una carta que pregunta si quiere seguir jugando; cuando Lumi se adelanta aparece la tarjeta de calma. |
| **Detectives de emociones** | Reconocer emociones en otros y nombrar la emoción propia del momento | **En 3D:** un amigo-burbuja expresa la emoción de seis historias distintas; al final, «¿Cómo te sientes TÚ ahora?» con hasta dos emociones e intensidad. |
| **El semáforo de la calma** | Tolerar la espera y la frustración usando estrategias de regulación | **En 3D:** un semáforo mágico tiñe el jardín de rojo (espera) o verde (toca el semáforo o el botón). Si te apuras, eliges una estrategia (respirar, contar hasta 3, decir «¡puedo esperar!») y vuelves a intentarlo. |

Siempre disponible: **Rincón de calma** (tres respiraciones guiadas) y **Guía para la terapeuta** con orientaciones, preguntas para conversar, qué observar y un resumen copiable de la sesión.

> Herramienta de apoyo psicoeducativo. No es una prueba psicométrica, no diagnostica ni reemplaza el juicio clínico. Los datos se guardan **solo en la tablet** (almacenamiento local), sin nombres ni envío a internet.

## Los tres juegos en 3D

Las tres puertas del inicio abren directamente su aventura en 3D (Three.js se carga de forma diferida por juego: el resto de la app no pesa más). Cada juego tiene un enlace **«Modo 2D»** en la cabecera y, si el dispositivo no puede dibujar WebGL, ofrece «Jugar versión ilustrada».

- **Turnos con Lumi:** das vueltas al dado 3D tocándolo o deslizándolo (también hay botón «Lanzar dado»); gira entre chispas, cae con una onda de luz y muestra 1 o 2, con un «+1» / «+2» flotante y la voz de Camila. La secuencia está calibrada para conservar el recorrido terapéutico: Lumi se adelanta una sola vez y ambos llegan juntos a la colina. Entre los turnos 1, 3, 5 y 7 aparecen **cartas sorpresa** con minijuegos breves, sin puntaje ni penalización: **parejas de emociones** (memoria con 3 parejas), **dado de retos** (acción para mover el cuerpo), **Simón de luciérnagas** (repetir 3 colores) y una **carta que pregunta «¿Quieres seguir jugando?»** con opciones «Sí, sigamos» o «Parar aquí» (y «Volver al jardín» si prefiere). Todos tienen botón «Saltar» y se pueden resolver con toques grandes; cada resultado queda como nota automática en la Guía.
- **Detectives de emociones:** un amigo-burbuja expresa cada emoción con color, cara y movimiento propios (alegría con lengüita y chispas, tristeza con lágrima, enojo con vaporcitos, miedo con sudor y tiritar, sorpresa con saltitos, calma respirando con halo y pétalos). Tras cada acierto se le puede acompañar tocando **un gesto con ícono** (👂 escuchar, 🤗 quedarse, 🌬️ respirar) y el personaje reacciona en 3D con chispas, ondas y sonido; sin frases largas que leer. En la autoevaluación, orbes de tus emociones flotan junto a Lumi y crecen con la intensidad.
- **El semáforo de la calma:** un semáforo mágico en el claro; en rojo el jardín se tiñe de cálido y un aro de respiración se expande y contrae despacio para marcar el ritmo (inhala al crecer, exhala al encogerse); en verde se enciende, suena «¡Ahora!» y puedes tocar el **botón o el propio semáforo**. Cada logro libera una luciérnaga que orbita la linterna.
- **Un jardín mágico compartido:** aurora boreal animada, luna con destello, estrellas fugaces, un gran árbol luminoso en la colina, farolitos de piedra, pétalos que caen, estanque con lotos farol y ondas, sombras suaves y luciérnagas. En todos los juegos puedes arrastrar para mirar alrededor (vuelve solo a la vista base), tocar a Lumi o al sol, hacer ondas en el estanque, rebotar hongos y soltar chispitas en el suelo, con sonidos suaves que respetan el interruptor de Sonido.
- **Más profundo sin más texto para el niño:** la investigación sobre etiquetado emocional, co-regulación, respiración pausada e intenciones «si… entonces» se aplica con gestos, ritmo visual, voz y reacciones 3D, sin sumar párrafos ni preguntas escritas al juego. El texto extra vive en la **Guía para la terapeuta**: orientaciones, una frase «Cuando…, yo puedo…» para conversar al cerrar y notas automáticas de lo que hizo el niño en «Últimos momentos» (incluidas las cartas sorpresa: parejas, dado, Simón y si eligió seguir o parar). Nunca se pide ni se guarda el nombre del niño.
- **Misma voz y calma:** 47 narraciones de Camila (incluye 4 clips nuevos para el resultado del dado); las tarjetas de calma, el Rincón de calma y el registro en la Guía funcionan igual que en 2D.
- **Rendimiento y sin conexión:** todo el 3D es procedural (geometría y texturas dibujadas en canvas), sin modelos ni imágenes externas; la resolución se adapta si el dispositivo va lento (`?calidad=alta` fuerza la máxima calidad), respeta `prefers-reduced-motion` y funciona sin conexión tras la primera carga.
- Detalles de diseño, investigación y decisiones técnicas en [`docs/juegos3d.md`](docs/juegos3d.md).

## Capturas

| Inicio | Turnos con Lumi (3D) |
|---|---|
| ![Inicio](docs/capturas/01_inicio.png) | ![Turnos en 3D](docs/capturas/06_3d_inicio.png) |
| **El dado** | **Calma en 3D** |
| ![El dado](docs/capturas/07_3d_dado.png) | ![Calma en 3D](docs/capturas/08_3d_calma.png) |
| **Detectives de emociones 3D** | **Emociones: ¿cómo te sientes tú?** |
| ![Detectives de emociones 3D](docs/capturas/12_3d_emociones.png) | ![Emociones: tú ahora](docs/capturas/14_3d_emociones_yo.png) |
| **El semáforo de la calma 3D (rojo)** | **El semáforo de la calma 3D (verde)** |
| ![Semáforo rojo](docs/capturas/16_3d_semaforo_rojo.png) | ![Semáforo verde](docs/capturas/17_3d_semaforo_verde.png) |
| **Llegada a la colina** | **Turnos en 3D (vertical)** |
| ![Llegada a la colina](docs/capturas/09_3d_final.png) | ![Turnos en 3D vertical](docs/capturas/10_3d_vertical.png) |
| **Turnos en 3D (móvil)** | **Alegría en el claro** |
| ![Turnos en 3D móvil](docs/capturas/11_3d_movil.png) | ![Alegría en el claro](docs/capturas/13_3d_emociones_alegria.png) |

Capturas del **Modo 2D** ilustrado: [`02_turnos.png`](docs/capturas/02_turnos.png), [`03_emociones.png`](docs/capturas/03_emociones.png), [`04_semaforo.png`](docs/capturas/04_semaforo.png) y la guía en [`05_guia.png`](docs/capturas/05_guia.png). Decisiones de diseño en [`docs/diseno.md`](docs/diseno.md).

## Cómo se usa en la tablet

Es una web instalable (PWA): no se descarga de una tienda de aplicaciones.

1. Abrir el enlace en Chrome (Android) o Safari (iPad).
2. Menú del navegador → **«Agregar a pantalla principal»** / **«Instalar aplicación»**. Queda un ícono como cualquier app y se abre a pantalla completa.
3. En la barra superior, **Sonido** y **Voz** tienen un interruptor: **dorado = activado**, **gris = desactivado**. Tócalos si no escuchas nada. La voz es narración en español peruano (voz femenina **Camila**).
4. En **Guía para Caro** hay un botón **«Probar sonido y voz»** para verificar el audio en la tablet en un toque.
5. La primera vez que se abre con internet queda cacheada para funcionar sin conexión. Si hay una versión nueva publicada, la app se recarga sola al tomar control el service worker.

## Voz y narración

La voz no depende de las voces del sistema de la tablet: las 47 narraciones están grabadas en MP3 con **Edge TTS**, voz **`es-PE-CamilaNeural`** (femenina, español de Perú, natural), a velocidad `-4 %`. Están en `public/audio/voz/` (~1.5 MB) y las precachea el service worker.

**Reproducción instantánea:** al abrir la app los 47 clips se descargan en segundo plano (con prioridad para los que suenan primero) y, en el primer toque, se decodifican a `AudioBuffer` en memoria. `playVoice()` los reproduce con Web Audio API (`AudioBufferSourceNode`), sin volver a pedir el archivo: latencia medida de **2–5 ms** (~70 ms solo en la primera voz tras el primer toque, que incluye el render). Funciona igual sin conexión una vez cargada; si Web Audio falla, hay un respaldo con `<audio>`.

Para regenerarlas o cambiar de voz:

```powershell
python -m pip install edge-tts
python scripts/generar_voces.py --listar-voces
python scripts/generar_voces.py                                   # Camila (por defecto)
python scripts/generar_voces.py --voz es-MX-DaliaNeural --rate=-4%
python scripts/generar_voces.py --solo turnos_intro turnos_fin
```

Los textos de cada clip están en `scripts/voz_guiones.json`. Si se agrega una narración nueva, se añade la clave al JSON, se regenera el audio y se llama `playVoice('clave', vozActiva)` en el código.

## Desarrollo

Requisitos: Node.js 20+ (probado con Node 26), npm.

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ y el service worker PWA
npm run preview    # sirve la build de producción
```

Stack: **React 19 + TypeScript + Vite 8**, `vite-plugin-pwa` (Workbox), Fontsource (Fredoka + Nunito), ilustraciones SVG propias, sonidos sintetizados con Web Audio API y **Three.js 0.188** (solo en los chunks diferidos de las pantallas 3D).

### Estructura

```
public/
  audio/voz/            47 narraciones MP3 (Camila, es-PE; incluye 4 del dado)
  icons/                íconos PWA (192, 512, maskable, apple-touch)
  favicon.svg
scripts/
  generar_voces.py      regenera las narraciones con Edge TTS
  voz_guiones.json      texto de cada clip
src/
  App.tsx               navegación, ajustes y estadísticas locales
  data/                 emociones, rondas, intensidades y estrategias
  lib/
    audio.ts, voice.ts  audio (Web Audio) y voz (MP3)
    storage.ts          almacenamiento local
    jardin3d/           base 3D compartida: stage (renderer, luces, sombras, calidad),
                        scenery, characters (Lumi y sol), fx, textures, path, palette
    turnos3d/           motor del juego de turnos y dado 3D
    emociones3d/        motor del claro de emociones y amigo-burbuja
    semaforo3d/         motor del semáforo mágico
  components/           Lumi, EmotionFace, fondo, barra superior, respiración
    minigames/          cartas sorpresa de Turnos: juego de parejas, dado de retos,
                        Simón de luciérnagas y carta «¿Quieres seguir jugando?»
  screens/
    Home, Turnos, Emociones, Semaforo, Guia
    Turnos3D.tsx, Emociones3D.tsx, Semaforo3D.tsx   (juegos en 3D, carga diferida)
    jardin3d.css        estilos de los visores 3D y sus tarjetas
  styles.css            sistema visual completo y responsive
docs/
  diseno.md             decisiones de diseño y enfoque terapéutico
  juegos3d.md           diseño, investigación e implementación de los tres juegos en 3D
  capturas/             capturas de la app (3D y Modo 2D)
```

### Pruebas realizadas

- Flujo E2E completo con Playwright (Chrome headless, 1024×768): los tres juegos de principio a fin, respuestas correctas/incorrectas, pistas, autoevaluación, estrategias de calma, persistencia tras recargar, guía con datos, copiar resumen y borrar datos. Sin errores de consola.
- Revisión visual en tablet horizontal (1024×768) y vertical (768×1024).
- Build de producción con PWA: 43 audios y fuentes precacheadas.
- Prueba de latencia de voz: 43 MP3 descargados una sola vez al cargar; primera voz ~70 ms; voces siguientes **2–5 ms** desde memoria; reproducción verificada **sin conexión** (offline) usando `AudioBuffer`, sin fallback HTML.
- Simulación de tablet con toque real: **Android tablet** (Chromium 800×1280 y 1280×800, `has_touch`) y **iPad** (WebKit 810×1080 y 1080×810): sin desbordes horizontales en inicio, turnos, emociones, semáforo y guía. En Chromium con toque, el `AudioContext` queda `running` y la voz suena desde el primer toque; el desbloqueo se intenta en `pointerdown`, `touchstart`, `touchend`, `click` y directamente en los `onClick` (navegación, sonidos y prueba de audio).
- Botón **«Probar sonido y voz»** en la guía y verificación de interruptores de Sonido/Voz.
- **Turnos en 3D**: flujo E2E completo en 1024×768, 768×1024 y móvil 390×844; tiro del dado tocándolo y deslizándolo (con toque real sobre el dado 3D); tarjeta de calma resuelta por «nombrar emoción» y por «esperar y seguir»; reinicio y llegada a la colina; interacciones con estanque (ondas), hongos (rebote y esporas), personajes y órbita por arrastre; `prefers-reduced-motion`; respaldo a Modo 2D; sin errores de consola.
- **Cartas sorpresa y minijuegos de Turnos 3D:** flujo E2E completo en build de producción con los 4 eventos en orden (parejas de emociones, dado de retos, carta «¿Quieres seguir jugando?», Simón de luciérnagas); parejas con un fallo deliberado y nota «1 intento fallido»; dado de retos y botón «Saltar»; carta con «Sí, sigamos», «Parar aquí» → «Seguir jugando» (vuelve al juego) y «Parar aquí» → «Volver al jardín» (no cuenta la partida como completada); Simón con fallo deliberado y repetición, y nota «1 intento extra»; las cuatro cartas en móvil 390×844 caben sin desbordes ni scroll; notas guardadas en «Últimos momentos»; sin errores de consola.
- **Detectives de emociones 3D**: seis rondas completas con error deliberado y pista, gestos de acompañamiento con íconos (👂 🤗 🌬️) con reacción 3D y una sola nota por ronda en la Guía, autoevaluación con dos emociones e intensidad persistida en `localStorage`, sin texto nuevo en la autoevaluación/cierre, móvil 390×844 sin desbordes; sin errores de consola.
- **El semáforo de la calma 3D**: tres rondas completas con acierto por botón y por toque directo al semáforo 3D, toque temprano con estrategias «contar hasta 3» y «decir ¡puedo esperar!», tres luciérnagas y cierre; tablet vertical y móvil; sin errores de consola.
- **Guía para la terapeuta:** notas automáticas de gestos, estrategias y autoevaluación en «Últimos momentos», más las frases «Cuando…, yo puedo…» para conversar al cerrar; verificado en build de producción.
- **Build de producción:** chunks 3D diferidos (Turnos, Emociones y Semáforo) con Three.js fuera del bundle inicial (chunk común ~164 KB gzip; inicial ~92 KB gzip) y service worker precacheando todo, incluidas las 4 voces nuevas del dado.

## Despliegue en Vercel

El proyecto es estático (Vite → `dist/`). Vercel detecta Vite automáticamente: build `npm run build`, salida `dist`.

```powershell
npm i -g vercel     # o usar npx vercel
vercel --prod
vercel git connect  # auto-deploy en cada push a main
```

## Privacidad y límites

- Sin cuentas, sin analytics, sin backend y sin envío de datos.
- El resumen de sesión se guarda en `localStorage` de la tablet; se puede copiar y borrar desde la guía.
- No incluye pruebas protegidas ni criterios diagnósticos textuales.
- Edad sugerida: 7 a 10 años, con lectura acompañada si hace falta. Si hay malestar intenso o señales de riesgo, detener el juego y seguir el protocolo profesional correspondiente.
- En Perú: Línea **113 opción 5** (salud mental, MINSA, gratuita, 24 h) y **Línea 100** (violencia familiar y sexual).

## Créditos y licencias

- Código: MIT (ver `LICENSE`).
- Tipografías: **Fredoka** y **Nunito** vía Fontsource (SIL Open Font License 1.1).
- Personajes, ilustraciones y fondo: SVG originales de este proyecto.
- Narración: generada con **Edge TTS** (voces neuronales de Microsoft; `es-PE-CamilaNeural`).
- Librerías: React, Vite, vite-plugin-pwa (MIT); Three.js y su `RoundedBoxGeometry` (MIT) solo en la pantalla 3D.
