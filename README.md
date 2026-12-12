# Velada — landing inmersiva

Landing para Velada, una bodega ficticia de vinos de altura del Valle de Uco. Es una película controlada por el scroll: fotos (Nano Banana Pro) y videos (Veo 3.1) generados con KIE, convertidos en secuencias de frames WebP que se dibujan en un lienzo 2D. Encima va la interacción: giro de la botella arrastrando, luz que sigue al cursor, paralaje, botones que se llenan de vino y botellas que muestran su ficha.

```bash
npm install
npm run dev
```

- `?demo=1`: scroll automático de 60 s para grabar.
- `?debug=1`: muestra el segmento activo, el progreso y la carga.

## Cómo está armado

- `src/scroll/segments.ts`: la película completa (clips, pausas, largo en pantallas, punto focal para mobile).
- `src/film/Film.tsx`: lienzo fijo que dibuja el frame de cada momento, giro del hero, paralaje y luz del cursor.
- `src/lib/frames.ts`: descarga priorizada de frames y decodificación en ventana (solo ±20 frames en memoria).
- `src/film/HeroTitle.tsx`: título HTML detrás de la botella, recortado con una máscara CSS (`public/keyframes/M0-inv.png`).
- `src/sections/Journey.tsx`: textos de cada escena (HTML real), ubicados en el espacio negativo de cada toma.

## Regenerar los frames

```bash
python3 scripts/kie-video.py <taskId> tmp-assets/vid/A.mp4
python3 scripts/extract-frames.py tmp-assets/vid
```

Brief en [`docs/BRIEF.md`](docs/BRIEF.md), storyboard en [`docs/STORYBOARD.md`](docs/STORYBOARD.md) y avance en [`docs/PROGRESS.md`](docs/PROGRESS.md).
