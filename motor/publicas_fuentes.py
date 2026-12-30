"""Baja y resume las compras públicas de medicamentos. Fuentes abiertas: Cenabast (GitHub y Drive) y ChileCompra (datos abiertos).
Deja archivos livianos en datos/publicas/; los originales (cientos de MB) no se guardan. Solo reemplaza un archivo si el nuevo pasa los controles.
Uso: python3 motor/publicas_fuentes.py [AÑO_INICIAL_ENTREGAS] [MESES_DE_CHILECOMPRA]. Necesita python-calamine."""
import collections, concurrent.futures as cf, csv, datetime, gzip, html, io, json, os, re, sys, tempfile, time, urllib.parse, urllib.request, zipfile
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config
from aduanas import CTX
D = os.path.join(config.DATOS, 'publicas'); EST = os.path.join(D, 'estado.json')
CEN = 'https://raw.githubusercontent.com/usuariocenabast/Resguardo_Excel/main/'
HOJAS = {'compras': 'Excels Compra historica/Histórico de Compras Cenabast.xlsb', 'contratos': 'Excels Contrato/Contratos vigentes.xlsx'}
CARPETA = '1n6RlnUCTwVSI6NBtp83K1VNYRpw1P4-f'; CHC = 'https://transparenciachc.blob.core.windows.net/'
HOSTS = {'raw.githubusercontent.com', 'drive.google.com', 'drive.usercontent.google.com', 'transparenciachc.blob.core.windows.net'}
MED = {'Fármacos', 'Refrigerados', 'Psicotrópicos', 'Sueros'}  # quedan fuera alimentos, insumos y equipos
TIPO = 'MEDICAMENTOS Y PRODUCTOS FARMAC'
def abrir(url, rango=None, metodo='GET'):
    u = urllib.parse.urlparse(url)
    if u.scheme != 'https' or u.hostname not in HOSTS: raise ValueError('origen no permitido: ' + url)
    h = {'User-Agent': 'importaciones-actualizador/1.0'}
    if rango: h['Range'] = 'bytes=%d-%d' % rango
    return urllib.request.urlopen(urllib.request.Request(url, headers=h, method=metodo), timeout=60, context=CTX)
def firma(url):
    with abrir(url, metodo='HEAD') as r: return '%s|%s' % (r.headers.get('ETag') or r.headers.get('Last-Modified') or '', r.headers.get('Content-Length') or '')
def bajar(url, dst, trozo=16 << 20):
    """Por partes y en paralelo: estos servidores cortan las conexiones largas."""
    with abrir(url, (0, 0)) as r: total = int(r.headers['Content-Range'].split('/')[-1]) if r.status == 206 else 0
    if not total:  # sin descarga por partes
        with abrir(url) as r, open(dst, 'wb') as f:
            while b := r.read(1 << 20): f.write(b)
        return
    def parte(i):
        a = i * trozo; z = min(total, a + trozo) - 1; e = None
        for k in range(6):
            try:
                with abrir(url, (a, z)) as r: b = r.read()
                if len(b) == z - a + 1: return b
            except OSError as x: e = x
            time.sleep(2 * k + 1)
        raise RuntimeError('descarga incompleta: %s' % e)
    with open(dst, 'wb') as f, cf.ThreadPoolExecutor(6) as ex:
        for b in ex.map(parte, range((total + trozo - 1) // trozo)): f.write(b)
def txt(x): return re.sub(r'\s+', ' ', str(x if x is not None else '')).strip()
def num(x):
    try: return float(x or 0)
    except ValueError:
        try: return float(str(x).replace('.', '').replace(',', '.'))
        except ValueError: return 0.0
def cod(x): return txt(x).removesuffix('.0')
def r2(x): return ('%.2f' % x).rstrip('0').rstrip('.') or '0'
def fecha(x):
    x = txt(x)[:10]; m = re.match(r'(\d\d)[-/](\d\d)[-/](\d{4})$', x)
    return '%s-%s-%s' % (m[3], m[2], m[1]) if m else x if re.match(r'\d{4}-\d\d-\d\d$', x) else ''
def leer(nom):
    p = os.path.join(D, nom + '.tsv.gz')
    if not os.path.exists(p): return
    with gzip.open(p, 'rt', encoding='utf-8') as f:
        for l in f: yield l.rstrip('\n').split('\t')
def guarda(nom, filas, minimo=1):
    filas = sorted(tuple(txt(x) for x in f) for f in filas); p = os.path.join(D, nom + '.tsv.gz')
    if len(filas) < minimo: raise RuntimeError('%s: solo %d filas' % (nom, len(filas)))
    antes = sum(1 for _ in leer(nom))
    if antes and len(filas) < antes * .8: raise RuntimeError('%s: bajó de %d a %d filas' % (nom, antes, len(filas)))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p + '.tmp', 'wb') as g:
        with gzip.GzipFile(fileobj=g, mode='wb', mtime=0, filename='') as z: z.write('\n'.join('\t'.join(map(sin_contacto, f)) for f in filas).encode())
    os.replace(p + '.tmp', p); return len(filas)
CONTACTO = re.compile(r'[\w.+-]+\s?@\s?[\w-]+(?:\.[\w-]+)+|(?:\+?56[\s.-]*)?\b9[\s.-]?\d{4}[\s.-]?\d{4}\b|\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b')
def sin_contacto(t):
    """Quita correos, celulares y RUT que los organismos escriben en las descripciones: son datos de personas y no se republican."""
    return re.sub(' {2,}', ' ', CONTACTO.sub('', t)).strip() if re.search('[A-Za-z@]', t) and CONTACTO.search(t) else t
def hoja(p):
    import warnings; warnings.simplefilter('ignore', DeprecationWarning)
    from python_calamine import CalamineWorkbook
    it = CalamineWorkbook.from_path(p).get_sheet_by_index(0).iter_rows(); h = [txt(x) for x in next(it)]; I = {x: i for i, x in enumerate(h)}
    def g(r, k): return r[I[k]]
    return it, g
# ---- resumen de cada fuente
def compras(p):
    it, g = hoja(p); G = {}
    for r in it:
        f = fecha(g(r, 'Fecha_compra'))
        if f < '2022' or txt(g(r, 'Tipo_producto')) not in MED: continue
        k = tuple(txt(g(r, c)) for c in ('Documento_compra', 'Nombre_marca_comercial', 'Lineas_negocios'))
        x = G.setdefault(k, [f, txt(g(r, 'Mecanismo_compra')), txt(g(r, 'Propuesta_mercado_publico')), txt(g(r, 'Nombre_marca_comercial')), txt(g(r, 'Registro Sanitario ISP')), txt(g(r, 'Nombre genérico')), txt(g(r, 'Nombre_producto_generico')), txt(g(r, 'Titular')), txt(g(r, 'Nombre_proveedor')), txt(g(r, 'Régimen')), txt(g(r, 'Lineas_negocios')), 0, 0, 0, cod(g(r, 'Documento_compra'))])
        x[11] += num(g(r, 'Cantidad pedida')); x[12] += num(g(r, 'Cantidad entregada')); x[13] += num(g(r, 'Valor_neto_CLP'))
    return guarda('compras', [x[:11] + [r2(x[11]), r2(x[12]), round(x[13]), x[14]] for x in G.values()], 5000)
def contratos(p):
    it, g = hoja(p)
    return guarda('contratos', [[txt(g(r, 'Texto breve')), txt(g(r, 'Nombre producto')), txt(g(r, 'Reg ISP')), txt(g(r, 'Nombre proveedor')), r2(num(g(r, 'Precio unitario')) ), r2(num(g(r, 'Cantidad por envase'))), round(num(g(r, 'Monto neto'))), fecha(g(r, 'Primera entrega')), fecha(g(r, 'Última entrega')), txt(g(r, 'Propuesta Mercado Público'))] for r in it if txt(g(r, 'Nombre sector')) in MED], 200)
def entregas(p, nom):
    it, g = hoja(p); G = collections.defaultdict(lambda: [0, 0]); Q = collections.defaultdict(lambda: [0, 0]); N = {}; Z = {}; n = 0
    for r in it:
        n += 1; t = txt(g(r, 'Tipo de producto'))
        if t not in MED: continue
        z = cod(g(r, 'Código producto genérico')); i = cod(g(r, 'Cliente destinatario')); m = '%s-%02d' % (cod(g(r, 'Año')), int(num(g(r, 'Mes')))); l = txt(g(r, 'Líneas de Negocios')); c, v = num(g(r, 'Cantidad de pedido')), num(g(r, 'Monto Neto'))
        N[i] = txt(g(r, 'Nombre cliente destinatario')), txt(g(r, 'Nombre región')), txt(g(r, 'Comuna')), txt(g(r, 'Servicio de Salud')); Z[z] = txt(g(r, 'Nombre producto genérico'))
        x = G[m, z, l[:12], i]; x[0] += c; x[1] += v; x = Q[m, z, l[:12], txt(g(r, 'Nombre proveedor')), txt(g(r, 'Nombre producto comercial'))]; x[0] += c; x[1] += v
    if n < 50000: raise RuntimeError('entregas %s: solo %d filas' % (nom, n))
    guarda('entregas/%s-destinos' % nom, [(k, *v) for k, v in N.items()]); guarda('entregas/%s-genericos' % nom, Z.items())
    guarda('entregas/%s-productos' % nom, [(*k, r2(x[0]), round(x[1])) for k, x in Q.items()]); return guarda('entregas/%s-detalle' % nom, [(*k, r2(x[0]), round(x[1])) for k, x in G.items()], 10000)
def filas_zip(p):
    csv.field_size_limit(1 << 24)
    with zipfile.ZipFile(p) as z:
        for n in z.namelist():
            if n.lower().endswith('.csv'):
                with z.open(n) as f: yield from csv.DictReader(io.TextIOWrapper(f, encoding='cp1252', errors='replace', newline=''), delimiter=';')
def sin_tilde(s): return (s or '').upper().replace('É', 'E').replace('Á', 'A')
def es_cen(s): s = sin_tilde(s); return 'CENABAST' in s or 'CENTRAL DE ABASTECIMIENTO' in s
def ordenes(p, m):
    """Compras del Estado fuera de Cenabast: ni lo que Cenabast compra ni lo que los hospitales le compran a Cenabast."""
    o = []; n = 0
    for r in filas_zip(p):
        n += 1
        if not sin_tilde(r['RubroN1']).startswith(TIPO) or es_cen(r['OrganismoPublico']) or es_cen(r['NombreProveedor']) or re.search('ancelad|echazad', r['Estado']): continue
        v = num(r['totalLineaNeto'].replace(',', '.')); t = r['monedaItem'] or r['TipoMonedaOC']
        if v <= 0 or not re.search('CLP|eso', t): continue
        o.append((r['FechaEnvio'][:10], r['Codigo'], r['CodigoLicitacion'].replace('NA', ''), r['OrganismoPublico'], r['UnidadCompra'], r['RegionUnidadCompra'], r['NombreProveedor'], r['NombreroductoGenerico'], (r['EspecificacionComprador'] or '')[:160], (r['EspecificacionProveedor'] or '')[:160], r2(num(r['cantidad'].replace(',', '.'))), r['UnidadMedida'], r2(num(r['precioNeto'].replace(',', '.'))), round(v)))
    if n < 50000: raise RuntimeError('órdenes %s: solo %d filas' % (m, n))
    return guarda('ordenes/' + m, set(o), 500)
def licitaciones(p, m):
    o = set()
    for r in filas_zip(p):
        if not sin_tilde(r['Rubro1']).startswith(TIPO): continue
        s = r['Oferta seleccionada'] == 'Seleccionada'
        o.add((r['FechaPublicacion'][:10], r['CodigoExterno'], r['Nombre'][:140], r['NombreOrganismo'], r['RegionUnidad'], r['Estado'], r['FechaCierre'][:10], r['FechaAdjudicacion'][:10], r['Codigoitem'], r['Nombre producto genrico'], r['Descripcion linea Adquisicion'][:160], r['Cantidad'], r['NombreProveedor'].replace('NA', '') if r['NombreProveedor'] == 'NA' else r['NombreProveedor'], (r['Nombre de la Oferta'] or '')[:100], r['MontoUnitarioOferta'], r['Moneda de la Oferta'], r['CantidadAdjudicada'], r['MontoLineaAdjudica'], '1' if s else '0'))
    return guarda('licitaciones/' + m, o, 50)
# ---- qué falta bajar
def semestres(desde):
    def lista(i):
        with abrir('https://drive.google.com/embeddedfolderview?id=%s#list' % i) as r: t = r.read().decode('utf-8', 'replace')
        return [tuple(map(html.unescape, x)) for x in re.findall(r'id="entry-([\w-]+)".*?flip-entry-title">(.*?)<.*?flip-entry-last-modified"><div>(.*?)<', t, re.S)]
    o = []
    for i, n, _ in lista(CARPETA):
        a = re.search(r'20\d\d', n)
        if a and int(a[0]) >= desde:
            for j, k, f in lista(i):
                s = '1' if re.search('primer', k, re.I) else '2' if re.search('segundo', k, re.I) else ''
                if s and k.lower().endswith('.xlsx'): o.append(('%s-%s' % (a[0], s), j, f))
    return o
def meses(n):
    h = datetime.date.today(); o = []
    for k in range(n): y, m = divmod(h.year * 12 + h.month - 1 - k, 12); o.append(('%d-%02d' % (y, m + 1), '%d-%d' % (y, m + 1), k))
    return o
def main(desde=None, n=24, solo=None, log=print):
    os.makedirs(D, exist_ok=True); e = json.load(open(EST, encoding='utf-8')) if os.path.exists(EST) else {}; F = e.setdefault('firmas', {}); err = []; cam = []; hoy = datetime.date.today(); T = []
    desde = desde or hoy.year
    for k, f in HOJAS.items(): T.append((k, CEN + urllib.parse.quote(f), {'compras': compras, 'contratos': contratos}[k], None))
    try:
        for s, i, f in semestres(desde): T.append(('entregas/' + s, 'https://drive.usercontent.google.com/download?id=%s&export=download&confirm=t' % i, lambda p, s=s: entregas(p, s), i + '|' + f))
    except OSError as x: err.append('Entregas de Cenabast: %s' % x)
    for m, u, k in meses(n):  # las adjudicaciones llegan meses después de publicar la licitación
        T.append(('licitaciones/' + m, CHC + 'lic-da/%s.zip' % u, lambda p, m=m: licitaciones(p, m), None if k < 8 else 'fijo'))
        T.append(('ordenes/' + m, CHC + 'oc-da/%s.zip' % u, lambda p, m=m: ordenes(p, m), None if k < 2 else 'fijo'))
    for k, u, f, s in T:
        if solo and not k.startswith(solo): continue  # solo: texto o tupla
        t0 = time.time()
        try:
            s = s or firma(u)
            if F.get(k) == s or s == 'fijo' and k in F: continue
            with tempfile.TemporaryDirectory() as t:
                p = os.path.join(t, 'a' + ('.xlsb' if '.xlsb' in u else '.zip' if u.endswith('.zip') else '.xlsx')); bajar(u, p); t1 = time.time(); c = f(p)
            F[k] = s; cam.append(k); log(k, c, 'filas; bajar %d s, leer %d s' % (t1 - t0, time.time() - t1), flush=True)
        except Exception as x:
            if getattr(x, 'code', 0) == 404 and k[-7:] == hoy.isoformat()[:7]: continue  # el mes en curso puede no estar todavía
            err.append('%s: %s' % (k, x)); log('ERROR', err[-1], flush=True)
        e.update(revision=datetime.datetime.now().isoformat(timespec='minutes'), errores=err)
        if not solo: _g(e)
    if solo: # corridas en paralelo: cada una suma solo lo suyo
        a = json.load(open(EST, encoding='utf-8')) if os.path.exists(EST) else {'firmas': {}}; a['firmas'].update({k: F[k] for k in cam}); a['revision'] = e.get('revision', ''); a['errores'] = err; _g(a)
    if not (solo or err): e['chilecompra'] = hoy.isoformat(); _g(e)
    return cam, err
def _g(e):
    with open(EST + '.tmp', 'w', encoding='utf-8') as f: json.dump(e, f, ensure_ascii=False, indent=1)
    os.replace(EST + '.tmp', EST)
if __name__ == '__main__':
    A = sys.argv; r = main(int(A[1]) if len(A) > 1 else None, int(A[2]) if len(A) > 2 else 24, A[3] if len(A) > 3 else None); print('nuevo', len(r[0]), 'errores', r[1]); sys.exit(bool(r[1]))
