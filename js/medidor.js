// MEDIDOR TEMPORAL (v253, 20-12-2026): mide en el teléfono del Dueño cuánto tarda cada cambio de pantalla y qué pasaba
// en ese momento (pedidos al motor, tareas largas, service worker, memoria, segundo plano). No manda nada al motor ni
// cambia cómo funciona la app: solo mira. v335: además muestra los tiempos que el motor anota de cada pedido (a=mediciones); eso es
// permanente: al sacar el medidor, esa parte (motorTexto y su botón) queda. Para sacarlo: borrar este archivo, su import y las 2 líneas "medidor" de
// js/app.js (settings) y su entrada en sw.js.
const K_ON = 'cancionero.medidor.on', K_LOG = 'cancionero.medidor.log', MAX = 300;   // v262: 300 (antes 200)
const prendido = () => { try { return localStorage.getItem(K_ON) === '1'; } catch (e) { return false; } };
const leer = () => { try { return JSON.parse(localStorage.getItem(K_LOG)) || []; } catch (e) { return []; } };
const anotar = r => { if (!prendido()) return; const L = leer(); L.push(r); if (L.length > MAX) L.splice(0, L.length - MAX); try { localStorage.setItem(K_LOG, JSON.stringify(L)); } catch (e) {} };

let OPT = { version: () => '', vuelo: () => 0 }, puesto = false, nav = null, oculto = 0, volvio = 0;
const enVuelo = new Set(), largas = [];
// v259: el último toque/evento del usuario (para decir qué había pasado antes de un cambio tardío) y los toques medidos con
// Event Timing (del toque al cuadro pintado, lo que el teléfono tarda de verdad en mostrar la respuesta).
let ultEv = null; const toques = [];
// v273: pedidos terminados con su duración (para acciones y diálogos), la acción en curso (ítem de menú o botón de un
// diálogo: hasta que aparece el diálogo y terminan sus pedidos) y las tareas largas de cada cambio (todas las de más de 50 ms).
const hechos = []; let acc = null;
const desc = x => !x ? '?' : x.nodeType !== 1 ? '#texto' : x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/)[0] : '');
const ahora = () => performance.now();
// Siempre en hora argentina, esté donde esté el teléfono: "27-12 01:36:32".
const horaAr = f => new Date(f).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).replace('/', '-').replace(',', '');

function empezar(de, a) {
  if (!prendido() || de === a) return;
  if (nav) cerrar();
  const n = { de, a, t0: ahora(), visto: null, ultimo: null, largas: [], hora: new Date().toISOString(),
    pedidos: [...enVuelo].map(x => x.a + (x.post ? ' (POST)' : '') + ' hace ' + Math.round(ahora() - x.t) + ' ms'),
    guardando: OPT.vuelo() || 0, fondo: volvio && ahora() - volvio < 5000 ? Math.round(oculto / 1000) : 0,
    memoria: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, swEspera: null, tardios: [], largas1: [], marcas: [], barra: null, anims: null };
  nav = n;
  navigator.serviceWorker?.getRegistration().then(r => { n.swEspera = !!(r && r.waiting); }).catch(() => {});
  n.quieto = setTimeout(cerrar, 30000);
}
function cerrar() {
  const n = nav; if (!n) return; nav = null; clearTimeout(n.quieto); clearTimeout(n.calma);
  anotar({ hora: n.hora, de: n.de, a: n.a, visto: n.visto, ultimo: n.ultimo == null ? n.visto : Math.max(n.ultimo, n.visto || 0), pedidos: n.pedidos, largas: n.largas, guardando: n.guardando,
    fondo: n.fondo, memoria: n.memoria, sw: n.swEspera, v: OPT.version(), toque: toqueDe(n), tardios: n.tardios, largas1: n.largas1, marcas: n.marcas, barra: n.barra, anims: n.anims });
}
// El toque que llevó a este cambio: el más lento de los que empezaron hasta 2 s antes (o apenas después) del cambio.
function toqueDe(n) {
  const L = toques.filter(e => e.startTime >= n.t0 - 2000 && e.startTime <= n.t0 + 50); if (!L.length) return null;
  const e = L.reduce((a, b) => b.duration > a.duration ? b : a);
  return { tipo: e.name, cuadro: Math.round(e.duration), espera: Math.round(e.processingStart - e.startTime), antes: Math.round(n.t0 - e.startTime) };
}
function cambioPantalla(ms) {
  const n = nav; if (!n) return; const t = Math.round(ahora() - n.t0);
  // Cambios más de 300 ms después de empezar: qué elemento y qué había pasado justo antes (evento del usuario, pedido que terminó).
  if (t > 300 && n.tardios.length < 4) { const m = ms[0];
    n.tardios.push(t + ' ms ' + desc(m.target) + (m.addedNodes.length ? ' +' + m.addedNodes.length + ' (' + desc(m.addedNodes[0]) + ')' : '') + (m.removedNodes.length ? ' −' + m.removedNodes.length : '') + (m.type === 'characterData' ? ' texto' : '')
      + (ms.length > 1 ? ' y ' + (ms.length - 1) + ' más' : '') + ', ' + (ultEv && ultEv.t > n.t0 ? 'tras ' + ultEv.tipo + ' hace ' + Math.round(ahora() - ultEv.t) + ' ms' : 'sin toque del usuario después del cambio')
      + (enVuelo.size ? ', pedidos en curso: ' + [...enVuelo].map(x => x.a).join('+') : '') + (n.fin && ahora() - n.fin < 400 ? ', justo después de terminar un pedido' : '')); }
  if (n.visto == null) requestAnimationFrame(() => setTimeout(() => { if (n.visto == null) { n.visto = Math.round(ahora() - n.t0); n.anims = animaciones(); } }));
  n.ultimo = t; clearTimeout(n.calma); n.calma = setTimeout(cerrar, 1500);
}

// v273: animaciones que corren cuando se ve la pantalla nueva (qué y cuánto duran).
function animaciones() { try { return document.getAnimations().filter(a => a.playState === 'running').slice(0, 4).map(a => {
  const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}, d = typeof t.duration === 'number' ? Math.round(t.duration) : '?';
  return (a.animationName || a.transitionProperty || 'animación') + ' en ' + desc(a.effect && a.effect.target) + ' ' + d + ' ms'; }); } catch (e) { return null; } }
/** v273: la app avisa cuánto tardó una parte de una pantalla (por ejemplo el armado de la lista de Canciones). */
export function medidorMarca(q, ms) { if (nav && puesto) nav.marcas.push(q + ' ' + Math.round(ms) + ' ms'); }
function pedidosDe(a) { return [...hechos.filter(x => x.t1 >= a.t0), ...[...enVuelo].map(x => ({ ...x, t1: null }))].map(x => x.a + ' '
  + (x.t >= a.t0 ? 'a los ' + Math.round(x.t - a.t0) : 'desde antes') + (x.t1 != null ? ', tardó ' + Math.round(x.t1 - x.t) + ' ms' + (x.motor || '') : ', sin terminar')); }
function accion(e) {
  const b = e.target.closest && e.target.closest('.pop.menu button, .askf button, .cbtn button, .tsheet button'); if (!b || !prendido()) return;
  if (acc) terminarAcc();
  const a = acc = { tipo: 'acc', hora: new Date().toISOString(), que: (b.textContent || '').trim().slice(0, 40), en: location.hash, t0: ahora(), dialogo: null, cambios: 0 };
  a.fin = setTimeout(terminarAcc, 15000); a.calma = setTimeout(terminarAcc, 2500);
}
function terminarAcc() { const a = acc; if (!a) return; acc = null; clearTimeout(a.fin); clearTimeout(a.calma);
  anotar({ tipo: 'acc', hora: a.hora, que: a.que, en: a.en, dialogo: a.dialogo, ultimo: a.ultimo ?? null, pedidos: pedidosDe(a), v: OPT.version() }); }
function cambioAcc(ms) { const a = acc; if (!a) return; const t = Math.round(ahora() - a.t0);
  if (a.dialogo == null && ms.some(m => [...m.addedNodes].some(x => x.nodeType === 1 && (x.matches('.askf, .tsheetw, [role=dialog], [role=alertdialog]') || x.querySelector('.askf, [role=dialog], [role=alertdialog]'))))) a.dialogo = t;
  a.ultimo = t; clearTimeout(a.calma); a.calma = setTimeout(() => { if (!enVuelo.size) terminarAcc(); else a.calma = setTimeout(terminarAcc, 8000); }, 1500); }

// v262: posición de la lista en cada cambio de pestaña (deslizando o tocando): al empezar, si se estaba moviendo y a qué
// velocidad, la guardada al salir, la de la copia, la real después de soltar y cada cambio en los 2 s siguientes (y quién).
let P = null, quien = null, tocando = false; const muestras = [];
const yy = () => Math.round(scrollY);
function velocidad() { const t = ahora(), L = muestras.filter(m => t - m[0] < 200); if (!L.length || t - L[L.length - 1][0] > 100) return 0;
  const a = L[0], b = L[L.length - 1]; return b[0] > a[0] ? Math.round((b[1] - a[1]) / (b[0] - a[0]) * 1000) : 0; }
/** La app avisa: 'gesto' (empieza un deslizamiento de costado), 'guardada' (posición que guardó al salir), 'copia' (la de la copia). */
export function medidorPos(q, v) {
  if (!puesto || !prendido()) return;
  if (q === 'gesto' || q === 'tocar') { const vel = velocidad();
    P = { tipo: 'pos', como: q === 'gesto' ? 'deslizar' : 'tocar', hora: new Date().toISOString(), de: location.hash, y0: yy(), vel, guardada: null, copia: null, real: null, cambios: [], t0: ahora() };
    const p = P, fin = ahora() + 5000;
    (function esperar() { if (P !== p) return; if (ahora() > fin) return terminar(p);
      if (location.hash === p.de || document.querySelector('.swpane')) return requestAnimationFrame(esperar);
      p.a = location.hash; p.real = yy(); p.tReal = Math.round(ahora() - p.t0); p.ult = p.real; p.mirar = ahora(); setTimeout(() => terminar(p), 2000); })();
  } else if (P && q === 'guardada') P.guardada = Math.round(v); else if (P && q === 'copia' && P.copia == null) P.copia = Math.round(v);
}
function terminar(p) { if (P !== p) return; P = null; delete p.t0; delete p.ult; delete p.mirar; anotar(p); }
function alMoverse() {
  const t = ahora(), y = yy(); muestras.push([t, y]); while (muestras.length && t - muestras[0][0] > 300) muestras.shift();
  const p = P; if (!p || !p.mirar || p.cambios.length >= 8 || Math.abs(y - p.ult) < 1) return;
  p.cambios.push(Math.round(t - p.mirar) + ' ms ' + p.ult + '→' + y + ' por ' + (quien && t - quien.t < 50 ? quien.f : tocando ? 'el dedo' : 'el navegador (impulso o cambio de alto)'));
  p.ult = y;
}

/** Se llama una vez al abrir la app. Solo engancha los observadores si está prendido. */
export function medidorIniciar(opt) {
  OPT = Object.assign(OPT, opt || {});
  if (prendido()) poner();
}
function poner() {
  if (puesto) return; puesto = true;
  const f0 = window.fetch;
  window.fetch = function (u, o) {
    const url = String(u && u.url || u);
    if (!/script\.google/.test(url)) return f0.apply(this, arguments);
    const b = o && typeof o.body === 'string' ? o.body : '', x = { a: (/"a":"(\w+)"/.exec(b) || /[?&]a=(\w+)/.exec(url) || [])[1] || '?', post: !!b, t: ahora() };
    enVuelo.add(x); return f0.apply(this, arguments).finally(() => { enVuelo.delete(x); x.t1 = ahora(); hechos.push(x); if (hechos.length > 30) hechos.shift(); if (nav) nav.fin = ahora();
      if (acc && !enVuelo.size) { clearTimeout(acc.calma); acc.calma = setTimeout(terminarAcc, 1500); } });
  };
  // v300: de lo que tardó un pedido, cuánto fue el motor y en qué (sus pasos de más de 100 ms).
  addEventListener('motor-ms', e => { const d = e.detail, x = hechos.filter(y => y.a === d.a && !y.motor).pop(), T = Object.entries(d.t || {}).filter(([, n]) => n > 100).map(([k, n]) => k + ' ' + n);
    if (x) x.motor = ' (motor ' + d.ms + (T.length ? ': ' + T.join(', ') : '') + ')'; });
  for (const m of ['pushState', 'replaceState']) { const h0 = history[m];
    history[m] = function (s, t, url) { const de = location.hash; const r = h0.apply(this, arguments); if (url != null) empezar(de, location.hash); return r; }; }
  let prev = location.hash;
  addEventListener('popstate', () => { empezar(prev, location.hash); });
  addEventListener('hashchange', e => { const de = new URL(e.oldURL).hash; if (!nav || nav.a !== location.hash) empezar(de, location.hash); });
  setInterval(() => { prev = location.hash; }, 200);
  const box = document.getElementById('app');
  if (box) new MutationObserver(ms => { cambioPantalla(ms); cambioAcc(ms); }).observe(box, { childList: true, subtree: true, characterData: true });
  // v273: la barra de arriba (título de Inicio, fuera de #app; se muestra u oculta con body[data-screen]): cuándo cambia.
  const barra = () => { if (nav && nav.barra == null) nav.barra = Math.round(ahora() - nav.t0); }, top = document.querySelector('header.top');
  if (top) new MutationObserver(barra).observe(top, { childList: true, subtree: true, characterData: true, attributes: true });
  new MutationObserver(barra).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  addEventListener('click', accion, { capture: true, passive: true });
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!nav) return; if (e.duration > 200) nav.largas.push(Math.round(e.duration));
    if (e.startTime >= nav.t0 - 50 && e.startTime <= nav.t0 + 1000 && nav.largas1.length < 6) nav.largas1.push(Math.round(e.startTime - nav.t0) + ':' + Math.round(e.duration)); })).observe({ type: 'longtask', buffered: false }); } catch (e) {}
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.interactionId) { toques.push(e); if (toques.length > 30) toques.shift(); } })).observe({ type: 'event', durationThreshold: 16, buffered: false }); } catch (e) {}
  for (const k of ['pointerdown', 'click', 'keydown', 'scroll', 'input']) addEventListener(k, () => { ultEv = { tipo: k, t: ahora() }; }, { capture: true, passive: true });
  addEventListener('scroll', alMoverse, { passive: true });
  addEventListener('touchstart', () => { tocando = true; }, { capture: true, passive: true });
  for (const k of ['touchend', 'touchcancel']) addEventListener(k, () => { tocando = false; }, { capture: true, passive: true });
  addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#tabbar a')) medidorPos('tocar'); }, { capture: true, passive: true });
  // Quién movió la lista: la función de la app que llamó a scrollTo/scrollBy (del nombre en la pila, si se puede).
  for (const m of ['scrollTo', 'scrollBy']) { const f0 = window[m];
    window[m] = function () { quien = { t: ahora(), f: m + ' desde ' + ((new Error().stack || '').split('\n').slice(2).map(l => (/at (\S+) \(/.exec(l) || [])[1]).find(Boolean) || '?') }; return f0.apply(this, arguments); }; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) oculto = Date.now(); else { oculto = Date.now() - oculto; volvio = ahora(); } });
}

const textoPos = r => [horaAr(r.hora), 'POSICIÓN ' + r.como + ' ' + (r.de || '-') + ' → ' + (r.a || '?'), 'al empezar ' + r.y0 + (r.vel ? ' (moviéndose a ' + r.vel + ' px/s)' : ' (quieta)'),
  'guardada ' + (r.guardada ?? '?'), r.copia != null ? 'copia ' + r.copia : '', 'real ' + (r.real ?? '?') + (r.tReal != null ? ' a los ' + r.tReal + ' ms' : ''),
  r.cambios.length ? 'después: ' + r.cambios.join(' / ') : 'sin cambios en 2 s'].filter(Boolean).join(' · ');
const textoAcc = r => [horaAr(r.hora), 'ACCIÓN "' + r.que + '" en ' + (r.en || '-'), r.dialogo != null ? 'diálogo a los ' + r.dialogo + ' ms' : 'sin diálogo nuevo',
  r.ultimo != null ? 'último cambio ' + r.ultimo + ' ms' : '', r.pedidos.length ? 'pedidos: ' + r.pedidos.join(' / ') : 'sin pedidos', r.v].filter(Boolean).join(' · ');
const texto = () => leer().map(r => r.tipo === 'pos' ? textoPos(r) : r.tipo === 'acc' ? textoAcc(r) : [horaAr(r.hora), (r.de || '-') + ' → ' + (r.a || '-'),
  r.toque ? 'toque→cuadro ' + r.toque.cuadro + ' ms (' + r.toque.tipo + ', esperó ' + r.toque.espera + ' ms para atenderse, ' + r.toque.antes + ' ms antes del cambio)' : '',
  'se ve ' + (r.visto ?? '?') + ' ms', 'último cambio ' + (r.ultimo ?? '?') + ' ms', r.barra != null ? 'barra de arriba a los ' + r.barra + ' ms' : '',
  r.marcas?.length ? r.marcas.join(', ') : '', r.anims?.length ? 'animaciones: ' + r.anims.join(', ') : '', r.largas1?.length ? 'tareas largas en el 1er s (a los:duración ms): ' + r.largas1.join(' ') : '', r.tardios?.length ? 'cambios tardíos: ' + r.tardios.join(' / ') : '',
  r.pedidos.length ? 'pedidos: ' + r.pedidos.join(', ') : 'sin pedidos', r.largas.length ? 'tareas largas: ' + r.largas.join('+') + ' ms' : '',
  r.guardando ? 'guardando: ' + r.guardando : '', r.fondo ? 'volvía de ' + r.fondo + ' s en segundo plano' : '', r.memoria != null ? 'memoria ' + r.memoria + ' MB' : '',
  r.sw ? 'SW esperando' : '', r.v].filter(Boolean).join(' · ')).join('\n');

/** Un pedido en el motor: "27-12 01:36:32 · aprobarCarga · 23,0 s · esperó 0,1 · candado 22,1 · planilla 3,1 · Drive 17,0 · avisos 1,2". */
const seg = n => (n / 1000).toFixed(1).replace('.', ',');
export const motorTexto = m => [horaAr(m.f), m.a, seg(m.ms) + ' s', ...[['esperó', m.e], ['candado', m.c], ['planilla', m.p], ['Drive', m.d], ['avisos', m.n], ['caché', m.k], ['releer Canciones', m.l]].filter(([, n]) => n >= 50).map(([k, n]) => k + ' ' + seg(n)), m.x ? 'error: ' + m.x : '', m.v].filter(Boolean).join(' · ');

/** Sección de Ajustes (solo Dueño). */
export const medidorHTML = () => `<section class="adm" id="medsec"><h3>Medidor (temporal)</h3>
  <label class="fila-aj"><input type="checkbox" role="switch" id="medon" aria-labelledby="medon-t" aria-describedby="medon-d"${prendido() ? ' checked' : ''}><span><b id="medon-t">Medir los cambios de pantalla</b><small id="medon-d" data-1r>Solo en este teléfono, últimos ${MAX}</small></span></label>
  <p class="hint" id="medn">Registros: ${leer().length}</p>
  <button type="button" class="rvbtn" id="medcp">Copiar registro</button><button type="button" class="rvbtn" id="medbo">Borrar registro</button>
  <button type="button" class="rvbtn" id="medmo">Tiempos del motor</button><div id="medml" aria-live="polite"></div></section>`;
export function medidorActivar() {
  const on = document.getElementById('medon'); if (!on) return;
  const n = () => { const p = document.getElementById('medn'); if (p) p.textContent = 'Registros: ' + leer().length; };
  on.onchange = () => { try { localStorage.setItem(K_ON, on.checked ? '1' : '0'); } catch (e) {} if (on.checked) poner(); else if (nav) { clearTimeout(nav.quieto); clearTimeout(nav.calma); nav = null; } };
  document.getElementById('medbo').onclick = () => { try { localStorage.removeItem(K_LOG); } catch (e) {} n(); };
  const copiar = async (t, b) => {
    try { await navigator.clipboard.writeText(t); }
    catch (x) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    const nom = b.textContent; b.textContent = 'Copiado'; setTimeout(() => { b.textContent = nom; }, 1500); };
  document.getElementById('medcp').onclick = async e => { await copiar(texto() || '(sin registros)', e.target); n(); };
  document.getElementById('medmo').onclick = async e => { const b = e.target, box = document.getElementById('medml'), p = t => { const x = document.createElement('p'); x.className = 'hint'; x.textContent = t; box.append(x); };
    b.disabled = true; box.textContent = ''; p('Cargando…');
    try { const L = await OPT.motor(), lentos = L.filter(m => m.ms > 10000); box.textContent = '';
      p(lentos.length ? 'De más de 10 s: ' + lentos.length : 'Ninguno de más de 10 s.'); lentos.slice(0, 20).forEach(m => p(motorTexto(m)));
      p('Últimos:'); L.slice(0, 20).forEach(m => p(motorTexto(m)));
      const c = document.createElement('button'); c.type = 'button'; c.className = 'rvbtn'; c.textContent = 'Copiar tiempos (' + L.length + ')'; c.onclick = () => copiar(L.map(motorTexto).join('\n'), c); box.append(c); }
    catch (x) { box.textContent = ''; p(x.message); }
    b.disabled = false; };
}
export const medidorTexto = texto;
