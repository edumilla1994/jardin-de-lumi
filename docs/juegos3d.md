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
| Cartas sorpresa | Después de los turnos 1, 3, 5 y 7 del niño aparece una **carta sorpresa** dentro del jardín: 1) **parejas de emociones** (memoria con 6 cartas y 3 parejas), 2) **dado de retos** (dado 3D con una acción breve para hacer: respirar hondo, 3 saltitos, 3 palmadas, estirarse, caminar despacio o sonreír), 3) **carta «¿Quieres seguir jugando?»** y 4) **Simón de luciérnagas** (mirar 3 luces de colores y repetir el orden). Sin puntaje ni penalización; cada carta tiene «Saltar» y se puede resolver con toques grandes. |
| Carta de decisión | La carta del turno 5 pregunta **«¿Quieres seguir jugando?»** con dos cartas grandes: «Sí, sigamos» o «Parar aquí». Si elige parar, aparece una tarjeta serena («Está bien parar») con «Seguir jugando» o «Volver al jardín». Parar no cuenta como partida completada y queda anotado para la terapeuta. |
| Cierre | Llegan a la colina con confeti y la celebración de Lumi. No se añade texto extra para el niño; la terapeuta puede proponer oralmente «Cuando algo no salga como quiero, yo puedo…» (sugerencia en la Guía). |
| Modo 2D | Enlace «Modo 2D» en la cabecera; desde el 2D se vuelve con «Volver al 3D». |

**El dado y la salvaguarda terapéutica.** El dado no es aleatorio de verdad: es una interfaz lúdica sobre la misma secuencia ya diseñada (`CHILD_STEPS = [2,1,2,1,…]`, `LUMI_STEPS = [2,2,1,1,…]`). La animación y la cara que queda a la vista son reales para ese turno, pero Lumi se adelanta una sola vez y ambos llegan juntos a la colina. Voces nuevas: `dado_uno`, `dado_dos`, `dado_lumi_uno`, `dado_lumi_dos`.

### Detectives de emociones 3D

| Acción | Cómo |
|---|---|
| Empezar | Pulsa «Empezar»: Lumi te espera en el claro y aparece el amigo-burbuja con la emoción de la primera historia. |
| Responder | Lee/escucha la historia y toca una de las cuatro opciones. La criatura cambia de color, cara y movimiento según la emoción (6 expresiones distintas). |
| Pista y error | «Necesito una pista» o dos intentos fallidos muestran la pista; el error nunca penaliza. |
| Acompañar | Tras acertar aparecen tres botones redondos con íconos: 👂 escuchar, 🤗 quedarse y 🌬️ respirar. Al tocar uno, el amigo-burbuja reacciona en 3D (chispas, onda y sonido) y se ve una frase muy corta: «Te escucho.», «Me quedo contigo.» o «Respira conmigo.». Sin frases largas que leer; el gesto queda anotado en la Guía. |
| Autoevaluación | «¿Cómo te sientes TÚ ahora?»: elige hasta dos emociones y su intensidad; los orbes de esas emociones flotan junto a Lumi y crecen con la intensidad. |
| Cierre | «Nombrar lo que siento me ayuda» con las caras elegidas y confeti de luciérnagas; sin texto nuevo para el niño. |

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
| Esperar | Con la luz **roja**, el semáforo tiñe el jardín de cálido, un aro de respiración se expande y contrae despacio y el botón queda gris («ESPERA»). El texto en pantalla sigue siendo breve («Lumi está esperando contigo. Respira despacio.»); el ritmo lo marca el aro y la terapeuta puede acompañarlo con la voz. |
| Tocar a tiempo | Cuando cambia a **verde**, suena la voz «¡Ahora!»; toca el **botón TOCA** o el **propio semáforo**. Cada acierto libera una luciérnaga dorada que orbita la linterna. |
| Si te apuras | Tocar en rojo abre la tarjeta de estrategias: respirar con Lumi, contar hasta 3 o decir «¡puedo esperar!». Después se reintenta la misma luz, sin perder nada. |
| Si se pasa el verde | «No pasa nada. Lo intentamos otra vez» y se reintenta. |
| Cierre | Con 3 luciérnagas se celebra en el jardín y se listan las estrategias usadas con chips visuales; sin texto nuevo para el niño. La frase «Cuando tenga que esperar, yo puedo…» se sugiere en la Guía para conversarla oralmente. |

Tiempos (idénticos al 2D): esperas de 3,5 s / 4,5 s / 5,5 s y ventanas verdes de 5,5 s / 5,2 s / 5,0 s. La luz roja enciende una luz puntual roja sobre el jardín, el aro de respiración y un halo; la verde dispara un destello, chispas y una onda expansiva.

## 3. Investigación en internet (ideas que inspiraron el 3D y su profundidad)

Se revisaron recursos de psicología infantil, investigación sobre regulación emocional y juegos 3D web. **Criterio central: la profundidad para el niño es visual, táctil y sonora; no se le agregan párrafos, formularios ni preguntas escritas.** El texto extra se queda donde sirve: en la Guía para la terapeuta. Cada idea se tradujo en una decisión concreta:

- **Semáforo de la calma** (rojo = parar, amarillo = respirar/contar, verde = actuar): clásico de regulación emocional infantil (p. ej. guías de psicólogos infantiles). Se mantuvo la mecánica rojo/verde del juego original (ya probada) y se añadieron el **aro de respiración** durante el rojo y el **tinte de luz** del jardín como apoyo visual.
- **Etiquetar emociones (*affect labeling*)**: poner nombre a lo que sentimos ayuda a regularnos. El estudio de Lieberman et al. (2007, UCLA) encontró que nombrar la emoción reduce la actividad de la amígdala y activa zonas de la corteza prefrontal; es la base de «nombrar para calmar» (*name it to tame it*). En el juego se entrena con caras, color, voz y orbes: el niño reconoce la emoción del otro y elige la propia y su intensidad; **no escribe, no lee frases largas y nunca se le pide su nombre**. Resumen divulgativo: <https://proparents.in/research/naming-feelings-calms-the-brain>.
- **Intenciones de implementación (planes «si… entonces…»)**: Gollwitzer propuso que decidir de antemano «cuando pase X, haré Y» aumenta la probabilidad de actuar así en el momento difícil. Una revisión sistemática y meta-análisis reciente en niños y niñas respalda su eficacia para la autorregulación (<https://pmc.ncbi.nlm.nih.gov/articles/PMC13655945/>). Para no cargar al niño de texto, **no se muestran como bloques en pantalla**: la Guía sugiere a la terapeuta una frase para conversar al cerrar («Cuando algo no salga como quiero / tenga que esperar / me sienta…, yo puedo…») y el niño la completa oralmente si quiere.
- **Co-regulación y respuestas de acompañamiento**: en el juego de roles y las guías de juegos terapéuticos (Any Baby Can; *Therapeutic Games*, Action for Children) se modela cómo acompañar: primero reconocer y estar presente («Te escucho», «Me quedo contigo», «Respira conmigo»), sin apurarse a dar consejos. Tras cada acierto de Emociones el niño puede **hacer el gesto** con un botón de ícono (👂 🤗 🌬️) y el personaje reacciona en 3D; la frase de 3-4 palabras aparece solo después de tocar y no hay que leer opciones largas. El gesto queda anotado automáticamente en la Guía.
- **Respiración pausada**: las técnicas de respiración lenta activan el sistema nervioso parasimpático (revisión de Zaccaro et al., 2018, <https://pmc.ncbi.nlm.nih.gov/articles/PMC6137615/>). Un video de un minuto con respiración guiada ya mostró beneficios en niños en edad escolar (Stanford Graduate School of Education, <https://ed.stanford.edu/news/how-calm-stressed-kid-one-minute-video-can-help-according-stanford-researchers>). Por eso el aro del Semáforo marca el ritmo de forma visual, con el texto breve ya existente («Respira despacio») y la terapeuta puede acompañar con la voz; la respiración es siempre una opción, nunca una obligación.
- **Juegos terapéuticos y dominio gradual** (Action for Children, *Therapeutic Games*, <https://media.actionforchildren.org.uk/documents/AFCTS_Therapeutic_Games.pdf>; guías de juego terapéutico): estructura predecible, sin penalizar el error, con retos que suben despacio (esperas de 3,5 a 5,5 s) y agencia del niño (elegir estrategia, tocar el semáforo o el botón). Se evita la competencia y la presión de tiempo extra.
- **Juegos 3D web educativos y *cozy*** (Three.js Resources, itch.io «made with Three.js / educational»): mundos estilizados, interacción táctil generosa y ritmo tranquilo. Se evitó el post-procesado pesado y se priorizó la calidez y la legibilidad.

Estas ideas también alimentan posibles juegos futuros: un cuarto juego de **respiración 3D** (un jardín que crece al inhalar y exhala pétalos) o una **lámpara de gratitud** donde cada logro ilumina una zona del jardín.

> Nota: estos juegos son una herramienta psicoeducativa de apoyo para la sesión; no diagnostican ni sustituyen la entrevista ni el juicio clínico. La psicóloga o psicólogo decide cuándo y cómo usar cada dinámica.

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
src/components/minigames/     cartas sorpresa de Turnos (React + CSS, sin dependencias):
  MiniGameOverlay, MemoryCards, ActionDie, SimonFireflies, ChoiceCard, types
src/screens/
  Turnos3D.tsx, Emociones3D.tsx, Semaforo3D.tsx   (carga diferida)
  jardin3d.css               estilos compartidos de los visores 3D y minijuegos
```

- **Todo procedural:** geometrías de Three.js, texturas dibujadas en canvas y shaders propios (cielo, estrellas, luciérnagas, agua con ondas, aurora). Sin modelos GLB, HDRIs ni imágenes externas; escenario con semilla fija. Funciona sin conexión tras la primera carga.
- **Resolución y rendimiento:** `devicePixelRatio` hasta 2, anisotropía 8×, texturas de 512 px, sombras `PCFShadowMap` (1024²) y calidad adaptativa (si el dispositivo va lento baja la resolución de render; `?calidad=alta` la fija). `prefers-reduced-motion` acorta el giro del dado, desactiva la órbita por arrastre y congela el movimiento ambiental.
- **Cámara:** cada juego tiene su encuadre (sendero que sigue a los personajes; claro fijo junto al estanque; claro del semáforo) con `fit` automático para horizontal, tablet vertical y móvil. En hojas con tarjetas grandes la cámara baja la mirada para dejar ver a los personajes por encima.
- **Interacción por punteros:** toque o arrastre; el dado se detecta por proyección a píxeles CSS, el semáforo y el estanque/hongos por `Raycaster`. Los botones HTML grandes siguen siendo la alternativa accesible.
- **Sin WebGL:** mensaje claro y botón «Jugar versión ilustrada» que lleva al Modo 2D correspondiente.
- **Sonido:** efectos sintetizados con Web Audio (`dado`, `sparkle`, `chime`, `splash`, `boing`, etc.) que respetan el interruptor de Sonido, más las voces de Camila.

## 5. Accesibilidad y cuidado

- Tarjetas y botones en HTML; el canvas tiene `aria-label` descriptivo; el dado y el semáforo siempre tienen su botón equivalente. Las cartas sorpresa son un `role="dialog"` con foco inicial en la tarjeta, botones grandes con `aria-label`, y «Saltar» siempre disponible salvo en la carta de decisión (donde las dos opciones son la salida).
- «Modo 2D» visible en los tres juegos y «Volver al 3D» en las versiones ilustradas.
- En móviles muy estrechos (≤ 620 px) se oculta el botón flotante «Rincón de calma» para no tapar los controles; las tarjetas de calma propias de cada juego siguen ofreciendo respirar y nombrar emociones. La capa de minijuego cabe sin desbordes horizontales en 390×844 y tiene scroll interno si hiciera falta.
- Notas automáticas en la Guía: estrategias elegidas, autoevaluación, gestos de acompañamiento (p. ej. «Acompañó al amigo-burbuja: se quedó con él») y resultados de las cartas sorpresa (p. ej. «Turnos: encontró las 3 parejas de emociones», «Turnos: eligió seguir jugando», «Turnos: prefirió parar aquí por ahora») se guardan como **texto breve** en «Últimos momentos» (máximo 25 notas locales) para que la terapeuta pueda retomarlos sin interrumpir el juego.
- Sin puntaje, cronómetro ni fracaso en los minijuegos: si el niño se equivoca en las parejas o en Simón, el juego lo invita a seguir sin penalización; «Saltar» y «Parar aquí» respetan que no quiera hacer algo.
- Sin cambios en privacidad ni límites: almacenamiento solo local, sin pedir el nombre del niño ni enviar datos a internet; apoyo psicoeducativo, no diagnóstico.

## 6. Pruebas realizadas

- **Turnos 3D:** flujo E2E completo en 1024×768 y 768×1024, móvil 390×844; toque y deslizamiento del dado; calma por «nombrar emoción» y «esperar y seguir»; órbita; interacciones del mundo; `prefers-reduced-motion`; respaldo 2D.
- **Emociones 3D:** 6 rondas completas con error deliberado y pista; gestos de acompañamiento con íconos (👂 🤗 🌬️) probados en la ronda 1 (dos toques seguidos cuentan como una sola nota en la Guía) y ronda 2 (respirar); autoevaluación con emociones e intensidad persistida en `localStorage`; sin bloques de texto nuevos en la autoevaluación ni en el cierre; 390×844 sin desbordes horizontales; sin errores de consola. La Guía muestra las notas automáticas «Acompañó al amigo-burbuja: …» y las orientaciones nuevas para la terapeuta.
- **Semáforo 3D:** 3 rondas completas con acierto por botón y por **toque directo al semáforo 3D**; toque temprano → estrategia «contar hasta 3» y «decir ¡puedo esperar!»; reinicio; 3 luciérnagas; 768×1024 y móvil; texto breve de espera conservado; sin errores de consola.
- **Turnos 3D:** flujo completo, dado táctil/deslizable, tarjeta de calma y llegada a la colina; sin texto nuevo añadido al cierre; sin errores de consola.
- **Cartas sorpresa y minijuegos (build de producción, 2026-12-29):** flujo E2E completo de Turnos con los 4 eventos en orden y `prefers-reduced-motion`: parejas de emociones resueltas al primer intento y con un fallo deliberado (nota «1 intento fallido»); dado de retos con resultado; carta de decisión con «Sí, sigamos», con «Parar aquí» → «Seguir jugando» (el juego retoma el turno de Lumi) y con «Parar aquí» → «Volver al jardín» (no suma partida completada); Simón de luciérnagas con acierto directo y con fallo deliberado que repite la secuencia (nota «1 intento extra»); botón «Saltar» en memoria/dado/Simón; las cuatro cartas caben en móvil 390×844 sin desbordes ni scroll (`cardW=331`, `overlayFits=true`, alturas 273–363 px); las cuatro notas aparecen en «Últimos momentos» de la Guía; sin errores de consola.
- **Build de producción:** chunk común de Three.js/jardín (~164 KB gzip), Turnos con minijuegos ~15 KB gzip, Emociones y Semáforo ~8–10 KB gzip, todos diferidos; bundle inicial sin Three.js (~92 KB gzip); service worker precachea todo para uso sin conexión.

## 7. Cartas sorpresa y minijuegos dentro de Turnos (2026-12-29)

### 7.1 Biblioteca de minijuegos investigadas en GitHub

Se buscaron colecciones y librerías de minijuegos HTML/JS para importar y también librerías de dados y cartas. Datos de estrellas y licencia revisados el 2026-12-29:

| Repositorio / paquete | Qué es | Licencia | Lectura para este proyecto |
|---|---|---|---|
| [toolness/fancy-friday](https://github.com/toolness/fancy-friday) | Metajuego de microjuegos en `<iframe>` con API `postMessage` | Sin licencia | La idea del marco es útil, pero es de 2014, tiene 1 estrella y no se puede reutilizar sin permiso. |
| [ritaban06/mini-js-games-hub](https://github.com/ritaban06/mini-js-games-hub) | ~60 minijuegos HTML/CSS/JS autocontenidos (memoria, emoji match, secuencias, Simón, etc.) | MIT | La colección más cercana para importar. Pero son juegos arcade con estilos, marcadores y ritmos muy distintos; algunos usan tiempo o fracaso, y suman peso al precache sin conexión. |
| [SinceraXY/GameHub](https://github.com/SinceraXY/GameHub) | 42 juegos HTML5 categorizados (acción, memoria, puzzle, tablero) | Apache-2.0 | Buena referencia, pero mayoría son acción/arcade; no encaja en el tono tranquilo ni en la estética 3D. |
| [sausi-7/games](https://github.com/sausi-7/games) | 142 juegos en Phaser, Three.js y vanilla JS | MIT | Mucha variedad, pero generados con IA, con dependencias y estilos mezclados; importar varios rompería la coherencia visual y el tamaño. |
| [spsokhi/mini-games](https://github.com/spsokhi/mini-games) | 28 juegos en un solo HTML | Sin licencia | No se puede reutilizar; buena referencia de nombres y mecánicas. |
| [cholf5/minigames](https://github.com/cholf5/minigames) y [lhh010/dsh-minigames](https://github.com/lhh010/dsh-minigames) | Colecciones grandes (MIT / BSD-3) | MIT / BSD-3 | En su mayoría en chino y orientadas a otro entorno (DSH / docencia); no encajan directamente. |
| [3d-dice/dice-box-threejs](https://github.com/3d-dice/dice-box-threejs) | Dado 3D con Three.js y cannon-es | MIT | Depende de Three `^0.143` y cannon-es; nuestro proyecto usa Three `0.188`. `@3d-dice/dice-box` (BabylonJS 5) es aún más pesado. |
| [richardhealy/open-dice](https://github.com/richardhealy/open-dice) | Motor de dados JS con Three r162+ | MIT | Compatible y ligero, pero el dado 3D propio ya funciona y está integrado al sendero; añadirlo no compensaba. |
| [cardmeister/cardmeister.github.io](https://github.com/cardmeister/cardmeister.github.io) y [richardschneider/cardsJS](https://github.com/richardschneider/cardsJS) | Cartas de baraja de 52 naipes (SVG / CSS 3D) | Sin licencia | Son naipes franceses, no cartas de emociones o del jardín; además no tienen licencia clara. |
| [heruka-urgyen/react-playing-cards](https://github.com/heruka-urgyen/react-playing-cards) y [letele/playing-cards](https://github.com/letele/playing-cards) | Naipes en React / SVG | MIT / CC0 | Licencias cómodas, pero de nuevo baraja estándar; no hace falta para cartas ilustradas propias. |

**Decisión:** no importar una biblioteca completa. Las colecciones existentes o son demasiado arcade (tiempo, puntaje, fracaso), tienen estilos ajenos, pesan más de lo que aportan o no tienen licencia clara; los dados/cartas estándar no encajan. En su lugar se construyó un marco propio de **cartas sorpresa** en React + CSS + Three.js, reutilizando `EmotionFace`, `Lumi`, los sonidos y los estilos del jardín: sin dependencias nuevas, sin conexión, ligero y con el mismo tono tranquilo.

### 7.2 Las cuatro cartas de Turnos con Lumi

Aparecen al terminar el 1.º, 3.º, 5.º y 7.º turno del niño (el 5.º es la carta de decisión), después de mover su ficha y antes del turno de Lumi. Son juegos de 5–15 segundos, sin puntaje ni cronómetro:

1. **Parejas del jardín** (`MemoryCards`): 6 cartas boca abajo con las caras de alegría, calma y sorpresa; hay que encontrar las 3 parejas. Si falla, las cartas se vuelven a tapar y puede seguir; la nota de la Guía indica si lo logró al primer intento o cuántos fallos tuvo.
2. **Dado de retos** (`ActionDie`): cubo 3D en CSS que gira al tocarlo y muestra una acción breve para hacer en el momento (respirar hondo, 3 saltitos, 3 palmadas, estirarse, caminar despacio o sonreír). Se confirma con «¡Listo!»; la acción queda anotada.
3. **Carta del jardín** (`ChoiceCard`): pregunta **«¿Quieres seguir jugando?»** con «Sí, sigamos» o «Parar aquí». Si elige parar, aparece «Está bien parar» con «Seguir jugando» o «Volver al jardín»; parar no penaliza ni cuenta como partida completada.
4. **Sigue a las luciérnagas** (`SimonFireflies`): 3 luces de colores se encienden en orden y el niño las repite tocándolas. Si se equivoca, se repite la secuencia sin regaño; la nota indica si necesitó intentos extra.

Todas las cartas tienen un botón pequeño **«Saltar»** (excepto la carta de decisión, cuyas dos opciones ya son la salida), `role="dialog"`, foco inicial en la tarjeta y cierre con animación breve que respeta `prefers-reduced-motion`. La capa de minijuego se superpone al escenario 3D y desactiva el dado de tres.js mientras está abierta.

### 7.3 Por qué encaja con el enfoque terapéutico

- **Variedad sin más texto:** el niño cambia de actividad (memoria visual, movimiento, atención visual, elección) sin leer párrafos; las instrucciones son de una línea y los íconos/caras llevan el peso.
- **Autonomía y consentimiento:** la carta «¿Quieres seguir jugando?» practica decir sí o parar; «Saltar» y «Parar aquí» son opciones legítimas. La Guía registra si saltó o prefirió parar para conversarlo.
- **Tolerancia al error:** en parejas y Simón el fallo no resta ni bloquea; se reintenta. El dado de retos invita a mover el cuerpo sin exigir destreza.
- **Puente emocional:** las parejas usan las caras de emociones del proyecto y la carta de decisión usa a Lumi como personaje seguro; el terapeuta recibe notas breves en «Últimos momentos» («Turnos: encontró las 3 parejas…», «Turnos: eligió seguir jugando», etc.).
- **Técnica:** render HTML nítido sobre el canvas, sin recursos externos; se mantiene el chunk diferido de Turnos y el precache del service worker.
