"""Pasa la base y la unión a la página."""
import json, os, shutil, time
b = json.load(open('datos/base.json', encoding='utf-8')); p = 'docs/data/base.json'
nuevo = not os.path.exists(p) or open(p, 'rb').read() != open('datos/base.json', 'rb').read()
for f in ('base.json', 'union.json'): shutil.copy('datos/' + f, 'docs/data/' + f)
# compras públicas: solo hay carpeta nueva cuando cambió algo
w = 'datos/publicas/web'
if os.path.exists(w + '/general.json'): shutil.rmtree('docs/data/publicas', ignore_errors=True); shutil.move(w, 'docs/data/publicas')
if nuevo: json.dump({'base': int(time.time())}, open('docs/data/version.json', 'w'))
print(b['generado'], b['meses'][-1])
