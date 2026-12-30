"""Arma datos/base.json desde datos/meses/*.tsv + datos/ih_catalogo.json."""
import collections, glob, json, os, random, re, sys, datetime
from texto import limpia
from lanzamiento import calibra
from vincular import Catalogo, lee, num, clasifica, fabricante, glosa, unidades
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, R)
import config, union
PESO = re.compile(r'^(KN|KGS?|KILOS?|KILOGRAMOS?|GRS?|GRAMOS?|LTS?|LITROS?|TON|MTS?|K\.?N\.?)\b')
GRANEL = 0.05  # US$ CIF por unidad: bajo esto la declaración cuenta comprimidos, no cajas
def top(v):
    if not v: return None, 0, 0
    (e, w), = v.most_common(1); return e, w, w / sum(v.values())
def decide(v, pr=None):
    e, w, q = top(v)
    if e is None or w < 3 or q < .5: return None, 0
    return e, 2 if w >= 10 and q >= .6 and (pr is None or len(pr.get(e, ())) >= 2) else 1  # alta: 2 marcas o registros distintos
def construir(datos=config.DATOS, verbose=True):
    with open(os.path.join(datos, 'ih_catalogo.json'), encoding='utf-8') as f: cat = json.load(f)
    orig = list(cat['empresas']), list(cat['principios']), [(r[3], r[4]) for r in cat['rows']]  # nombres del ISP, antes de agrupar
    C = Catalogo(cat); cat = C.c
    pais = json.load(open(os.path.join(datos, 'paises.json'), encoding='utf-8')) if os.path.exists(os.path.join(datos, 'paises.json')) else {}
    filas = []; cl = collections.defaultdict(collections.Counter); prb = collections.defaultdict(dict); fuera = collections.Counter(); cods = collections.defaultdict(set)
    meses = [os.path.basename(f)[:7] for f in sorted(glob.glob(os.path.join(datos, 'meses', '*.tsv')))]
    # una "marca" usada por 4 o más importadores distintos en un mismo mes es palabra genérica, no evidencia
    crudo = []; uso = collections.defaultdict(set)
    for mi, m in enumerate(meses):
        for r in lee(os.path.join(datos, 'meses', m + '.tsv')):
            txt = glosa(r)
            k = clasifica(r, txt)
            if k == 'humano':
                crudo.append((mi, r, txt))
                for w in set(re.findall(r'[A-Z0-9]+', txt)):
                    if w in C.marca or w in C.emp or w in C.partes: uso[(mi, w)].add(r['NUM_UNICO_IMPORTADOR'])
            elif k: fuera[k] += 1
    C.genericas = {w for (_, w), x in uso.items() if len(x) >= 4}
    for mi, r, txt in crudo:
        pa, prod, v, rg = C.item(txt, limpia(r['DMARCA'] + ' ' + r['DVARIEDAD'])); ex = C.ultimo_extra
        n, u = unidades(r)
        if u and PESO.match(u): n = None
        if n and num(r['CIF_ITEM']) / n < GRANEL: n = None; fuera['granel'] += 1  # comprimidos sueltos, no envases
        ck = (mi, r['NUM_UNICO_IMPORTADOR']); cl[ck].update(v)
        for e, x in C.pruebas.items(): prb[ck].setdefault(e, set()).update(x)
        cod = r['DNOMBRE'].split('~')[0].strip().upper()
        if len(cod) >= 5 and re.search(r'\d{3}', cod) and cod != 'SIN-CODIGO': cods[ck].add(cod)
        filas.append((mi, ck, pa, ex, prod, v, rg, r['PA_ORIG'], n, num(r['CANT_MERC']), num(r['CIF_ITEM']), txt, num(r['PRE_UNIT']) * num(r['CANT_MERC']), fabricante(r)))
    # 1ª pasada: evidencia propia. 2ª: códigos internos de producto compartidos con meses ya identificados.
    nf = collections.Counter(f[1] for f in filas)
    lab = {k: decide(cl[k], prb[k]) for k in nf}
    # poca evidencia para muchas filas no alcanza: mejor "sin identificar" que un nombre equivocado
    lab = {k: (None, 0) if q == 1 and cl[k][e] < .4 * nf[k] else (e, q) for k, (e, q) in lab.items()}
    due = collections.defaultdict(collections.Counter)
    for k, (e, q) in lab.items():
        if q == 2:
            for c in cods[k]: due[c][e] += 1
    for k, (e, q) in list(lab.items()):
        if q == 0:
            v = collections.Counter(next(iter(due[c])) for c in cods[k] if len(due.get(c, ())) == 1)
            x, w, s = top(v)
            if w >= 2 and s >= .7: lab[k] = (x, 1)
    # validación: (a) registro ISP oculto, (b) mitades independientes de la evidencia
    rnd = random.Random(7); sr = collections.defaultdict(collections.Counter); ver = collections.defaultdict(collections.Counter); h = [collections.defaultdict(collections.Counter) for _ in 'ab']
    for f in filas:
        if f[6] and f[5]: ver[f[1]][top(f[5])[0]] += 1
        else: sr[f[1]].update(f[5])
        h[rnd.random() < .5][f[1]].update(f[5])
    a = [(decide(sr[k])[0], top(t)[0]) for k, t in ver.items()]; a = [x for x in a if x[0] is not None]
    b = [(decide(h[0][k])[0], decide(h[1][k])[0]) for k in lab]; b = [x for x in b if None not in x]
    # salida
    E, P, Q, N, B = {}, {}, {'': 0}, {}, {'': 0}
    def ix(d, k): return d.setdefault(k, len(d))
    ag = collections.defaultdict(lambda: [0, 0.0, 0.0, 0, 0.0, 0.0]); cob = collections.Counter(); sinpa = collections.Counter(); por_a = collections.defaultdict(lambda: [0.0] * 4)
    for mi, ck, pa, ex, prod, v, rg, po, n, kg, cif, txt, fob, fab in filas:
        e, q = lab[ck]; cob['cif'] += cif; cob['n'] += 1
        cob['cif_emp%d' % q] += cif; cob['cif_pa'] += cif * (pa is not None); cob['cif_ext'] += cif * (pa is None and ex is not None); cob['con_u'] += n is not None
        w = por_a[meses[mi][:4]]; w[0] += cif; w[1] += cif * (q == 2); w[2] += cif * (q == 1); w[3] += cif * (pa is not None or ex is not None)
        if pa is None and ex is None: sinpa[txt[:110]] += cif
        key = (mi, -1 if e is None else ix(E, e), -1 if pa is None and not ex else ix(P, pa if pa is not None else ex), ix(Q, prod or ''), ix(N, po), q, ix(B, fab))
        g = ag[key]; g[0] += n or 0; g[1] += kg; g[2] += cif; g[3] += 1; g[4] += cif if n else 0; g[5] += fob; cob['con_fab'] += bool(fab)
    # titulares por principio: [registros, primera fecha, última fecha]; incluye principios registrados que nadie importa
    tit = collections.defaultdict(dict)
    for r in cat['rows']:
        t = tit[r[4]].setdefault(r[3], [0, r[2], r[2]]); t[0] += 1; t[1] = min(t[1] or r[2], r[2] or t[1]);  # hay registros sin fecha
        t[2] = max(t[2], r[2])
    for p in tit:
        if cat['principios'][p]: ix(P, p)
    for e in {x for p in P if not isinstance(p, tuple) for x in tit[p]}: ix(E, e)
    emp = [None] * len(E); nreg = collections.Counter(r[3] for r in cat['rows'])
    for e, i in E.items(): emp[i] = [cat['empresas'][e], nreg[e]]
    pas = [None] * len(P)
    for p, i in P.items():
        if isinstance(p, tuple): pas[i] = [p[0], p[1], 0, {}]
        else: pas[i] = [cat['principios'][p], C.atc[p].most_common(1)[0][0], 1, {str(E[e]): n for e, n in tit[p].items()}]
    r2 = lambda x: round(x, 1)
    c = cob['cif']; out = {
        'generado': datetime.datetime.now().isoformat(timespec='minutes'), 'ih': cat['generado'], 'meses': meses, 'empresas': emp, 'principios': pas,
        'productos': list(Q), 'paises': [pais.get(k, 'Código ' + k) for k in N], 'fabricantes': list(B), 'L1': cat['L1'], 'L2': cat['L2'],
        'filas': [list(k[:6]) + [r2(g[0]), r2(g[1]), round(g[2]), g[3], round(g[4]), round(g[5]), k[6]] for k, g in sorted(ag.items())],
        'calidad': {'anios': [[a, round(w[0])] + [x / w[0] for x in w[1:]] for a, w in sorted(por_a.items(), reverse=True)], 'items': cob['n'], 'cif': round(c), 'empresa_alta': cob['cif_emp2'] / c, 'empresa_media': cob['cif_emp1'] / c, 'pa': cob['cif_pa'] / c, 'pa_sin_registro': cob['cif_ext'] / c,
                    'con_unidades': cob['con_u'] / cob['n'], 'con_fabricante': cob['con_fab'] / cob['n'], 'excluidos': dict(fuera), 'val_registro': [sum(x == y for x, y in a), len(a)], 'val_mitades': [sum(x == y for x, y in b), len(b)]}}
    out['lanz'] = calibra(out)
    p = os.path.join(datos, 'base.json'); json.dump(out, open(p + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); os.replace(p + '.tmp', p)
    me, mp = {}, {}  # nombre ISP -> posición en esta base (para la unión con Intelligence Health)
    for (e, q), r in zip(orig[2], cat['rows']): me[orig[0][e]] = E.get(r[3]); mp.setdefault(orig[1][q], P.get(r[4]))
    union.guardar(datos, union.resumen(out, me, mp, config.WEB, previo=union.leer(datos)))
    if verbose:
        print(json.dumps(out['calidad'], indent=1), len(out['filas']), 'filas', os.path.getsize(p) // 1024, 'KB')
        errs = collections.Counter((cat['empresas'][x], cat['empresas'][y]) for x, y in a if x != y); print('discrepancias registro:', errs.most_common(12))
        errs = collections.Counter(tuple(sorted((cat['empresas'][x], cat['empresas'][y]))) for x, y in b if x != y); print('discrepancias mitades:', errs.most_common(12))
        print('sin PA:'); [print('  ', round(v / 1e6, 2), t) for t, v in sinpa.most_common(25)]
    return out
if __name__ == '__main__': construir()
