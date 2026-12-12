"""Descarga el video 1080p de una tarea de Veo de KIE. Uso: python3 scripts/kie-video.py <taskId> <out.mp4>"""
import json, subprocess, sys
tid, out = sys.argv[1], sys.argv[2]
r = json.loads(subprocess.check_output(['curl', '-sS', f'https://api.kie.ai/api/v1/jobs/recordInfo?taskId={tid}']))
d = r['data']
if d['state'] != 'success':
    sys.exit(f"{d['state']} {d.get('failMsg') or ''}")
res = json.loads(d['resultJson'])['data']
url = (res.get('result_urls') or res.get('origin_urls'))[0]
subprocess.check_call(['curl', '-sS', '-L', '-o', out, url])
json.dump(r, open(out + '.json', 'w'))
print('OK', res.get('resolution'), url)
