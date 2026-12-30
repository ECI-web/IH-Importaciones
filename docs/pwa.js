/* Aplicación instalable: registra el modo sin conexión, ofrece instalar y avisa cuando se mira una copia guardada. */
(function(){
  let ev=null;const pie=()=>document.getElementById('menu-ext');
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const puesta=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function pinta(){const p=pie();if(!p||puesta())return;let b=document.getElementById('pwa-i');if(!b){b=document.createElement('div');b.id='pwa-i';p.prepend(b)}b.textContent='';
    if(ev){const x=document.createElement('button');x.type='button';x.className='tb';x.textContent='Instalar aplicación';x.onclick=async()=>{const e=ev;ev=null;e.prompt();await e.userChoice;pinta()};b.append(x)}
    else b.textContent=ios?'Para instalar: toca Compartir en Safari y elige “Agregar a inicio”.':'Para instalar: abre el menú del navegador y elige “Instalar” o “Agregar a pantalla de inicio”.'}
  function red(){let a=document.getElementById('pwa-r');if(navigator.onLine){a?.remove();return}if(a)return;a=document.createElement('div');a.id='pwa-r';a.setAttribute('role','status');a.textContent='Sin conexión: estás viendo la última copia guardada en este equipo.';a.style.cssText='position:sticky;top:0;z-index:55;background:#3a2a05;color:#ffe2ad;padding:8px 14px;font-size:14px';document.body.prepend(a)}
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;pinta()});addEventListener('appinstalled',()=>{ev=null;document.getElementById('pwa-i')?.remove()});
  addEventListener('online',red);addEventListener('offline',red);addEventListener('DOMContentLoaded',()=>{pinta();red()});
  if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
  // al salir se borra todo lo guardado en el equipo
  window.ihOlvida=async()=>{if('caches'in window)for(const k of await caches.keys())await caches.delete(k)};
})();
