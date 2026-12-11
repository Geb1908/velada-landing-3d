# Velada — Progreso

## Fase 1 · Base ✅ (esperando OK)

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
