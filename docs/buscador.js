'use strict';
/* Buscador con lista de opciones y cuadro «quién importa y cuánto». Copia idéntica en Intelligence Health e IH- Importaciones.
   T.indice() entrega [{t, n, a, s, v, vt}]: tipo, nombre, otros nombres, explicación, peso para ordenar y cifra visible; lit: solo se busca tal como está escrito.
   T.elige(opción, modo) abre lo elegido; T.libre(texto) ofrece, si corresponde, una búsqueda por texto. */
const Buscador = T => {
  const {$, esc, norm, GR} = T, ORD = Object.keys(GR), AY = T.ayuda || '';
  let AC = null, OP = [], CUR = -1, PQ = '', PF = '', PN = 30;
  const rec = () => { try { return JSON.parse(localStorage.getItem(T.llave) || '[]').filter(x => typeof x == 'string').slice(0, 5); } catch { return []; } };
  const anota = x => { try { localStorage.setItem(T.llave, JSON.stringify([x.t + ':' + x.n, ...rec().filter(y => y != x.t + ':' + x.n)].slice(0, 5))); } catch { } };
  const ind = () => { const L = T.indice(); if (!L.listo) { for (const x of L) { x.z = norm(x.n); x.y = [x.z, ...(x.a || []).map(norm)].join(' | '); } L.listo = 1; } return L; };
  const puntaje = (x, q, P) => { if (x.z == q) return 0; if (!P.every(p => x.y.includes(p))) return 9; return x.z.startsWith(q) ? 1 : P.every(p => (' ' + x.y).includes(' ' + p)) ? 2 : 3; };
  function dista(a, b, m) { // cuántas letras hay que cambiar para pasar de una palabra a otra
    let v = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const w = [i]; for (let j = 1; j <= b.length; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] != b[j - 1])); if (Math.min(...w) > m) return 9; v = w; } return v[b.length];
  }
  function busca(t) {
    const q = norm(t).trim().replace(/\s+/g, ' '); if (!q) return {q, L: []}; const P = q.split(' '); let L = [];
    for (const x of ind()) { const p = puntaje(x, q, P); if (p < 9) L.push([p, x]); }
    L.sort((a, b) => a[0] - b[0] || b[1].v - a[1].v || a[1].n.length - b[1].n.length); if (L.length || q.length < 4) return {q, L: L.map(x => x[1])};
    const m = q.length > 6 ? 2 : 1; for (const x of ind()) { if (x.lit) continue; let d = dista(q, x.z.slice(0, q.length), m); for (const w of x.z.split(/[^a-z0-9]+/)) if (w.length > 3) d = Math.min(d, dista(q, w, m)); if (d <= m) L.push([d, x]); }
    return {q, L: L.sort((a, b) => a[0] - b[0] || b[1].v - a[1].v).slice(0, 8).map(x => x[1]), cerca: true};
  }
  const mejor = t => { const r = busca(t); return r.cerca ? null : r.L[0] || null; };
  function marca(n, q) { // resalta lo escrito sin perder tildes
    const p = q && q.split(' ')[0], z = norm(n), i = p && z.length == n.length ? z.indexOf(p) : -1; return i < 0 ? esc(n) : esc(n.slice(0, i)) + '<mark>' + esc(n.slice(i, i + p.length)) + '</mark>' + esc(n.slice(i + p.length));
  }
  const fila = (x, q, i, li) => `<${li ? 'div role="option" aria-selected="false"' : 'button type="button"'} class="bop" id="bo${li ? '' : 'p'}${i}" data-bo="${i}"><i class="bt bt-${x.t}">${esc(GR[x.t]?.[1] || 'Texto')}</i><span><strong>${marca(x.n, q)}</strong>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>${x.vt ? `<b>${esc(x.vt)}</b>` : ''}</${li ? 'div' : 'button'}>`;
  const recientes = () => { const I = ind(); return rec().map(k => I.find(x => x.t + ':' + x.n == k)).filter(Boolean); };
  const sinNada = q => `<div class="bno"><b>No encontramos «${esc(q)}»</b><p>Revisa cómo está escrito o prueba con las primeras letras. ${esc(AY)}</p></div>`;
  function arma(t, lim, li) { // secciones con título; deja en OP lo que se puede elegir, en el mismo orden
    const r = busca(t), S = []; OP = []; const pon = (h, L) => { if (!L.length) return; S.push(`<h3 role="presentation">${h}</h3>` + L.map(x => { OP.push(x); return fila(x, r.q, OP.length - 1, li); }).join('')); };
    if (!r.q) { const R = recientes(); pon('Tus últimas búsquedas', R); for (const g of ORD) if (GR[g][2]) pon(GR[g][2], ind().filter(x => x.t == g && x.v > 0).sort((a, b) => b.v - a.v).slice(0, R.length && li ? 2 : 4)); return S.join(''); }
    if (r.cerca && r.L.length) pon('¿Quisiste decir…?', r.L); else for (const g of ORD.map(g => [r.L.findIndex(x => x.t == g), g]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0])) { const L = r.L.filter(x => x.t == g[1]); pon(`${GR[g[1]][0]}${L.length > lim ? ` <small>${lim} de ${L.length}</small>` : ''}`, L.slice(0, lim)); }
    const f = T.libre?.(t.trim()); if (f) pon('Buscar por texto', [f]); return S.join('') || sinNada(t.trim());
  }
  // ---- lista bajo el campo (computador y «Agregar búsqueda»)
  function abre(i) {
    AC = i; CUR = -1; let u = $('#bul'); if (!u) { u = document.createElement('div'); u.id = 'bul'; u.setAttribute('role', 'listbox'); u.setAttribute('aria-label', 'Opciones de búsqueda'); u.addEventListener('mousedown', e => e.preventDefault()); }
    if (u.parentNode != i.form) i.form.append(u); i.form.classList.add('bfo'); u.innerHTML = arma(i.value, 6, true); u.hidden = false; i.setAttribute('aria-expanded', 'true'); i.removeAttribute('aria-activedescendant');
  }
  function cierra() { const u = $('#bul'); if (u) u.hidden = true; AC?.setAttribute('aria-expanded', 'false'); AC?.removeAttribute('aria-activedescendant'); AC = null; CUR = -1; }
  const elige = (x, modo) => { const i = AC; if (x.t in GR) anota(x); cierra(); if (i) { i.value = ''; i.blur(); } T.elige(x, modo); };
  const campo = e => e.target.closest?.('input[data-bus]');
  document.addEventListener('focusin', e => { const i = campo(e); if (i) { i.setAttribute('role', 'combobox'); i.setAttribute('aria-controls', 'bul'); i.setAttribute('aria-autocomplete', 'list'); abre(i); } });
  document.addEventListener('focusout', e => { if (AC && e.target == AC) setTimeout(() => { if (AC && document.activeElement != AC) cierra(); }, 120); });
  document.addEventListener('input', e => { const i = campo(e); if (i) abre(i); else if (e.target.id == 'bq') { PQ = e.target.value; PN = 30; $('#bq-l').innerHTML = resultados(); $('#bq-x').hidden = !PQ; } });
  document.addEventListener('keydown', e => {
    if (e.target.id == 'bq' && e.key == 'Enter') { e.preventDefault(); e.target.blur(); return; }
    const i = campo(e); if (!i) return; if (e.key == 'Escape' && AC) { e.preventDefault(); e.stopPropagation(); return cierra(); }
    if (e.key == 'ArrowDown' || e.key == 'ArrowUp') { e.preventDefault(); if (!AC) return abre(i); if (!OP.length) return; CUR = (CUR + (e.key == 'ArrowDown' ? 1 : -1) + (CUR < 0 && e.key == 'ArrowUp' ? 1 : 0) + OP.length) % OP.length; for (const o of $('#bul').querySelectorAll('.bop')) { const y = o.dataset.bo == CUR; o.setAttribute('aria-selected', y); if (y) { o.scrollIntoView({block: 'nearest'}); i.setAttribute('aria-activedescendant', o.id); } } }
    else if (e.key == 'Enter' && CUR >= 0 && OP[CUR]) { e.preventDefault(); elige(OP[CUR], i.dataset.bus); }
  }, true);
  document.addEventListener('click', e => {
    const q = s => e.target.closest?.(s); let x; if ((x = q('#bul [data-bo]'))) { e.preventDefault(); e.stopPropagation(); return elige(OP[x.dataset.bo], AC?.dataset.bus || 'ir'); }
    if ((x = q('#bq-l [data-bo]'))) { e.preventDefault(); e.stopPropagation(); return elige(OP[x.dataset.bo], 'ir'); }
    if ((x = q('[data-bf]'))) { e.stopPropagation(); PF = x.dataset.bf; PN = 30; for (const b of document.querySelectorAll('[data-bf]')) b.setAttribute('aria-pressed', b == x); $('#bq-l').innerHTML = resultados(); return; }
    if (q('#bq-x')) { e.stopPropagation(); PQ = ''; $('#bq').value = ''; $('#bq-x').hidden = true; $('#bq-l').innerHTML = resultados(); $('#bq').focus(); return; } if (q('[data-bmas]')) { e.stopPropagation(); PN += 60; $('#bq-l').innerHTML = resultados(); }
  }, true);
  // ---- página completa del celular
  function resultados() {
    if (!PF) return arma(PQ, 12, false); const r = busca(PQ), L = r.q ? r.L.filter(x => x.t == PF) : ind().filter(x => x.t == PF && x.v > 0).sort((a, b) => b.v - a.v);
    if (!L.length) { const h = arma(PQ, 12, false); return OP.length ? `<p class="bav">Nada en ${esc(GR[PF][0].toLowerCase())}, pero sí aquí:</p>` + h : h; } // un filtro nunca esconde lo que sí existe
    OP = L.slice(0, PN); return `<h3>${GR[PF][0]} <small>${L.length.toLocaleString('es-CL')}${r.q ? '' : ', de mayor a menor'}</small></h3>` + OP.map((x, i) => fila(x, r.q, i, false)).join('') + (L.length > PN ? '<button type="button" class="btn" data-bmas>Ver más</button>' : '');
  }
  function pagina(f) { if (f != null) { PF = f; PQ = ''; } PN = 30; return `<div class="bpa"><label class="mbus"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5"/></svg><input id="bq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(PQ)}" placeholder="${esc(T.ph || 'Empresa o principio activo')}" aria-label="Buscar: ${esc(T.ph || 'Empresa o principio activo')}"><button type="button" id="bq-x" aria-label="Borrar lo escrito"${PQ ? '' : ' hidden'}>×</button></label><p class="bay">${esc(AY)}</p><div class="bfi" role="group" aria-label="Qué buscar">${[['', 'Todo'], ...ORD.filter(g => GR[g][2]).map(g => [g, GR[g][0]])].map(([k, t]) => `<button type="button" data-bf="${k}" aria-pressed="${k == PF}">${t}</button>`).join('')}</div><div id="bq-l">${resultados()}</div></div>`; }
  // ---- quién importa y cuánto: L = [{n, v, p, at}] ya ordenado; at = atributos del nombre (enlace o detalle)
  const quien = ({t, s, L, u, f, pie = '', id = '', de = 'del total'}) => { const m = Math.max(...L.map(x => x.p), .001); return `<section class="qn"${id ? ` data-q="${id}"` : ''}><h2>${t}</h2><p>${s}</p>${L.length ? `<ol>${L.map((x, i) => `<li${i ? '' : ' class="uno"'}><em>${i + 1}</em><a ${x.at}>${esc(x.n)}</a><b>${f(x.v)}<small>${u}</small></b><span><i style="width:${(100 * x.p / m).toFixed(1)}%"></i></span><u>${(100 * x.p).toFixed(x.p < .1 ? 1 : 0).replace('.', ',')}% ${de}</u></li>`).join('')}</ol>` : '<p class="qv">No vemos importaciones en este período. Puede fabricarse en Chile, entrar por un tercero o no estar identificado.</p>'}${pie ? `<p class="qp">${pie}</p>` : ''}</section>`; };
  // ---- dónde seguir: atajos a lo que hay sobre la búsqueda elegida. L = [[enlace, título, activo]]
  const guia = (n, tipo, L) => `<nav class="gui" aria-label="Dónde encontrar la información de ${esc(n)}"><p><span>Estás viendo solo <b>${esc(n)}</b>, ${tipo}. </span>Elige qué quieres saber:</p><div>${L.map(([h, x, on]) => `<a href="#${h}"${on ? ' aria-current="page"' : ''}>${x}</a>`).join('')}</div></nav>`;
  const st = document.createElement('style'); st.textContent = `
  .bfo{position:relative}#bul{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:70;max-height:min(70vh,560px);overflow-y:auto;background:#0d0f12;border:1px solid var(--bac);box-shadow:0 14px 34px rgba(0,0,0,.65);text-align:left}#bul[hidden]{display:none}
  #bul h3,#bq-l h3{margin:0;padding:12px 14px 6px;font:600 13px/1.3 inherit;font-size:13px;letter-spacing:0;text-transform:none;color:#adb2bc;border:0;display:block}#bul h3 small,#bq-l h3 small{font-weight:400;font-size:13px;color:#adb2bc}
  .bop{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 14px;border:0;border-top:1px solid #22262d;background:none;color:#f3f1eb;text-align:left;cursor:pointer;font:inherit;font-size:15px}.bop span,.cmd .bop span{flex:1;min-width:0;display:block;padding:0;border:0;color:inherit;font:inherit}.bop strong{display:block;font-size:16px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}.bop small{display:block;font-size:13.5px;color:#adb2bc;line-height:1.35}.bop mark{background:none;color:var(--bac)}.bop>b{flex:none;font-size:14px;font-weight:600;color:var(--bac);text-align:right;font-variant-numeric:tabular-nums}
  .bop:hover,.bop[aria-selected=true]{background:#1b2027}.bop[aria-selected=true]{box-shadow:inset 3px 0 0 var(--bac)}.bt{flex:none;width:78px;font-style:normal;font-size:12px;line-height:1.2;font-weight:600;color:#adb2bc}.bt-e{color:#f3f1eb}.bt-p{color:var(--bac)}.bno{padding:16px 14px}.bno b{font-size:16px}.bno p{margin:4px 0 0;color:#adb2bc;font-size:14.5px}
  .qn{grid-column:1/-1;border:1px solid var(--bac);background:var(--p,#101216);padding:16px 18px;margin:0 0 12px}.g>.qn,.g>*>.qn{margin:0}.qn h2{margin:0;font:700 22px/1.2 "IBM Plex Sans Condensed","Arial Narrow",sans-serif;color:var(--ink,#f3f1eb);text-transform:none;letter-spacing:0}.qn>p{margin:3px 0 0;color:#adb2bc;font-size:14.5px}.qn ol{list-style:none;margin:12px 0 0;padding:0}
  .qn li{display:grid;grid-template-columns:26px minmax(0,1.3fr) minmax(0,1fr) auto;gap:2px 14px;align-items:center;padding:9px 0;border-top:1px solid #2b2f37}.qn li em{font-style:normal;font-size:16px;color:#adb2bc;font-weight:600}.qn li a{font-size:18px;font-weight:600;line-height:1.25;color:var(--ink,#f3f1eb);text-decoration:none;overflow-wrap:anywhere}.qn li a:hover{color:var(--bac);text-decoration:underline}.qn li>span{grid-column:3;grid-row:1;height:14px;background:#1d2128}.qn li>span i{display:block;height:100%;background:var(--bac);min-width:2px}
  .qn li b{grid-column:4;grid-row:1;min-width:172px;text-align:right;font-size:21px;font-weight:700;color:var(--bac);line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap}.qn li b small{font-size:14px;font-weight:500;margin-left:6px;color:#adb2bc}.qn li u{grid-column:4;text-align:right;text-decoration:none;font-size:13.5px;color:#adb2bc}.qn li.uno a{font-size:25px;font-weight:700;color:var(--bac)}.qn li.uno b{font-size:32px}.qn li.uno>span{height:20px}.qn .qp{font-size:13.5px;margin-top:8px}.qn .qv{font-size:16px;margin-top:10px;color:var(--ink,#f3f1eb)}
  .gui{flex-basis:100%;border-left:3px solid var(--bac);background:#12151a;padding:10px 14px;margin:0 0 16px}.amb .gui{margin:0}.gui p{margin:0 0 8px;font-size:15px;color:#d3d6da}.gui p b{color:var(--bac)}.gui div{display:flex;flex-wrap:wrap;gap:8px}.gui a{display:inline-flex;align-items:center;min-height:38px;padding:0 13px;border:1px solid #4a515c;color:var(--ink,#f3f1eb);text-decoration:none;font-weight:600;font-size:14.5px}.gui a:hover{border-color:var(--bac);color:var(--bac);text-decoration:none}.gui a[aria-current]{background:var(--bac);border-color:var(--bac);color:#000}
  .mact{display:none}@media screen{html.m .mact{display:block;width:100%;padding:9px 0;margin:0;border:0;background:none;color:#adb2bc;font-size:14px;line-height:1.35;text-align:left;text-decoration:none}html.m .mact b{color:var(--ink);font-weight:600}
  html.m #bul{position:absolute;max-height:46vh}html.m .bop{min-height:60px;padding:9px 0}html.m #bul .bop{padding:9px 12px}html.m .bop strong{font-size:17px}html.m .bop small{font-size:14px}html.m .bt{width:80px}html.m .bop{gap:8px}html.m .mt1:not(:has(a,button)){display:none}html.m .mfb:has(>[data-tit]){flex-wrap:wrap}html.m .mfb>a.mbus[data-foco]{flex:1 1 100%}html.m .mfb>[data-tit]{flex:1 1 100%;min-height:44px}html.m .bop>b{font-size:15px;max-width:92px}html.m #bq-l h3{padding:18px 0 6px;font-size:15px;color:var(--ink)}html.m .bpa{margin-top:14px}html.m .bpa .mbus{border-color:var(--ac)}html.m .bpa .mbus button{flex:none;width:44px;height:44px;margin-right:-12px;border:0;background:none;color:var(--mute);font-size:26px;line-height:1}html.m .bpa .mbus button[hidden]{display:none}html.m .bpa input::-webkit-search-cancel-button{display:none}html.m .bay{margin:8px 0 0;font-size:14px;color:var(--mute)}
  html.m .bfi{display:flex;gap:8px;margin-top:14px;overflow-x:auto;scrollbar-width:none}html.m .bfi button{flex:none;min-height:44px;padding:0 14px;border:1px solid #4a505b;background:none;color:var(--ink);font-size:15px;font-weight:600}html.m .bfi button[aria-pressed=true]{background:var(--ac);border-color:var(--ac);color:#0b0c0f}html.m .bno{padding:20px 0}html.m .bav{margin:16px 0 0;color:var(--mute)}html.m [data-bmas]{margin-top:16px}
  html.m .qn{margin:22px 0;padding:16px 16px 12px}html.m .qn h2{font-size:24px}html.m .qn li{grid-template-columns:22px minmax(0,1fr) auto;gap:4px 10px;padding:12px 0}html.m .qn li a{grid-column:2;grid-row:1;font-size:18px}html.m .qn li b{grid-column:3;min-width:0;font-size:21px;text-align:right}html.m .qn li b small{display:block;margin:0;font-size:13px}html.m .qn li>span{grid-column:2;grid-row:2;height:10px}html.m .qn li u{grid-column:3;grid-row:2;font-size:13px}html.m .qn li.uno a{font-size:25px;grid-column:2/-1}html.m .qn li.uno b{font-size:36px;grid-column:2/-1;grid-row:2;text-align:left}html.m .qn li.uno b small{display:inline;margin-left:8px;font-size:16px}html.m .qn li.uno>span{height:14px;grid-row:3}html.m .qn li.uno u{grid-row:3}
  html.m .gui{margin:14px -20px 0;padding:12px 0 12px 17px}html.m .gui p{padding-right:16px}html.m .gui p span{display:none}html.m .gui div{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-right:16px}html.m .gui a[aria-current]{order:-1}html.m .gui a{flex:none;min-height:44px;font-size:15px}html.m #amb-f{flex-wrap:wrap}}
  @media print{#bul,.gui,.mact{display:none}}`;
  document.head.append(st); document.documentElement.style.setProperty('--bac', T.color);
  return {busca, mejor, pagina, quien, guia, cierra, foco: () => $('#bq')?.focus()};
};
if (typeof module != 'undefined') module.exports = Buscador;
