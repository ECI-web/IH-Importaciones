"""Descarga y extracción de los Registros de Importación (Aduanas, datos.gob.cl, licencia abierta)."""
import json, os, re, shutil, ssl, subprocess, threading, time, urllib.error, urllib.parse, urllib.request
CTX = ssl.create_default_context()
if not CTX.cert_store_stats()['x509_ca'] and os.path.exists('/etc/ssl/cert.pem'): CTX.load_verify_locations('/etc/ssl/cert.pem')  # Python de python.org en Mac
MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
API = 'https://datos.gob.cl/api/3/action/package_search?'
# posición de cada campo en las 178 columnas del diccionario oficial
COL = dict(NUMENCRIPTADO=0, TIPO_DOCTO=1, NUM_UNICO_IMPORTADOR=6, CODCOMUN=5, PA_ORIG=21, PA_ADQ=22, FECACEP=39, REG_IMP=54, NUMITEM=132, DNOMBRE=133, DMARCA=134, DVARIEDAD=135,
           DOTRO1=136, DOTRO2=137, ATR_5=138, ATR_6=139, CANT_MERC=142, MEDIDA=144, PRE_UNIT=145, ARANC_NAC=157, CIF_ITEM=158, DESOBS1=150, DESOBS2=152, DESOBS3=154, DESOBS4=156)
NCOL = 178
def abrir(url, t=60, desde=None):
    u = urllib.parse.urlparse(url)
    if u.scheme != 'https' or u.hostname != 'datos.gob.cl': raise ValueError('origen no permitido: ' + url)
    h = {'User-Agent': 'importaciones-actualizador/1.0'}
    if desde: h['Range'] = 'bytes=%d-' % desde
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=t, context=CTX)
def publicados(anios):
    """{ '2026-10': {url, id, mod} } de los meses publicados."""
    out = {}
    for a in anios:
        q = urllib.parse.urlencode({'q': 'title:"Registro de Importaciones %d"' % a, 'rows': 10})
        with abrir(API + q) as r: d = json.load(r)
        for p in d['result']['results']:
            if 'duanas' not in str((p.get('organization') or {}).get('title')) or str(a) not in p['title'] or 'mporta' not in p['title']: continue
            for x in p['resources']:
                m = re.search('(' + '|'.join(MES) + r')\D*' + str(a), x['name'].lower())
                if m and x['url'].lower().endswith(('.rar', '.zip')):
                    out['%d-%02d' % (a, MES.index(m[1]) + 1)] = {'url': x['url'], 'id': x['id'], 'mod': x.get('last_modified') or x.get('created') or ''}
    return out
def descargar(url, destino, intentos=8):
    """Reanuda donde se cortó; el servidor corta conexiones largas con frecuencia."""
    for i in range(intentos):
        ya = os.path.getsize(destino) if os.path.exists(destino) else 0
        try:
            with abrir(url, desde=ya) as r:
                if r.status == 206: total = int(r.headers['Content-Range'].split('/')[-1]); modo = 'ab'
                else: total = int(r.headers.get('Content-Length') or 0); modo = 'wb'
                with open(destino, modo) as f:
                    while b := r.read(1 << 20): f.write(b)
            if not total or os.path.getsize(destino) == total: return
        except urllib.error.HTTPError as e:
            if e.code == 416 and ya: return
            err = e
        except OSError as e: err = e
        else: err = 'incompleto'
        time.sleep(min(30, 2 * (i + 1)))
    raise RuntimeError('descarga fallida: %s' % err)
def bsdtar():
    """Mac trae bsdtar; Windows 10 y 11 traen el mismo programa como tar.exe."""
    w = os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), 'System32', 'tar.exe')
    return shutil.which('bsdtar') or (w if os.name == 'nt' and os.path.exists(w) else 'bsdtar')
def extraer(archivo, salida):
    """archivo: una ruta, o la lista ordenada de partes de un RAR dividido (se leen una tras otra)."""
    if isinstance(archivo, str): p = subprocess.Popen([bsdtar(), '-xOf', archivo], stdout=subprocess.PIPE, stdin=subprocess.DEVNULL)
    else:
        p = subprocess.Popen([bsdtar(), '-xOf', '-'], stdout=subprocess.PIPE, stdin=subprocess.PIPE)
        def alimenta():
            try:
                for a in archivo:
                    with open(a, 'rb') as f: shutil.copyfileobj(f, p.stdin, 1 << 20)
                p.stdin.close()
            except BrokenPipeError: pass
        threading.Thread(target=alimenta, daemon=True).start()
    n = k = malas = 0; ix = list(COL.values()); ia = COL['ARANC_NAC']
    with open(salida + '.tmp', 'w', encoding='utf-8') as o:
        o.write('\t'.join(COL) + '\n')
        for b in p.stdout:
            n += 1; f = b.rstrip(b'\r\n').split(b';')
            if len(f) != NCOL: malas += 1; continue
            if f[ia][:2] in (b'29', b'30'): k += 1; o.write('\t'.join(f[i].decode('latin-1').replace('\t', ' ').strip() for i in ix) + '\n')
    if p.wait() != 0 or n < 100000 or malas > n * .01 or k < 1000:
        os.remove(salida + '.tmp'); raise RuntimeError('extracción sospechosa: %d filas, %d malas, %d farma' % (n, malas, k))
    os.replace(salida + '.tmp', salida); return n, k
