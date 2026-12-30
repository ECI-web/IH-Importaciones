"""Busca meses nuevos o corregidos en Aduanas y recalcula. Uso: python3 motor/actualizar.py [RUTA_IH]
Solo reemplaza la base si la nueva pasa los controles; si algo falla, la anterior queda intacta."""
import datetime, json, os, shutil, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aduanas, construir, sync_ih
R = construir.R; D = construir.config.DATOS; EST = os.path.join(D, 'estado.json')
def leer(p, x):
    try: return json.load(open(p, encoding='utf-8'))
    except FileNotFoundError: return x
def guardar(e):
    with open(EST + '.tmp', 'w', encoding='utf-8') as f: json.dump(e, f, ensure_ascii=False, indent=1)
    os.replace(EST + '.tmp', EST)
def actualizar(ih=None, hoy=None, pub=None, log=print):
    hoy = hoy or datetime.date.today(); e = leer(EST, {'meses': {}}); cambios = []; errores = []
    os.makedirs(os.path.join(D, 'meses'), exist_ok=True)
    pub = pub or aduanas.publicados
    for m, x in sorted(pub([hoy.year - 1, hoy.year]).items()):
        dst = os.path.join(D, 'meses', m + '.tsv'); firma = x['id'] + '|' + x['mod']
        if os.path.exists(dst) and e['meses'].get(m) in (firma, None):
            e['meses'][m] = firma; continue
        try:
            with tempfile.TemporaryDirectory() as t:
                a = os.path.join(t, 'mes' + os.path.splitext(x['url'])[1]); log('descargando', m); aduanas.descargar(x['url'], a); log(m, aduanas.extraer(a, dst))
            e['meses'][m] = firma; cambios.append(m)
        except Exception as ex: errores.append('%s: %s' % (m, ex)); log('ERROR', errores[-1])
    if ih:
        antes = leer(os.path.join(D, 'ih_catalogo.json'), {}).get('generado')
        # si IH no está disponible, Aduanas se actualiza igual y los registros ISP quedan como estaban
        try:
            if sync_ih.main(ih, D) != antes: cambios.append('IH')
        except sync_ih.SinIH as ex: errores.append('Registros ISP: %s' % ex); log('AVISO', errores[-1])
    base = os.path.join(D, 'base.json'); viejo = leer(base, None)
    if viejo and not cambios and leer(os.path.join(D, 'ih_catalogo.json'), {}).get('generado', viejo.get('ih')) != viejo.get('ih'): cambios.append('IH')  # quedó sin recalcular la vez anterior
    if cambios or not viejo:
        if viejo: shutil.copy(base, base + '.anterior')
        n = construir.construir(D, verbose=False)
        if viejo and (len(n['meses']) < len(viejo['meses']) or n['calidad']['cif'] < viejo['calidad']['cif'] * .9):
            shutil.copy(base + '.anterior', base); errores.append('control: la base nueva perdía datos; se conservó la anterior')
    publicas(D, cambios, errores, hoy, log)
    e.update(ultima_revision=datetime.datetime.now().isoformat(timespec='minutes'), cambios=cambios, errores=errores); guardar(e); log('cambios', cambios, 'errores', errores)
    return e
def publicas(D, cambios, errores, hoy, log):
    """Compras públicas: Cenabast en cada corrida; Mercado Público (archivos grandes) una vez por semana. Si algo falla, queda lo anterior."""
    try: import python_calamine  # noqa: F401  lee las planillas de Cenabast
    except ImportError: log('AVISO', 'compras públicas: falta instalar python-calamine; se conservan las anteriores'); return
    import publicas as P, publicas_fuentes as F
    try:
        ult = leer(F.EST, {}).get('chilecompra', ''); toca = ult < (hoy - datetime.timedelta(days=6)).isoformat()
        cam, err = F.main(solo=None if toca else ('compras', 'contratos', 'entregas'), log=log); errores += err
        if cam or cambios or not os.path.exists(os.path.join(D, 'publicas', 'web', 'general.json')): P.armar(D, log=log)
        if cam: cambios.append('compras públicas')
    except Exception as x: errores.append('Compras públicas: %s' % x); log('ERROR', errores[-1])
if __name__ == '__main__': sys.exit(bool(actualizar(sys.argv[1] if len(sys.argv) > 1 else construir.config.IH_RUTA or construir.config.IH_URL)['errores']))
