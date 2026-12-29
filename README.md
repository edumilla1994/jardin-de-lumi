# El Jardín de Lumi

**En vivo:** https://jardin-de-lumi.vercel.app · **Repositorio:** https://github.com/edumilla1994/jardin-de-lumi

Aplicación web tranquila con **tres mini-juegos para niños y niñas de 7 a 10 años** que se usan en sesión junto a una psicóloga o psicólogo. Practica tres cosas concretas:

| Juego | Qué practica | Cómo |
|---|---|---|
| **Turnos con Lumi** | Respetar turnos: esperar el propio, dar el turno al otro y tolerar que el otro avance primero | **En 3D:** lanza el dado (tocándolo o deslizándolo) para avanzar por un jardín nocturno; cuando Lumi se adelanta aparece una tarjeta de calma (respirar, decir cómo me siento o esperar y seguir). La versión ilustrada está a un toque en «Modo 2D». |
| **Detectives de emociones** | Reconocer emociones en otros y nombrar la emoción propia del momento | Seis rondas de caras + historias y, al final, «¿Cómo te sientes TÚ ahora?» con intensidad |
| **El semáforo de la calma** | Tolerar la espera y la frustración usando estrategias de regulación | Luz roja = esperar; luz verde = tocar. Si se apura, elige una estrategia (respirar, contar hasta 3, decir «¡puedo esperar!») y vuelve a intentarlo |

Siempre disponible: **Rincón de calma** (tres respiraciones guiadas) y **Guía para la terapeuta** con orientaciones, preguntas para conversar, qué observar y un resumen copiable de la sesión.

> Herramienta de apoyo psicoeducativo. No es una prueba psicométrica, no diagnostica ni reemplaza el juicio clínico. Los datos se guardan **solo en la tablet** (almacenamiento local), sin nombres ni envío a internet.

## Turnos con Lumi en 3D

La puerta **«Turnos con Lumi»** del inicio abre directamente la aventura en 3D (Three.js se carga de forma diferida: el resto de la app no pesa más). La versión ilustrada sigue disponible como **«Modo 2D»** en la cabecera del juego y como respaldo si el dispositivo no puede dibujar WebGL.

- **El dado:** en tu turno toca el dado 3D o deslízalo con el dedo (también sirve el botón «Lanzar dado»). Gira entre chispas, cae con una onda de luz y muestra cuántas piedras avanzas (1 o 2), con un «+1» / «+2» flotante y la voz de Camila. En el turno de Lumi, el dado se lanza al decir «¡Te toca, Lumi!» y pulsar el botón o el dado. La secuencia de resultados está calibrada para conservar el recorrido terapéutico: Lumi se adelanta una sola vez y ambos llegan juntos a la colina.
- **Un jardín mágico:** aurora boreal animada, luna con destello, estrellas fugaces, un gran árbol luminoso en la colina, farolitos de piedra, pétalos que caen, estanque con lotos farol y ondas, sombras suaves, luciérnagas y confeti al llegar.
- **Toca el mundo:** arrastra para mirar alrededor (vuelve solo a la vista base); toca a Lumi o al sol para que reaccionen; toca el estanque para hacer ondas, los hongos para que reboten soltando esporas, o el suelo para chispitas, con sonidos suaves que respetan el interruptor de Sonido.
- **Misma voz y calma:** se reutilizan las narraciones de Camila y se añadieron 4 clips para cantar el resultado del dado; la tarjeta de calma, el Rincón de calma y el registro en la Guía funcionan igual que en 2D. El resumen de la Guía suma las mismas luciérnagas y estrategias.
- **Rendimiento y sin conexión:** todo el 3D es procedural (geometría y texturas dibujadas en canvas), sin modelos ni imágenes externas. La resolución se adapta si el dispositivo va lento (y `?calidad=alta` fuerza la máxima calidad), respeta `prefers-reduced-motion` y, si no hay WebGL, ofrece abrir la versión ilustrada.
- Detalles de diseño y decisiones técnicas en [`docs/turnos3d.md`](docs/turnos3d.md).

## Capturas

| Inicio | Turnos con Lumi |
|---|---|
| ![Inicio](docs/capturas/01_inicio.png) | ![Turnos con Lumi](docs/capturas/02_turnos.png) |
| **Detectives de emociones** | **El semáforo de la calma** |
| ![Detectives de emociones](docs/capturas/03_emociones.png) | ![El semáforo de la calma](docs/capturas/04_semaforo.png) |

Más detalle de la guía para la terapeuta en [`docs/capturas/05_guia.png`](docs/capturas/05_guia.png) y decisiones de diseño en [`docs/diseno.md`](docs/diseno.md).

| Turnos en 3D | El dado |
|---|---|
| ![Turnos en 3D](docs/capturas/06_3d_inicio.png) | ![El dado](docs/capturas/07_3d_dado.png) |
| **Calma en 3D** | **Llegada a la colina** |
| ![Calma en 3D](docs/capturas/08_3d_calma.png) | ![Llegada a la colina](docs/capturas/09_3d_final.png) |
| **Turnos en 3D (vertical)** | **Turnos en 3D (móvil)** |
| ![Turnos en 3D vertical](docs/capturas/10_3d_vertical.png) | ![Turnos en 3D móvil](docs/capturas/11_3d_movil.png) |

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

Stack: **React 19 + TypeScript + Vite 8**, `vite-plugin-pwa` (Workbox), Fontsource (Fredoka + Nunito), ilustraciones SVG propias, sonidos sintetizados con Web Audio API y **Three.js 0.188** (solo en el chunk diferido de la pantalla 3D).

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
    turnos3d/           motor 3D (Three.js): escena, sendero, personajes, dado, efectos (fx.ts)
  components/           Lumi, EmotionFace, fondo, barra superior, respiración
  screens/
    Home, Turnos, Emociones, Semaforo, Guia
    Turnos3D.tsx        juego de turnos en 3D (carga diferida)
    turnos3d.css        estilos del visor 3D y sus tarjetas
  styles.css            sistema visual completo y responsive
docs/
  diseno.md             decisiones de diseño y enfoque terapéutico
  turnos3d.md           diseño e implementación de la versión 3D con dado
  capturas/             capturas de la app (2D y 3D)
```

### Pruebas realizadas

- Flujo E2E completo con Playwright (Chrome headless, 1024×768): los tres juegos de principio a fin, respuestas correctas/incorrectas, pistas, autoevaluación, estrategias de calma, persistencia tras recargar, guía con datos, copiar resumen y borrar datos. Sin errores de consola.
- Revisión visual en tablet horizontal (1024×768) y vertical (768×1024).
- Build de producción con PWA: 43 audios y fuentes precacheadas.
- Prueba de latencia de voz: 43 MP3 descargados una sola vez al cargar; primera voz ~70 ms; voces siguientes **2–5 ms** desde memoria; reproducción verificada **sin conexión** (offline) usando `AudioBuffer`, sin fallback HTML.
- Simulación de tablet con toque real: **Android tablet** (Chromium 800×1280 y 1280×800, `has_touch`) y **iPad** (WebKit 810×1080 y 1080×810): sin desbordes horizontales en inicio, turnos, emociones, semáforo y guía. En Chromium con toque, el `AudioContext` queda `running` y la voz suena desde el primer toque; el desbloqueo se intenta en `pointerdown`, `touchstart`, `touchend`, `click` y directamente en los `onClick` (navegación, sonidos y prueba de audio).
- Botón **«Probar sonido y voz»** en la guía y verificación de interruptores de Sonido/Voz.
- **Turnos en 3D (experiencia principal)**: flujo E2E completo en 1024×768, 768×1024 y móvil 390×844; tiro del dado tocándolo y deslizándolo (con toque real sobre el dado 3D); tarjeta de calma resuelta por «nombrar emoción» y por «esperar y seguir»; reinicio y llegada a la colina; interacciones con estanque (ondas), hongos (rebote y esporas), personajes y órbita por arrastre; `prefers-reduced-motion`; respaldo a Modo 2D; sin errores de consola. Build de producción con Three.js en chunk diferido (175 KB gzip) y service worker precacheando todo, incluidas las 4 voces nuevas.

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
