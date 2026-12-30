'use strict';
// Vista de celular (pantallas de hasta 760 px). Recibe de app.js los cálculos y las secciones; aquí solo se ordenan para una mano y una idea a la vez.
// El computador nunca pasa por aquí. Estilos en movil.css.
const Movil = T => {
  const {$, esc, n0, ab, pc, norm, ls, V, D, S, per, act, ant, grupo, top, sum, vis, pn, dX, mesC, mesL, abrir, cierra, llave, ih} = T;
  const HT = document.documentElement, AN = matchMedia('(max-width:760px)'), TAB = {}, AB = {};
  const P = {inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', emp: 'M4 20V8l8-4v16M12 20V10l8 3v7M3 20h18M7 11h2M7 15h2M15 15h2', ale: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4', mas: 'M4 7h16M4 12h16M4 17h16', us: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 3.5-6 8-6s8 2 8 6', ir: 'M9 5l7 7-7 7', atras: 'M15 5l-7 7 7 7', lupa: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', filtro: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', x: 'M6 6l12 12M18 6L6 18'};
  const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`, usd = x => 'US$&nbsp;' + (x >= 1e9 ? n0(x / 1e6) + ' M' : ab(x)), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const base = () => S().per == 'ytd' ? 'que en ' + (D().meses.at(-1).slice(0, 4) - 1) : 'que el año anterior';
  const cambio = (a, b, q = base()) => b == null ? '' : b <= 0 ? (a > 0 ? 'nuevo en este período' : '') : a / b > 10 ? 'se multiplicó por ' + n0(a / b) : Math.abs(a / b - 1) < .005 ? 'igual ' + q : `${pc(Math.abs(a / b - 1))} ${a > b ? 'más' : 'menos'} ${q}`;
  const coma = (a, b) => b ? a + ', ' + b : a, C = r => r[8], U = r => r[6], cifra = x => S().med == 'c' ? usd(x) : ab(x), uni = () => S().med == 'c' ? 'Valor CIF' : 'Envases';
  const NOTA = '<p class="mno">Empresas estimadas: Aduanas no publica el nombre del importador.</p>';
  // piezas
  const fi = ({h, d, e, c = '', t, s, v}) => { const x = `<span>${e ? `<em class="${c}">${e}</em>` : ''}<strong>${t}</strong>${s ? `<small>${s}</small>` : ''}</span>${v != null ? `<b>${v}</b>` : ic('ir')}`; return h ? `<a class="mfi" data-ir href="${esc(h)}">${x}</a>` : `<button type="button" class="mfi" data-det="${esc(d)}">${x}</button>`; };
  const lista = L => `<div class="mli">${L.join('')}</div>`, sec = (t, x, ver = '') => `<section class="mse"><div class="mh2"><h2>${t}</h2>${ver ? `<a data-ir href="#${ver}">Ver todo</a>` : ''}</div>${x}</section>`;
  const tit = (t, f) => `<h1 class="mti${f ? t.length > 60 ? ' xl' : t.length > 30 ? ' l' : ' f' : t.length > 15 ? ' l' : ''}">${esc(t)}</h1>`, bFil = () => `<button type="button" class="mch" data-fil>${ic('filtro')}Filtros</button>`;
  const cab = (t, s, {atras, a = '', bot = '', f} = {}) => `<div class="mt1">${atras ? `<a class="mat" data-ir href="#${a}">${ic('atras')}${atras}</a>` : '<span></span>'}${bot}</div>${tit(t, f)}${s ? `<p class="mns">${s}</p>` : ''}`;
  const filtrado = () => { const s = S(), L = []; if (s.per != 'ytd') L.push(per()[0]); if (s.med != 'u') L.push('Valor CIF'); if (s.area) L.push(D().L1[s.area]?.[1]); if (s.atc) L.push('ATC ' + s.atc); return L.length ? `<div class="mfx"><span>Filtro: ${esc(L.join(', '))}</span><button type="button" data-fx>Quitar</button></div>` : ''; };
  const cifras = (a, b, L) => `<div class="mcf"><div class="cf">${a}</div><p>${b}</p>${L ? `<div class="tr">${L.map(([x, y]) => `<div><b>${x}</b><span>${y}</span></div>`).join('')}</div>` : ''}</div>`;
  function meses(R, e = '', p = '') { const I = per()[1].slice(-12), g = grupo(R, 0), m = Math.max(...I.map(i => g.get(i) || 0), 1); return I.length < 2 ? '' : `<div class="mms">${I.map(i => `<button type="button" data-det="mes:${i}:${e}:${p}" aria-label="${mesL(i)}: ${cifra(g.get(i) || 0).replace('&nbsp;', ' ')}"><i style="height:${Math.round((g.get(i) || 0) / m * 100)}%"></i><span>${mesC(i).slice(0, 3)}</span></button>`).join('')}</div>`; }
  const quita = (h, f) => { const t = document.createElement('div'); t.innerHTML = h; return f(t); };
  const pan = (t, k) => { const x = $$('[data-p]', t).find(x => x.dataset.p.startsWith(k)); return x ? x.outerHTML : ''; };
  const cont = (t, k) => { const x = $$('[data-p]', t).find(x => x.dataset.p.startsWith(k)); if (!x) return ''; x.querySelector('.ph').remove(); return x.innerHTML; };
  const cuadro = (t, k, h) => h ? `<section class="p" data-p="${k}"><div class="ph"><h2>${t}</h2></div>${h}</section>` : '';
  const pest = (k, L) => { const on = Math.min(TAB[k] || 0, L.length - 1); return `<div class="mtb" role="tablist">${L.map(([t], i) => `<button type="button" role="tab" id="mt${i}" aria-controls="mp${i}" aria-selected="${i == on}" data-tab="${esc(k)}:${i}">${t}</button>`).join('')}</div>${L.map(([, h], i) => `<div role="tabpanel" id="mp${i}" aria-labelledby="mt${i}"${i == on ? '' : ' hidden'}>${h}</div>`).join('')}`; };
  // ---- titulares
  let TI = 0, TL = [], alCerrar = null;
  function titulares() {
    const d = D(), u = d.meses.length - 1, a = d.meses[u].slice(0, 4), Y = d.P.ytd, s = L => { const q = new Set(L); return d.F.filter(r => q.has(r[0])); }, R = s(Y[1]), A = Y[2] && s(Y[2]), q = 'que en los mismos meses de ' + (a - 1), L = [];
    const c = sum(R, C), k = cambio(c, A && sum(A, C), q); L.push({e: 'Mercado', c: '', t: `Chile importó US$&nbsp;${n0(c / 1e6)} millones en ${a}`, x: k ? k[0].toUpperCase() + k.slice(1) + '.' : `Medicamentos importados hasta ${mesL(u)}.`, h: 'mercado/todo', b: 'Ver mercado'});
    const z = Calc.lanzamientos(d, d.pares).hechos.filter(r => r.m == u && r.u > 0)[0]; if (z) L.push({e: 'Lanzamiento', c: 'ev', t: `${esc(vis(z.e))} empezó a traer ${esc(pn(z.p))}`, x: `${n0(z.u)} envases en ${mesL(u).split(' ')[0]}. La empresa es una estimación.`, h: 'alertas/lanzamiento-competidor', b: 'Ver lanzamientos'});
    const l = top(grupo(R, 1, U)).find(x => x[0] >= 0); if (l) { const b = A && sum(A.filter(r => r[1] == l[0]), U), w = b > 0 && Math.abs(l[1] / b - 1) >= .005; L.push({e: 'Empresas', c: '', t: w ? `${esc(vis(l[0]))} trae ${pc(Math.abs(l[1] / b - 1))} ${l[1] > b ? 'más' : 'menos'} que en ${a - 1}` : `${esc(vis(l[0]))} es la empresa que más trae`, x: `Lidera con ${ab(l[1]).replace(' M', ' millones')} de envases. La empresa es una estimación.`.replace('mil de', 'mil'), h: 'empresa/' + d.sE[l[0]], b: 'Ver empresa'}); }
    return L;
  }
  function historia() {
    const x = TL[TI], n = x.t.replace(/&nbsp;|<[^>]*>/g, ' ').length, d = $('#tit');
    d.innerHTML = `<div class="mfh"><div><strong id="tit-t">Titulares</strong><span>Datos hasta ${mesL(D().meses.length - 1)}</span></div><button type="button" class="mx1" data-x aria-label="Cerrar titulares">${ic('x')}</button></div><div class="mra" aria-hidden="true">${TL.map((_, i) => `<i${i <= TI ? ' class="on"' : ''}></i>`).join('')}</div><div class="mno1" aria-live="polite"><em class="${x.c}"${x.c ? '' : ' style="color:var(--ac)"'}>${x.e}</em><h2${n > 48 ? ' class="l"' : ''}>${x.t}</h2><p>${x.x}</p><a data-ir href="#${esc(x.h)}">${x.b}${ic('ir')}</a></div><div class="mpi"><button type="button" class="man1" data-th="-1" aria-label="Titular anterior"${TI ? '' : ' hidden'}>${ic('atras')}</button><button type="button" class="mgo" data-th="1">${TI < TL.length - 1 ? 'Siguiente' : 'Ir al inicio'}</button></div>`;
  }
  function abre(fin) {
    let d = $('#tit'); if (!d) { d = document.createElement('dialog'); d.id = 'tit'; d.setAttribute('aria-labelledby', 'tit-t'); document.body.append(d); d.addEventListener('close', () => { const f = alCerrar; alCerrar = null; f?.(); }); let x0 = null; d.addEventListener('touchstart', e => x0 = e.touches[0].clientX, {passive: true}); d.addEventListener('touchend', e => { const w = x0 == null ? 0 : e.changedTouches[0].clientX - x0; x0 = null; if (w < -60 && TI < TL.length - 1) mueve(1); else if (w > 60 && TI) mueve(-1); }, {passive: true}); }
    TL = titulares(); TI = 0; alCerrar = fin || null; historia(); if (!d.open) d.showModal(); d.querySelector('.mgo').focus(); ls.set(llave('tit'), D().meses.at(-1));
  }
  const mueve = k => { TI += k; if (TI >= TL.length) return $('#tit').close(); historia(); $('#tit .mgo').focus(); };
  // ---- listas que se buscan al escribir
  let BL = {}; // tipo, texto y cuántas se ven
  function buscable(t, q = '') {
    const d = D(), e = t == 'empresa', k = e ? 1 : 2, R = act(), A = ant(), g = grupo(R, k), a = A && grupo(A, k), z = norm(q), nom = e ? vis : pn, ver = BL.t == t && BL.q == z ? BL.n : 30; BL = {t, q: z, n: ver};
    let L = top(g).filter(x => x[0] >= 0); if (z) { const s = new Set(L.map(x => x[0])), m = i => norm(nom(i)).includes(z) || (e && norm(d.empresas[i][0]).includes(z)); L = L.filter(x => m(x[0])).concat((e ? [...d.conImp] : d.principios.map((_, i) => i)).filter(i => !s.has(i) && m(i)).map(i => [i, 0])); }
    if (!L.length) return `<p class="mns">Nada coincide con “${esc(q)}”.</p>${lista([fi({h: e ? '#principio' : '#empresa', t: e ? 'Buscar en principios activos' : 'Buscar en empresas'})])}`;
    return `<p class="mno" style="margin:0">${n0(L.length)} ${z ? (L.length == 1 ? 'resultado' : 'resultados') : e ? 'empresas, de mayor a menor' : 'principios activos, de mayor a menor'} · ${S().med == 'c' ? 'valor CIF' : 'envases'}</p>` + lista(L.slice(0, ver).map(([i, v]) => fi({h: `#${t}/${e ? d.sE[i] : d.sP[i]}`, t: esc(nom(i)), s: v ? cambio(v, a && (a.get(i) || 0)) : 'sin importaciones en este período', v: v ? cifra(v) : '–'}))) + (L.length > ver ? `<button type="button" class="btn" style="margin-top:16px" data-masf>Ver más</button>` : '') + (e ? NOTA : '');
  }
  const pagLista = t => (t == 'empresa' ? cab('Empresas', per()[0], {bot: bFil()}) : cab('Principios activos', per()[0], {atras: 'Más', a: 'mas', bot: bFil()})) + filtrado() + `<div class="mfb"><label class="mbus">${ic('lupa')}<input type="search" id="m-q" autocomplete="off" placeholder="${t == 'empresa' ? 'Buscar empresa' : 'Buscar principio activo'}" aria-label="${t == 'empresa' ? 'Buscar empresa' : 'Buscar principio activo'}"></label></div><div id="m-l">${buscable(t)}</div>`;
  // ---- secciones
  const TEMAS = [['lanzamiento-competidor', 'Lanzamientos', 'Registro nuevo y primera importación'], ['ventaja-de-costos-de-un-competidor', 'Bajas de costo', 'El envase cuesta bastante menos que antes'], ['posible-problema-de-abastecimiento', 'Posibles quiebres', 'Meses sin importar algo habitual'], ['nuevo-proveedor-internacional', 'Proveedores nuevos', 'Primera compra a un país o fabricante'], ['expansion-de-una-categoria', 'Categorías en alza', 'Clases que crecen frente al año anterior']];
  const X = {
    inicio(u1) {
      const d = D(), R = act(), A = ant(), c = sum(R, C), u = d.meses.length - 1, g = grupo(R, 1), a = A && grupo(A, 1), Y = S().per == 'ytd' ? 'en ' + d.meses[u].slice(0, 4) : 'en el período';
      return `<div class="mhero"><h1>${u1 ? esc(T.A.nom(u1)) : 'IH- Importaciones'}</h1><p>Lo que llega a Chile · hasta ${mesL(u).replace(' de ', ' ')}</p><div class="cf">${usd(c)}</div><div class="cl">${coma('importados ' + Y, cambio(c, A && sum(A, C)))}</div>${meses(R)}</div>
      <div class="mfb"><a class="mbus" data-ir data-foco href="#empresa">${ic('lupa')}<span>Buscar empresa</span></a><button type="button" class="mb2" data-tit>Titulares</button></div>${filtrado()}
      ${sec(S().med == 'c' ? 'Quién trae más valor' : 'Quién trae más envases', lista(top(g).filter(x => x[0] >= 0 && x[1] > 0).slice(0, 3).map(([i, v]) => fi({h: '#empresa/' + d.sE[i], t: esc(vis(i)), s: cambio(v, a && (a.get(i) || 0)), v: cifra(v)}))) || '<p class="mns">Sin importaciones para este filtro.</p>', 'empresa')}
      ${sec(u1 ? 'Más detalle' : 'El mercado', lista([fi({h: '#publicas/resumen', t: 'Compras públicas', s: 'Cenabast, licitaciones y quién recibe'}), fi({h: '#mercado/todo', t: u1 ? 'Ver todas las cifras' : 'Ver el mercado completo', s: 'Evolución, empresas y principios activos'})]))}${NOTA}`;
    },
    empresa(k) {
      const d = D(), i = d.iE.get(k), mia = ls.get('ihi-emp') == k, R = act(r => r[1] == i), A = ant(r => r[1] == i), c = sum(R, C), u = sum(R, U), ps = grupo(R, 2), nom = vis(i);
      return quita(V.empresa(k), t => {
        const kp = $$('.kp', t), riv = new Map(), Q = new Set([...ps.keys()].filter(x => x >= 0)); for (const r of act(r => Q.has(r[2]) && r[1] >= 0 && r[1] != i)) (riv.get(r[1]) || riv.set(r[1], new Set()).get(r[1])).add(r[2]);
        kp[1]?.classList.add('ig'); const L = [...riv].map(([e, s]) => [e, s.size]).sort((a, b) => b[1] - a[1]), m = Math.max(...L.map(x => x[1]), 1), pl = top(ps).filter(x => x[0] >= 0 && x[1] > 0).slice(0, 6), mp = Math.max(...pl.map(x => x[1]), 1);
        const br = (l, v, w, det) => `<div class="hb" data-det="${esc(det)}"><button type="button" class="lk">${esc(l)}</button><span><i style="width:${w}%"></i></span><span class="n">${v}</span></div>`, sin = '<p class="mns">Sin importaciones en este período.</p>';
        return cab(nom, 'Importaciones ' + per()[0].replace(/^Últ/, 'de los últ').replace(/^Todo/, 'de todo'), {f: 1, bot: `<button type="button" class="mch${mia ? ' on' : ''}" data-mia="${k}" aria-pressed="${mia}">${mia ? 'Mi empresa' : 'Seguir'}</button>`}) + pest('empresa', [
          ['Resumen', filtrado() + (R.length ? cifras(usd(c), coma('valor importado', cambio(c, A && sum(A, C))), [[ab(u), 'envases'], [n0(Q.size), 'principios activos'], [n0(riv.size), 'rivales']]) + (per()[1].length > 1 ? sec(uni() + ' por mes', meses(R, k)) : '') : sin) + '<p class="mno">Empresa estimada: Aduanas no publica el nombre del importador.</p><div class="mse">' + pan(t, 'evolucion-por-ano') + pan(t, 'importacion-mensual') + pan(t, 'donde-destina') + pan(t, 'paises-de-origen') + cuadro('Índices IH', 'indices', kp[1]?.outerHTML) + `</div><div class="acc" style="margin-top:20px">${T.ihL('lab', k)}<button type="button" class="btn" data-fil>Cambiar período</button><button type="button" class="btn" data-print>Guardar PDF</button></div>`],
          ['Productos', pl.length ? sec('Lo que más trae', pl.map(([p, v]) => br(pn(p), cifra(v), v / mp * 100, dX(i, p))).join('')) + sec('Su lugar en cada uno', cont(t, 'su-posicion')) : sin],
          ['Rivales', L.length ? sec('Quién importa lo mismo', L.slice(0, 6).map(([e, n]) => br(vis(e), n0(n), n / m * 100, 'emp:' + d.sE[e])).join('')) + `<p class="mno">Principios activos en común con ${esc(nom)}.</p><p><a class="btn pri" data-ir href="#comparar/${k}/${d.sE[L[0][0]]}">Comparar frente a frente</a></p>` + sec('Todos los rivales', cont(t, 'competidores-directos')) : '<p class="mns">Ningún otro importador identificado trae los mismos principios activos.</p>'],
          ['Cenabast', sec('Lo que vende a Cenabast', cont(t, 'lo-que-vende')) + '<div class="mse">' + pan(t, 'registro-isp') + '</div>']]);
      });
    },
    principio(k) {
      const d = D(), i = d.iP.get(k), R = act(r => r[2] == i), A = ant(r => r[2] == i), c = sum(R, C), u = sum(R, U);
      return quita(V.principio(k), t => {
        const kp = $$('.kp', t); kp[1]?.classList.add('ig'); const sn = t.querySelector('.senal');
        return cab(pn(i), `${esc(d.L1[d.principios[i][1][0]]?.[1] || 'Sin área')} · ${esc(d.principios[i][1])}`, {f: 1, bot: bFil()}) + pest('principio', [
          ['Resumen', filtrado() + cifras(usd(c), coma('valor importado', cambio(c, A && sum(A, C))), [[ab(u), 'envases'], [u ? T.us2(sum(R, r => r[10]) / u).replace(' ', '&nbsp;') : '–', 'por envase'], [n0(new Set(R.map(r => r[1]).filter(x => x >= 0)).size), 'importadores']]) + (R.length && per()[1].length > 1 ? sec(uni() + ' por mes', meses(R, '', k)) : '') + (sn ? sec(sn.querySelector('b').innerHTML, `<p style="margin:6px 0 0">${sn.querySelector('p').innerHTML}</p><p class="mno" style="margin-top:8px">${sn.querySelector('.nota').innerHTML}</p>`) : '') + '<div class="mse">' + pan(t, 'evolucion-por-ano') + cuadro('Índices IH', 'indices', kp[1]?.outerHTML) + `</div><div class="acc" style="margin-top:20px">${T.ihL('mol', k)}</div>`],
          ['Importadores', sec('Quién lo importa', cont(t, 'quien-lo-importa')) + '<div class="mse">' + pan(t, 'tres-mayores') + '</div>' + NOTA],
          ['Destino', sec('Dónde termina lo importado', cont(t, 'donde-termina')) + '<div class="mse">' + pan(t, 'importado-y-entregado') + pan(t, 'registros-isp') + '</div>'],
          ['Costos', '<div>' + pan(t, 'cif-por-envase') + pan(t, 'con-registro-isp') + '</div>']]);
      });
    },
    alertas(k, sel = []) {
      const va = r => !sel.length || sel.some(x => x.i == (x.t == 'e' ? r.e : r.p)); return quita(V.alertas(sel), t => {
        const x = TEMAS.find(x => x[0] == k), aj = `<details class="maj"><summary>Ajustar cuándo avisar</summary>${t.querySelector('.dos').outerHTML}${t.querySelector('.chk').outerHTML}</details>`;
        if (x) return cab(x[1], x[2], {atras: 'Alertas', a: 'alertas'}) + cont(t, x[0]) + aj + NOTA;
        const d = D(), u = d.meses.length - 1, n = s => $$('[data-p]', t).find(y => y.dataset.p == s)?.querySelector('.ph small').textContent || '0', L = Calc.lanzamientos(d, d.pares).hechos.filter(r => r.u > 0 && va(r)).slice(0, 2).map(r => fi({d: dX(r.e, r.p), e: 'Lanzamiento', c: 'ev', t: `${esc(vis(r.e))} empezó a traer ${esc(pn(r.p))}`, s: `${n0(r.u)} envases · ${mesL(r.m)}`})), z = Calc.costos(d, d.pares, .2).filter(r => r.d > -.6 && va(r)).slice(0, 2).map(r => fi({d: dX(r.e, r.p), e: 'Costo', c: 'ea', t: `${esc(vis(r.e))} bajó ${pc(-r.d)} su costo en ${esc(pn(r.p))}`, s: `De ${T.us2(r.antes)} a ${T.us2(r.ahora)} por envase`}));
        return cab(sel.length ? 'Alertas de ' + sel.map(T.A.nom).join(' y ') : 'Alertas', 'Elige qué quieres mirar primero') + lista(TEMAS.map(([s, a, b]) => fi({h: '#alertas/' + s, t: a, s: b, v: n(s)}))) + (L.length + z.length ? sec('Lo más reciente', lista([...L, ...z])) : '') + aj + NOTA;
      });
    },
    mas() {
      const G = [['Mercado', [['mercado/todo', 'Mercado completo', 'Evolución, empresas y principios activos'], ['principio', 'Principios activos', 'Quién importa cada uno'], ['publicas', 'Compras públicas', 'Cenabast, licitaciones y quién recibe'], ['oportunidades', 'Oportunidades', 'Mucho valor y pocos rivales'], ['lanzamientos', 'Lanzamientos', 'Quién podría estar por entrar'], ['movimientos', 'Entradas y salidas', 'Quién empezó y quién dejó de importar']]], ['Mi trabajo', [['cuenta', 'Mi usuario', 'Tu competencia y tus alertas'], ['comparar', 'Comparar empresas', 'Dos empresas lado a lado']]], ['Ayuda', [['manual', 'Manual', 'Cómo usar cada sección'], ['datos', 'Datos y método', 'De dónde sale cada cifra']]]];
      return cab('Más', 'Todo lo demás, ordenado por tema') + (ih() ? `<a class="mir2" style="--ot:#ffa028" data-ir href="${esc(ih())}"><span><small>Cambiar a</small><strong>Intelligence Health</strong></span>${ic('ir')}</a>` : '') + G.map(([t, L]) => sec(t, lista(L.map(([h, a, b]) => fi({h: '#' + h, t: a, s: b}))))).join('') + `${sec('Datos', lista([fi({d: 'frescura', t: 'Hasta ' + mesL(D().meses.length - 1), s: 'Toca para ver cuándo llega el próximo mes'})]))}<section class="mse"><div class="mh2"><h2>Texto y aplicación</h2></div><div id="mex"></div></section>`;
    }
  };
  const suelta = () => { for (const x of $$('#mex>*')) $('#menu').append(x); }; // los controles vuelven al menú del computador antes de repintar
  const plega = (r, z) => { const k = z.join('/'); if (!r.querySelector('.p[data-p]')) return; const s = AB[k] ??= new Set($$('.p[data-p]', r).filter(x => !x.closest('.mse')).slice(0, 1).map(x => x.dataset.p)); for (const x of $$('.p[data-p]', r)) { const h = x.querySelector('.ph'); if (!h) continue; const on = s.has(x.dataset.p), b = document.createElement('button'); b.type = 'button'; b.className = 'mpl'; b.dataset.pl = k; b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', h.querySelector('h2').textContent); h.append(b); x.classList.add(on ? 'abi' : 'cer'); } };
  const M = {
    get on() { return HT.classList.contains('m'); },
    ajusta() { suelta(); const m = AN.matches; HT.classList.toggle('m', m); if (!m) { HT.classList.remove('fil'); $('#tit')?.open && $('#tit').close(); } else if (!$('#mnav')) this.arma(); return m; },
    arma() {
      HT.style.setProperty('--ac', '#35c2d6'); const n = document.createElement('nav'); n.id = 'mnav'; n.setAttribute('aria-label', 'Principal'); n.innerHTML = [['mercado', 'inicio', 'Inicio'], ['empresa', 'emp', 'Empresas'], ['alertas', 'ale', 'Alertas'], ['mas', 'mas', 'Más'], ['cuenta', 'us', 'Usuario']].map(([h, i, t]) => `<a data-ir href="#${h}">${ic(i)}<span>${t}</span></a>`).join(''); const o = document.createElement('div'); o.id = 'mfo'; o.dataset.fcierra = ''; $('#app').append(o, n);
      const f = $('#filtros'), h = document.createElement('div'); h.className = 'mfh solom'; h.innerHTML = `<b>Filtros</b><button type="button" class="mx1" data-fcierra aria-label="Cerrar filtros">${ic('x')}</button>`; f.prepend(h); const g = document.createElement('button'); g.type = 'button'; g.className = 'mgo solom'; g.dataset.fcierra = ''; g.textContent = 'Ver resultados'; f.append(g);
    },
    ruta: v => v == 'mas' || Object.hasOwn(V, v),
    html(v, a, b, am) {
      if (v == 'mas') return X.mas(); const br = am ? T.A.barra() : '';
      if (am && am.modo != 'compara') { if (v == 'mercado' && a != 'todo') return br + X.inicio(am.u); if (v == 'alertas') return br + X.alertas(a, am.c); if (v == 'empresa' || v == 'principio') return br + (am.modo == 'ficha' ? X[v](am.k) : pagLista(v)); }
      return br + quita(am ? T.A.cuerpo(v, a, b, am) : V[v](a, b), t => { // el resto de las secciones: título corto, una frase y los cuadros plegados
        const h = t.querySelector('h1'), l = t.querySelector('.lede'), n = am?.modo == 'compara' ? 'Comparar' : v == 'mercado' ? 'Mercado' : $(`#tabs a[href="#${v}"]`)?.textContent || h?.textContent || '', s = h ? h.innerHTML : ''; h?.remove(); if (v != 'manual') l?.remove();
        return cab(n, s && norm(s) != norm(n) && v != 'manual' ? s : '', {...(v == 'cuenta' || am ? {} : {atras: 'Más', a: 'mas'}), bot: v == 'cuenta' || $('#filtros').hidden ? '' : bFil()}) + filtrado() + (l && v != 'manual' ? `<details class="mle"><summary>Cómo leer esta sección</summary><p>${l.innerHTML.replace(' Toca cualquier dato para ver el detalle.', '')}</p></details>` : '') + t.innerHTML;
      });
    },
    viste(v, a) {
      const r = $('#main'), on = v == 'mercado' && a == 'todo' ? 'mas' : ['mercado', 'empresa', 'alertas', 'cuenta'].includes(v) ? v : 'mas'; plega(r, [v, a || '']);
      for (const x of $$('#mnav a')) { const y = x.hash == '#' + on; x.classList.toggle('on', y); y ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); }
      if (v == 'mas') $('#mex').append($('#menu .tools'), $('#menu-ext')); const y = r.querySelector('nav.sub .on'); if (y) y.parentNode.scrollLeft = y.offsetLeft - 20; if (M.foco) { M.foco = 0; queueMicrotask(() => $('#m-q')?.focus()); }
    },
    // tablas: el nombre arriba, la cifra principal a la derecha y lo demás en una línea
    cuerpo(id, cols, R, o, det) { // si se ordena por una columna, esa pasa a ser la cifra; el resto se abre al tocar
      const fe = t => String(t).replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3-$2-$1'), num = c => c[1] && !/^\d{4}-|^[a-z]{3} \d{4}|^sin /.test(String(c[2](R[0]))), ot = cols.map((_, i) => i).slice(1);
      let q = o && o[0] && cols[o[0]][1] ? o[0] : R.length ? ot.find(i => num(cols[i])) ?? ot.find(i => cols[i][1]) ?? -1 : -1; const pri = i => /^Variación|^Participación/.test(cols[i][0]) ? 1 : 2, tx = ot.filter(i => i != q), ve = det ? tx.map(i => [cols[i][1] ? pri(i) : 0, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 2).map(x => x[1]) : tx;
      const solo = /^(Principio activo|Empresa|Titular|Qué es nuevo|Variación)$/, or = cols.map((c, i) => `<option value="${i}"${o && o[0] == i ? ' selected' : ''}>${c[0]}${o && o[0] == i ? o[1] > 0 ? ' ↑' : ' ↓' : ''}</option>`).join('');
      return (R.length > 2 ? `<label class="mor"><span>${q > 0 ? cols[q][0] : ''}</span><select data-ors="${id}" aria-label="Ordenar por">${o ? '' : '<option value="" selected>Ordenar por</option>'}${or}</select></label>` : '') + `<div class="mli">${R.map(r => { const d = det ? det(r) : '', h = String(cols[0][2](r)); return `<div class="mfi"${d ? ` data-det="${esc(d)}"` : ''}><span><strong>${d && !h.includes('<a') ? `<button type="button" class="lk">${h}</button>` : h}</strong><small>${ve.map(i => `<span>${solo.test(cols[i][0]) ? '' : cols[i][0] + ': '}${fe(cols[i][2](r))}</span>`).join(' · ')}</small></span>${q > 0 ? `<b>${fe(cols[q][2](r))}</b>` : ''}</div>`; }).join('') || '<p class="mns">Nada coincide con ese texto.</p>'}</div>`;
    },
    titulares: abre, debe: () => ls.get(llave('tit')) != D().meses.at(-1),
    toca(e) { // verdadero si el toque era de la vista de celular
      const q = s => e.target.closest?.(s); let x;
      if (x = q('[data-pl]')) { const p = x.closest('.p'), on = p.classList.toggle('abi'), s = AB[x.dataset.pl]; p.classList.toggle('cer', !on); x.setAttribute('aria-expanded', on); on ? s.add(p.dataset.p) : s.delete(p.dataset.p); return true; }
      if (x = q('[data-tab]')) { const [k, i] = x.dataset.tab.split(':'); TAB[k] = +i; $$('.mtb button').forEach((b, j) => { b.setAttribute('aria-selected', j == i); $('#mp' + j).hidden = j != i; }); const y = x.closest('.mtb').getBoundingClientRect().top; if (y < 0) scrollBy(0, y - 8); return true; }
      if (x = q('[data-todas]')) { const h = x.closest('.mse')?.querySelector('h2') || x.closest('.p')?.querySelector('h2') || $('#main h1'); T.amplia(esc(h.textContent), '', `<div class="sc" data-tid="${x.dataset.todas}">${T.cuerpo(x.dataset.todas, 1e5)}</div>`, x.dataset.todas); return true; }
      if (q('[data-tit]')) { abre(); return true; } if (x = q('[data-th]')) { mueve(+x.dataset.th); return true; }
      if (q('[data-fil]')) { HT.classList.add('fil'); $('#f-per').focus({preventScroll: true}); return true; } if (q('[data-fcierra]')) { HT.classList.remove('fil'); return true; }
      if (q('[data-fx]')) { $('#f-x').click(); return true; } if (q('[data-masf]')) { BL.n += 60; $('#m-l').innerHTML = buscable(BL.t, $('#m-q').value); return true; }
      if (q('[data-foco]')) M.foco = 1; const a = q('a'); if (a && a.hash == '#alertas' && location.hash == '#alertas') scrollTo(0, 0);
      if (a) { if (a.hasAttribute('data-ir')) { if (a.closest('dialog')) { alCerrar = null; if (a.hash && a.hash == location.hash) $('#tit')?.close(); } return !a.closest('#dw'); } const f = q('[data-det]')?.dataset.det || ''; if (/^par:/.test(f) && a.closest('strong,.hb')) { e.preventDefault(); abrir(f); return true; } return /^#(empresa|principio)\//.test(a.getAttribute('href') || ''); }
      const [, k, z] = (q('[data-det]')?.dataset.det || '').match(/^(emp|pa):(.+)$/) || []; if (k) { cierra(); location.hash = (k == 'emp' ? 'empresa/' : 'principio/') + z; return true; }
      return false;
    }
  };
  document.addEventListener('input', e => { if (e.target.id == 'm-q') $('#m-l').innerHTML = buscable(BL.t, e.target.value); });
  document.addEventListener('keydown', e => { if (e.key == 'Escape') HT.classList.remove('fil'); });
  addEventListener('hashchange', () => HT.classList.remove('fil'));
  return M;
};
