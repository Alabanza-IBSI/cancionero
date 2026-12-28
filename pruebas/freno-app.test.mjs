// v340: durante el pase el motor rechaza todo guardado y dice "Lo que estabas editando queda guardado en tu celular" (PASE_BORRADOR_,
// motor/Config.js). Acá se comprueba en cada editor que lo dice: guardar, rechazo, cerrar la app, abrirla y encontrar lo mismo.
// Motor simulado, datos inventados. Correr: node pruebas/freno-app.test.mjs
import { arrancar } from './app-comun.mjs';
const MSJ = 'Lo que estabas editando queda guardado en tu celular.', RECH = [], J = JSON.stringify;
const linea = (a, b) => ({ t: 'pair', segs: [['G', a], ['C', b]] });
const SONG = { id: 's1', titulo: 'Uno de prueba', tono: 'G', fuente: 'Uno de prueba [G].docx', lineas: [{ t: 'sec', v: 'Estrofa', tono: 'G' }, linea('Letra inventada ', 'uno')] };
const REVS = { cargas: [{ id: 'k1', titulo: 'Carga inventada', email: 'otro@x.com', nombre: 'Otro', fecha: '2026-12-20T10:00:00Z', estado: 'publicada', datos: { titulo: 'Carga inventada', tono: 'C' }, original: '[Coro]\nG     C\nLetra cargada' }], pedidos: [], sugerencias: [], planilla: [] };
const motor = a => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [SONG], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo inventado', fecha: '2031-03-02', director: 'Eva', canciones: [] }], personas: ['Eva', 'Benito'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: REVS, avisos: [], sesiones: [], borradores: [] };
  if (a === 'revisiones') return REVS;
  if (/^(crearReunion|editarReunion|publicar|editarCancion|aprobarCarga)$/.test(a)) { RECH.push(a); return { __err: { code: 'pase', error: 'Estamos trabajando en el cancionero: por un rato no se pueden guardar cambios. ' + MSJ } }; }
  return [];
};
const { limpio, cdp, S, ev, hasta, pausa, abrir, sesion, URL0, fin } = await arrancar(motor, 'freno');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); };
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`), tocar = async s => { await hasta(`!!document.querySelector(${J(s)})`); await quieto(); await ev(`document.querySelector(${J(s)}).click(); true`); };
const poner = (s, v) => ev(`(() => { const e = document.querySelector(${J(s)}); e.value = ${J(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const val = s => ev(`[...document.querySelectorAll(${J(s)})].map(e => e.value).join('|')`);
const rechazo = async a => { await hasta(`document.body.innerText.includes(${J(MSJ)})`); ok(RECH.includes(a), 'no se pidió ' + a); };
const reabrir = async () => { await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await hasta(`location.pathname === '/privacidad.html'`); await cdp('Page.navigate', { url: URL0 }, S); await hasta(`location.hash === '#/inicio' && !document.querySelector('.esq')`, 20000); await quieto(); };
const escribir = async t => { await hasta(`!!document.querySelector('[data-tx="0"]')`); await ev(`(() => { const e = document.querySelector('[data-tx="0"]'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); return true; })()`); await cdp('Input.insertText', { text: t }, S); };
const empezar = async h => { await limpio(); await sesion('duenio', { email: 'yo@x.com', perfilOk: true }); await abrir(h); };
const CASOS = {
  'Nueva reunión': async () => { await empezar('#/reuniones/nueva'); await hasta(`!!document.querySelector('#fk')`); await poner('#fd', '2031-04-06'); await poner('#fn', 'Reunión inventada'); await poner('#fk', '4821'); await tocar('#f .primary'); await rechazo('crearReunion'); await pausa(700);
    await reabrir(); await tocar('.seguir .segir'); await hasta(`!!document.querySelector('#fk')`); ok(await val('#fd, #fn') === '2031-04-06|Reunión inventada', 'Nueva reunión: ' + await val('#fd, #fn')); },
  'Editar reunión': async () => { await empezar('#/reunion/r1'); await tocar('[data-mode="m"]'); await tocar('#ed'); await tocar('[data-re="datos"]'); await hasta(`!!document.querySelector('#drn')`); await poner('#drn', 'Nombre cambiado'); await tocar('#edsi'); await hasta(`location.hash === '#/reunion/r1/editar'`); await tocar('#edsi'); await rechazo('editarReunion'); await pausa(700);
    await reabrir(); await tocar('.seguir .segir'); await tocar('[data-re="datos"]'); await hasta(`!!document.querySelector('#drn')`); ok(await val('#drn') === 'Nombre cambiado', 'Editar reunión: ' + await val('#drn')); },
  'Corregir canción': async () => { await empezar('#/cancion/s1/m'); await tocar('#edm'); await tocar('#cg-rec'); await tocar('#cg-corr'); await escribir('\nrenglón nuevo'); const v = await val('[data-tx]'); await tocar('#cg-pub'); await tocar('#cg-pres #y, .cgfin #y'); await rechazo('editarCancion');
    await reabrir(); await tocar('.seguir .segir'); await hasta(`!!document.querySelector('[data-tx="0"]')`); ok(/renglón nuevo/.test(v) && await val('[data-tx]') === v, 'Corregir canción'); },
  'Corregir y aprobar': async () => { await empezar('#/ajustes/revisiones'); await tocar('[data-cor]'); await tocar('#cg-rec'); await tocar('#cg-corr'); await escribir('\nmás'); const v = await val('[data-tx]'); await tocar('#cg-pub'); await rechazo('aprobarCarga');
    await reabrir(); await tocar('.seguir .segir'); await hasta(`!!document.querySelector('[data-tx="0"]')`); ok(/más/.test(v) && await val('[data-tx]') === v, 'Corregir y aprobar'); },
  'Cargar canción': async () => { await empezar('#/canciones/cargar'); await hasta(`!!document.querySelector('#cg-todo')`); await poner('#cg-titulo', 'Canción inventada'); await poner('#cg-tono', 'C'); await poner('#cg-todo', '[Coro]\nG     C\nLetra inventada'); await tocar('#cg-rec'); await tocar('#cg-pub'); await rechazo('publicar');
    await reabrir(); await ev(`location.hash = '#/canciones/cargar'; true`); await hasta(`!!document.querySelector('#cg-titulo')`); ok(await val('#cg-titulo') === 'Canción inventada' && /Letra inventada/.test(await val('#cg-todo, [data-tx]')), 'Cargar canción: ' + await val('#cg-titulo')); },
};
for (const n in CASOS) try { await CASOS[n](); } catch (e) { fallas.push(n + ': ' + String(e.message || e).slice(0, 250) + ' · ' + String(await ev('location.hash + " " + document.body.innerText.slice(0, 300)').catch(() => ''))); }
await fin(); console.log(`freno-app: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); if (fallas.length) process.exit(1);
