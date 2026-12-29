# Turnos con Lumi 3D — notas de diseño e implementación

Fecha: 2026-12-28 · Estado: **experiencia principal de "Turnos con Lumi"**; la versión ilustrada queda como **Modo 2D** (accesible desde la cabecera del juego y como respaldo si no hay WebGL).

## 1. Qué es

La dinámica terapéutica de **Turnos con Lumi** llevada a un jardín nocturno en 3D con Three.js: el niño o la niña recorre con su sol un sendero de 10 piedras hasta la colina, turnándose con Lumi. La novedad es un **dado 3D** que se toca o se desliza con el dedo y gira para decidir cuántas piedras avanza cada personaje.

Objetivos que conserva del juego original:

- Practicar turnos: esperar el propio, cedérselo a Lumi y tolerar que Lumi avance.
- Practicar una estrategia de calma cuando Lumi se adelanta (una sola vez): respirar, nombrar la emoción o esperar y seguir.
- Cierre cooperativo: ambos llegan juntos a la colina; nadie pierde.
- Accesibilidad y uso en tablet: botones grandes, texto en HTML, voz opcional (Camila), sin conexión y sin datos personales.

## 2. Cómo se juega

| Acción | Cómo |
|---|---|
| Lanzar el dado (tu turno) | Toca el **dado 3D** o **deslízalo** con el dedo (también el botón **«Lanzar dado»**). El dado salta entre chispas, cae con una onda de luz y se detiene mostrando 1 o 2, con un **«+1» / «+2»** flotante y la voz de Camila. |
| Dar el turno a Lumi | Di en voz alta «¡Te toca, Lumi!» y toca el botón **«¡Te toca, Lumi!»** (o el dado, que ese turno es de Lumi). |
| Mirar alrededor | Arrastra el dedo o el mouse sobre el jardín: la cámara orbita y, al soltar, vuelve sola a la vista base. |
| Reacciones y mundo | Toca a **Lumi** o al **sol** (saltan o giran con chispas); toca el **estanque** (ondas circulares en el agua y salpicadura de luz); toca los **hongos** (rebotan soltando esporas); toca el **suelo** (chispitas). |
| Calma | Si Lumi se adelanta aparece la tarjeta de calma de siempre y el botón **Rincón de calma** sigue disponible en tablet. |
| Modo 2D | Enlace discreto «Modo 2D» en la cabecera del juego; usa la versión ilustrada y el botón «Volver al 3D». |
| Repetir | En la llegada a la colina, «Jugar otra vez» reinicia posiciones, dado y cámara. |

La barra superior (Sonido, Voz, Guía para Caro) y la Guía funcionan igual que en el resto de la app. El resumen de sesión registra la partida y las estrategias con las mismas claves que el juego 2D. Los sonidos de dado, campanita, salpicadura y rebote respetan el interruptor de Sonido.

## 3. El dado y la salvaguarda terapéutica

**Por qué el dado no es aleatorio de verdad.** En un juego de mesa con dado totalmente al azar, un niño puede quedarse atrás muchas veces seguidas, o Lumi puede llegar antes y romper el encuadre cooperativo. El diseño original pide una única situación de frustración controlada y un final donde ambos llegan juntos.

Por eso el dado es una **interfaz lúdica sobre la misma secuencia ya diseñada**:

- `CHILD_STEPS = [2, 1, 2, 1, 2, 1, 2, 1, 2, 1]`
- `LUMI_STEPS = [2, 2, 1, 1, 2, 1, 2, 1, 2, 1]`

La animación del dado (salto, giro, aterrizaje, chispas, onda, pulso de luz, `+N` y voz) es real y la cara que queda a la vista es siempre el resultado de ese turno. Así se conserva el recorrido terapéutico (Lumi se adelanta una vez al inicio y ambos llegan a 10 en la séptima ronda de cada uno) sin quitar la sorpresa de lanzar el dado.

**Voces nuevas (Edge TTS, `es-PE-CamilaNeural`):** `dado_uno`, `dado_dos`, `dado_lumi_uno`, `dado_lumi_dos`. Se añadieron a `scripts/voz_guiones.json`, `src/lib/voice.ts` y `public/audio/voz/` (4 MP3). El resto de la app conserva sus 43 clips originales.

## 4. Dirección visual: un viaje de cámara

La investigación partió de técnicas de sitios 3D premiados (Awwwards/FWA 2025–2026) y de juegos web estilo *cozy*:

- **Firma:** recorrido de cámara por un sendero con curva (`CatmullRomCurve3`), niebla y destino visible desde el inicio (la colina con bandera, el árbol luminoso y la luna).
- **Atmósfera:** luciérnagas en `Points` con shader propio (halo + núcleo + parpadeo), polvillo flotante, **pétalos** que caen con vaivén, estrellas titilantes, **estrellas fugaces** periódicas, **aurora boreal** animada en dos cintas shader, niebla exponencial y un **estanque** con ondas, nenúfares, lotos farol y destellos animados.
- **Grado:** tone mapping ACES, destello en cruz de la luna, halos aditivos (luna, piedras, flores, farolitos, dado), scrim y viñeta en CSS con un grano de película muy suave, y tipografía en DOM (nunca dentro del canvas) para mantener la legibilidad.
- **Regla de combinación:** una firma (sendero + cámara) + atmósfera (partículas/niebla/aurora) + grado (luz/halos/viñeta/grano). Nada más compite por la atención.

Decisiones de arte:

- Jardín al anochecer con la paleta del proyecto: noche teal (`#03141c`→`#18464d`), papel cálido, sol `#ffc857`, menta `#8fe3c0`, coral `#ff8370`, lavanda `#c7b6ff`.
- Estilo cuento/low-poly: terreno con colores por vértice, hierba instanciada, arbustos facetados, hojas extruidas, hongos con lunares, flores-octaedro que brillan, **farolitos de piedra** con luz cálida y **gran árbol de flores luminosas** en la colina.
- Personajes procedurales: Lumi (cuerpo dorado, panza crema, brote verde, alas translúcidas que aletean, cola luminosa, tres estados de ánimo: feliz, sorpresa «wow» y celebración) y el sol «Tú» (rayos que giran, sonrisa, etiquetas 3D).
- El dado: cubo redondeado crema con pips verde tinta (`RoundedBoxGeometry`), flota a la derecha del encuadre, con etiqueta «Toca el dado» cuando se puede lanzar y halo del color del turno (dorado para ti, menta para Lumi). Al caer lanza una onda expansiva y un estallido de chispas; durante el resultado aparece un `+1` / `+2` flotante sobre el dado.

## 5. Arquitectura

```
src/
  screens/Turnos3D.tsx        lógica de juego, voz, UI superpuesta, carga diferida
  screens/turnos3d.css        estilos del visor, dock, tarjetas y responsive
  lib/turnos3d/
    engine.ts                 renderer, cámara, luces/sombras, bucle, punteros, calidad adaptativa
    scenery.ts                cielo, luna, estrellas, aurora, fugaces, terreno, sendero,
                              piedras, árbol, farolitos, plantas, estanque, pétalos,
                              luciérnagas, bandera
    characters.ts             Lumi, sol, sombras de contacto, reacciones
    die.ts                    dado redondeado, pips, giro/aterrizaje, etiqueta
    fx.ts                     pool de chispas y ondas expansivas reutilizables
    path.ts                   curva del sendero, altura del terreno, estanque
    textures.ts               texturas procedurales en canvas (glow, luna 512 px,
                              etiquetas de piedra 512 px, etiquetas de nombre,
                              pista del dado, pétalo, anillo, destello, +1/+2)
    palette.ts, rng.ts        paleta y generador pseudoaleatorio determinista
```

Decisiones técnicas:

- **Three.js 0.188 como dependencia única del chunk 3D.** `Turnos3D` se carga con `React.lazy`, así que el inicio y los otros juegos no descargan Three.js hasta abrir Turnos. El service worker precachea el chunk para uso sin conexión. La versión 2D sigue en el bundle inicial.
- **Todo es procedural.** No hay modelos GLB, HDRIs ni imágenes externas: geometrías de Three, canvas 2D para texturas y shaders propios (cielo, estrellas, luciérnagas, agua con ondas, aurora). El escenario se genera con semilla fija para que se vea igual cada vez.
- **Resolución:** `devicePixelRatio` hasta 2, `setSize` real con `ResizeObserver`, texturas con mipmaps y anisotropía hasta 8×, geometrías con más segmentos. **Calidad adaptativa:** si el dispositivo mantiene fotogramas lentos (>36 ms durante ~2 s) se reduce la resolución de render (2 → 1.5 → 1); `?calidad=alta` desactiva ese descenso. `prefers-reduced-motion` acorta el giro del dado, apaga la órbita por arrastre y congela el movimiento ambiental.
- **Sombras:** una luz direccional cálida con `PCFShadowMap` (1024²) que cubre el sendero; reciben sombra el terreno, el sendero y las piedras; proyectan personajes, piedras, hojas, hongos, farolitos, árbol y bandera. Se suman sombras de contacto bajo los personajes.
- **Cámara:** sigue un punto sesgado hacia quien va detrás (`lo + spread · 0.14`) y se aleja un poco según la separación (`spreadZoom`) para que ambos personajes queden siempre en cuadro. En calma/cierre baja la mirada y se aleja para dejar ver a los personajes por encima de las tarjetas. El encuadre se adapta a horizontal, tablet vertical y móvil.
- **Dado anclado a la cámara:** se coloca en el espacio de cámara según el aspecto (4,25 unidades en pantallas estrechas) con fracción de pantalla objetivo; por eso siempre queda grande y a la mano sin tapar a los personajes. Su orientación se calcula con cuaterniones (`setFromUnitVectors` + giro) para que la cara del resultado mire a cámara; el giro es una rotación incremental con `slerp` final a la cara correcta.
- **Interacción por punteros:** `pointerdown/move/up` sobre el host del canvas. El dado se detecta proyectando su centro y radio a píxeles CSS (área de toque generosa). Si el gesto empieza en el dado, tocarlo **o deslizarlo** lo lanza. Arrastrar fuera del dado ajusta `orbitYaw`/`orbitPitch` con retorno elástico; en táctil solo giro horizontal (`touch-action: pan-y`). Los toques en el mundo usan `Raycaster` contra hongos, estanque y terreno.
- **Efectos reutilizables (`fx.ts`):** un `Points` con shader propio para hasta 320 chispas (tamaño/color/alfa por partícula) y un pool de 6 ondas expansivas con textura de anillo; sin geometrías nuevas por efecto. Se usan en el dado, las piedras, Lumi, los personajes, los hongos, el estanque y el suelo.
- **Sin WebGL:** si `WebGLRenderer` falla o se pierde el contexto, la pantalla muestra un aviso con «Jugar versión ilustrada» (va al Modo 2D) y «Volver al jardín».
- **Rendimiento:** vegetación en `InstancedMesh` (900 briznas de hierba, 56 arbustos, 28 rocas, 22 juncos), un solo `Points` para todas las luciérnagas y otro para el polvillo, sprites compartidos, sin post-procesado pesado (los halos son sprites aditivos) y solo 3 luces principales (hemisferio + 2 direccionales) más luces puntuales pequeñas en Lumi, el dado y la bandera. `setAnimationLoop` se detiene al desmontar y se liberan geometrías, materiales y texturas.

## 6. Accesibilidad y cuidado

- Todos los botones y tarjetas son HTML real; el canvas es decorativo/interactivo con `aria-label`, y el dado tiene alternativa en el botón «Lanzar dado».
- El dado nunca bloquea el flujo: se puede jugar todo con los botones grandes. «Modo 2D» está siempre a un toque.
- Colores del turno acompañados de texto («¡TU TURNO!», «TURNO DE LUMI») y de la etiqueta 3D.
- En móviles muy estrechos (≤ 620 px) se oculta el botón flotante «Rincón de calma» para no tapar el botón principal; la tarjeta de calma del juego sigue ofreciendo respirar y nombrar emociones.
- Lenguaje y límites terapéuticos sin cambios: no es prueba psicométrica, no diagnostica; los datos siguen solo en la tablet.

## 7. Pruebas realizadas

- Recorrido completo con Playwright (Chrome headless, 1024×768): 14 tiradas, tarjeta de calma resuelta por «nombrar emoción» y por «esperar y seguir», llegada a la colina, resumen en `localStorage` (`turnosCompleted`, `fireflies`, estrategia registrada) y reinicio.
- Toque real sobre el dado 3D (proyección a píxeles) en horizontal, vertical y móvil; gesto de deslizar el dado.
- 768×1024 (tablet vertical) y 390×844 (móvil): sin desbordes horizontales; dado, etiqueta `+N` y dock bien ubicados.
- Interacciones del mundo: ondas en el estanque al tocar el agua, rebote y esporas de hongos, reacciones de personajes, órbita por arrastre y retorno a la vista base.
- `prefers-reduced-motion`: el dado se resuelve en 0,42 s sin giro rápido y la posición se actualiza; sin errores de consola.
- Respaldo a Modo 2D y vuelta al 3D; smoke test de Inicio, Emociones, Semáforo y Guía sin errores.
- `npm run build` con chunk 3D separado (~175 KB gzip) y precache PWA de 72 archivos (incluye las 4 voces nuevas).

## 8. Próximos pasos sugeridos

1. Probar en la tablet real de Caro con dedos pequeños: tamaño percibido del dado y legibilidad de la etiqueta.
2. Evaluar en tablet real el rendimiento con sombras y densidad de píxeles (la calidad adaptativa ya reduce la resolución si hace falta).
3. Llevar el dado y las interacciones del jardín a otros juegos (p. ej. un tablero de emociones en 3D).
4. Evaluar floraciones adicionales (más animales del jardín, mascota que sigue al sol) sin perder el ritmo tranquilo de la sesión.
