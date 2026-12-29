# Turnos con Lumi 3D — notas de diseño e implementación

Fecha: 2026-12-28 · Estado: **experimento jugable** integrado en la app (se abre desde el botón «Turnos en 3D» del inicio).

## 1. Qué es

La misma dinámica terapéutica de **Turnos con Lumi**, llevada a un jardín nocturno en 3D con Three.js. El niño o la niña recorre con su sol un sendero de 10 piedras hasta la colina, turnándose con Lumi. La novedad es un **dado 3D** que se toca y gira para decidir cuántas piedras avanza cada personaje.

Objetivos que conserva del juego 2D:

- Practicar turnos: esperar el propio, cedérselo a Lumi y tolerar que Lumi avance.
- Practicar una estrategia de calma cuando Lumi se adelanta (una sola vez, como en 2D): respirar, nombrar la emoción o esperar y seguir.
- Cierre cooperativo: ambos llegan juntos a la colina; nadie pierde.
- Accesibilidad y uso en tablet: botones grandes, texto en HTML, voz opcional (Camila), sin conexión y sin datos personales.

## 2. Cómo se juega

| Acción | Cómo |
|---|---|
| Lanzar el dado (tu turno) | Toca el **dado 3D** en el jardín o el botón **«Lanzar dado»**. El dado salta, gira y se detiene mostrando 1 o 2. |
| Dar el turno a Lumi | Di en voz alta «¡Te toca, Lumi!» y toca el botón **«¡Te toca, Lumi!»** (o el dado, que ese turno es de Lumi). |
| Mirar alrededor | Arrastra el dedo o el mouse sobre el jardín: la cámara orbita un poco y, al soltar, vuelve sola a la vista base. |
| Reacciones | Toca a Lumi o al sol: dan un salto o un giro alegre. |
| Calma | Si Lumi se adelanta aparece la tarjeta de calma de siempre (respirar con Lumi, decir cómo me siento o esperar y seguir) y el botón **Rincón de calma** sigue disponible en tablet. |
| Repetir | En la llegada a la colina, «Jugar otra vez» reinicia posiciones, dado y cámara. |

La barra superior (Sonido, Voz, Guía para Caro) y la Guía funcionan igual que en el resto de la app. El resumen de sesión registra la partida y las estrategias con las mismas claves que la versión 2D.

## 3. El dado y la salvaguarda terapéutica

**Por qué el dado no es aleatorio de verdad.** En un juego de mesa con dado totalmente al azar, un niño puede quedarse atrás muchas veces seguidas, o Lumi puede llegar antes y romper el encuadre cooperativo. El documento de diseño original pide una única situación de frustración controlada y un final donde ambos llegan juntos.

Por eso el dado es una **interfaz lúdica sobre la misma secuencia ya diseñada**:

- `CHILD_STEPS = [2, 1, 2, 1, 2, 1, 2, 1, 2, 1]`
- `LUMI_STEPS = [2, 2, 1, 1, 2, 1, 2, 1, 2, 1]`

La animación del dado (salto, giro, aterrizaje, pulso de luz y voz) es real y la cara que queda a la vista es siempre el resultado de ese turno. Así se conserva el recorrido terapéutico (Lumi se adelanta una vez al inicio y ambos llegan a 10 en la séptima ronda de cada uno) sin quitar la sorpresa de lanzar el dado.

**Voces nuevas (Edge TTS, `es-PE-CamilaNeural`):** `dado_uno`, `dado_dos`, `dado_lumi_uno`, `dado_lumi_dos`. Se añadieron a `scripts/voz_guiones.json`, `src/lib/voice.ts` y `public/audio/voz/` (4 MP3). El resto de la app sigue con sus 43 clips originales.

**Voz y sonido:** al caer el dado suena un destello sintetizado (`playSfx('sparkle')`) y, si la voz está activada, Camila canta el resultado; al lanzarlo suena `playSfx('dado')` y el botón muestra «Girando…» con el icono del dado animado.

## 4. Dirección visual: un viaje de cámara

La investigación partió de técnicas de sitios 3D premiados (Awwwards/FWA 2025–2026) y de juegos web estilo *cozy*:

- **Firma:** recorrido de cámara por un sendero con curva (`CatmullRomCurve3`), niebla y destino visible desde el inicio (la colina con bandera y la luna).
- **Atmósfera:** luciérnagas en `Points` con shader propio (halo + núcleo + parpadeo), polvillo flotante, estrellas titilantes, niebla exponencial, nenúfares y reflejos animados en el estanque.
- **Grado:** tone mapping ACES, halos aditivos (luna, piedras, flores, dado), scrim y viñeta en CSS sobre el canvas, y tipografía en DOM (nunca dentro del canvas) para mantener la legibilidad.
- **Regla de combinación:** una firma (sendero + cámara) + atmósfera (partículas/niebla) + grado (luz/halos/viñeta). Nada más compite por la atención.

Decisiones de arte:

- Jardín al anochecer con paleta del proyecto: noche teal (`#03141c`→`#18464d`), papel cálido, sol `#ffc857`, menta `#8fe3c0`, coral `#ff8370`, lavanda `#c7b6ff`.
- Estilo cuento/low-poly con toques suaves: terreno con colores por vértice, hierba instanciada, arbustos facetados, hojas extruidas, hongos con lunares, flores-octaedro que brillan.
- Personajes procedurales: Lumi (cuerpo dorado, panza crema, brote verde, alas translúcidas que aletean, cola luminosa, tres estados de ánimo: feliz, sorpresa «wow» y celebración) y el sol «Tú» (rayos que giran, sonrisa, etiquetas 3D).
- El dado: cubo redondeado crema con pips verde tinta (`RoundedBoxGeometry`), flota a la derecha del encuadre, con etiqueta «Toca el dado» cuando se puede lanzar y halo del color del turno (dorado para ti, menta para Lumi).

## 5. Arquitectura

```
src/
  screens/Turnos3D.tsx        lógica de juego, voz, UI superpuesta, carga diferida
  screens/turnos3d.css        estilos del visor, dock, tarjetas y responsive
  lib/turnos3d/
    engine.ts                 renderer, cámara, luces/sombras, bucle, punteros
    scenery.ts                cielo, luna, estrellas, terreno, sendero, piedras,
                              plantas, estanque, bandera, luciérnagas
    characters.ts             Lumi, sol, sombras de contacto, reacciones
    die.ts                    dado redondeado, pips, giro/aterrizaje, etiqueta
    path.ts                   curva del sendero, altura del terreno, estanque
    textures.ts               texturas procedurales en canvas (glow, luna,
                              etiquetas de piedra 512 px, etiquetas de nombre,
                              pista del dado)
    palette.ts, rng.ts        paleta y generador pseudoaleatorio determinista
```

Decisiones técnicas:

- **Three.js 0.188 como dependencia única del chunk 3D.** `Turnos3D` se carga con `React.lazy`, así que el inicio y los otros juegos no descargan Three.js hasta abrir la versión 3D. El service worker precachea el chunk para uso sin conexión.
- **Todo es procedural.** No hay modelos GLB, HDRIs ni imágenes externas: geometrías de Three, canvas 2D para texturas (glow 256 px, luna 512 px, etiquetas de piedra 512 px, etiquetas de nombres 512×192 px) y shaders propios (cielo, estrellas, luciérnagas, agua). El escenario se genera con semilla fija para que se vea igual cada vez.
- **Resolución:** `devicePixelRatio` hasta 2 (sin recortar a 1.5 en tablet), `setSize` real con `ResizeObserver`, texturas con mipmaps y anisotropía hasta 8×, geometrías de personajes y piedras con más segmentos. `prefers-reduced-motion` reduce el giro del dado, apaga la órbita por arrastre y congela el movimiento ambiental.
- **Sombras:** una luz direccional cálida con `PCFSoftShadowMap` (1024²) que cubre el sendero; reciben sombra el terreno, el sendero y las piedras; proyectan personajes, piedras, hojas, hongos y la bandera. Se suman sombras de contacto (manchas) bajo los personajes.
- **Cámara:** sigue un punto sesgado hacia quien va detrás (`lo + spread · 0.14`) y se aleja un poco según la separación (`spreadZoom`) para que ambos personajes queden siempre en cuadro aunque uno saque 4 piedras de ventaja. En calma/cierre baja la mirada y se aleja para dejar ver a los personajes por encima de las tarjetas. El encuadre se adapta a horizontal, tablet vertical y móvil.
- **Dado anclado a la cámara:** se coloca en el espacio de cámara a 3,55 unidades (4,25 en pantallas estrechas) con fracción de pantalla objetivo según aspecto; por eso siempre queda grande y a la mano sin tapar a los personajes. Su orientación se calcula con cuaterniones (`setFromUnitVectors` + giro) para que la cara del resultado mire a cámara; el giro es una rotación incremental con `slerp` final a la cara correcta.
- **Interacción por punteros:** `pointerdown/move/up` sobre el host del canvas; el dado se detecta proyectando su centro y radio a píxeles CSS (área de toque generosa, mínimo 36 px de radio). Arrastrar fuera del dado ajusta `orbitYaw`/`orbitPitch` con retorno elástico; en táctil solo giro horizontal (`touch-action: pan-y` para no bloquear el scroll vertical de la página).
- **Sin WebGL:** si `WebGLRenderer` falla o se pierde el contexto, la pantalla muestra un aviso y un botón para volver al jardín; el juego 2D sigue disponible.
- **Rendimiento:** vegetación en `InstancedMesh` (900 briznas de hierba, 56 arbustos, 28 rocas, 22 juncos), un solo `Points` para todas las luciérnagas y otro para el polvillo, sprites compartidos, sin post-procesado pesado (los halos son sprites aditivos) y solo 3 luces principales (hemisferio + 2 direccionales) más luces puntuales pequeñas en Lumi, el dado y la bandera. `setAnimationLoop` se detiene al desmontar y se liberan geometrías, materiales y texturas.

## 6. Accesibilidad y cuidado

- Todos los botones y tarjetas son HTML real; el canvas es decorativo/interactivo con `aria-label`, y el dado tiene alternativa en el botón «Lanzar dado».
- El dado nunca bloquea el flujo: se puede jugar todo con los botones grandes.
- Colores del turno acompañados de texto («¡TU TURNO!», «TURNO DE LUMI») y de la etiqueta 3D.
- En móviles muy estrechos (≤ 620 px) se oculta el botón flotante «Rincón de calma» para no tapar el botón principal; la tarjeta de calma del juego sigue ofreciendo respirar y nombrar emociones.
- Lenguaje y límites terapéuticos sin cambios: no es prueba psicométrica, no diagnostica; los datos siguen solo en la tablet.

## 7. Pruebas realizadas

- Recorrido completo con Playwright (Chrome headless, 1024×768): 14 tiradas, tarjeta de calma resuelta por «nombrar emoción» y por «esperar y seguir», llegada a la colina, resumen en `localStorage` (`turnosCompleted: 1`, `fireflies: +2`, estrategia registrada) y reinicio.
- Toque real sobre el dado 3D (proyección a píxeles) tanto en horizontal como en vertical.
- 768×1024 (tablet vertical): inicio, calma y final sin desbordes horizontales.
- 390×844: sin desbordes horizontales, dock apilado y dado reubicado.
- `prefers-reduced-motion`: el dado se resuelve en 0,42 s sin giro rápido y la posición se actualiza; sin errores de consola.
- Arrastrar para orbitar y volver; tocar personajes; consola sin errores ni advertencias nuevas.
- `npm run build` con chunk 3D separado (Three.js fuera del bundle inicial).

## 8. Próximos pasos sugeridos

1. Probar en la tablet real de Caro con dedos pequeños: tamaño percibido del dado y legibilidad de la etiqueta.
2. Llevar el dado a otros juegos (p. ej. un tablero de emociones) o añadir más interacciones táctiles (acariciar hojas, despertar luciérnagas).
3. Evaluar bloom selectivo u oclusión ambiental solo si la tablet lo aguanta; hoy se prioriza 60 fps.
4. Añadir una nota breve en la Guía para Caro sobre cuándo elegir la versión 3D (ya se añadió una línea en la descripción de Turnos con Lumi).
