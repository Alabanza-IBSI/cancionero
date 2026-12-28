// v296: las descripciones y ayudas marcadas con data-1r entran en UN renglón (SPEC §0), sin cortarse con "…", a 360, 375 y
// 412 px. Recorre las pantallas y los diálogos que las tienen, contra un motor simulado; la elección Cantante/Músico, además,
// con todos los temas (cada uno con su letra). CAPTURAS=<carpeta> guarda la elección y Ajustes.
// v297: además saca del código TODOS los textos marcados (data-1r en el HTML y /*1r X*/ delante de los que no llevan
// etiqueta propia: preguntas, avisos, errores) y mide cada uno en su lugar (X, ver LUGAR), con datos de ejemplo (EJEMPLO).
// Correr: node pruebas/un-renglon.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
import { defArr } from '../js/songs.js';

const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 6).map((s, i) => ({ ...s, id: 'c' + i }));
const REU = { id: 'r1', nombre: 'Domingo 27-12-2027', fecha: '2027-12-27', director: 'Benito', banda: [], canciones: SONGS.slice(0, 3).map((s, i) => ({ pid: 'p' + i, id: s.id, tono: s.tono || 'G', quien: 'Benito', arr: defArr(s) })) };
const PERFIL = { nombre: 'Leandro', opciones: ['Voz', 'Piano'], instrumentos: ['Voz'], google: 'Leandro', disponible: true, ok: true, noSoy: [], pidio: [] };
const REV = { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
// "Ya existe (intérprete)…" de Cargar canción: corto, largo, varios y sin intérprete. v301: entero, aunque ocupe dos renglones.
for (const [t, ...I] of [['Prueba corta', 'Ana'], ['Prueba larga', 'Orquesta y Coro Inventado de la Ciudad'], ['Prueba varias', 'Ana', 'Conjunto Inventado', 'Otro Conjunto'], ['Prueba sola', '']])
  I.forEach((interprete, k) => SONGS.push({ ...SONGS[0], id: `v${SONGS.length}${k}`, titulo: t, interprete }));
let preguntar = false, ocupado = false, rol = 'duenio';
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia de prueba' }, canciones: SONGS, historial: [], reuniones: [REU], personas: ['Benito', 'Celia'] }
  : a === 'cuenta' ? { email: 'd@x.com', rol, sid: 'a', celulares: 0, perfil: { ...PERFIL, disponible: !ocupado, ...(preguntar ? { preguntarAvisos: true } : {}) }, revisiones: REV, avisos: ocupado ? ['a1', 'a2'].map(id => ({ id, quien: 'Ada', que: 'dato', campo: 'bpm', antes: '70', despues: '72', titulo: 'Una canción', fecha: new Date().toISOString(), leido: false })) : [], sesiones: [], borradores: [] }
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
// Lugar de cada texto: el HTML donde se ve, con @ en su lugar.
const LUGAR = {
  F: '<section class="adm"><label class="fila-aj"><input type="checkbox" role="switch"><span><b>X</b><small>@</small></span></label></section>',
  N: '<ul class="ctas avs"><li class="nuevo"><div class="ctan"><b>X</b><span>@</span></div></li></ul>', M: '<p class="meta">@</p>', H: '<p class="hint">@</p>', A: '<section class="adm"><p class="hint">@</p></section>',
  P: '<div class="faltan"><p>@</p><button class="faltanx">✕</button></div>', V: '<p class="empty">@</p>', C: '<section class="adm"><p class="soyc">@</p></section>', S: '<div class="tsheet"><p>@</p></div>',
  SH: '<div class="tsheet"><form class="form"><p class="hint">@</p></form></div>', Q: '<div class="askf confirm"><p class="cq">@</p><div class="cbtn"><button class="neutro">Cancelar</button></div></div>',
  D: '<div class="askf"><div><p class="dlgt">X</p><p class="dlga">@</p></div></div>', K: '<section class="adm"><p class="cpmsg">@</p></section>', E: '<p class="err">@</p>', O: '<p class="note">@</p>', T: '<div class="toast"><span class="tm">@</span><button class="tok">OK</button></div>' };
const CLASE = { hint: 'A', meta: 'M', cq: 'Q', dlga: 'D', cpmsg: 'K', err: 'E', empty: 'V', note: 'O', soyc: 'C' };
// Lo que va dentro de ${…}: un ejemplo por expresión. Una nueva sin ejemplo hace fallar la prueba.
const EJEMPLO = [[/nombre|quien|^esc\((x\.)?n\)/, 'Ana'], [/alSes/, 'al'], [/encabezadoSes/, 'Domingo 27-12-2026'], [/[tT]itulo|NOMBRES_VISTOS/, '“Cordero de Dios”'], [/fechaHora/, '20-12 07:00'], [/^dia$/, 'del 27-12-2026'],
  [/eleg|tono/i, 'G'], [/^dice$/, 'A → B'], [/^esc\(i\)$/, 'Piano'], [/partes/, '12 partes'], [/aparece/, '12 reuniones'], [/cambio/, 'los 12 cambios'], [/'una'/, 'las 12'], [/motivo/, 'INTERNAL'], [/importadas/, 'Canciones importadas el 20-12-2026'], [/^MAX$/, '300'], [/capo|pendientes/, '12']];
// Un texto puede tener ${…} con llaves y comillas adentro: se leen contando llaves.
const llenar = t => { let o = ''; for (let i = 0; i < t.length;) { if (!t.startsWith('${', i)) { o += t[i++]; continue; }
  let n = 1, j = i + 2; for (; n; j++) n += t[j] === '{' ? 1 : t[j] === '}' ? -1 : 0;
  const x = t.slice(i + 2, j - 1), e = EJEMPLO.find(([r]) => r.test(x)); if (!e) throw new Error('sin ejemplo para ${' + x + '}: ' + t); o += e[1]; i = j; }
  return o.replace(/““|””/g, c => c[0]); };
async function marcados() {
  const L = [];
  for (const f of ['app', 'medidor', 'apidatasource']) { const src = await readFile(join(RAIZ, `js/${f}.js`), 'utf8');
    for (const m of src.matchAll(/\/\*1r (\w+)\*\/\s*(['`])(.*?)\2/g)) L.push([m[1], llenar(m[3])]);
    for (const m of src.matchAll(/<(p|small|span)((?: [\w-]+(?:="[^"]*")?)*) data-1r(?:="(\w+)")?>(.*?)<\/\1>/g)) {
      if (/\/\*1r|resumen(Aj|Ed|Cta)|esc\(msg\)|\$\{mias/.test(m[4])) continue;   // los marca cada opción, o los mira el recorrido
      const c = (/class="(\w+)/.exec(m[2]) || [])[1];
      L.push([m[3] || CLASE[c] || { small: 'F', span: 'N', p: 'S' }[m[1]], llenar(m[4])]); } }
  return L; }
const elegir = ['Solo la letra, grande', 'Letra y acordes'];

try {
  for (const w of [360, 375, 412]) {
    await limpio(); await pantalla(w, false); await sesion('duenio', { email: 'd@x.com', nombre: 'Leandro', perfilOk: true });
    await abrir('#/reunion/r1'); await revisar(`${w} · reunión, cómo vas a estar`, ...elegir, 'Vale para toda la reunión.'); await foto(`elegir-reunion-${w}`);
    await abrir('#/cancion/c0'); await revisar(`${w} · canción, cómo la vas a usar`, ...elegir); await foto(`elegir-cancion-${w}`);
    for (const [h, ...t] of [['#/ajustes', 'Leandro · Dueño', 'Zafiro', 'Sin revisiones pendientes', 'Link por 7 días'], ['#/ajustes/perfil', 'Así te ven los demás.'],
      ['#/ajustes/pantalla', 'Solo en este dispositivo.', 'Al tocar otro'], ['#/ajustes/usuarios', 'Tocá una cuenta', 'En 12 bandas · cargó 34 canciones'], ['#/ajustes/directores', 'Los nombres para elegir'],
      ['#/ajustes/dispositivos', 'Donde entraste'], ['#/ajustes/registro/reuniones', 'Reuniones desde que'], ['#/canciones/cargar', 'Todo opcional.']]) { await abrir(h); await revisar(`${w} · ${h}`, ...t); if (h === '#/ajustes') await foto(`ajustes-${w}`); }
    await abrir('#/canciones/cargar'); await revisar(`${w} · Cargar canción, al pie`, 'Queda aprobada al publicar');
    for (const [t, frase] of [['Prueba corta', 'Ya existe (Ana). ¿Otra versión? Poné intérprete.'], ['Prueba larga', 'Ya existe (Orquesta y Coro Inventado de la Ciudad). ¿Otra versión? Poné intérprete.'],
      ['Prueba varias', 'Ya existe (Ana, Conjunto Inventado, Otro Conjunto). ¿Otra versión? Poné intérprete.'], ['Prueba sola', 'Ya existe. ¿Otra versión? Poné intérprete.']]) {
      await ev(`(() => { const i = document.querySelector('#cg-titulo'); i.value = ${JSON.stringify(t)}; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      await hasta(`document.querySelector('#cg-ver').textContent === ${JSON.stringify(frase)}`); if (t === 'Prueba larga') await foto(`ya-existe-${w}`);
      ok(`${w} · ${t}: entero, en dos renglones como mucho`, await ev(`(() => { const p = document.querySelector('#cg-ver'), r = document.createRange(); r.selectNodeContents(p);
        return p.scrollWidth <= p.clientWidth && p.scrollHeight <= p.clientHeight && getComputedStyle(p).whiteSpace !== 'nowrap' && new Set([...r.getClientRects()].map(x => Math.round(x.top))).size <= 2; })()`)); }
    // Editar reunión, el diálogo de notificaciones y la clave (a un Usuario).
    await modo(); await abrir('#/reunion/r1'); await tocar('#ed'); await revisar(`${w} · Editar reunión`, 'Dirige Benito', REU.canciones.length + ' canciones', 'Sin integrantes', 'Sin playlist');
    await tocar('[data-re="banda"]'); await revisar(`${w} · Editar reunión, Banda`, 'Quién toca en esta reunión.');
    preguntar = true; await ev(`localStorage.removeItem('cancionero.cta'); true`); await abrir('#/inicio'); await revisar(`${w} · ¿Activar notificaciones?`, 'Te avisamos cuando'); preguntar = false;
    rol = 'usuario'; await limpio(); await sesion(rol, { email: 'd@x.com', nombre: 'Leandro', perfilOk: true }); await modo();
    await abrir('#/reunion/r1'); await tocar('#ed'); await revisar(`${w} · clave del director`, 'Los 4 números'); await abrir('#/canciones/cargar'); await revisar(`${w} · Cargar canción, al pie (Usuario)`, 'Se ve ya como “sin revisar”'); rol = 'duenio';
  }
  // Todos los marcados del código, cada uno en su lugar.
  const L = await marcados(); ok(`${L.length} textos marcados en el código`, L.length >= 120);
  rol = 'duenio';
  for (const w of [360, 375, 412]) {
    await limpio(); await pantalla(w, false); await sesion('duenio', { email: 'd@x.com', nombre: 'Leandro', perfilOk: true });
    ocupado = true; await abrir('#/ajustes'); await revisar(`${w} · Ajustes, no disponible y con avisos`, 'Desactivadas · No disponible · 2 nuevos'); ocupado = false;
    const M = await ev(`document.fonts.ready.then(() => ${JSON.stringify(L.map(([c, t]) => [LUGAR[c].replace('@', () => `<i data-z style="font-style:inherit">${t}</i>`), t]))}.filter(([h]) => {
      const d = document.createElement('div'); d.innerHTML = h; document.querySelector('#app').append(d);
      const z = d.querySelector('[data-z]'), r = document.createRange(), T = []; r.selectNodeContents(z);
      for (const x of r.getClientRects()) { const m = (x.top + x.bottom) / 2; if (x.width > 1 && !T.some(y => Math.abs(y - m) < 9)) T.push(m); }
      const p = z.parentElement, mal = T.length !== 1 || p.scrollWidth > p.clientWidth + 1; d.remove(); return mal; }).map(x => x[1]))`);
    ok(`${w} · marcados en el código${M.length ? ' · NO ENTRAN: ' + M.join(' | ') : ''}`, !M.length); }
  await pantalla(360, false);
  for (const e of await ev('Object.keys(TEMAS)')) {
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ estilo: ${JSON.stringify(e)} }))`);
    await abrir('#/reunion/r1'); await revisar(`360 · tema ${e}, cómo vas a estar`, ...elegir); }
  // El control detecta: el mismo lugar con el texto viejo no pasa.
  await ev(`document.querySelector('.mode small').textContent = 'Canto: solo la letra, grande'`);
  ok('con el texto de antes, el control falla', (await mirar()).some(x => x.mal));
} catch (e) { ok(e.stack, false); }
await fin(); console.log(mal ? `${mal} MAL` : 'TODO OK'); process.exit(mal ? 1 : 0);
