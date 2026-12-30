"""Carga única de años anteriores, publicados en partes. Uso: python3 motor/historia.py DIR_TRABAJO 2022 2023 2024
Descarga en DIR_TRABAJO/rar y deja los meses extraídos en DIR_TRABAJO/meses; no toca datos/ (se copian después de revisarlos)."""
import concurrent.futures as cf, json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aduanas
def partes(anios):
    """{ '2022-01': [url parte 1, url parte 2, ...] }; exige que no falte ninguna parte."""
    out = {}
    for a in anios:
        with aduanas.abrir(aduanas.API + urllib.parse.urlencode({'q': 'title:importaci* AND title:%d' % a, 'rows': 10})) as r: d = json.load(r)
        for p in d['result']['results']:
            if 'duana' not in str(p.get('organization')) or str(a) not in p['title'] or 'mporta' not in p['title']: continue
            for x in p['resources']:
                m = re.search(r'/importaciones-(' + '|'.join(aduanas.MES) + r')-%d(?:\.part(\d+))?\.rar$' % a, x['url'].lower())
                if m: out.setdefault('%d-%02d' % (a, aduanas.MES.index(m[1]) + 1), {})[int(m[2] or 1)] = x['url']
    for m, p in out.items():
        if sorted(p) != list(range(1, len(p) + 1)): raise RuntimeError('faltan partes de ' + m)
    return {m: [p[i] for i in sorted(p)] for m, p in sorted(out.items())}
def main(t, anios):
    os.makedirs(t + '/rar', exist_ok=True); os.makedirs(t + '/meses', exist_ok=True)
    P = partes(anios); print(len(P), 'meses', sum(map(len, P.values())), 'archivos', flush=True); malos = []
    def mes(m):
        L = []
        for i, u in enumerate(P[m], 1): f = '%s/rar/%s.%02d.rar' % (t, m, i); aduanas.descargar(u, f); L.append(f)
        return aduanas.extraer(L, '%s/meses/%s.tsv' % (t, m))
    with cf.ThreadPoolExecutor(4) as ex:
        fs = {ex.submit(mes, m): m for m in P}
        for f in cf.as_completed(fs):
            try: print(fs[f], f.result(), flush=True)
            except Exception as e: malos.append(fs[f]); print('ERROR', fs[f], e, flush=True)
    print('TERMINADO', len(P) - len(malos), 'bien; con error:', sorted(malos)); return bool(malos)
if __name__ == '__main__': sys.exit(main(sys.argv[1], [int(a) for a in sys.argv[2:]]))
