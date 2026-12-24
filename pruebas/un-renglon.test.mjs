// v296: las descripciones y ayudas marcadas con data-1r entran en UN renglón (SPEC §0), sin cortarse con "…", a 360, 375 y
// 412 px. Recorre las pantallas y los diálogos que las tienen, contra un motor simulado; la elección Cantante/Músico, además,
// con todos los temas (cada uno con su letra). CAPTURAS=<carpeta> guarda la elección y Ajustes.
// Correr: node pruebas/un-renglon.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
import { defArr } from '../js/songs.js';

const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 6).map((s, i) => ({ ...s, id: 'c' + i }));
const REU = { id: 'r1', nombre: 'Domingo 27-12-2027', fecha: '2027-12-27', director: 'Benito', banda: [], canciones: SONGS.map((s, i) => ({ pid: 'p' + i, id: s.id, tono: s.tono || 'G', quien: 'Benito', arr: defArr(s) })) };
const PERFIL = { nombre: 'Leandro', opciones: ['Voz', 'Piano'], instrumentos: ['Voz'], google: 'Leandro', disponible: true, ok: true, noSoy: [], pidio: [] };
const REV = { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
let preguntar = false, rol = 'duenio';
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia de prueba' }, canciones: SONGS, historial: [], reuniones: [REU], personas: ['Benito', 'Celia'] }
  : a === 'cuenta' ? { email: 'd@x.com', rol, sid: 'a', celulares: 0, perfil: { ...PERFIL, ...(preguntar ? { preguntarAvisos: true } : {}) }, revisiones: REV, avisos: [], sesiones: [], borradores: [] }
  : a === 'perfil' ? PERFIL : a === 'revisiones' ? REV : a === 'miRol' ? { email: 'd@x.com', rol }
  : a === 'cuentas' ? [{ c: 'cc', email: 'celia@x.com', nombre: 'Celia', rol: 'usuario', instrumentos: ['Voz'], bandas: 12, cargadas: 34 }]
  : a === 'directores' ? [{ n: 'Benito', reuniones: 3, registro: 12 }] : a === 'miRegistro' ? { persona: 'Leandro', canciones: [], reuniones: [] }
  : /^(sesiones|avisos|pedidos|misPedidosLink|misCargas|misBorradores|bandaOpciones)$/.test(a) ? [] : {};

const { limpio, ev, hasta, abrir, foto, pantalla, sesion, fin } = await arrancar(motor, 'renglon');
let mal = 0;
const ok = (n, v) => { if (!v) mal++; console.log(`${v ? 'ok ' : 'MAL'} ${n}`); };
// Textos marcados a la vista, y cuáles ocupan más de un renglón o quedan cortados.
const mirar = () => ev(`document.fonts.ready.then(() => [...document.querySelectorAll('[data-1r]')].filter(e => e.getClientRects().length).map(e => {
  const r = document.createRange(); r.selectNodeContents(e); const T = [];
  for (const x of r.getClientRects()) { const m = (x.top + x.bottom) / 2; if (x.width > 1 && !T.some(y => Math.abs(y - m) < 9)) T.push(m); }
  return { t: e.textContent.trim(), mal: T.length !== 1 || e.scrollWidth > e.clientWidth + 1 }; }))`);
const revisar = async (donde, ...textos) => {
  for (const t of textos) await hasta(`[...document.querySelectorAll('[data-1r]')].some(e => e.getClientRects().length && e.textContent.includes(${JSON.stringify(t)}))`);
  const L = await mirar(), M = L.filter(x => x.mal).map(x => x.t);
  ok(`${donde}: ${L.length} en un renglón${M.length ? ' · NO ENTRAN: ' + M.join(' | ') : ''}`, L.length && !M.length); };
const tocar = async s => { await hasta(`!!document.querySelector('${s}')`); await ev(`document.querySelector('${s}').click(); true`); };
const modo = () => ev(`localStorage.setItem('cancionero:prefs', '{"modos":{"r1":"m"}}'); true`);
const elegir = ['Solo la letra, grande', 'Letra y acordes'];

try {
  for (const w of [360, 375, 412]) {
    await limpio(); await pantalla(w, false); await sesion('duenio', { email: 'd@x.com', nombre: 'Leandro', perfilOk: true });
    await abrir('#/reunion/r1'); await revisar(`${w} · reunión, cómo vas a estar`, ...elegir, 'Vale para toda la reunión.'); await foto(`elegir-reunion-${w}`);
    await abrir('#/cancion/c0'); await revisar(`${w} · canción, cómo la vas a usar`, ...elegir); await foto(`elegir-cancion-${w}`);
    for (const [h, ...t] of [['#/ajustes', 'Leandro · Dueño', 'Zafiro', 'Sin revisiones pendientes', 'Link por 7 días'], ['#/ajustes/perfil', 'Así te ven los demás.'],
      ['#/ajustes/pantalla', 'Solo en este dispositivo.', 'Al tocar otro'], ['#/ajustes/usuarios', 'Tocá una cuenta', 'En 12 bandas · cargó 34 canciones'], ['#/ajustes/directores', 'Los nombres para elegir'],
      ['#/ajustes/dispositivos', 'Donde entraste'], ['#/ajustes/registro/reuniones', 'Reuniones desde que'], ['#/canciones/cargar', 'Todo opcional.']]) { await abrir(h); await revisar(`${w} · ${h}`, ...t); if (h === '#/ajustes') await foto(`ajustes-${w}`); }
    // Editar reunión, el diálogo de notificaciones y la clave (a un Usuario).
    await modo(); await abrir('#/reunion/r1'); await tocar('#ed'); await revisar(`${w} · Editar reunión`, 'Dirige Benito', SONGS.length + ' canciones', 'Sin integrantes', 'Sin playlist');
    await tocar('[data-re="banda"]'); await revisar(`${w} · Editar reunión, Banda`, 'Quién toca en esta reunión.');
    preguntar = true; await ev(`localStorage.removeItem('cancionero.cta'); true`); await abrir('#/inicio'); await revisar(`${w} · ¿Activar notificaciones?`, 'Te avisamos cuando'); preguntar = false;
    rol = 'usuario'; await limpio(); await sesion(rol, { email: 'd@x.com', nombre: 'Leandro', perfilOk: true }); await modo();
    await abrir('#/reunion/r1'); await tocar('#ed'); await revisar(`${w} · clave del director`, 'Los 4 números'); rol = 'duenio';
  }
  await pantalla(360, false);
  for (const e of await ev('Object.keys(TEMAS)')) {
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ estilo: ${JSON.stringify(e)} }))`);
    await abrir('#/reunion/r1'); await revisar(`360 · tema ${e}, cómo vas a estar`, ...elegir); }
  // El control detecta: el mismo lugar con el texto viejo no pasa.
  await ev(`document.querySelector('.mode small').textContent = 'Canto: solo la letra, grande'`);
  ok('con el texto de antes, el control falla', (await mirar()).some(x => x.mal));
} catch (e) { ok(e.stack, false); }
await fin(); console.log(mal ? `${mal} MAL` : 'TODO OK'); process.exit(mal ? 1 : 0);
