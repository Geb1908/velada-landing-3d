"""
Extrae los frames de los videos de Veo a WebP para la película.
Uso: python3 scripts/extract-frames.py <dir-con-mp4> [clips...]
Salida: public/frames/{clip}/{1280,720}/0001.webp … y public/frames/manifest.json
- Incluye siempre el primer y el último frame del video (son los fotogramas clave que empalman).
- T (giro) es un loop: no repite el último frame (igual al primero).
"""
import json, os, subprocess, sys
src = sys.argv[1]
clips = sys.argv[2:] or ['T', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
COUNT = {'T': 120, 'B': 120, 'D': 120, 'G': 140, 'F': 60}
DEFAULT = 96
out_root = 'public/frames'
man_path = os.path.join(out_root, 'manifest.json')
manifest = json.load(open(man_path)) if os.path.exists(man_path) else {}
for c in clips:
    mp4 = os.path.join(src, f'{c}.mp4')
    total = int(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', mp4]).strip())
    n = COUNT.get(c, DEFAULT)
    if c == 'T':
        idx = [round(k * total / n) for k in range(n)]
    else:
        idx = [round(k * (total - 1) / (n - 1)) for k in range(n)]
    expr = '+'.join(f'eq(n\\,{i})' for i in sorted(set(idx)))
    for w in (1280, 720):
        d = os.path.join(out_root, c, str(w))
        os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            os.remove(os.path.join(d, f))
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', mp4, '-an', '-vf', f"select='{expr}',scale={w}:-2:flags=lanczos",
                               '-vsync', 'vfr', '-c:v', 'libwebp', '-quality', '70', '-compression_level', '5', os.path.join(d, '%04d.webp')])
    got = len(os.listdir(os.path.join(out_root, c, '1280')))
    manifest[c] = {'count': got}
    print(c, total, '->', got)
json.dump(manifest, open(man_path, 'w'), indent=1, sort_keys=True)
