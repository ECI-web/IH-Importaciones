'use strict';
// Vista general y particular, comparación de búsquedas, competencia de mi empresa y alertas de cada usuario.
// La búsqueda elegida se mantiene al cambiar de sección y solo se deja al tocar "Vista general".
const Ambito = T => {
  const {$, esc, n0, ab, pc, norm, ls, per, act, ant, grupo, top, sum, mv, um, vis, pn, le, lp, dE, dP, dX, mesC, mesL, delta, panel, tabla, barras, lineas, kpi, V, us2, S} = T, D = () => T.D();
  const SEC = new Set(['mercado', 'empresa', 'principio', 'publicas', 'alertas']), MAX = 3, CC = ['#35c2d6', '#d08000', '#8f6fe8'];
  let SEL = [], GEN = true, ABRE = false, MSG = '', CF = null, YO = {};
  const ss = {get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } }};
  const res = x => { const i = (x.t == 'e' ? D().iE : D().iP).get(x.k); return i == null ? null : {...x, i}; }, nom = x => x.t == 'e' ? vis(x.i) : pn(x.i), igual = (a, b) => a.t == b.t && a.k == b.k;
  const anota = () => ss.set('ihi-ambito', JSON.stringify({s: SEL.map(({t, k}) => ({t, k})), g: GEN}));
  const cur = () => GEN ? [] : SEL, fija = (t, k) => { const x = res({t, k}); if (!x) return false; SEL = [x]; GEN = false; ABRE = false; MSG = ''; anota(); return true; };
  function suma(t, k) { const x = res({t, k}); if (!x) return false; MSG = ''; if (!SEL.some(y => igual(x, y))) { if (SEL.length >= MAX) { MSG = `Puedes comparar hasta ${MAX}. Quita una para agregar otra.`; ABRE = false; return true; } SEL.push(x); } GEN = false; ABRE = false; anota(); return true; }
  const busca = q => { const x = T.BU.mejor(q); return x && [x.t == 'e' ? 'e' : 'p', x.k]; };
  // atajos a lo que hay sobre la búsqueda elegida, para no tener que adivinar dónde está
  function guia(x) {
    const [v, a] = decodeURIComponent(location.hash.slice(1)).split('/'), e = x.t == 'e', f = (e ? 'empresa/' : 'principio/') + x.k, V0 = v || 'mercado';
    return T.BU.guia(nom(x), e ? 'una empresa' : 'un principio activo', [[f, e ? 'Qué importa y cuánto' : 'Quién lo importa y cuánto', V0 == (e ? 'empresa' : 'principio')], ['publicas/resumen', e ? 'Qué le compra el Estado' : 'Qué compra el Estado', V0 == 'publicas' && a != 'compradores'], ['publicas/compradores', 'Qué hospitales reciben', V0 == 'publicas' && a == 'compradores'], ['alertas', 'Alertas', V0 == 'alertas'], ['mercado', 'Total y evolución', V0 == 'mercado']]);
  }
  function barra() {
    const c = cur(), pide = ABRE || (!GEN && !SEL.length);
    return `<div class="amb" id="amb"><div class="amv" role="group" aria-label="Tipo de vista"><button type="button" data-amb="g" aria-pressed="${GEN}">Vista general</button><button type="button" data-amb="p" aria-pressed="${!GEN}">Vista particular</button></div>${GEN ? '' : `<div class="amc">${c.map((x, i) => `<span class="chi">${c.length > 1 ? `<i style="background:${CC[i]}"></i>` : ''}${esc(nom(x))}<button type="button" data-ambx="${i}" aria-label="Quitar ${esc(nom(x))}">×</button></span>`).join('')}${pide || c.length >= MAX ? '' : '<button type="button" class="btn" data-amb="add">+ Agregar búsqueda</button>'}</div>`}${pide ? `<form id="amb-f"><input class="sel" id="amb-q" data-bus="suma" type="search" autocomplete="off" placeholder="Empresa o principio activo" aria-label="${SEL.length ? 'Agregar una búsqueda para comparar' : 'Buscar empresa o principio activo'}"><button class="btn pri">${SEL.length ? 'Agregar' : 'Buscar'}</button>${SEL.length ? '<button type="button" class="btn" data-amb="no">Cancelar</button>' : ''}</form>` : ''}${MSG ? `<p class="nota" role="status">${esc(MSG)}</p>` : ''}${c.length == 1 ? guia(c[0]) : ''}</div>`;
  }
  // qué corresponde mostrar en cada sección
  function decide(v, a) {
    T.filtro(null); if (!SEC.has(v)) return null; if (a && (v == 'empresa' || v == 'principio')) { const t = v == 'empresa' ? 'e' : 'p'; if (GEN || SEL.length != 1 || !igual(SEL[0], {t, k: a})) fija(t, a); }
    const c = cur(), u = c.length == 1 ? c[0] : null; if (!c.length) return {modo: 'general', c}; if (c.length > 1 && v != 'alertas') return {modo: 'compara', c}; if (!u) return {modo: 'uno', c};
    if (v == 'empresa' || v == 'principio') { if ((v == 'empresa') == (u.t == 'e')) return {modo: 'ficha', c, k: u.k}; T.filtro(r => r[u.t == 'e' ? 1 : 2] == u.i); return {modo: 'cruce', c, u}; }
    if (v == 'mercado') T.filtro(r => r[u.t == 'e' ? 1 : 2] == u.i); return {modo: 'uno', c, u};
  }
  function cuerpo(v, a, b, d) {
    if (d.modo == 'compara') return compara(d.c); if (v == 'publicas') return T.PU.vista(a, d.u); if (v == 'alertas') return V.alertas(d.c); if (v == 'mercado') return V.mercado(d.u);
    if (d.modo == 'ficha') return V[v](d.k); return v == 'empresa' ? empresas(d.u) : principios(d.u);
  }
  // ---- vistas generales de empresa y de principio activo
  function lista(k, u, t, sub, extra) {
    const R = act(), A = ant(), g = grupo(R, k), a = A && grupo(A, k), c = grupo(R, k, r => r[8]), n = grupo(R, k, r => r[6]), tot = sum(R), L = top(g).filter(x => x[0] >= 0), ot = new Map(), e = k == 1, dd = e ? i => u ? dX(i, u.i) : dE(i) : i => u ? dX(u.i, i) : dP(i), no = e ? vis : pn, li = e ? le : lp;
    for (const r of R) if (r[3 - k] >= 0) (ot.get(r[k]) || ot.set(r[k], new Set()).get(r[k])).add(r[3 - k]);
    const t3 = L.filter(x => x[1] > 0).slice(0, 3), T5 = sum(L.slice(0, 5), x => x[1]), todo = T.todoAct(), nv = A ? L.filter(x => x[1] > 0 && !a.get(x[0])).length : 0;
    return `<h1>${t}</h1><p class="lede">${sub}</p><div class="g">${kpi([[e ? 'Empresas importadoras' : 'Principios activos', n0(L.length), 'con importación en el período'], ['Las cinco primeras', tot ? pc(T5 / tot) : '–', 'de ' + um()], ['Nuevas en el período', A ? n0(nv) : '–', 'sin importación un año antes']])}
    ${e || u ? T.quienes(u) : ''}
    ${t3.length ? panel('Las tres primeras, mes a mes', lineas(t3.map(([i], j) => { const q = grupo(todo.filter(r => r[k] == i), 0); return [no(i), D().meses.map((_, m) => q.get(m) || 0), CC[j]]; }), D().meses.map((_, m) => mesC(m)), T.val, null, T.ancho()), um() + ', todo el período') : ''}
    ${panel(e ? 'Todas las empresas' : 'Todos los principios activos', tabla('gl' + k, [[e ? 'Empresa' : 'Principio activo', 0, r => li(r[0]), r => no(r[0])], ['Envases', 1, r => n0(n.get(r[0]) || 0), r => n.get(r[0]) || 0], ['CIF US$', 1, r => n0(c.get(r[0]) || 0), r => c.get(r[0]) || 0], ['Participación', 1, r => pc(r[1] / tot), r => r[1]], ['Variación', 1, r => delta(r[1], a && (a.get(r[0]) || 0)), r => a?.get(r[0]) ? r[1] / a.get(r[0]) : 9e9], ...(u ? [] : [[e ? 'Principios activos' : 'Importadores', 1, r => ot.get(r[0])?.size || 0, r => ot.get(r[0])?.size || 0]])], L, undefined, r => dd(r[0])), um())}${extra(R)}</div>`;
  }
  const empresas = u => lista(1, u, u ? `Empresas que importan ${esc(pn(u.i))}` : 'Vista general de empresas', `${u ? 'Solo este principio activo' : 'Todo el mercado'} · ${per()[0]}. Las empresas son una estimación: Aduanas no publica el nombre del importador.`, R => T.PU.panelReg(R, u));
  const principios = u => lista(2, u, u ? `Principios activos que importa ${esc(vis(u.i))}` : 'Vista general de principios activos', `${u ? 'Solo esta empresa' : 'Todo el mercado'} · ${per()[0]}.`, R => T.PU.panelReg(R, u));
  // ---- comparar dos o tres búsquedas
  function compara(c) {
    const P = T.PU, F = c.map(x => r => r[x.t == 'e' ? 1 : 2] == x.i), R = F.map(f => act(f)), A = F.map(f => ant(f)), todo = T.todoAct(), ok = P.listo(), G = P.G(), J = ok && P.comunes(per()[1]), M = ok && P.gm(J), pb = ok && c.map(x => P.movs(M, x)), sd = '<span class="mt">–</span>', esp = '<span class="mt">cargando</span>';
    const mayor = L => { const m = Math.max(...L); return L.map(x => x == m && L.filter(y => y == m).length == 1 && m > 0); }, fila = (t, L, f, s = '') => { const w = mayor(L.map(x => typeof x == 'number' ? x : -1)); return `<tr><th scope="row">${t}${s ? `<small>${s}</small>` : ''}</th>${L.map((x, i) => `<td class="n${w[i] ? ' may' : ''}">${x == null ? sd : f(x)}</td>`).join('')}</tr>`; }, tx = (t, L) => `<tr><th scope="row">${t}</th>${L.map(x => `<td>${x || sd}</td>`).join('')}</tr>`;
    const uni = R.map(x => sum(x, r => r[6])), cif = R.map(x => sum(x, r => r[8])), lid = c.map((x, i) => { const k = x.t == 'e' ? 2 : 1, l = top(grupo(R[i], k)).find(y => y[0] >= 0); return l ? (k == 1 ? le : lp)(l[0]) + ` <span class="mt">${pc(l[1] / sum(R[i]))}</span>` : ''; }), v = k => pb.map(L => P.suma(L.filter(r => k.includes(r.k)), r => r.v)), q = k => pb.map(L => P.suma(L.filter(r => k.includes(r.k)), r => r.c));
    const pvs = ok && c.map((x, i) => { const g = P.agrupa(G.V.filter(r => M.has(r[0]) && (x.t == 'p' ? G.P[r[1]]?.[0] == x.k : G.e[r[2]] == x.i)), r => r[x.t == 'p' ? 2 : 1], r => r[5]), l = top(g)[0]; return l ? x.t == 'p' ? esc(P.prov(l[0])) : l[0] >= 0 ? esc(G.P[l[0]][1]) : '' : ''; });
    const tp = c.every(x => x.t == 'p'), te = c.every(x => x.t == 'e'), N = c.map(x => esc(nom(x)));
    const cab = `<h1>${N.join(' frente a ')}</h1><p class="lede">${te ? 'Laboratorios' : tp ? 'Principios activos' : 'Búsquedas'} lado a lado · ${per()[0]}. La cifra más alta de cada fila va destacada.</p>`;
    const tb = `<div class="sc"><table class="cmp"><thead><tr><td></td>${c.map((x, i) => `<th scope="col"><i style="background:${CC[i]}"></i>${N[i]}</th>`).join('')}</tr></thead><tbody>
      ${fila('Envases importados', uni, n0)}${tx('Variación de envases', A.map((a, i) => delta(uni[i], a && sum(a, r => r[6]))))}${fila('Valor CIF', cif, x => 'US$ ' + n0(x))}${fila('CIF por envase', R.map((x, i) => uni[i] ? sum(x, r => r[10]) / uni[i] : null), us2, 'mezcla presentaciones')}
      ${tp ? fila('Importadores', R.map(x => new Set(x.map(r => r[1]).filter(y => y >= 0)).size), n0) : te ? fila('Principios activos', R.map(x => new Set(x.map(r => r[2]).filter(y => y >= 0)).size), n0) : ''}${tx(tp ? 'Principal importador' : te ? 'Lo que más trae' : 'Principal importador o producto', lid)}
      ${tp ? fila('Titulares con registro ISP', c.map(x => Object.keys(D().principios[x.i][3]).length), n0) : te ? fila('Registros ISP vigentes', c.map(x => D().empresas[x.i][1]), n0) : ''}
      ${ok ? fila('Red pública y centros', v([0, 1]), P.clp, 'Cenabast, valor neto') + fila('Farmacias', v([2]), P.clp, 'Ley Cenabast') + fila('Envases entregados por Cenabast', q([0, 1, 2]), n0) + fila('Precio promedio en Cenabast', q([0, 1, 2]).map((x, i) => x ? v([0, 1, 2])[i] / x : null), x => '$ ' + n0(x), 'neto por envase') + (te ? '' : fila('Compras directas del Estado', c.map((x, i) => x.t == 'p' ? v([3])[i] : null), P.clp)) + tx(tp ? 'Principal proveedor de Cenabast' : te ? 'Lo que más vende a Cenabast' : 'Principal en Cenabast', pvs) : tx('Compras públicas', c.map(() => esp))}</tbody></table></div>`;
    const lin = lineas(c.map((x, i) => { const g = grupo(todo.filter(F[i]), 0); return [nom(x), D().meses.map((_, m) => g.get(m) || 0), CC[i]]; }), D().meses.map((_, m) => mesC(m)), T.val, null, T.ancho()), ej = ok && P.ejeB();
    const linP = ok ? panel('Entregado por Cenabast, mes a mes', lineas(c.map((x, i) => { const g = P.agrupa(P.movs(null, x).filter(r => r.k < 3), r => r.m, r => r.v); return [nom(x), ej.map(j => g.get(G.bm[j]) || 0), CC[i]]; }), ej.map(mesC), P.clp, null, T.ancho()), 'pesos, valor neto') : '';
    let ex = ''; if (te && c.length == 2) { const t = document.createElement('div'); t.innerHTML = V.comparar(c[0].k, c[1].k); ex = [...t.querySelectorAll('.p')].map(x => x.outerHTML).join(''); }
    return cab + `<div class="g">${panel('Lado a lado', tb)}${panel(`Importación mensual (${um()})`, lin)}${ok ? c.filter(x => x.t == 'p').map(x => panel(`${esc(nom(x))}: dónde termina`, P.dibujo(P.reparto(x.k)), 'envases', c.length == 2 ? 'h' : '')).join('') : ''}${linP}${tp || !te ? c.map((x, i) => x.t == 'p' ? panel(`Quién importa ${esc(nom(x))}`, barras(top(grupo(R[i], 1)).filter(y => y[0] >= 0).slice(0, 8), le, e => dX(e, x.i)), um(), 'h') : panel(`Lo que trae ${esc(nom(x))}`, barras(top(grupo(R[i], 2)).filter(y => y[0] >= 0).slice(0, 8), lp, p => dX(x.i, p)), um(), 'h')).join('') : ''}${ex}</div>`;
  }
  // ---- mi empresa: quién importa lo mismo
  const mia = () => D().iE.get(YO.empresa || ls.get('ihi-emp'));
  function mios(e) { const u = D().meses.length - 1, s = new Set(D().F.filter(r => r[1] == e && r[0] > u - 12 && r[2] >= 0).map(r => r[2])); D().principios.forEach((p, i) => { if (p[3][e]) s.add(i); }); return s; }
  function choques(e, P = mios(e)) {
    const f = r => P.has(r[2]) && r[1] >= 0, R = act(f), A = ant(f), g = new Map(), k = r => r[1] + '|' + r[2], pon = (L, c) => { for (const r of L || []) { let x = g.get(k(r)); if (!x) g.set(k(r), x = {e: r[1], p: r[2], v: 0, a: 0}); x[c] += mv(r); } }; pon(R, 'v'); pon(A, 'a');
    return [...g.values()].filter(x => x.e != e && x.v > 0).map(x => ({...x, y: g.get(e + '|' + x.p)?.v || 0, d: !A ? null : x.a ? x.v / x.a - 1 : 9e9}));
  }
  const eligeE = () => YO.empresa ? '' : `<label>Mi empresa<select id="cu-emp"><option value="">Elige tu empresa</option>${D().empresas.map((_, i) => i).sort((a, b) => vis(a).localeCompare(vis(b), 'es')).map(i => `<option value="${D().sE[i]}" ${i == mia() ? 'selected' : ''}>${esc(vis(i))}</option>`).join('')}</select></label>`;
  function inicio() {
    const e = mia(); if (e == null) return `<div class="def"><b>Elige tu empresa</b><p>Así verás quién importa los mismos principios activos que tú y recibirás tus propias alertas.</p></div>`;
    const P = mios(e), L = choques(e, P).sort((a, b) => b.v - a.v), nv = L.filter(x => x.d == 9e9), su = L.filter(x => x.d != null && x.d < 9e9 && x.d >= .25), h = evalua().filter(x => x.on), us = S().med == 'c' ? 'CIF US$' : 'Envases';
    return `<div class="g">${kpi([['Mis principios activos', P.size, 'importados o con registro'], ['Competidores', new Set(L.map(x => x.e)).size, 'importan lo mismo'], ['Nuevos en lo mío', nv.length, 'no lo traían un año antes'], ['Crecen 25% o más', su.length, 'en uno de mis productos']])}
    ${panel('Quién importa lo mismo que yo', tabla('ch', [['Mi principio activo', 0, x => lp(x.p), x => pn(x.p)], ['Quién lo importa', 0, x => le(x.e), x => vis(x.e)], [us, 1, x => n0(x.v), x => x.v], ['Contra el año anterior', 1, x => x.d == null ? '–' : delta(x.v, x.a), x => x.d ?? -9], ['Yo importé', 1, x => x.y ? n0(x.y) : '<span class="mt">nada</span>', x => x.y]], L, 'Nadie más importa tus principios activos en este período.', x => dX(x.e, x.p)), `${n0(L.length)} casos · ${per()[0]}`)}
    ${panel('Mis alertas activas', h.length ? `<div class="alr">${h.map(x => `<a href="#cuenta/alertas"><b>${x.L ? n0(x.L.length) : '…'}</b><span>${x.t}</span></a>`).join('')}</div>` : '<p class="mt">No tienes alertas activas.</p>', '<a href="#cuenta/alertas">Cambiar</a>')}${T.PU.panelEmp(e)}</div>`;
  }
  // ---- alertas de cada usuario
  const BASE = {rival: [1, 10000], crece: [1, 25], deja: [1, 3], compra: [1, 60], licita: [1, 60], adjudica: [1, 180], sigo: [1, 3]}, AL = [
    ['rival', 'Importan un principio activo mío', 'Avisar desde', 'envases en el último mes'], ['crece', 'Un competidor crece en lo mío', 'Avisar si sube', '% o más en 3 meses'], ['deja', 'Un competidor deja de importar', 'Avisar tras', 'meses sin importar'],
    ['compra', 'Cenabast compró algo mío a otro', 'Compras de los últimos', 'días'], ['licita', 'Nueva licitación de Cenabast', 'Publicadas en los últimos', 'días'], ['adjudica', 'Se adjudicó a otro laboratorio', 'En los últimos', 'días'], ['sigo', 'Novedades de lo que sigo', 'Nuevas en los últimos', 'meses']];
  const kA = () => T.llave('alertas');
  function cfg() { if (!CF) { let x = {}; try { x = JSON.parse(ls.get(kA()) || '{}'); } catch { } CF = {c: Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, Array.isArray(x.c?.[k]) ? x.c[k] : [...v]])), s: Array.isArray(x.s) ? x.s : []}; } return CF; }
  function guarda() { const t = JSON.stringify(cfg()); ls.set(kA(), t); if (YO.login) fetch('/api/preferencias', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-IHI': '1'}, body: t}).catch(() => {}); }
  const hace = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  function evalua() {
    const c = cfg().c, d = D(), u = d.meses.length - 1, e = mia(), sg = cfg().s.map(res).filter(Boolean), P = e == null ? new Set() : mios(e); for (const x of sg) if (x.t == 'p') P.add(x.i); const PU = T.PU, ok = PU.listo(), G = PU.G(), r6 = r => r[6], mi = q => q >= 0 && P.has(G.q[q]), otro = p => e == null || G.e[p] != e;
    const comp = c.compra[0] && ok ? PU.pide('compras.json') : null, An = ok ? G.licAnios.filter(a => a >= hace(400).slice(0, 4)) : [], lic = (c.licita[0] || c.adjudica[0]) && ok ? An.map(a => PU.pide(`licitaciones-${a}.json`)) : [null], lq = lic.every(Boolean) ? lic.flat().filter(x => mi(x[0])) : null;
    const E = ['Empresa', 0, r => le(r.e), r => vis(r.e)], Pp = ['Principio activo', 0, r => lp(r.p), r => pn(r.p)], Q = ['Principio activo', 0, x => lp(G.q[x.q]), x => pn(G.q[x.q])], par = r => dX(r.e, r.p);
    const X = {
      rival: n => { const g = new Map(); for (const r of d.F) if (r[0] == u && P.has(r[2]) && r[1] >= 0 && r[1] != e) { const k = r[1] + '|' + r[2], x = g.get(k) || {e: r[1], p: r[2], v: 0}; x.v += r[6]; g.set(k, x); } return [[...g.values()].filter(x => x.v >= n).sort((a, b) => b.v - a.v), [E, Pp, ['Envases en ' + mesL(u), 1, r => n0(r.v), r => r.v]], par]; },
      crece: n => { const g = new Map(); for (const r of d.F) if (P.has(r[2]) && r[1] >= 0 && r[1] != e && (r[0] > u - 3 || (r[0] > u - 15 && r[0] <= u - 12))) { const k = r[1] + '|' + r[2], x = g.get(k) || {e: r[1], p: r[2], v: 0, a: 0}; x[r[0] > u - 3 ? 'v' : 'a'] += r[6]; g.set(k, x); } return [[...g.values()].filter(x => x.a >= 500 && x.v >= x.a * (1 + n / 100)).sort((a, b) => b.v - a.v), [E, Pp, ['Últimos 3 meses', 1, r => n0(r.v), r => r.v], ['Un año antes', 1, r => n0(r.a), r => r.a], ['Variación', 1, r => delta(r.v, r.a), r => r.v / r.a]], par]; },
      deja: n => [Calc.abastecimiento(d, d.pares, n).filter(r => P.has(r.p) && r.e != e), [E, Pp, ['Meses sin importar', 1, r => r.sil, r => r.sil], ['Última importación', 1, r => T.mes(r.ult), r => r.ult]], par],
      compra: n => [comp && comp.filter(x => x[0] >= hace(n) && mi(x[1]) && otro(x[6])).map(x => ({q: x[1], f: x[0], m: x[4], v: x[7], w: x[8], pr: x[6], r: x[5]})), [['Producto', 0, x => esc(x.m), x => x.m], ['Fecha', 1, x => PU.fe(x.f), x => x.f], Q, ['Proveedor', 0, x => PU.lprov(PU.prov(x.pr)), x => PU.prov(x.pr)], ['Envases', 1, x => n0(x.v), x => x.v], ['Valor neto', 1, x => PU.clp(x.w), x => x.w], ['Registro ISP', 0, x => esc(x.r || 'sin dato'), x => x.r]], x => 'pub:' + G.P[x.q][0]],
      licita: n => [lq && lq.filter(x => x[5] >= hace(n)).map(x => ({q: x[0], co: x[1], n: x[2], f: x[5], c: x[6], es: x[4], v: x[8]})), [['Licitación', 0, x => esc(x.n), x => x.n], Q, ['Publicada', 1, x => PU.fe(x.f), x => x.f], ['Cierra', 1, x => PU.fe(x.c), x => x.c], ['Estado', 0, x => esc(x.es), x => x.es], ['Unidades', 1, x => n0(x.v), x => x.v], ['Código', 0, x => esc(x.co), x => x.co]], x => 'pub:' + G.P[x.q][0]],
      adjudica: n => [lq && lq.filter(x => x[7] >= hace(n) && x[7] <= hace(0)).flatMap(x => x[10].filter(o => otro(o[0])).map(o => ({q: x[0], co: x[1], n: x[2], f: x[7], g: o[0], pr: o[1], v: o[2]}))), [['Licitación', 0, x => esc(x.n), x => x.n], Q, ['Se adjudicó a', 0, x => PU.lprov(PU.prov(x.g)), x => PU.prov(x.g)], ['Fecha', 1, x => PU.fe(x.f), x => x.f], ['Precio por unidad', 1, x => '$ ' + T.dec(x.pr), x => x.pr], ['Unidades', 1, x => n0(x.v), x => x.v], ['Código', 0, x => esc(x.co), x => x.co]], x => 'pub:' + G.P[x.q][0]],
      sigo: n => { const m = new Map(); for (const r of d.F) if (r[1] >= 0 && r[2] >= 0 && sg.some(x => x.i == r[x.t == 'e' ? 1 : 2])) { const k = r[1] + '|' + r[2], x = m.get(k) || {e: r[1], p: r[2], ini: r[0], v: 0}; x.ini = Math.min(x.ini, r[0]); x.v += r[6]; m.set(k, x); } return [[...m.values()].filter(x => x.ini > u - n).sort((a, b) => b.ini - a.ini || b.v - a.v), [E, Pp, ['Primera importación', 1, r => T.mes(r.ini), r => r.ini], ['Envases desde entonces', 1, r => n0(r.v), r => r.v]], par]; }
    };
    return AL.map(([k, t, a, z]) => { const [on, n] = c[k], [L, cols, det] = on ? X[k](n) : [[], [], null]; return {k, t, a, z, on, n, L, cols, det}; });
  }
  function ajustes() {
    const h = evalua(), sg = cfg().s.map(res).filter(Boolean), e = mia();
    return `${e == null ? '<div class="def"><b>Elige tu empresa para activar tus alertas</b><p>También puedes seguir principios activos o empresas sin elegir una.</p></div>' : ''}<div class="g">${panel('Qué quiero que me avise', `<div class="alt">${h.map(x => `<div><label class="chk"><input type="checkbox" data-al="${x.k}"${x.on ? ' checked' : ''}> ${x.t}</label><label class="aln"><span>${x.a}</span><input class="sel" type="number" min="1" max="${x.k == 'rival' ? 9999999 : 999}" data-aln="${x.k}" value="${x.n}" aria-label="${x.t}: ${x.a} ${x.z}"${x.on ? '' : ' disabled'}><span>${x.z}</span></label></div>`).join('')}</div>`, 'cada usuario tiene las suyas')}
    ${panel('También sigo', `<div class="amc">${sg.map((x, i) => `<span class="chi">${esc(nom(x))}<button type="button" data-seg="${i}" aria-label="Dejar de seguir ${esc(nom(x))}">×</button></span>`).join('') || '<span class="mt">Agrega principios activos o empresas que quieras vigilar.</span>'}</div><form id="seg-f" class="acc" style="margin:12px 0 0"><input class="sel" id="seg-q" data-bus="seguir" type="search" autocomplete="off" placeholder="Empresa o principio activo" aria-label="Empresa o principio activo que quiero seguir"><button class="btn pri">Seguir</button></form><p class="nota" id="seg-m" role="status">Un principio activo que sigues se suma a los tuyos en todas las alertas.</p>`)}
    ${h.filter(x => x.on && (x.k != 'sigo' || sg.length)).map(x => panel(x.t, x.L ? tabla('ma-' + x.k, x.cols, x.L, 'Nada nuevo con este ajuste.', x.det) : T.PU.espera('general.json', 'compras.json'), x.L ? n0(x.L.length) : '')).join('')}</div><p class="nota">${YO.login || globalThis.Usu?.dentro() ? 'Se guardan en tu cuenta y te siguen en cualquier equipo.' : 'Tu empresa y tus alertas se guardan solo en este dispositivo. Con usuario y contraseña te seguirán a cualquier equipo.'}</p>`;
  }
  // ---- toques
  const aqui = () => { const v = location.hash.slice(1).split('/')[0] || 'mercado'; return SEC.has(v) ? v : 'mercado'; }, ve = h => { if (location.hash == '#' + h) T.pinta(); else location.hash = h; };
  const raiz = () => { const v = aqui(), [, a] = location.hash.slice(1).split('/'); ve(v == 'publicas' && a || v == 'mercado' && a ? `${v}/${a}` : v); };
  function toca(e) {
    const q = s => e.target.closest?.(s); let x;
    if (x = q('[data-amb]')) {
      const k = x.dataset.amb; MSG = ''; if (k == 'add') { ABRE = true; T.pinta(); $('#amb-q')?.focus(); return true; } if (k == 'no') { ABRE = false; T.pinta(); return true; }
      GEN = k == 'g'; ABRE = false; if (!GEN && !SEL.length) { const m = mia(); if (m != null) SEL = [res({t: 'e', k: D().sE[m]})]; } anota(); raiz(); if (!GEN && !SEL.length) $('#amb-q')?.focus(); return true;
    }
    if (x = q('[data-ambx]')) { SEL.splice(+x.dataset.ambx, 1); MSG = ''; if (!SEL.length) GEN = true; anota(); raiz(); return true; }
    if (x = q('[data-solo]')) { const [t, k, h] = x.dataset.solo.split(':'); fija(t, k); T.cierra(); ve(h); return true; } if (x = q('[data-suma]')) { const [t, k] = x.dataset.suma.split(':'); suma(t, k); T.cierra(); raiz(); scrollTo(0, 0); return true; }
    if (x = q('[data-seg]')) { cfg().s.splice(+x.dataset.seg, 1); guarda(); T.pinta(); return true; } return false;
  }
  function sigue(t, k) { const x = {t, k}; if (!cfg().s.some(y => igual(x, y))) cfg().s.push(x); guarda(); T.pinta(); }
  document.addEventListener('submit', e => {
    if (e.target.id == 'amb-f') { e.preventDefault(); const r = busca($('#amb-q').value); if (!r) { MSG = 'No encontramos ese nombre. Prueba con otra parte del nombre.'; T.pinta(); $('#amb-q')?.focus(); return; } suma(...r); raiz(); }
    if (e.target.id == 'seg-f') { e.preventDefault(); const r = busca($('#seg-q').value); if (!r) { $('#seg-m').textContent = 'No encontramos ese nombre. Prueba con otra parte del nombre.'; return; } sigue(...r); }
  });
  document.addEventListener('change', e => { const t = e.target; if (t.dataset.al) { cfg().c[t.dataset.al][0] = +t.checked; guarda(); T.pinta(); } else if (t.dataset.aln) { cfg().c[t.dataset.aln][1] = Math.max(1, Math.round(+t.value) || 1); guarda(); T.pinta(); } });
  async function inicia(s) {
    YO = s; CF = null; try { const x = JSON.parse(ss.get('ihi-ambito') || 'null'); if (x) { SEL = x.s.map(res).filter(Boolean).slice(0, MAX); GEN = x.g || !SEL.length; } } catch { }
    if (s.login) try { const r = await fetch('/api/preferencias'), d = r.ok && await r.json(); if (d?.c) ls.set(kA(), JSON.stringify(d)); } catch { }
  }
  return {barra, decide, cuerpo, toca, busca, fija, suma, cur, inicio, ajustes, inicia, mia, eligeE, nom, aqui, ve, raiz, sigue, usa: v => SEC.has(v), general: () => GEN};
};
