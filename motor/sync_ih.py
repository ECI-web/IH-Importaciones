"""Trae de Intelligence Health SOLO lo necesario para vincular (registros ISP, titulares, principios activos y ATC).
Nunca copia los campos IQVIA. Sirve una carpeta o la dirección del servidor de IH (con clave compartida).
Uso: python3 motor/sync_ih.py [RUTA_O_URL]"""
import csv, json, os, sys, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, R)
import config
CAMPOS = ('generado', 'empresas', 'principios', 'L1', 'L2')
class SinIH(Exception): pass
def de_carpeta(ih):
    b = os.path.join(ih, 'web', 'data', 'base.json')
    if not os.path.isfile(b): raise SinIH('no se encuentra Intelligence Health en la ruta configurada (IH_RUTA o config.json)')
    with open(b, encoding='utf-8') as f: d = json.load(f)
    with open(os.path.join(ih, 'motor', 'atc.csv'), encoding='utf-8') as f: atc = {r['atc_code']: r['atc_name'] for r in csv.DictReader(f) if len(r['atc_code']) == 7}
    return d, atc
def de_url(u, token):
    if not u.startswith('https://') and '//localhost' not in u and '//127.0.0.1' not in u and not os.environ.get('IHI_RED_INTERNA'): raise SinIH('la dirección de IH debe ser https')
    if not token: raise SinIH('falta IH_UNION_TOKEN')
    with urllib.request.urlopen(urllib.request.Request(u + '/api/union/catalogo', headers={'Authorization': 'Bearer ' + token}), timeout=60) as r: d = json.load(r)
    return d, d['atc_en']
def main(ih=None, datos=None):
    ih = ih or config.IH_RUTA or config.IH_URL; datos = datos or config.DATOS
    if not ih: raise SinIH('Intelligence Health no está configurado')
    try: d, atc = de_url(ih, config.UNION_TOKEN) if ih.startswith('http') else de_carpeta(os.path.expanduser(ih))
    except (OSError, ValueError, KeyError) as e: raise SinIH('Intelligence Health no respondió: ' + type(e).__name__) from e
    out = {k: d[k] for k in CAMPOS}; out['rows'] = [r[:7] for r in d['rows']]; out['atc_en'] = atc; p = os.path.join(datos, 'ih_catalogo.json')
    try:
        with open(p, encoding='utf-8') as f: antes = json.load(f)
    except (OSError, ValueError): antes = None
    if antes and (len(out['rows']) < .9 * len(antes['rows']) or out['generado'] < antes['generado']): raise SinIH('el catálogo recibido es más antiguo o incompleto; se conserva el anterior')
    with open(p + '.tmp', 'w', encoding='utf-8') as f: json.dump(out, f, ensure_ascii=False)
    os.replace(p + '.tmp', p); print('catálogo IH', out['generado'], len(out['rows']), 'registros', flush=True); return out['generado']
if __name__ == '__main__':
    try: main(sys.argv[1] if len(sys.argv) > 1 else None)
    except SinIH as e: sys.exit(str(e))
