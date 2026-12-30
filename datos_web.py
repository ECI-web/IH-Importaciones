"""Pasa la base y la unión a la página."""
import json, os, shutil, time
b = json.load(open('datos/base.json', encoding='utf-8')); p = 'docs/data/base.json'
nuevo = not os.path.exists(p) or open(p, 'rb').read() != open('datos/base.json', 'rb').read()
for f in ('base.json', 'union.json'): shutil.copy('datos/' + f, 'docs/data/' + f)
if nuevo: json.dump({'base': int(time.time())}, open('docs/data/version.json', 'w'))
print(b['generado'], b['meses'][-1])
