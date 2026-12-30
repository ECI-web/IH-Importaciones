"""Resumen que comparte IH- Importaciones con Intelligence Health: mismos identificadores de empresa y principio activo.
El identificador es el nombre normalizado, igual al que usa la página (web/app.js) en sus enlaces."""
import collections, datetime, json, os, re, unicodedata
def slug(s): return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in unicodedata.normalize('NFD', s) if not 0x300 <= ord(c) <= 0x36f).lower().strip()).strip('-')
def ids(L):
    u = set(); o = []
    for x in L:
        k = z = slug(x); n = 2
        while z in u: z = '%s-%d' % (k, n); n += 1
        u.add(z); o.append(z)
    return o
MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
def mes(m): return '%s de %s' % (MES[int(m[5:]) - 1], m[:4])
def corto(n): return re.sub(r'\s+', ' ', re.sub(r'(?i),?\s*\b(S\.?\s?p\.?\s?A\.?|S\.A\.?|LTDA\.?|LIMITADA)(?=\s|$|\.)\.?', '', n)).strip(' .,')
def alertas(b, E):
    """Señales del último mes. Solo empresas con confianza alta y montos que no son muestras."""
    u = len(b['meses']) - 1; par = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0, 2])); vista = collections.defaultdict(set); P = [p[0] for p in b['principios']]
    for f in b['filas']:
        if f[1] < 0: continue
        vista[f[1]].add(f[0])
        if f[2] >= 0: x = par[f[1], f[2]][f[0]]; x[0] += f[8]; x[1] += f[6]; x[2] += f[10]; x[3] = min(x[3], f[5])
    o = []; iE, iP = ids(x[0] for x in b['empresas']), ids(P)
    for (e, p), M in par.items():
        t = f'{E[e]}: {P[p]}'; ult = max(M); w = (iE[e], iP[p]); antes = [m for m in M if m < u]
        if ult == u and not antes and M[u][0] >= 20000 and M[u][3] == 2 and sum(u - i in vista[e] for i in range(1, 7)) >= 3: o.append(('Entrada', 3, w, M[u][0], f'{t}. Primera importación que vemos, por US$ ' + f'{M[u][0]:,.0f}'.replace(',', '.')))
        a = [M[m] for m in M if u - 12 < m <= u - 6 and M[m][3] == 2]; z = [M[m] for m in M if m > u - 6 and M[m][3] == 2]; ua, uz = sum(x[1] for x in a), sum(x[1] for x in z)
        if ult == u and ua >= 1000 and uz >= 1000:
            d = (sum(x[2] for x in z) / uz) / (sum(x[2] for x in a) / ua) - 1 if sum(x[2] for x in a) else 0
            if -.6 <= d <= -.2 and sum(x[0] for x in z) >= 1e5: o.append(('Costo', 1, w, sum(x[0] for x in z), f'{t}. Su costo por envase bajó {-d:.0%} en 6 meses'))
        s = sorted(M); pausa = u - ult
        if pausa == 3 and len(s) >= 12 and pausa > max(y - x - 1 for x, y in zip(s, s[1:])) and sum(m in vista[e] for m in range(ult + 1, u + 1)) >= 2: o.append(('Pausa', 2, w, sum(x[0] for x in M.values()), f'{t}. Lleva 3 meses sin importar, su mayor pausa desde 2022'))
    o.sort(key=lambda x: (-x[1], -x[3])); o = sorted((x for t, m in (('Entrada', 15), ('Pausa', 15), ('Costo', 10)) for x in [y for y in o if y[0] == t][:m]), key=lambda x: (-x[1], -x[3]))
    return [{'t': t, 'txt': x, 'm': b['meses'][u], 'e': w[0], 'p': w[1], 'c': round(c)} for t, _, w, c, x in o]
def resumen(b, mapa_e, mapa_p, web='', hoy=None, previo=None):
    nE = [e[0] for e in b['empresas']]; nP = [p[0] for p in b['principios']]; iE, iP = ids(nE), ids(nP); cE = [corto(n) for n in nE]; u = len(b['meses']) - 1
    A = [[0, 0, set()] for _ in nE]; B = [[0, 0, collections.Counter()] for _ in nP]
    for f in b['filas']:
        k = 0 if f[0] > u - 12 else 1 if f[0] > u - 24 else None
        if k is None: continue
        if f[1] >= 0:
            A[f[1]][k] += f[8]
            if k == 0 and f[2] >= 0: A[f[1]][2].add(f[2])
        if f[2] >= 0:
            B[f[2]][k] += f[8]
            if k == 0 and f[1] >= 0: B[f[2]][2][f[1]] += f[8]
    m = mes(b['meses'][-1]); hoy = hoy or datetime.date.today().isoformat()
    return {'v': 1, 'generado': b['generado'], 'mes': m, 'novedad': previo['novedad'] if previo and previo.get('mes') == m else hoy, 'web': web,
            'empresas': {n: iE[i] for n, i in mapa_e.items() if i is not None}, 'principios': {n: iP[i] for n, i in mapa_p.items() if i is not None},
            'E': {iE[i]: {'n': cE[i], 'c': x[0], 'a': x[1], 'k': len(x[2])} for i, x in enumerate(A) if x[0]},
            'P': {iP[i]: {'n': nP[i], 'c': x[0], 'a': x[1], 'k': len(x[2]), 'l': cE[x[2].most_common(1)[0][0]] if x[2] else ''} for i, x in enumerate(B) if x[0]}, 'alertas': alertas(b, cE)}
def guardar(datos, d):
    p = os.path.join(datos, 'union.json')
    with open(p + '.tmp', 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p)
def leer(datos):
    try:
        with open(os.path.join(datos, 'union.json'), encoding='utf-8') as f: return json.load(f)
    except (OSError, ValueError): return None
