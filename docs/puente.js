/* Versión pública: responde con archivos lo que normalmente entrega el servidor. Sin cuentas ni datos propios. */
{ const F = window.fetch.bind(window), J = x => new Response(JSON.stringify(x)), IH = new URL('../IH', location.href).href;
  window.fetch = async (u, o) => u == '/api/base' ? F('data/base.json') : String(u).startsWith('/api/publicas/') ? F('data/publicas/' + u.slice(14)) : u == '/api/estado' ? F('data/version.json', {cache: 'no-cache'}) : u == '/api/sesion' ? J({login: false, usuario: null, ih: IH}) : String(u).startsWith('/api/') ? J({copia: true}) : F(u, o); }
