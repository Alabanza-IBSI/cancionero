// v350: "Actualizar" pregunta "Tenés cambios sin guardar" siempre que haya algo sin guardar (antes, solo en reuniones y al corregir una
// canción) y no pregunta si no hay nada. Actualizar igual deja la carga escrita en el celular. Reuniones y corregir: borrador-reunion y
// seguir-editando. Service workers de verdad, motor simulado, datos inventados. Correr: node pruebas/actualizar-pregunta.test.mjs
import { arrancar, SITIO } from './app-comun.mjs';
const V = 900; let ver = V; const J = JSON.stringify;
SITIO.cambia = (p, b) => /sw\.js$/.test(p) ? String(b).replace(/VERSION = 'v\d+-/, `VERSION = 'v${ver}-`).replace(/GRANDES = \{[^}]*\}/, `GRANDES = { beta: ${ver}, alpha: ${ver} }`) : b;
const SONG = { id: 's1', titulo: 'Uno de prueba', tono: 'G', fuente: 'Uno de prueba [G].docx', lineas: [{ t: 'sec', v: 'Estrofa', tono: 'G' }, { t: 'pair', segs: [['G', 'Letra inventada ']] }] };
const PERFIL = { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz', 'Bajo'], google: 'Yo', ok: true, parecidos: [] };
const BORR = { id: 'b1', titulo: 'Borrador inventado', fecha: '2026-12-20T10:00:00Z', datos: { titulo: 'Borrador inventado', tono: 'G' }, original: '[Coro]\nG\nletra', texto: '[Coro]\nG\nletra' };
const motor = (a, b) => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: [SONG, { ...SONG, id: 's2', titulo: 'Dos de prueba' }], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Eva', canciones: [{ pid: 'p1', id: 's1', tono: 'G', quien: 'Eva', arr: [] }] }], personas: ['Eva'] }
  : a === 'cuenta' ? { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: PERFIL, revisiones: { cargas: [], pedidos: [], sugerencias: [], planilla: [] }, avisos: [], sesiones: [], borradores: [BORR] } : a === 'misBorradores' ? (b.id ? BORR : [BORR]) : [];
const { limpio, cdp, S, ev, hasta, pausa, abrir, sesion, txt, fin } = await arrancar(motor, 'pregunta');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); };
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`), hay = s => hasta(`!!document.querySelector(${J(s)})`), tocar = async s => { await hay(s); await quieto(); await ev(`document.querySelector(${J(s)}).click(); true`); };
const poner = async (s, v) => { await hay(s); await ev(`(() => { const e = document.querySelector(${J(s)}); e.value = ${J(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); };
const ir = async h => { await ev(`location.hash = ${J(h)}; true`); await quieto(); await pausa(200); };
const PREG = `.tsheetw:not(.cierra) #cs-t`, CARTEL = '#toast:not([hidden]) .tac';
// Toca Actualizar: con algo escrito, pregunta y "Seguir editando" deja todo igual y vuelve el cartel.
const pregunta = async n => { await tocar(CARTEL); await hay(PREG); ok(J(await txt('#cs-t')) === '["Tenés cambios sin guardar"]', n); await tocar('#csno'); await hasta(`!document.querySelector('#cs-t')`); await hay(CARTEL); ok(await ev('window.__marca') === 1, n + ': recargó'); };
// Sin nada escrito: actualiza derecho. Para no recargar en cada caso, se corta el pedido al service worker.
const derecho = async n => { await ev(`window.__act = 0; ServiceWorker.prototype.postMessage = function (m, ...r) { if (m === 'activar') { window.__act++; return; } return window.__pm.call(this, m, ...r); }; true`);
  await tocar(CARTEL); await pausa(250); ok(await ev(`window.__act === 1 && !document.querySelector('#cs-t')`), n + ': tenía que actualizar sin preguntar'); await cartel(); };
const cartel = async () => { ver++; await ev(`navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => true)`); await hasta(`!!document.querySelector(${J(CARTEL)})`, 20000); };
let paso = '';
try {
  await limpio(); await sesion('duenio', { perfilOk: true }); await abrir('#/canciones'); await hasta('!!navigator.serviceWorker.controller', 20000); await ev('window.__marca = 1; window.__pm = ServiceWorker.prototype.postMessage; true'); await cartel();
  paso = 'cartel'; await quieto(); ok(await ev(`(() => { const [a, b] = ['.tok', '.tac'].map(s => document.querySelector('#toast ' + s).getBoundingClientRect()), t = document.querySelector('#toast').getBoundingClientRect(); return a.width === b.width && a.height === b.height && a.height >= 44 && a.top === b.top && Math.abs((a.left - t.left) - (t.right - b.right)) < 1 && t.left === innerWidth - t.right; })()`), 'cartel: botones iguales y centrado');
  ok(J(await txt('#toast button')) === '["Ahora no","Actualizar"]', 'cartel: botones'); await tocar('#toast .tok'); await hasta(`document.querySelector('#toast').hidden`); await pausa(400); ok(await ev(`document.querySelector('#toast').hidden && window.__marca === 1`), 'Ahora no: lo cierra'); await cartel();
  paso = 'buscar'; await poner('#q', 'uno'); await derecho('una búsqueda');
  for (const [n, h, listo] of [['ficha', '#/cancion/s1/m', '#edm'], ['Mi perfil', '#/ajustes/perfil', '#pfn'], ['Nueva reunión', '#/reuniones/nueva', '#fk'], ['Directores', '#/ajustes/directores', '#dra, #app'], ['Cargar, vacía', '#/canciones/cargar', '#cg-todo']]) { paso = n + ' sin tocar'; await ir(h); await hay(listo); await derecho(n + ' sin tocar'); }
  paso = 'Editar reunión'; const editar = async (k, listo) => { await ir('#/reunion/r1'); if (await ev(`!!document.querySelector('[data-mode="m"]')`)) await tocar('[data-mode="m"]'); await tocar('#ed'); await tocar(`[data-re="${k}"]`); await hay(listo); await quieto(); };
  for (const [k, l] of [['datos', '#drn'], ['canciones', '#mb']]) { await editar(k, l); await derecho('Editar reunión, ' + k + ' sin tocar'); }
  paso = 'Cargar'; await ir('#/canciones/cargar'); await poner('#cg-titulo', 'Escrita'); await pregunta('Cargar canción'); await ir('#/canciones'); await derecho('la carga escrita, desde otra pantalla');
  paso = 'borrador'; await ir('#/canciones/borradores'); await tocar('[data-b]'); await hasta(`!!document.querySelector('.cgask, .askf #y, #cg-todo')`); if (await ev(`!!document.querySelector('.askf #y')`)) await tocar('.askf #y'); await hay('#cg-bdel'); await derecho('borrador sin cambios'); await poner('#cg-titulo', 'Cambiado'); await pregunta('borrador cambiado');
  paso = 'Mi perfil'; await ir('#/ajustes/perfil'); await poner('#pfn', 'Otro nombre'); await pregunta('Mi perfil, nombre'); await poner('#pfn', 'Yo'); await derecho('Mi perfil, como estaba'); await tocar('#iadd'); await tocar('.iop'); await pregunta('Mi perfil, instrumentos');
  paso = 'clave sola'; await ir('#/reuniones/nueva'); await poner('#fk', '48'); await pregunta('Nueva reunión, solo la clave'); await poner('#fk', ''); await ir('#/reuniones');
  paso = 'medley'; await editar('canciones', '#mb'); await tocar('#mb'); await poner('#mbq', 'dos'); await tocar('#mbs button'); await hay('#mbl li'); await pregunta('medley a medio armar');
  paso = 'nota'; await tocar('#nn'); await poner('#htx', 'una nota'); await pregunta('nota a medio escribir'); await ev(`document.querySelector('.tsheetw .veil')?.click(); true`); await pausa(400); await tocar('#mbc'); await ir('#/reunion/r1');
  paso = 'Actualizar igual'; await ir('#/canciones/cargar'); await hay('#cg-titulo'); await poner('#cg-titulo', 'Queda escrita'); await ev('ServiceWorker.prototype.postMessage = window.__pm; true'); await tocar(CARTEL); await hay(PREG); await tocar('#cssi');
  await hasta(`!window.__marca && document.querySelector('#cg-titulo')?.value === 'Queda escrita'`, 20000); ok(true);
} catch (e) { fallas.push(paso + ': ' + String(e.message || e).slice(0, 300) + ' · ' + await ev('location.hash + " " + document.body.innerText.slice(-500)').catch(() => '')); }
await fin(); console.log(`actualizar-pregunta: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); process.exit(fallas.length ? 1 : 0);
