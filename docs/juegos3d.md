# Los tres juegos en 3D — notas de diseño e implementación

Fecha: 2026-12-28 · Estado: **los tres mini-juegos abren en 3D por defecto**; cada uno conserva su **Modo 2D** ilustrado como alternativa accesible (enlace en la cabecera del juego y respaldo si el dispositivo no puede dibujar WebGL).

## 1. Qué cambió

Las tres puertas del inicio abren ahora una experiencia 3D en el mismo jardín nocturno procedural (Three.js cargado con `React.lazy`, sin pesar en el bundle inicial):

| Juego | Experiencia 3D | Modo 2D |
|---|---|---|
| **Turnos con Lumi** | Sendero de 10 piedras hasta la colina; Lumi y el sol «Tú»; **dado 3D** que se toca o desliza; órbita, estanque con ondas, hongos que rebotan, aurora, árbol luminoso y confeti al llegar. | Misma dinámica con botón «Avanzar». |
| **Detectives de emociones** | Un **amigo-burbuja** expresa la emoción de cada ronda en un claro junto al estanque; Lumi acompaña. En la autoevaluación aparecen **orbes** del color de las emociones elegidas (tamaño según la intensidad). | Caras grandes + historia y opciones, igual que antes. |
| **El semáforo de la calma** | Un **semáforo mágico** de dos luces tiñe el jardín de rojo o verde; se puede tocar el **botón o el propio semáforo**. Cada logro libera una **luciérnaga** que orbita la linterna. | Semáforo ilustrado y botón circular, igual que antes. |

## 2. Cómo se juega

### Turnos con Lumi 3D

| Acción | Cómo |
|---|---|
| Lanzar el dado (tu turno) | Toca el **dado 3D**, **deslízalo** con el dedo o pulsa «Lanzar dado». Gira entre chispas, cae con una onda de luz y muestra 1 o 2, con un «+1» / «+2» flotante y la voz de Camila. |
| Dar el turno a Lumi | Di en voz alta «¡Te toca, Lumi!» y toca el botón o el dado. |
| Mirar alrededor | Arrastra sobre el jardín: la cámara orbita y vuelve sola a la vista base. |
| Toca el mundo | Lumi y el sol reaccionan; el estanque hace ondas con lotos farol; los hongos rebotan soltando esporas; el suelo suelta chispitas. |
| Modo 2D | Enlace «Modo 2D» en la cabecera; desde el 2D se vuelve con «Volver al 3D». |

**El dado y la salvaguarda terapéutica.** El dado no es aleatorio de verdad: es una interfaz lúdica sobre la misma secuencia ya diseñada (`CHILD_STEPS = [2,1,2,1,…]`, `LUMI_STEPS = [2,2,1,1,…]`). La animación y la cara que queda a la vista son reales para ese turno, pero Lumi se adelanta una sola vez y ambos llegan juntos a la colina. Voces nuevas: `dado_uno`, `dado_dos`, `dado_lumi_uno`, `dado_lumi_dos`.

### Detectives de emociones 3D

| Acción | Cómo |
|---|---|
| Empezar | Pulsa «Empezar»: Lumi te espera en el claro y aparece el amigo-burbuja con la emoción de la primera historia. |
| Responder | Lee/escucha la historia y toca una de las cuatro opciones. La criatura cambia de color, cara y movimiento según la emoción (6 expresiones distintas). |
| Pista y error | «Necesito una pista» o dos intentos fallidos muestran la pista; el error nunca penaliza. |
| Autoevaluación | «¿Cómo te sientes TÚ ahora?»: elige hasta dos emociones y su intensidad; los orbes de esas emociones flotan junto a Lumi y crecen con la intensidad. |
| Cierre | «Nombrar lo que siento me ayuda» con las caras elegidas y confeti de luciérnagas. |

Emociones y expresiones del amigo-burbuja:

- **Alegría**: dorado, sonrisa abierta con lengüita, rebote y chispas orbitando.
- **Tristeza**: azul, cejas caídas, boquita triste, lágrima que rueda y cuerpo inclinado hacia abajo.
- **Enojo**: coral, cejas fruncidas, boca apretada, vibración y vaporcitos que suben.
- **Miedo**: lavanda, ojos muy abiertos, cejas altas, tiritar y gotita de sudor.
- **Sorpresa**: turquesa, ojos redondos, boquita en «o», saltitos y chispas.
- **Calma**: verde menta, ojos cerrados, respiración lenta, pétalos orbitando y halo.

### El semáforo de la calma 3D

| Acción | Cómo |
|---|---|
| Esperar | Con la luz **roja**, el semáforo tiñe el jardín de cálido, un aro de respiración se expande y contrae despacio y el botón queda gris («ESPERA»). |
| Tocar a tiempo | Cuando cambia a **verde**, suena la voz «¡Ahora!»; toca el **botón TOCA** o el **propio semáforo**. Cada acierto libera una luciérnaga dorada que orbita la linterna. |
| Si te apuras | Tocar en rojo abre la tarjeta de estrategias: respirar con Lumi, contar hasta 3 o decir «¡puedo esperar!». Después se reintenta la misma luz, sin perder nada. |
| Si se pasa el verde | «No pasa nada. Lo intentamos otra vez» y se reintenta. |
| Cierre | Con 3 luciérnagas se celebra en el jardín y se listan las estrategias usadas. |

Tiempos (idénticos al 2D): esperas de 3,5 s / 4,5 s / 5,5 s y ventanas verdes de 5,5 s / 5,2 s / 5,0 s. La luz roja enciende una luz puntual roja sobre el jardín, el aro de respiración y un halo; la verde dispara un destello, chispas y una onda expansiva.

## 3. Investigación en internet (ideas que inspiraron el 3D)

Se revisaron recursos de psicología infantil y de juegos 3D web:

- **Semáforo de la calma** (rojo = parar, amarillo = respirar/contar, verde = actuar): clásico de regulación emocional infantil (p. ej. guías de psicólogos infantiles). Se mantuvo la mecánica rojo/verde del juego original (ya probada) y se añadieron el **aro de respiración** durante el rojo y el **tinte de luz** del jardín como apoyo visual.
- **Etiquetar emociones y juego de roles**: nombrar lo que sienten otros y uno mismo ayuda a regularse (Any Baby Can; guías de juegos psicológicos para niños). De ahí el amigo-burbuja expresivo con seis emociones y la autoevaluación con orbes.
- **Juegos 3D web educativos y *cozy*** (Three.js Resources, itch.io «made with Three.js / educational»): mundos estilizados, interacción táctil generosa y ritmo tranquilo; sin arcade ni competencia. Se evitó el post-procesado pesado y se priorizó la calidez y la legibilidad.

Estas ideas también alimentan posibles juegos futuros: un cuarto juego de **respiración 3D** (un jardín que crece al inhalar y exhala pétalos) o una **lámpara de gratitud** donde cada logro ilumina una zona del jardín.

## 4. Arquitectura compartida

```
src/lib/jardin3d/            base común de los tres juegos 3D
  stage.ts                   renderer, luces/sombras, texturas, escenario, FX, bucle,
                             resize, calidad adaptativa y liberación de recursos
  scenery.ts                 cielo, luna, estrellas, aurora, fugaces, terreno, sendero,
                             piedras, árbol, farolitos, plantas, estanque, pétalos,
                             luciérnagas, bandera, interacciones (ondas/hongos)
  characters.ts              Lumi (feliz, sorpresa, celebración, calma), sol y sombras
  fx.ts                      pool de chispas y ondas expansivas
  textures.ts                texturas procedurales en canvas (glow, luna, etiquetas,
                             pétalo, anillo, destello, +1/+2, pista del dado)
  path.ts, palette.ts, rng.ts
src/lib/turnos3d/            engine.ts + die.ts (dado, cámara del sendero, dado 3D)
src/lib/emociones3d/         engine.ts + creature.ts (amigo-burbuja y orbes)
src/lib/semaforo3d/          engine.ts (semáforo mágico, luces, respiración, luciérnagas)
src/screens/
  Turnos3D.tsx, Emociones3D.tsx, Semaforo3D.tsx   (carga diferida)
  jardin3d.css               estilos compartidos de los visores 3D
```

- **Todo procedural:** geometrías de Three.js, texturas dibujadas en canvas y shaders propios (cielo, estrellas, luciérnagas, agua con ondas, aurora). Sin modelos GLB, HDRIs ni imágenes externas; escenario con semilla fija. Funciona sin conexión tras la primera carga.
- **Resolución y rendimiento:** `devicePixelRatio` hasta 2, anisotropía 8×, texturas de 512 px, sombras `PCFShadowMap` (1024²) y calidad adaptativa (si el dispositivo va lento baja la resolución de render; `?calidad=alta` la fija). `prefers-reduced-motion` acorta el giro del dado, desactiva la órbita por arrastre y congela el movimiento ambiental.
- **Cámara:** cada juego tiene su encuadre (sendero que sigue a los personajes; claro fijo junto al estanque; claro del semáforo) con `fit` automático para horizontal, tablet vertical y móvil. En hojas con tarjetas grandes la cámara baja la mirada para dejar ver a los personajes por encima.
- **Interacción por punteros:** toque o arrastre; el dado se detecta por proyección a píxeles CSS, el semáforo y el estanque/hongos por `Raycaster`. Los botones HTML grandes siguen siendo la alternativa accesible.
- **Sin WebGL:** mensaje claro y botón «Jugar versión ilustrada» que lleva al Modo 2D correspondiente.
- **Sonido:** efectos sintetizados con Web Audio (`dado`, `sparkle`, `chime`, `splash`, `boing`, etc.) que respetan el interruptor de Sonido, más las voces de Camila.

## 5. Accesibilidad y cuidado

- Tarjetas y botones en HTML; el canvas tiene `aria-label` descriptivo; el dado y el semáforo siempre tienen su botón equivalente.
- «Modo 2D» visible en los tres juegos y «Volver al 3D» en las versiones ilustradas.
- En móviles muy estrechos (≤ 620 px) se oculta el botón flotante «Rincón de calma» para no tapar los controles; las tarjetas de calma propias de cada juego siguen ofreciendo respirar y nombrar emociones.
- Sin cambios en privacidad ni límites: almacenamiento solo local, sin nombres ni backend; apoyo psicoeducativo, no diagnóstico.

## 6. Pruebas realizadas

- **Turnos 3D:** flujo E2E completo en 1024×768 y 768×1024, móvil 390×844; toque y deslizamiento del dado; calma por «nombrar emoción» y «esperar y seguir»; órbita; interacciones del mundo; `prefers-reduced-motion`; respaldo 2D.
- **Emociones 3D:** 6 rondas completas con error deliberado y pista; autoevaluación con dos emociones e intensidad (persistida en `localStorage`); pantallas de inicio, ronda, acierto, error, autoevaluación y cierre; 768×1024 y 390×844 sin desbordes horizontales; sin errores de consola.
- **Semáforo 3D:** 3 rondas completas con acierto por botón y por **toque directo al semáforo 3D**; toque temprano → estrategia «contar hasta 3» y «decir ¡puedo esperar!»; reinicio; 3 luciérnagas; 768×1024 y móvil; sin errores de consola.
- **Build de producción:** tres pantallas 3D en chunks diferidos (~175–185 KB gzip cada una), resto de la app sin Three.js; service worker precachea todo para uso sin conexión.
