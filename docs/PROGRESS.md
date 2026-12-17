# Velada — Progreso

## Fase 1 · Base ✅ (aprobada)

### Hecho
- Proyecto Vite 8 + React 19 + TypeScript 5.9 + Tailwind 4 (`@tailwindcss/vite`), three 0.187, @react-three/fiber 9, drei 10, gsap 3.15 (ScrollTrigger + SplitText) y lenis 1.3.
- **Dos lienzos fijos**: WebGL (`src/stage/Stage.tsx`, z-0) y canvas 2D de frames (`src/stage/FrameCanvas.tsx`, z-1, encima).
- **Una sola línea de tiempo** (`src/scroll/timeline.ts`): un ScrollTrigger sobre `#recorrido` con `scrub: true` que escribe el progreso 0..1 de cada segmento en `stage.progress` (`src/scroll/store.ts`). Los lienzos y los textos leen de ahí.
- **Lenis conectado al ticker de GSAP** (`src/scroll/smooth.ts`): `autoRaf: false`, `lenis.raf(time*1000)` en `gsap.ticker`, `lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)`.
- **Segmentos** (`src/scroll/segments.ts`), en pantallas de alto: hero 1.6 · transA 2.4 · viñedo 2 · transB 2.4 · crianza 2.4 · transC 2.4 · línea 3. El cierre (HTML) va después, fuera de la línea de tiempo, y sube por encima de los lienzos.
- **Fundido de 250 ms** entre lienzos al cambiar de segmento 3D ↔ video (temporal, no atado al scroll).
- Durante un video, el WebGL ya tiene puesta la escena 3D más cercana (anterior si progreso < 0.5, siguiente si no), así el pase de salida coincide.
- **Frames**: interfaz `FrameSource` con dos implementaciones: `GradientSource` (placeholder actual) e `ImageSequenceSource` (WebP, lista para la fase 4, carga primero el primer y el último frame). Dibujo con object-fit: cover, DPR limitado. Precarga de la transición actual y la siguiente.
- **Escenas placeholder**: hero (prisma con etiqueta, sigue al cursor con inercia y rotación limitada, polvo en partículas: 520 en escritorio, 140 en celular), viñedo (cubos en cono), crianza (cubo que gira con el scroll), línea (tres prismas en carrusel horizontal).
- **Textos HTML reales** en paneles sticky alineados con cada segmento; entran palabra por palabra con SplitText (máscara) al activarse el segmento y salen al dejarlo.
- Header con índice de capítulos (marca el activo, click para ir). Cierre con visitas, degustaciones y club, formulario sin backend con mensaje de éxito y footer (incluye la leyenda legal de alcohol).
- **Modo demo** `?demo=1` (`src/lib/demo.ts`): scroll automático lineal en 60 s. Verificado con Playwright: 33,4 % cada 20 s, 100 % a los 60 s.
- `?debug=1` muestra el segmento activo y el progreso de cada uno.
- prefers-reduced-motion: sin Lenis (scroll nativo), sin seguimiento del cursor, textos con fundido simple. La imagen fija por transición queda para la fase 6.

### Decisiones
- El estado del scroll vive en un objeto mutable fuera de React: los lienzos lo leen en cada frame sin renders.
- R3F recibe eventos desde `#root` (`eventSource` + `eventPrefix="client"`) para que el 3D responda al mouse aunque el texto esté encima.
- El cierre no forma parte de la línea de tiempo: es HTML de flujo normal con fondo opaco que tapa los lienzos.
- Sin assets pagos en esta fase.

### Assets generados
- Ninguno todavía.

## Fase 2 · Modelos 3D con Tripo ✅ (esperando OK)

### Hecho
- Cuatro modelos con Tripo HD v3.1 (`tripo_text_to_model`), exportados a GLB y optimizados con gltf-transform (`optimize --compress meshopt --texture-compress webp --texture-size 1024 --simplify false`).
- Integración (`src/models/`): `Bottle` (+ etiqueta), `Barrel`, `Grapes` (raquis + uvas instanciadas), `Glass` (copa con vino).
- Entorno de reflejos con `Lightformer` (`src/stage/Lighting.tsx`).
- Escenas con modelos reales: hero (botella sigue al cursor, zoom a la etiqueta al final), viñedo (racimo), crianza (barrica gira con el scroll), línea (copa servida + tres botellas en carrusel).
- Banco de pruebas en `/__lab.html` (solo en dev, no entra al build).

| Modelo | Prompt | Task ID | Model ID | GLB final |
|---|---|---|---|---|
| Botella | "Bordeaux-style wine bottle, very dark green almost black glass, straight tall shoulders, long neck, deep punt, dark burgundy foil capsule. No label, no text. Realistic PBR, upright, centered." (HD v3.1, textura 2K + PBR, delight, 30k caras) | 01a26670-a5be-7775-ab45-85a2e67ca98d | 01a26671-8391-72a8-8b80-4363c79de99e | `public/models/bottle.glb` 203 KB |
| Barrica | "Classic 225-liter French oak wine barrel lying horizontally, medium-toast staves with visible grain, four darkened steel hoops, flat round head with a faint wine stain near the bung. Realistic PBR, no stand, no text." (ídem) | 01a26670-b877-7e30-931b-ad789fc73920 | 01a26672-5886-7ad6-aca4-3c9c9178ca1f | `public/models/barrel.glb` 400 KB |
| Raquis v1 (descartado: salió una rama recta) | "Bare grape cluster stem (rachis) of a Malbec bunch, thin woody green-brown branches forming a conical structure, no berries. Realistic." (sin textura, 20k) | 01a26670-cd94-7de9-8f0b-cb9d470926d5 | 01a26671-277d-7298-b663-47d8ebcc9968 | — |
| Raquis v2 (reintento 1/2) | "Grape bunch stem skeleton hanging downward: a short thick woody peduncle at the top that splits into many short side branches arranged in a cone, wide at the top and narrowing to a single point at the bottom, like an upside-down pine tree made of thin twigs. Each twig ends in tiny pedicels where the berries were attached. Green-brown, no berries, no leaves." (sin textura, 25k) | 01a26673-8920-7615-b2c9-17b480f4cb69 | 01a26673-f9df-77b4-9e51-72c41a816195 | `public/models/rachis.glb` 101 KB |
| Copa | "Elegant Bordeaux wine glass, thin crystal, tall stem, wide bowl tapering to the rim, empty, symmetric, realistic." (sin textura, 20k) | 01a26671-a1a9-78b9-8ce0-5869a07e38a4 | 01a26672-2fca-7720-88b4-5f16be831157 | `public/models/glass.glb` 81 KB |

Exportaciones (GLB): botella 01a26671-bf79-72cd-9bf7-97598b7e7429 · barrica 01a26672-ce7c-7770-8988-d8cc1c0a4f8b · raquis v1 01a26672-b40c-7451-b1e4-5b323510c16c · raquis v2 01a26674-13bb-7f42-9422-392fd1bc0132 · copa 01a26672-9706-7165-b26b-d3d57b92d3b8. (Las URLs de descarga de Tripo son firmadas y vencen en 24 h; no se guardan.)

Llamadas pagas: 5 generaciones (4 + 1 reintento del raquis). Créditos de referencia según la tabla de Tripo: ~30 por modelo texturizado (HD 15 + textura 2K 10 + PBR 5) y ~15 sin textura → ~105 en total. Es una estimación, no el cargo real de la cuenta.

### Decisiones
- **Etiqueta fuera del modelo**: banda cilíndrica ajustada al radio medido de la botella, para poder cambiar la textura por vino. Por ahora es una etiqueta tipográfica dibujada en canvas; las texturas de KIE van en la fase 3/5.
- **Racimo híbrido**: raquis de Tripo + ~uvas instanciadas ubicadas sobre los vértices de sus ramitas con distancia mínima y semilla fija (siempre el mismo racimo, clave para que los renders del video coincidan). Así cada uva se puede mover sola en la fase 5.
- **Copa por revolución**: la malla de Tripo salía con el cáliz abollado. Se toma su silueta (radio por altura), se suaviza y se arma con `LatheGeometry` con pared interior; el vino es otro sólido de revolución. Material de vidrio con transmisión.
- **Colores corregidos en código**: vidrio de la botella oscurecido (casi negro) y cápsula bordó; roble de la barrica menos naranja.
- **Bug resuelto**: los GLB de Tripo vienen cuantizados; `BufferAttribute.applyMatrix4` recortaba las posiciones a [-1, 1]. `collectPositions` las lee y transforma en floats.

### Pendiente / bloqueos
- **Vista previa en Vercel** (resuelto): el conector no podía crear el proyecto (403); el repo se importó a mano en Vercel (proyecto `velada-landing-3d`, prj_HPppHAExDCEjAcBG6EpGFXVMXEoO). Cada push a la rama genera una vista previa. URL estable de la rama: https://velada-landing-3d-git-claude-dazzling-dbb3b1-geb1908s-projects.vercel.app (protegida con login de Vercel). El deploy de producción de `main` falla porque `main` solo tiene el README; se arregla cuando se mergee la rama.
- La copa queda al principio de la escena "Línea" (es el plano donde termina el video C).

---

## Rediseño premium — corte vertical: apertura (hero + vertido)

Pedido del usuario: más presencia e interacción de los objetos, que acompañen el scroll, texto que nunca tape objetos, ver la copa llenarse con salpicadura y transicionar desde ahí, y microinteracciones (botones que se llenan de vino).

### Hecho
- **Capas nuevas**: título gigante HTML (`ui/BackTitle.tsx`, z-0) **detrás** del lienzo WebGL, que ahora es transparente (z-10). La botella queda delante de las letras; las líneas se separan con el scroll y se apagan al servir. Frames de video z-20, viñeta CSS z-25, paneles z-30, UI z-40, grano z-45, cursor z-80, loader z-70.
- **Escena de apertura continua** (`scenes/opening/`), un solo plano para hero + nuevo segmento `pour` (3,4 pantallas):
  - Botella que se **gira arrastrando** (inercia), sigue al cursor, flota y se inclina con la velocidad del scroll.
  - Con el scroll sube, se inclina y **sirve**: chorro (tubo sobre Bézier en shader, se afina al caer, con estrías), **gotas** que saltan del impacto (simulación instanciada), **vino que sube** en tiempo real.
  - Vino = interior de la copa recortado en el shader por un plano con **oleaje** (resorte excitado por el movimiento de la copa) y **ondas** del chorro; la superficie se dibuja con el punto real del plano (profundidad correcta), borde ladrillo, reflejos.
  - La copa sigue al cursor y al hacer clic **brinda** (sonido + onda en el vino).
  - Al final la cámara **se zambulle** sobre la superficie: anillos de la última gota deformando el reflejo de la luz. Es el fotograma A0 (inicio del video A: salpicadura → viñedo).
  - Coreografía en funciones puras (`state.ts`): el modo `?keyframe=A0` reproduce exactamente el último frame.
- **Luz del cursor** global (`stage/CursorLight.tsx`) y haz de luz con polvo.
- **Microinteracciones**: `WineButton` (se llena de vino con oleaje, burbujas, se inclina según la velocidad del mouse, magnético, se vacía al salir), cursor propio con etiquetas ("Girá", "Brindá"), copa indicadora de avance que se llena con el scroll y se mece con la velocidad, loader con la palabra "Velada" llenándose de vino.
- **Sonido procedural opcional** (`lib/audio.ts`, apagado por defecto, botón "Sonido" en el header): ambiente de sala, vertido cuyo tono sube con el nivel, brindis de cristal, gota en hover.
- **Texto sin tapar objetos**: los paneles tienen `range` (solo se ven en el tramo del progreso donde hay lugar). Mobile: cámara más lejos y más baja, título arriba, párrafo del hero solo para lectores de pantalla.

### Decisiones
- **Vidrio sin transmisión**: la transmisión de three se rompe sobre lienzo transparente (salía blanco opaco). Material físico casi sin difuso, alfa que crece con el reflejo y por Fresnel (`GlassMaterial`). Más barato y deja ver lo que hay detrás.
- **Sin EffectComposer**: viñeta y grano en CSS (60 fps más fácil).

### Pendiente (siguiente paso, después del OK)
- Viñedo y bodega navegables al mismo nivel; línea y cierre nuevos.
- Recién con esos renders definitivos: imágenes KIE y videos Veo (con conteo de llamadas y OK previo).

---

## Híbrido fotográfico — paso 1: fotogramas clave (Nano Banana Pro)

El usuario eligió el enfoque **híbrido fotográfico** (fotos y videos generados como base, interacción encima) en lugar de seguir mejorando el 3D en tiempo real. Storyboard y prompts: `docs/STORYBOARD.md`.

### Hecho
- 11 llamadas pagas a `nano-banana-pro` (16:9, 2K, png): las 10 aprobadas + 1 reintento de K3 (el vino salía marrón dorado; el reintento pide rojo granate explícito). 18 créditos cada una según la tabla de KIE → ~198 créditos (estimación).
- Referencias encadenadas para coherencia: K1, K2, K8 y M0 usan K0; K5 y K6 usan K4; K3 usa K2 (se pasa la URL de resultado de KIE como `image_input`).
- Fotos en `public/keyframes/K0…K8.jpg` (1920 px) y máscara `M0-mask.png` (calza exacto con K0: sirve para poner el título detrás de la botella; como la botella es de revolución, la silueta no cambia al girar).
- Hoja de pares inicio → fin: `docs/pares-inicio-fin.jpg`.

| Foto | Task ID | URL de resultado (vence a los 14 días) |
|---|---|---|
| K0 | bd6b0603b04e6ddec4d8bf05daa49b00 | https://tempfile.aiquickdraw.com/c51ca51d/0f39dfe1c17c9465c7c77c1d0d81507f.png |
| M0 | dafffdc2f732d7c65086c9bba280d13e | https://tempfile.aiquickdraw.com/71cd67d4/fd5b2adf313397b063820fb9620f7a99.png |
| K1 | 3391791ee8a2b64a487025899fc48819 | https://tempfile.aiquickdraw.com/d8f68c09/5a841a00952a7bccdbae66c282c98043.png |
| K2 | bb2dbfc570db2702810a8410c7f48071 | https://tempfile.aiquickdraw.com/e5cf97a3/2843ed16c0bc9e5b1b818de0a50d28a9.png |
| K3a-descartada | 2e4094effd94cc28364c8c63307e5dc6 | https://tempfile.aiquickdraw.com/cd1e42f2/af79856331b2d8454ab8139b284bbb99.png |
| K3 | b658a00bc307051ad76068527bbb5c35 | https://tempfile.aiquickdraw.com/7bdded2e/1e722a7a3296a696c93bfe3b531961c0.png |
| K4 | 706b2787159c8b3fae87164a54066271 | https://tempfile.aiquickdraw.com/166daaf3/e0cd5229b803bf95b05daa0b38769d11.png |
| K5 | 735d6911c5ed02e52e90c9a3ea32c1fd | https://tempfile.aiquickdraw.com/83538590/087fd81b34a44f7f3b9e68128d307b6e.png |
| K6 | 5fe652e7858c6df7d36bcc8d5c5b77da | https://tempfile.aiquickdraw.com/747d7a18/07d9a2f505bd5f2c8a9299d2c9e85594.png |
| K7 | 9ab0d88b835762d93877aa31c5cef345 | https://tempfile.aiquickdraw.com/4f042f7b/d0a594b54e5632d1e182d1d6c3696535.png |
| K8 | 384c1e772b3c6610452bb9fd2dc817bd | https://tempfile.aiquickdraw.com/32ef899c/0c526a89c3528c581acdc41a05725d6c.png |

---

## Híbrido fotográfico — paso 2: videos y película controlada por el scroll

### Hecho
- **9 llamadas pagas a Veo 3.1 Lite** (primer y último fotograma, 16:9, 1080p, 8 s): 35 créditos cada una según la tabla de KIE → ~315 créditos (estimación). Ninguna necesitó reintento.
- Frames extraídos con `scripts/extract-frames.py`: T y B y D con 120 frames, el resto con 96; WebP calidad 70 en 1280 px (escritorio y tablets) y 720 px (teléfonos). Total 59 MB en `public/frames` (~41 MB escritorio, ~19 MB mobile), pero se descargan por prioridad y solo se decodifica una ventana alrededor del frame actual.
- **Se eliminó todo el 3D** (three, R3F, drei, modelos GLB, escenas). El bundle bajó a ~80 kB gzip de código propio + 54 kB de GSAP.
- **Motor de película** (`src/film/Film.tsx`): un lienzo 2D fijo; cada segmento es un *clip* (el frame sigue al scroll) o una *pausa* (último frame con zoom lento). `scrub: 0.6` en la línea de tiempo le da peso al desplazamiento.
- **Hero**: giro de 360° filmado (clip T) que se maneja arrastrando la botella, con inercia y vuelta lenta en reposo; al bajar vuelve al frente, que es el primer frame del clip A (sin corte). Cursor "Girá" sobre la botella (máscara M0).
- **Título detrás de la botella**: "Vinos de *altura*" en HTML, recortado con máscara CSS de la silueta (M0 recortada a 16:9 igual que el video, ensanchada 4 px). En mobile la botella ocupa casi todo el ancho, así que el título pasa adelante, abajo, sobre un velo.
- **Luz del cursor** (gradiente radial en `soft-light`) y paralaje con transform CSS (sin redibujar).
- **Header que cambia de tono**: una sonda lee la luminosidad de la franja superior del frame y pasa el header a tinta sobre el cielo claro del viñedo.
- **Textos en el espacio negativo** de cada toma: copa a la derecha de la botella; viñedo en tinta sobre el cielo; cosecha y crianza con velo; "Tres vinos, una misma altura" como placa en el negro entre la cava y las botellas.
- **Línea interactiva**: las tres botellas reales del último cuadro son botones (zonas que siguen a la imagen con recorte y paralaje); al pasar el mouse o con foco aparece la ficha del vino. En mobile, lista.
- Punto focal por segmento interpolado de forma continua, para que el recorte en pantallas angostas nunca salte.
- Loader conectado a la carga real (giro + primer clip).

| Clip | De → a | Task ID |
|---|---|---|
| T | K0 → K0 (giro 360°) | 324b190c84fb0ea40d7e6394a2e8600a |
| A | K0 → K1 | 4e0c77f649b535d43ba6adb4e4108900 |
| B | K1 → K2 | 0081152e6917ca105d8e244be598f84b |
| C | K2 → K3 | ff0b5f56fa83d6cd6d17a48cacf6fe8d |
| D | K3 → K4 | 833b0b2c3fdae79ed88af1f2888a4bfd |
| E | K4 → K5 | edc2a58396a72e8359947bc7dc2715ea |
| F | K5 → K6 | 32612be8d38a078e6edd252b864ea6ea |
| G | K6 → K7 | f97084956113dc6192b1f3aabbbc0a14 |
| H | K7 → K8 | b26fd34e88fe1313fe7b60c5d25305fc |

### Verificado
- `tsc` y `vite build` sin errores. Capturas en 1440×900 y 390×844 de todas las escenas, sin errores de consola. Giro por arrastre y `prefers-reduced-motion` probados con Playwright.

### Observaciones y posibles mejoras (pagas, con OK previo)
- **Mobile se ve blando**: el material es 16:9 y en vertical se usa ~¼ del ancho. La solución de fondo es un set 9:16 para mobile (9 videos más, ~315 créditos).
- Clip A: la copa cruza delante de la botella con un movimiento de órbita que puede verse raro. Clip E: tiene un fundido a mitad de camino hacia el racimo. Se pueden regenerar si molestan en el sitio.

---

## Híbrido fotográfico — paso 3: devolución del recorrido (sin generaciones pagas)

### Hecho
- **Título del hero legible desde el inicio** (escritorio): "Vinos de" a la izquierda y "*altura*" a la derecha y más abajo, con la botella en el medio como una palabra más. Tamaño y posición se calculan con el borde real de la botella (coordenadas del escenario, antes del paralaje). En mobile va adelante, arriba de la etiqueta, sobre el vidrio oscuro del cuello.
- **Render WebGL2 de la película** (`src/film/gl.ts`), con fallback 2D:
  - mezcla entre el frame actual y el siguiente según la posición fraccionaria del scroll (movimiento continuo);
  - **distorsión líquida con el cursor**: campo de velocidad a 1/10 de resolución (ping-pong, half-float) que el mouse pinta y se disipa; la imagen se refracta con él y atrapa un brillo cálido;
  - aberración cromática y estiramiento leves según la velocidad del scroll; grano fino animado en el shader.
- **Giro de la botella más suave**: los 192 frames originales del video T, recortados a la columna de la botella (208×680 px) y empaquetados en 12 hojas WebP (1,5 MB). Todos residen en una textura array de la GPU, así que girar nunca espera a decodificar; además se mezcla entre frames. El fondo es el frame 0 completo y el recorte se funde con borde suave. El paso entre frames de T era irregular (192 → 120 alterna saltos de 1 y 2 frames); ahora es uniforme. En mobile no se gira: alcanza con el frame 0.
- **Sonido por escena** (`src/lib/audio.ts`): estudio casi en silencio; el servido usa el audio real del video B (botella que se levanta, vino que cae, botella que se apoya) recorrido con el scroll, solo mientras se avanza; "plic" en el impacto de la gota; barrido grave y sordo al hundirse en el vino; viñedo con brisa y pájaros lejanos (el único lugar con viento); corte (audio del video F) recorrido con el scroll; cava con zumbido de piedra y gotas con eco. Compresor en la salida.
- **Uvas interactivas en el cierre** (`src/grapes/field.ts`, three.js cargado aparte): 330 granos (150 en mobile) con material físico (pruina con sheen, barniz, entorno de estudio, sombras suaves) y física propia (Verlet con subpasos, grilla espacial, piso con fricción, ruedan al moverse). Caen cuando la sección entra en pantalla, el cursor (o el dedo) los empuja y un clic suma un racimo. Cada choque fuerte suena (golpe blando, paneado). Con movimiento reducido, la pila aparece ya formada.
- La película deja de dibujarse cuando el cierre tapa la pantalla.

### Verificado
- `tsc -b` y `vite build` sin errores. Capturas de todas las escenas en 1440×900, hero y copa en 390×844, uvas en escritorio y mobile; giro por arrastre y movimiento reducido con Playwright: sin errores de consola.
- No pude escuchar el audio: el análisis espectral indica que B y F tienen sonido de acción (ruido, golpes) y que T, C, E y H traen música (por eso no se usan).

### Pendiente con generación paga (propuesta)
- **F (corte)**: la tijera atraviesa el tallo y el racimo "sube" antes de caer. Regenerar desde K5 solo (sin último fotograma, para que Veo no fuerce un morph): tijera que cierra y corta limpio, el racimo cae recto fuera de cuadro. Con audio pedido en el prompt (tijera, hojas, pájaros, sin música).
- **G (cajón → cava)**: el cajón final de F no coincide con el de G, entra una "carretilla" y la zambullida entre las uvas es confusa. Regenerar desde K6: el racimo cae desde arriba dentro del cajón y la cámara se acerca hasta que el cuadro queda negro; después se reutiliza la segunda mitad del G actual (del negro a la cava). El salto F → G se resuelve con una transición vertical en el shader que sigue la caída.
- 2 llamadas a Veo 3.1 Lite 1080p ≈ 70 créditos.

---

## Híbrido fotográfico — paso 4: corte y cajón regenerados (2 llamadas a Veo, ≈70 créditos)

### Hecho
- **F′ (corte)**, generado solo desde K5 (sin último fotograma): guante de cuero y tijera de podar que entra desde arriba a la derecha, cierra sobre el tallo y el racimo cae recto hacia abajo, fuera de cuadro. Se usa hasta 4,6 s (después quedaba el tallo quieto): 72 frames. El audio del video (tijera, hojas, pájaros) reemplaza al anterior en `public/audio/F.m4a`.
- **G′ (cajón)**, generado desde K6: un racimo cae desde arriba al cajón y la cámara entra entre las uvas hasta el negro. Sin carretilla ni objetos nuevos. Se empalma en el punto más oscuro (fundido de 0,33 s) con la segunda mitad del G anterior, que va del negro a la cava y termina en K7, así que sigue empalmando con H. Total 12 s → 144 frames. El audio de la parte del viñedo (golpe de las uvas, viento) se recorre con el scroll (`public/audio/G.m4a`).
- **Pase vertical F → G en el shader**: durante el primer 12 % de G el último frame de F sube y el cajón entra desde abajo, como si la cámara bajara siguiendo el racimo; costura ondulada y suave, sombra leve y desenfoque de movimiento vertical. En pantallas angostas se compensa el cambio de encuadre para que no salte.
- Duraciones: F 2,0 → 1,5 pantallas, G 2,0 → 2,8. El ambiente pasa de viñedo a cava cuando G llega al negro.
- Encuadre mobile: E y F centrados en el racimo; G arranca en el cajón.
- Se reintentó 0 veces: los dos videos salieron bien al primer intento.

### Verificado
- `tsc -b` y `vite build` sin errores. Capturas de F, del pase y de G en 1440×900 y 390×844 con Playwright: sin errores de consola.
- No pude escuchar el audio nuevo.

---

## Híbrido fotográfico — paso 5: devolución del corte, el cierre y la estela (sin generaciones pagas)

### Hecho
- **Corte → cajón**: el racimo ahora cae del mismo lado. El tramo del viñedo de G se espejó horizontalmente (la cava no se toca, así que sigue empalmando con H). F termina con el racimo en plena caída y G arranca con el racimo entrando por arriba.
- **Transición nueva**: en vez del pase con costura, un barrido vertical rápido (como un paneo de cámara hacia abajo). La imagen del corte sube y se borronea, y el cajón entra desde abajo todavía movido. Se cruzan en el punto de máximo desenfoque, así nunca se ven dos imágenes nítidas a la vez. Dura un 8 % de G.
- **Cierre con uvas de fondo, como la referencia**:
  - un chorro de uvas cae lento detrás de todo el cierre (queda fijo mientras se recorre la sección);
  - profundidad de campo: las cercanas y las lejanas desenfocadas;
  - luz cálida que sigue al cursor, y el cursor empuja todo lo que queda bajo él a cualquier profundidad;
  - capa traslúcida que oscurece donde va el texto;
  - ofertas y formulario en paneles de vidrio esmerilado (las uvas se ven borrosas detrás).
- **Uvas más realistas**: textura procedural de la piel, con pruina mate en manchas y zonas frotadas brillantes, cicatriz del pedicelo y ombligo; translucidez rojiza leve en el borde; giro libre y tamaños variados.
- **Estela del cursor**: apagada en el hero (la botella ya no se deforma), aparece de a poco en el primer clip y queda al 40 % de la intensidad anterior en el resto (crianza incluida).

### Verificado
- `tsc -b` y `vite build` sin errores. Capturas del barrido (escritorio y mobile), del hero, de la crianza y del cierre (escritorio con cursor y mobile) con Playwright, sin errores de consola.

### Ajuste: escena de la línea
- La estela que deformaba las tres botellas y la copa se apaga en la línea (y se desvanece durante H).
- En su lugar, una luz cálida que sigue al cursor con algo de inercia, como una linterna en el estudio oscuro. Realza los brillos del vidrio, el vino y las etiquetas, y la sala alrededor baja apenas. No deforma la imagen.

### Ajuste: sin deformación y paradas de lectura

- **Cursor:** se quitó la estela que deformaba la imagen en todo el recorrido (ya no se calcula). En su lugar, la luz cálida que sigue al cursor de la línea se extiende al resto de las escenas, más suave (70 %), y entra de a poco en el primer clip. El hero sigue sin efecto.
- **Paradas de lectura** (`src/scroll/stops.ts`), en los seis textos: copa, viñedo, cosecha, crianza, título de la línea y botellas.
  - Freno (rueda/trackpad): si el scroll va a pasar de largo un texto que no estuvo en pantalla ~1,7 s (1,1–1,3 s en los cortos), aterriza suave en ese texto y queda ahí hasta cumplir el tiempo; la inercia restante se descarta y para seguir hace falta un gesto nuevo. Tope: 2,6 s. Quien lee despacio no lo nota. Hacia arriba no frena.
  - Imán: al quedarse quieto a menos de 0,3 pantallas de un texto, el scroll se acomoda solo (0,9 s). También en táctil.
  - Desactivado en `?demo=1` y con movimiento reducido.
- Verificado con Playwright (rueda continua de arriba abajo: frena en los seis puntos exactos; imán desde 180 px: acomoda). En celular solo funciona el imán (el scroll táctil es nativo); falta probarlo en un dispositivo real.

### Video para redes (versión 1 aprobada)

- `video/Velada-recorrido.mp4` (no versionado): 57,6 s, 1920×1080, 60 fps, H.264 + AAC 320 kbps, sonido del sitio normalizado a −18 LUFS.
- Recorrido: loader → hero (giro de la botella y botón que se llena) → servido → copa → gota → viñedo → corte → cajón → cava → línea (fichas de los tres vinos) → cierre con uvas → placa "Velada".
- Scripts en `scripts/video/`; modo `?capture=1` en el sitio (no afecta la navegación normal).
