# Proyecto: Velada, landing 3D de una bodega del Valle de Uco

Vas a construir una landing web inmersiva para "Velada", una bodega ficticia de vinos de altura del Valle de Uco (Mendoza). El nivel de referencia son los sitios premiados en Awwwards, en particular oryzo.ai (de Lusion): un objeto 3D protagonista, scroll con inercia, microinteracciones y respuesta al mouse.

Además, el sitio tiene transiciones de video manejadas por el scroll: el último frame de una escena es el primero de la siguiente, así que nunca hay cortes.

Antes de empezar, guardá este brief tal cual en docs/BRIEF.md. Después creá docs/PROGRESS.md y actualizalo al final de cada fase con lo hecho, las decisiones tomadas y los IDs de tareas y URLs de los assets generados.

## Herramientas

- Tripo (conector MCP, ya activo): para los modelos 3D. Exportá en GLB.
- KIE.ai (API REST en https://api.kie.ai): para imágenes y video. La autenticación la agrega el proxy del entorno, así que NO mandes header Authorization ni busques una API key. Llamá con curl. Los trabajos son asincrónicos: creás la tarea, consultás el estado hasta que termina y descargás el resultado.
  - Video: POST /api/v1/veo/generate con generationType "FIRST_AND_LAST_FRAMES_2_VIDEO" e imageUrls [frameInicial, frameFinal]. Antes de llamarlo, verificá los parámetros exactos y el endpoint de consulta en docs.kie.ai.
  - Imágenes: usá el modelo de imagen de KIE que mejor sirva para fotorrealismo, por ejemplo Nano Banana Pro o GPT Image. Verificá su endpoint en docs.kie.ai.
  - Las imágenes que KIE tenga que leer tienen que ser URLs públicas. Para las imágenes nuestras (renders del 3D), commitealas en public/keyframes/, hacé push y usá la URL de raw.githubusercontent.com del repo.
- ffmpeg para pasar los videos a frames. gltf-transform (vía npx) para optimizar los GLB.

## Stack

Vite + React + TypeScript + Tailwind, three + @react-three/fiber + @react-three/drei, gsap (ScrollTrigger) y lenis. Sin frameworks de servidor: es un sitio estático para Vercel.

## Dirección de arte

- Paleta: negro cálido (#0E0B0A), bordó profundo (#4A0F1A), dorado apagado (#B89B6A) y crema (#EDE6DA).
- Tipografía: una serif editorial para los títulos (por ejemplo Fraunces o Cormorant) y una sans neutra para el texto (Inter). Las dos de Google Fonts.
- Luz: rasante y dramática, como de bodega. Mucho espacio negativo. El texto aparece por líneas o palabras con SplitText o un equivalente.
- Tono de los textos: sobrio y en español. Nada de frases hechas de marketing de vinos.

## Guion de escenas

0. Hero, 3D en vivo: la botella en el centro con luz rasante. La botella sigue al cursor con inercia (rotación limitada) y hay partículas de polvo flotando. Título: "Vinos de altura".
1. Transición A, video scrub: zoom a la etiqueta que se abre al viñedo al amanecer, con los Andes. Frame inicial = render del hero. Frame final = imagen del viñedo generada con KIE.
2. Viñedo, 3D en vivo: un racimo de Malbec con el dato "1.100 msnm". Las uvas se apartan del cursor y vuelven a su lugar con un resorte.
3. Transición B, video scrub: del racimo a la cosecha, con uvas cayendo en la tolva.
4. Crianza, 3D en vivo: la barrica gira con el scroll. Tiene hotspots con microinteracciones ("Roble francés", "14 meses").
5. Transición C, video scrub: el vino sale de la barrica y cae en una copa.
6. Línea de vinos, 3D en vivo: Malbec, Cabernet Franc y Blend. Es un mismo modelo de botella con tres etiquetas (texturas generadas con KIE). Carrusel horizontal con el scroll; hover para rotar; click para abrir la ficha.
7. Cierre, HTML: visitas, degustaciones y club de vinos. Un formulario (sin backend, mostrá un mensaje de éxito) y un footer.

Regla de continuidad: en cada pase de 3D a video o de video a 3D, el frame del video tiene que coincidir con lo que muestra el 3D en ese momento. Para lograrlo, renderizá el modelo desde la misma cámara y con la misma luz, usá ese render como frame inicial o final, y en el pase hacé un fundido de 200 a 300 ms entre los dos lienzos.

## Requisitos técnicos

- Dos lienzos fijos (WebGL y canvas 2D para los frames) controlados por una sola línea de tiempo de ScrollTrigger. Lenis conectado al ticker de GSAP.
- Video scrub: pasá cada MP4 a 90-120 frames WebP (1280 px de ancho para escritorio y 720 px para celular, calidad ~70). Cargá por adelantado los frames de la transición siguiente. Dibujá en el canvas con object-fit: cover.
- GLB de 2 MB como máximo cada uno después de optimizar (Draco o Meshopt, texturas de 1024 px como máximo). Si Tripo devuelve mallas pesadas, usá su remesh o su versión low poly.
- 60 fps en una notebook media. En celular: menos partículas, frames de 720 px y sin hover.
- Accesibilidad: con prefers-reduced-motion, mostrá una imagen fija por transición y desactivá la inercia. Todo el texto tiene que ser HTML real.
- Modo demo: si la URL trae ?demo=1, el sitio scrollea solo de arriba abajo a velocidad constante en 60 segundos, para grabarlo.

## Fases (frená al final de cada una, mostrame el resultado y esperá mi OK)

1. Base: el proyecto con el stack, la estructura de escenas con placeholders (cubos y gradientes), la línea de tiempo del scroll funcionando y el modo demo.
2. Modelos 3D con Tripo: botella, racimo, barrica y copa. Para cada uno, describime el prompt que vas a usar antes de generarlo. Optimizá los GLB e integralos.
3. Fotogramas clave: renders de los modelos desde las cámaras de cada pase y las imágenes intermedias con KIE. Mostrame todos los pares inicial/final antes de generar video.
4. Videos con Veo 3.1 (frame inicial y final), de 5 a 8 segundos, sin audio si se puede. Extracción de frames e integración del scrub.
5. Interacciones y pulido: uvas que reaccionan al cursor, hotspots, carrusel, tipografía animada y microinteracciones.
6. Rendimiento, versión móvil, accesibilidad y deploy en Vercel.

Hacé un commit al final de cada paso, con mensajes claros. Si un modelo o un video no queda bien, reintentá ajustando el prompt hasta 2 veces y después consultame. Antes de cada generación paga, decime cuántas llamadas vas a hacer.
