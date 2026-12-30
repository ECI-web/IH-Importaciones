'use strict';
// Cálculos puros (sin pantalla): se prueban con node tests/calculo.test.js
// fila: 0 mes, 1 empresa, 2 principio, 3 producto, 4 país, 5 confianza, 6 envases, 7 kg, 8 CIF, 9 ítems, 10 CIF con envases, 11 FOB, 12 fabricante
const Calc = (() => {
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suma = (L, f) => L.reduce((a, r) => a + f(r), 0);
  const nm = s => +s.slice(0, 4) * 12 + +s.slice(5, 7), por = (L, k, f) => { const m = new Map(); for (const r of L) m.set(r[k], (m.get(r[k]) || 0) + f(r)); return m; };
  function pares(D) { const m = new Map(); for (const r of D.filas) if (r[1] >= 0 && r[2] >= 0) { const k = r[1] + '|' + r[2]; (m.get(k) || m.set(k, []).get(k)).push(r); } return m; }
  function presencia(D) { const m = new Map(); for (const r of D.filas) if (r[1] >= 0) (m.get(r[1]) || m.set(r[1], new Set()).get(r[1])).add(r[0]); return m; }
  // --- lanzamientos: el registro debe ser el primero de esa empresa en ese principio
  function lanzamientos(D, P) {
    const pr = presencia(D), hechos = [];
    D.principios.forEach((x, p) => { for (const [e0, [, pri]] of Object.entries(x[3])) {
      const e = +e0, L = P.get(e + '|' + p), pe = pr.get(e) || new Set();
      if (L) {
        const cm = por(L, 0, r => r[8]), M = [...cm.keys()].filter(i => cm.get(i) >= 1000); if (!M.length) continue; // menos de US$ 1.000 en el mes: muestra
        const m = Math.min(...M), dif = nm(D.meses[m]) - nm(pri);
        // la ausencia previa solo vale si la empresa fue identificada en esos meses
        const vistos = [1, 2, 3, 4, 5, 6].filter(i => pe.has(m - i)).length, q = L.filter(r => r[0] == m);
        if (m >= 6 && vistos >= 3 && dif >= 0 && dif <= 24 && q.every(r => r[5] == 2)) hechos.push({e, p, reg: pri, m, dif, u: suma(q, r => r[6]), cif: suma(q, r => r[8])});
      }
    } });
    hechos.sort((a, b) => b.m - a.m || b.cif - a.cif); return {hechos};
  }
  // --- costos: últimos 6 meses contra los 6 anteriores, con al menos 1.000 envases en cada tramo
  function costos(D, P, min) {
    const u = D.meses.length - 1, o = [];
    for (const [k, L0] of P) { const L = L0.filter(r => r[5] == 2), a = L.filter(r => r[0] > u - 12 && r[0] <= u - 6), b = L.filter(r => r[0] > u - 6), ua = suma(a, r => r[6]), ub = suma(b, r => r[6]); if (ua < 1000 || ub < 1000) continue; const antes = suma(a, r => r[10]) / ua, ahora = suma(b, r => r[10]) / ub, d = ahora / antes - 1; if (d <= -min) { const [e, p] = k.split('|').map(Number); o.push({e, p, antes, ahora, d, cif: suma(b, r => r[8])}); } }
    return o.sort((a, b) => b.cif - a.cif);
  }
  // --- abastecimiento: pausa actual mayor que toda pausa previa, con 5+ meses de importación
  function abastecimiento(D, P, min) {
    const u = D.meses.length - 1, pr = presencia(D), o = [], prod = new Map();
    for (const r of D.filas) if (r[3] > 0) (prod.get(r[3]) || prod.set(r[3], []).get(r[3])).push(r);
    for (const [k, L] of P) {
      const M = [...new Set(L.map(r => r[0]))].sort((a, b) => a - b); if (M.length < 5 || L.filter(r => r[5] == 2).length < L.length / 2) continue;
      const ult = M.at(-1), sil = u - ult, max = Math.max(...M.slice(1).map((x, i) => x - M[i] - 1)), [e, p] = k.split('|').map(Number); let vis = 0; for (let i = ult + 1; i <= u; i++) vis += pr.get(e).has(i);
      const sigue = [...new Set(L.map(r => r[3]).filter(x => x > 0))].some(x => prod.get(x).some(r => r[0] > ult && r[1] != e)); // la marca sigue entrando por otro importador
      if (sil >= min && sil <= 12 && sil > max && vis >= sil - 1 && !sigue) o.push({e, p, ult, sil, max, cif: suma(L, r => r[8])});
    }
    return o.sort((a, b) => b.cif - a.cif);
  }
  function categorias(D, act, ant, min) {
    if (!ant) return []; const a = new Set(act), b = new Set(ant), m = new Map();
    for (const r of D.filas) if (r[2] >= 0) { const k = D.principios[r[2]][1].slice(0, 3); if (k.length < 3) continue; const x = m.get(k) || m.set(k, {k, v: 0, a: 0}).get(k); if (a.has(r[0])) x.v += r[8]; else if (b.has(r[0])) x.a += r[8]; }
    return [...m.values()].filter(x => x.a >= 1e6 && x.v / x.a - 1 >= min).sort((x, y) => y.v - y.a - (x.v - x.a));
  }
  function parecido(a, b) { // errores de tipeo: BRSITOL = BRISTOL, HETERO = HETERO LABS
    if (a.startsWith(b) || b.startsWith(a)) return true; const d = Array.from({length: a.length + 1}, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] != b[j - 1]));
    return d[a.length][b.length] <= (Math.min(a.length, b.length) >= 6 ? 2 : 1);
  }
  function proveedores(D, P, rec) {
    const u = D.meses.length - 1, o = [];
    for (const [k, L0] of P) { const L = L0.filter(r => r[5] == 2), prev = L.filter(r => r[0] <= u - rec); if (new Set(prev.map(r => r[0])).size < 3) continue; const [e, p] = k.split('|').map(Number);
      for (const [c, tipo] of [[4, 'pais'], [12, 'fab']]) { const ya = new Set(prev.map(r => r[c]).filter(x => c == 4 || x)); if (!ya.size) continue; const nue = new Map(); for (const r of L) if (r[0] > u - rec && !ya.has(r[c]) && (c == 4 || r[c])) { const x = nue.get(r[c]) || nue.set(r[c], {e, p, tipo, x: r[c], m: r[0], cif: 0}).get(r[c]); x.m = Math.min(x.m, r[0]); x.cif += r[8]; } o.push(...[...nue.values()].filter(x => tipo == 'pais' ? !/zona franca/i.test(D.paises[x.x]) : ![...[...ya].map(y => D.fabricantes[y]), ...D.empresas[e][0].split(/[^A-Za-zÀ-ÿ]+/).filter(t => t.length > 3)].some(y => parecido(D.fabricantes[x.x].toUpperCase(), y.toUpperCase())))); } }
    return o.sort((a, b) => b.cif - a.cif);
  }
  // --- índices 0 a 100
  const crecimiento = (v, a) => a == null || a <= 0 ? null : 50 + 50 * lim(v / a - 1, -1, 1);
  function indicesPA(D, p, R, A, maxCif) {
    const C = suma(R, r => r[8]), g = por(R, 1, r => r[8]), sin = C ? (g.get(-1) || 0) / C : 0, q = [...g].filter(x => x[0] >= 0 && x[1] > 0), hhi = C ? suma(q, x => (x[1] / C) ** 2) : 1, k = q.length, tit = Object.keys(D.principios[p][3]).length;
    const o = [...por(R, 4, r => r[8])].sort((a, b) => b[1] - a[1])[0], lider = C ? Math.max(0, ...q.map(x => x[1])) / C : 0, prev = A ? suma(A, r => r[8]) : null, crec = crecimiento(C, prev);
    const comp = 50 * (1 - hhi) + 25 * lim(k / 10) + 25 * lim(tit / 20), valor = C > 0 ? lim((Math.log10(C) - 4) / Math.max(1, Math.log10(maxCif) - 4)) * 100 : 0;
    return {k, tit, hhi, sin, comp, crec, delta: prev > 0 ? C / prev - 1 : null, origen: o?.[0], qOrigen: o && C ? o[1] / C : 0, riesgo: o && C ? 60 * o[1] / C + 40 * lider : null, opor: .4 * valor + .25 * (crec ?? 50) + .35 * (100 - comp)};
  }
  function activacion(D, e) { const u = D.meses.length - 1, imp = new Set(D.filas.filter(r => r[1] == e && r[0] > u - 12).map(r => r[2])); let total = 0, act = 0; D.principios.forEach((x, p) => { if (x[3][e]) { total++; act += imp.has(p); } }); return {total, act}; }
  function costoEmpresa(R, e) { // solo principios con otro importador; ponderado por su CIF
    const t = new Map(); for (const r of R) if (r[6] > 0) { const x = t.get(r[2]) || t.set(r[2], {u: 0, c: 0, eu: 0, ec: 0}).get(r[2]); x.u += r[6]; x.c += r[10]; if (r[1] == e) { x.eu += r[6]; x.ec += r[10]; } }
    let s = 0, w = 0; for (const x of t.values()) if (x.eu > 0 && x.ec > 0 && x.u > x.eu) { s += x.ec * Math.log(x.ec / x.eu / (x.c / x.u)); w += x.ec; } return w ? Math.exp(s / w) * 100 : null;
  }
  return {pares, lanzamientos, costos, abastecimiento, categorias, proveedores, crecimiento, indicesPA, activacion, costoEmpresa};
})();
if (typeof module != 'undefined') module.exports = Calc;
