"""Cruza las compras públicas (datos/publicas/) con los principios activos y empresas de la plataforma y arma los archivos que lee la página:
datos/publicas/web/general.json, destinos.json, p/<principio>.json y d/<grupo>.json. Solo biblioteca estándar.
Uso: python3 motor/publicas.py"""
import collections, datetime, glob, json, os, re, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import publicas_fuentes as F, union
from texto import limpia
from vincular import Catalogo
W = os.path.join(F.D, 'web'); GR = 64
FARM = 'Farmacias Pr'
# el nombre del destino indica qué es; es una clasificación de la plataforma, no de Cenabast
ABR = [(re.compile(a), z) for a, z in [(r'\bAMOXIC\w*', 'AMOXICILINA'), (r'\bCLAVULAN\w*', 'CLAVULANICO'), (r'\bTENOF\b', 'TENOFOVIR'), (r'\bEMTRI\w*', 'EMTRICITABINA'), (r'\bEFAV\b', 'EFAVIRENZ'), (r'\bRILPIVI\b', 'RILPIVIRINA'), (r'\bVILANT\b', 'VILANTEROL'), (r'\bBIMATOPR\b', 'BIMATOPROST'), (r'\bLATANOP\b', 'LATANOPROST'), (r'\bBRINZOLAM\b|\bBRINZOL\b', 'BRINZOLAMIDA'), (r'\bTIMOL\b', 'TIMOLOL'), (r'\bFLUTICAS?\b', 'FLUTICASONA'), (r'\bSALMET\b', 'SALMETEROL'), (r'\bPEG-FILG', 'PEGFILG'), (r'PERSEA GRATI.*', 'PIASCLEDINE'), (r'^(SUMINISTRO|FARMACOS|SERVICIO)\b.*', ''), (r'\bVAC\b\.?', 'VACUNA'), (r'\b(ANTI ?)?INFLUEN\w*', 'INFLUENZA'), (r'\bPNEUMOCOC\w*', 'NEUMOCOCO'), (r'\bPAPIL\b', 'PAPILOMA'), (r'\bINSUL\b', 'INSULINA'), (r'\bGLARG\b', 'GLARGINA'), (r'\bANTIRRAB\w*', 'RABICA'), (r'\bMENINGOC\w*', 'MENINGOCOCO')]]
FIJOS = [(re.compile(r'AGALSIDASA BETA|FABRAZYME'), 'Agalsidasa beta'), (re.compile(r'^ENEMA\b'), 'Sin reconocer')]  # nombres que el cruce general confunde
TIPOS = ['Hospital', 'Atención primaria', 'Municipal', 'Clínica o centro privado', 'Fuerzas Armadas y policías', 'Farmacia o droguería', 'Otro']
def tipo(n, farm):
    if farm: return 5
    n = limpia(n)
    if re.search(r'\bNAVAL|MILITAR|\bFACH\b|FUERZA AEREA|CARABINEROS|DIPRECA|ARMADA|EJERCITO|COSALE|GENDARM', n): return 4
    if re.search(r'\bHOSP|^H\.? |\bH\.?PU\b|\bINSTITUTO|\bINST NAC|\bCRS\b|\bCDT\b|COMPLEJO ASIST', n) and not re.search(r'CLINICA (?!HOSP)', n): return 0
    if re.search(r'CESFAM|CONSULTORIO|\bCONS\b|BOTIQUIN|POSTA|CECOSF|\bCES\b|\bSAPU\b|\bSAR\b|\bAPS\b|CENTRO DE SALUD|COSAM|ATENCION PRIMARIA', n): return 1
    if re.search(r'CLINICA|REDSALUD|INTEGRAMEDICA|UC CHRISTUS|\bUC\b|DAVILA|INDISA|BUPA|DIAL|NEPHRO|MUTUAL|ACHS|FRESENIUS|VACUNATORIO|CENTRO MEDICO|\bSPA\b|\bLTDA\b|\bS\.?A\b', n): return 3
    if re.search(r'MUNICIP|\bDSM\b|\bDEPTO|\bDPTO|DIRECCION DE SALUD|CORP(ORACION)?\b|POPULAR|COMUNAL|COMUNITARIA|CIUDADANA|VECIN|DISAM|\bDAS\b', n): return 2
    if re.search(r'^(FARMACIA|FCIA|DROGUERIA) ', n) and not re.search(r'\bSS\b|S\.S\.|HOSP|\bH\b', n): return 5
    if re.search(r'SERVICIO DE SALUD|SEREMI|\bSS\b|S\.S\.|DROGUERIA|BODEGA', n): return 0 if 'HOSP' in n else 6
    return 6
def escribe(p, d):
    p = os.path.join(W, p); os.makedirs(os.path.dirname(p), exist_ok=True); b = json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode()
    if os.path.exists(p) and open(p, 'rb').read() == b: return len(b)
    with open(p + '.tmp', 'wb') as f: f.write(b)
    os.replace(p + '.tmp', p); return len(b)
def grupo(i): return int(re.sub(r'\D', '', i) or 0) % GR
def arch(s): return s if len(s) <= 90 else s[:80] + '-%08x' % zlib.crc32(s.encode())  # hay combinaciones de 25 componentes
def n(x):
    try: x = float(x)
    except ValueError: return 0
    return int(x) if x == int(x) else round(x, 2)
def plano(m): return [y for k in sorted(m) for y in (k, n(m[k]))]
def limpio(e): return re.sub(r'\b(CHILE|DE|LABORATORIOS?|LAB|LTDA|LIMITADA|S\.?P\.?A|S\.?A|S A|SOCIEDAD|COMERCIAL|FARMACEUTICA|FARMACEUTICOS?|PRODUCTOS|AGENCIA EN|EMPRESA|DROGUERIA)\b|[^A-Z0-9]', '', limpia(re.sub(r'\(.*?\)', '', e)))
def armar(datos=F.config.DATOS, log=print):
    with open(os.path.join(datos, 'base.json'), encoding='utf-8') as f: b = json.load(f)
    with open(os.path.join(datos, 'ih_catalogo.json'), encoding='utf-8') as f: cat = json.load(f)
    C = Catalogo(cat); cat = C.c; nP = [p[0] for p in b['principios']]; sP = union.ids(nP); iP = {}; [iP.setdefault(x, i) for i, x in enumerate(nP)]
    nE = [e[0] for e in b['empresas']]; sE = union.ids(nE); iE = {}; [iE.setdefault(x, i) for i, x in enumerate(nE)]; memo = {}
    def pa(*L):
        if L not in memo:
            r = -1
            for x in L:
                if not x: continue
                x = limpia(x)
                fijo = next((y for rx, y in FIJOS if rx.search(x)), None)
                if fijo is not None: r = iP.get(fijo, -1); break
                for rx, y in ABR: x = rx.sub(y, x)
                k = C.item(x, '')[0]; nom = cat['principios'][k] if k is not None else C.ultimo_extra[0] if C.ultimo_extra else None; r = iP.get(nom, -1)
                if r >= 0: break
            memo[L] = r
        return memo[L]
    # proveedor de Cenabast o ChileCompra -> empresa de la plataforma, solo si el nombre coincide
    por = {}; pal = collections.defaultdict(set)
    for i, e in enumerate(nE):
        k = limpio(e)
        if len(k) >= 3: por.setdefault(k, i)
        for w in limpia(e).split():
            if len(w) >= 5: pal[w].add(i)
    GEN = set('CHILE PHARMA LABORATORIO LABORATORIOS FARMACEUTICA FARMACEUTICO FARMACEUTICOS PRODUCTOS COMERCIAL IMPORTADORA HEALTHCARE MEDICAL DISTRIBUIDORA SOCIEDAD LIMITADA HEALTH INTERNATIONAL SERVICIOS NATURAL SALUD INVERSIONES GLOBAL AMERICA'.split())
    ap = [(re.compile(a), next((i for i, e in enumerate(nE) if re.search(z, limpia(e))), None)) for a, z in [('MERCK SHARP|\\bMSD\\b', 'MERCK SHARP'), ('ABBOTT|RECALCINE|\\bLAFI\\b', 'ABBOTT'), ('ANDROMACO|SILESIA', 'ANDROMACO'), ('JOHNSON|JANSSEN', '^JOHNSON.* DE CHILE'), ('^LABORATORIO CHILE', '^LABORATORIO CHILE'), ('^FAES', '^FAES FARMA'), ('SINOVAC', 'SINOVAC')]]
    def emp(x):
        k = ('e', x)
        if k not in memo:
            t = limpia(x); r = next((i for rx, i in ap if rx.search(t)), None)
            if r is None: r = por.get(limpio(x))
            if r is None:
                v = {i for w in t.split() if len(w) >= 5 and w not in GEN and len(pal.get(w, ())) == 1 for i in pal[w]}
                r = next(iter(v)) if len(v) == 1 else None
            memo[k] = r
        return memo[k]
    M = {}; prov = {}; dest = {}
    for y in range(2022, datetime.date.today().year + 1):
        for m in range(1, 13): M['%d-%02d' % (y, m)] = len(M)
    def pv(x): return prov.setdefault(x, len(prov))
    T = collections.defaultdict(lambda: [0, 0]); V = collections.defaultdict(lambda: [0, 0]); DP = collections.defaultdict(lambda: collections.defaultdict(float)); DM = collections.defaultdict(lambda: collections.defaultdict(float)); DA = collections.defaultdict(lambda: [0, 0]); ult = ''; sin = collections.Counter(); tot = 0
    for p in sorted(glob.glob(os.path.join(F.D, 'entregas', '*-detalle.tsv.gz'))):
        s = 'entregas/' + os.path.basename(p)[:6]; gen = dict(F.leer(s + '-genericos')); com = collections.defaultdict(collections.Counter)
        for m, z, l, pr, pc, c, v in F.leer(s + '-productos'): com[z][pc] += float(v)
        gen = {z: (x, *[y for y, _ in com[z].most_common(6)]) for z, x in gen.items()}  # si el genérico viene abreviado, decide el nombre comercial
        for i, nom, reg, cna, ss in F.leer(s + '-destinos'): dest[i] = [nom, reg, cna, None]
        for m, z, l, i, c, v in F.leer(s + '-detalle'):
            if m not in M: continue
            q = pa(*gen.get(z, ('',))); c, v = float(c), float(v); mi = M[m]; fa = l == FARM; d = dest[i]; ult = max(ult, m); tot += v
            if d[3] is None: d[3] = tipo(d[0], fa)
            if q < 0: sin[gen.get(z, (z,))[0]] += v
            k = 2 if fa else 1 if d[3] == 3 else 0; x = T[mi, q, k]; x[0] += c; x[1] += v
            DM[i][mi] += v; x = DA[i, q, m[:4]]; x[0] += c; x[1] += v
            if q >= 0: DP[q, i][mi] += c
        for m, z, l, pr, pc, c, v in F.leer(s + '-productos'):
            if m in M: x = V[M[m], pa(*gen.get(z, ('',))), pv(pr), int(l == FARM)]; x[0] += float(c); x[1] += float(v)
    P = collections.defaultdict(lambda: {'d': [], 'c': [], 'k': [], 'l': [], 'ob': [], 'ov': [], 'ol': [], 'r': []})
    for (q, i), m in DP.items(): P[q]['d'].append([i, *dest[i], plano(m)])
    comp = [] # compras recientes para la vista general y las alertas
    for f, mec, prop, marca, reg, gn, gp, tit, pr, rg, lin, cp, ce, v, doc in F.leer('compras'):
        q = pa(gn, gp, marca); x = [f, mec, prop, marca, reg, pr, rg, lin, n(cp), n(ce), n(v)]
        if q >= 0: P[q]['c'].append(x)
        comp.append([f, q, mec, prop, marca, reg, pv(pr), n(cp), n(v)])
    for t, gp, reg, pr, pre, env, neto, a, z, prop in F.leer('contratos'):
        q = pa(gp, t)
        if q >= 0: P[q]['k'].append([t, reg, pr, n(pre), n(env), a, z, prop])
    O = collections.defaultdict(lambda: collections.defaultdict(float)); OV = collections.defaultdict(lambda: collections.defaultdict(float)); OL = collections.defaultdict(list); GO = collections.defaultdict(lambda: collections.defaultdict(float)); GV = collections.defaultdict(lambda: collections.defaultdict(float)); ord_ = {'t': 0, 'r': 0}; uo = ''
    for p in sorted(glob.glob(os.path.join(F.D, 'ordenes', '*.tsv.gz'))):
        for f, co, li, org, uni, reg, pr, gen, e1, e2, ca, um, pre, v in F.leer('ordenes/' + os.path.basename(p)[:7]):
            q = pa(e1 + ' ' + e2, gen); v = float(v); m = M.get(f[:7]); ord_['t'] += v; uo = max(uo, f)
            if m is None: continue
            x = T[m, q, 3]; x[1] += v; GO[org, reg][m] += v; GV[pr][m] += v
            if q < 0: continue
            ord_['r'] += v; O[q, org, reg][m] += v; OV[q, pr][m] += v; OL[q].append([f, co, li, org, pr, (e2 or e1)[:110], n(ca), um, n(pre), n(v)])
    for (q, o, r), m in O.items(): P[q]['ob'].append([o, r, plano(m)])
    for (q, o), m in OV.items(): P[q]['ov'].append([o, plano(m)])
    for q, L in OL.items(): P[q]['ol'] = sorted(L, reverse=True)[:150]
    lic = {}; reciente = []
    for p in sorted(glob.glob(os.path.join(F.D, 'licitaciones', '*.tsv.gz'))):
        for fp, co, nom, org, reg, est, fc, fa, it, gen, des, ca, pr, of, pu, mo, cad, mad, se in F.leer('licitaciones/' + os.path.basename(p)[:7]):
            q = pa(des, nom, gen)
            if q < 0: continue
            x = lic.setdefault((q, co, it), [co, nom, org, est, fp, fc, fa, des, n(ca), [], F.es_cen(org) and 1 or 0])
            if pr: x[9].append([pr, of, n(pu.replace(',', '.')), n(cad.replace(',', '.')), n(mad.replace(',', '.')), int(se), '' if 'Chileno' in mo else mo])
    for (q, co, it), x in lic.items():
        x[9].sort(key=lambda o: (-o[5], o[2])); P[q]['l'].append(x)
        reciente.append([q, co, x[1], x[2], x[3], x[4], x[5], x[6], x[8], len(x[9]), [[pv(o[0]), o[2], o[3], o[4]] for o in x[9] if o[5]], x[10]])
    for r in cat['rows']:
        q = iP.get(cat['principios'][r[4]], -1)
        if q >= 0: e = iE.get(cat['empresas'][r[3]]); P[q]['r'].append([r[0], r[1], r[2], cat['empresas'][r[3]], sE[e] if e is not None else ''])
    log('escribiendo', flush=True); tam = [0, 0]; vivos = set()
    for q, x in P.items():
        for k, r in (('d', None), ('c', 0), ('l', 4), ('r', 2)): x[k].sort(key=(lambda y: -sum(y[5][1::2])) if k == 'd' else lambda y, r=r: y[r], reverse=k != 'd')
        d = x.pop('d'); a = 'e/%s.json' % arch(sP[q])
        if d: vivos.add(a); tam[0] += escribe(a, d)
        a = 'p/%s.json' % arch(sP[q]); vivos.add(a); t = escribe(a, x); tam[0] += t; tam[1] = max(tam[1], t)
    usados = {k[1] for k in T} | {x[1] for x in comp} | {x[0] for x in reciente}; pos = {-1: -1}; LP = []
    for q in sorted(usados - {-1}): pos[q] = len(LP); LP.append([sP[q], nP[q]])
    B = collections.defaultdict(lambda: collections.defaultdict(list))
    for (i, q, a), (c, v) in DA.items(): B[grupo(i)][i].append([pos[q], a, n(c), round(v)])
    for g, x in B.items(): a = 'd/%d.json' % g; vivos.add(a); tam[0] += escribe(a, {i: sorted(L) for i, L in x.items()})
    escribe('destinos.json', {'d': [[i, *dest[i], plano({k: round(v / 1000) for k, v in m.items()})] for i, m in sorted(DM.items())]})
    e = json.load(open(F.EST, encoding='utf-8')) if os.path.exists(F.EST) else {}
    # "hasta" es el último mes con entregas de la red pública en volumen normal: el mes en curso llega incompleto
    red = collections.Counter()
    for (m, q, k), x in T.items():
        if k < 2: red[m] += x[1]
    fin = max(M[ult] - 12, 0); med = sorted(red[m] for m in range(fin, M[ult] + 1))[6]; ulm = max(m for m in red if red[m] >= med * .5); LM = list(M)
    g = {'v': 1, 'generado': datetime.datetime.now().isoformat(timespec='minutes'), 'revision': e.get('revision', ''), 'hasta': LM[ulm], 'compras': max((x[0] for x in comp), default=''), 'ordenes': uo, 'ordDesde': min((os.path.basename(p)[:7] for p in glob.glob(os.path.join(F.D, 'ordenes', '*.gz'))), default=''), 'meses': LM, 'tipos': TIPOS, 'grupos': GR, 'largos': {sP[q]: arch(sP[q]) for q in P if len(sP[q]) > 90},
         'P': LP, 'prov': [[x, sE[emp(x)] if emp(x) is not None else ''] for x in prov], 'T': [[m, pos[q], k, n(x[0]), round(x[1])] for (m, q, k), x in sorted(T.items())], 'V': [[m, pos[q], p, k, n(x[0]), round(x[1])] for (m, q, p, k), x in sorted(V.items())],
         'licAnios': sorted({x[5][:4] for x in reciente}, reverse=True)}
    t = escribe('general.json', g)
    t2 = escribe('compras.json', [[x[0], pos[x[1]], *x[2:]] for x in sorted(comp, reverse=True)]); t3 = 0
    for a in g['licAnios']: t3 = max(t3, escribe('licitaciones-%s.json' % a, [[pos[x[0]], *x[1:]] for x in sorted(reciente, key=lambda x: (x[5], x[1]), reverse=True) if x[5][:4] == a and x[11]]))
    K = lambda m: plano({k: round(v / 1000) for k, v in m.items() if v >= 500})
    t4 = escribe('directas.json', {'o': [[*o, K(m)] for o, m in sorted(GO.items())], 'v': [[o, K(m)] for o, m in sorted(GV.items(), key=lambda x: -sum(x[1].values()))[:800]]})
    for p in glob.glob(os.path.join(W, '[pde]', '*.json')):
        if os.path.relpath(p, W).replace(os.sep, '/') not in vivos: os.remove(p)
    log('hasta', g['hasta'], 'compras', g['compras'], 'órdenes', uo, '| reconocido entregas %.1f%% órdenes %.1f%%' % (100 - 100 * sum(sin.values()) / tot, 100 * ord_['r'] / (ord_['t'] or 1)), '| general %d, compras %d, licitaciones %d, directas %d KB, principios %d (total %d MB, mayor %d KB), destinos %d' % (t >> 10, t2 >> 10, t3 >> 10, t4 >> 10, len(P), tam[0] >> 20, tam[1] >> 10, len(dest)))
    g['_pa'] = memo, nP; g['_sin'] = sin.most_common(12); g['_tipo'] = collections.Counter(TIPOS[d[3]] for d in dest.values()); g['_dest'] = dest; return g
if __name__ == '__main__': armar()
