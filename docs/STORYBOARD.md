# Storyboard — híbrido fotográfico

Una sola película continua que avanza con el scroll. Cada video de Veo va de un fotograma clave al siguiente (modo primer + último frame), así el último frame de un plano es el primero del siguiente. Encima: texto HTML, luz que sigue al cursor, relieve leve con el mouse, polvo, grano y microinteracciones.

- Fotos: Nano Banana Pro, 16:9, 2K, png. Las que tienen que verse iguales que K0 (misma botella y estudio) usan K0 como referencia (`image_input` con la URL pública que devuelve KIE).
- Videos: Veo 3.1 Lite, 8 s, 16:9, 1080p, sin texto ni marca de agua; el audio se quita con ffmpeg.
- Mobile: mismo material recortado en cover; cada plano define un punto focal horizontal para el recorte.

## Fotogramas clave (fotos)

| ID | Qué se ve | Texto HTML en | Foco mobile | Referencia |
|---|---|---|---|---|
| K0 | Botella Velada Malbec sola, centrada, sobre losa de basalto, estudio negro, luz rasante cálida | detrás de la botella (título gigante con máscara) | 50% | — |
| M0 | Máscara de K0: silueta blanca de la botella sobre negro (para poner el título detrás) | — | — | K0 |
| K1 | Misma botella a la derecha, copa vacía a la izquierda, cámara a altura de copa | abajo a la derecha | 38% | K0 |
| K2 | Copa servida, vino aún girando, botella atrás desenfocada | abajo a la derecha | 40% | K0 |
| K3 | Cenital macro de la superficie del vino con anillos de una gota, borde de la copa como elipse brillante | — | 50% | K2 |
| K4 | Viñedo al amanecer, hileras sobre suelo pedregoso, Cordón del Plata nevado, bruma | cielo a la izquierda | 55% | — |
| K5 | Racimo de Malbec a contraluz con rocío, montañas desenfocadas | izquierda | 62% | K4 |
| K6 | Cajón de cosecha con racimos entre las hileras, luz de mañana | derecha | 45% | K4 |
| K7 | Sala de barricas subterránea, perspectiva central, luz ámbar, bruma | abajo a la izquierda | 50% | — |
| K8 | Las tres botellas (Malbec, Cabernet Franc, Blend) y una copa servida, estudio negro | arriba | 50% | K0 |

## Videos (pares inicio → fin)

| Clip | De → a | Movimiento |
|---|---|---|
| T | K0 → K0 | Giro de 360° de la botella sobre sí misma, cámara fija (se maneja arrastrando, no con scroll) |
| A | K0 → K1 | La cámara baja y se corre hasta revelar la copa vacía |
| B | K1 → K2 | Una mano entra, levanta la botella y sirve; el vino llena la copa; la botella vuelve atrás |
| C | K2 → K3 | La cámara sube y pasa por encima de la copa; cae una última gota y abre anillos |
| D | K3 → K4 | La cámara se hunde en el vino: corona de salpicadura en cámara lenta que se disuelve en la bruma del viñedo |
| E | K4 → K5 | Travelling hacia adelante entre las hileras hasta un racimo |
| F | K5 → K6 | Una tijera corta el racimo, que cae en el cajón |
| G | K6 → K7 | La cámara entra en la oscuridad entre las uvas y sale en la sala de barricas |
| H | K7 → K8 | Travelling por el pasillo; las barricas se funden en el estudio con las tres botellas |

## Prompts de las fotos

**K0** — Photorealistic product photograph. A single bottle of red wine standing upright, perfectly centered, on a dark honed basalt slab in a pitch-black studio. Bordeaux-shaped bottle in very dark green, almost black glass, deep burgundy foil capsule, cream textured cotton-paper label with a small elegant serif wordmark "Velada" and the word "Malbec" in italic below it, nothing else written. Low grazing warm light from the left draws a long, soft specular highlight down the shoulder and body; faint golden rim light from behind on the right. The bottle fills about 55% of the frame height, vast negative space around it. 85mm lens, f/8, true black background, a few dust particles floating in the light. No props, no people, no extra text, no watermark.

**M0** (con K0) — Convert this image into a clean mask: fill the bottle with pure flat white and everything else with pure flat black. Keep exactly the same silhouette, size and position. No gradients, no shading, no text.

**K1** (con K0) — Same studio, same basalt slab, same lighting and same Velada Malbec bottle as the reference. The bottle now stands on the right third of the frame; an empty, thin-crystal Bordeaux wine glass stands on the left third, a fine bright highlight along its rim and stem. Camera lower, at glass height, 50mm. Large dark empty area in the lower right. Photorealistic, no extra text, no watermark.

**K2** (con K0) — Same studio and lighting as the reference. Close shot of the wine glass now holding a generous pour of deep garnet Malbec, the wine still swirling gently, thin tears on the inner wall, light passing through the wine and casting a ruby glow on the slab. The Velada bottle stands behind on the right, softly out of focus. 100mm macro, shallow depth of field, dark negative space in the lower right. Photorealistic, no watermark.

**K3** (con K2) — Top-down macro photograph looking straight into the same glass of Malbec: the dark, glossy wine surface fills most of the frame, concentric ripples spreading from a single drop that just fell slightly right of center, a soft warm light reflection distorted by the ripples, the crystal rim visible as a thin bright ellipse near the edges, black background. Photorealistic, no watermark.

**K4** — Cinematic photograph of a high-altitude vineyard in Valle de Uco, Mendoza, at first light of dawn. Low camera between two rows of Malbec vines trained on wires, stony alluvial soil, thin mist hanging between the rows, the snow-capped Andes (Cordón del Plata) glowing soft pink on the horizon, pale clear sky with generous empty space on the left. 35mm, natural colors, fine film grain, photorealistic, no people, no text, no watermark.

**K5** (con K4) — Same vineyard and dawn light. Close-up of a single ripe Malbec grape cluster hanging from the vine, berries blue-black with a dusty bloom, tiny dew drops, strong golden backlight from the rising sun, vine leaves edged with light, the mountains a soft blur behind. 100mm, shallow depth of field, cluster placed right of center, empty soft background on the left. Photorealistic, no watermark.

**K6** (con K4) — Same vineyard in early morning light. A shallow, worn wooden harvest crate full of fresh Malbec clusters resting on the stony soil between two rows of vines, a pair of curved harvest shears on the edge of the crate, long shadows, mist lifting in the background. Crate left of center, open space on the right. Photorealistic, no people, no text, no watermark.

**K7** — Underground barrel room of a modern Mendoza winery: long rows of French oak barriques on low steel racks lining a central aisle, stone and concrete vault, warm amber light pooling from small fixtures, light haze in the air, symmetrical one-point perspective down the aisle, deep shadows, empty. 24mm, photorealistic, no people, no text, no watermark.

**K8** (con K0) — Same black studio, basalt slab and grazing light as the reference. Three Velada bottles stand side by side with even spacing: left a Malbec with burgundy capsule, center a Cabernet Franc with dark green capsule, right a "Blend de altura" with antique gold capsule; each cream label shows the serif wordmark "Velada" and its variety name in italic. A glass of Malbec stands in front of the left bottle. The group sits in the lower two thirds of the frame, empty dark space above. Photorealistic, no extra text, no watermark.
