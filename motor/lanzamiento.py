"""IH Launch Index: probabilidad de que un registro ISP nuevo, aún sin importar, se importe dentro de 12 meses.
Un modelo logístico ordena los casos en tres niveles; la probabilidad de cada nivel es la frecuencia observada en cortes
pasados que el modelo no vio (entrena solo con ventanas ya cerradas a esa fecha). Se recalcula con cada mes nuevo."""
import collections, math
HOR, EDAD, MINIMO, PASO = 12, 24, 1000, 6   # meses a futuro, antigüedad máxima, US$ CIF mínimos (menos = muestra), meses entre cortes
def nm(s): return int(s[:4]) * 12 + int(s[5:7])
class Historia:
    def __init__(s, D):
        s.u = len(D['meses']) - 1; m0 = nm(D['meses'][0]); par = collections.defaultdict(lambda: collections.defaultdict(float)); s.act = collections.defaultdict(set)
        for f in D['filas']:
            if f[1] >= 0: s.act[f[1]].add(f[0])
            if f[1] >= 0 and f[2] >= 0: par[f[1], f[2]][f[0]] += f[8]
        s.pri = {}
        for k, v in par.items():
            m = [i for i, c in v.items() if c >= MINIMO]
            if m: s.pri[k] = min(m)
        s.porP = collections.defaultdict(list)
        for (e, p), m in s.pri.items(): s.porP[p].append((m, e))
        s.reg = {(int(e), p): nm(x[1]) - m0 for p, P in enumerate(D['principios']) for e, x in P[3].items() if x[1]}
        s.regE = collections.defaultdict(list)
        for (e, p), a in s.reg.items(): s.regE[e].append((a, p))
    def datos(s, e, p, t):
        """Solo usa lo que se sabía en el mes t."""
        R = [q for a, q in s.regE[e] if a <= t and q != p]
        return {'rec': sum(i in s.act[e] for i in range(t - 5, t + 1)) / 6, 'otros': sum(m <= t and x != e for m, x in s.porP[p]), 'imp': sum(s.pri.get((e, q), 9999) <= t for q in R), 'nreg': len(R)}
    def casos(s, t):
        o = []
        for (e, p), a in s.reg.items():
            if 0 <= a <= t and t - a <= EDAD and s.pri.get((e, p), 9999) > t: o.append((vector(s.datos(e, p, t), t - a), int(s.pri.get((e, p), 9999) <= t + HOR)))
        return o
def vector(f, edad):
    a = (f['imp'] + 1) / (f['nreg'] + 4); a = min(a, .99)
    return [1.0, float(edad > 12), f['rec'], math.log1p(f['otros']), math.log(a / (1 - a))]
def sigm(x): return 1 / (1 + math.exp(-max(-30, min(30, x))))
def ajusta(C, l2=3.0):
    k = len(C[0][0]); w = [0.0] * k
    for _ in range(30):
        A = [[0.0] * (k + 1) for _ in range(k)]
        for z, y in C:
            q = sigm(sum(a * b for a, b in zip(w, z))); s = q * (1 - q)
            for i in range(k):
                A[i][k] += (y - q) * z[i]
                for j in range(k): A[i][j] += s * z[i] * z[j]
        for i in range(k): A[i][i] += 1e-9 + (l2 if i else 0); A[i][k] -= l2 * w[i] if i else 0
        for i in range(k):
            q = max(range(i, k), key=lambda r: abs(A[r][i])); A[i], A[q] = A[q], A[i]
            for r in range(k):
                if r != i:
                    c = A[r][i] / A[i][i]; A[r] = [x - c * y for x, y in zip(A[r], A[i])]
        d = [A[i][k] / A[i][i] for i in range(k)]; w = [a + b for a, b in zip(w, d)]
        if max(map(abs, d)) < 1e-8: break
    return w
def auc(y, s):
    P = [b for a, b in zip(y, s) if a]; N = [b for a, b in zip(y, s) if not a]
    return sum((p > n) + .5 * (p == n) for p in P for n in N) / (len(P) * len(N)) if P and N else None
def niveles(s):
    """0 bajo, 1 medio, 2 alto: tercios dentro de la misma lista; los empates quedan en el mismo nivel."""
    o = sorted(s); n = len(o); a, b = o[n // 3], o[2 * n // 3]
    return [2 if x >= b and b > a else 1 if x >= a else 0 for x in s]
def entrena(H, t):
    C = [c for q in range(3, t - HOR + 1, 3) for c in H.casos(q)]
    return ajusta(C) if len(C) >= 200 and 20 <= sum(y for _, y in C) else None
def calibra(D):
    H = Historia(D); cortes = []; t = H.u - HOR
    while t > HOR:
        w = entrena(H, t); C = H.casos(t)
        if not w or len(C) < 60: break
        s = [sum(a * b for a, b in zip(w, z)) for z, _ in C]; y = [c[1] for c in C]; N = niveles(s)
        cortes.append({'mes': D['meses'][t], 'auc': auc(y, s), 'n': [N.count(i) for i in range(3)], 'si': [sum(b for a, b in zip(N, y) if a == i) for i in range(3)]}); t -= PASO
    w = entrena(H, H.u)
    if len(cortes) < 2 or not w: return None
    n = [sum(c['n'][i] for c in cortes) for i in range(3)]; si = [sum(c['si'][i] for c in cortes) for i in range(3)]; pend = []
    for (e, p), a in H.reg.items():
        if H.u - a > EDAD or (e, p) in H.pri or a < 0: continue
        f = H.datos(e, p, H.u); pend.append([e, p, D['principios'][p][3][str(e)][1], round(sum(x * y for x, y in zip(w, vector(f, max(0, H.u - a)))), 4), f['otros'], f['imp'], f['nreg']])
    for x, k in zip(pend, niveles([x[3] for x in pend]) if pend else []): x.append(k)
    pend.sort(key=lambda x: (-x[3], x[2]))
    return {'prob': [a / b if b else None for a, b in zip(si, n)], 'n': n, 'si': si, 'cortes': cortes[::-1], 'pend': pend, 'hor': HOR}
if __name__ == '__main__':
    import json, os
    r = calibra(json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'datos', 'base.json'), encoding='utf-8')))
    print([round(x, 3) for x in r['prob']], r['n'], len(r['pend'])); [print(c['mes'], round(c['auc'], 2), [f'{a}/{b}' for a, b in zip(c['si'], c['n'])]) for c in r['cortes']]; print(r['pend'][:4])
