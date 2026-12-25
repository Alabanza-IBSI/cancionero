// v307: ensayo de la reunión. Toques reales a 375 y 412 px, claro y oscuro (y sin cortes a 360).
// - Datos → Ensayo: día con el calendario y hora con la hoja propia (24 h, de a 5 minutos): tamaño fijo, nada se mueve al tocar.
// - Avisos: los tres de siempre marcados; desmarcar, sumar personalizados (días a una hora, horas antes) y el tope de 5.
// - Se guarda con el Guardar de Editar, en el pedido de la reunión; se ve debajo de "Dirige …" en un renglón; se borra.
// CAPTURAS=<carpeta>. Correr: node pruebas/ensayo.test.mjs
import { arrancar } from './app-comun.mjs';
let R; const copia = x => JSON.parse(JSON.stringify(x));
const reiniciar = () => { R = { id: 'r1', nombre: 'Domingo 27-12-2026', fecha: '2026-12-27', director: 'Celia', canciones: [], banda: [{ n: 'Ana', c: '', i: ['Voz'] }] }; };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [copia(R)], personas: ['Celia', 'Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'editarReunion') { const { bandaBase, privOk, clave, ...c } = b.cambios; Object.keys(c).forEach(k => { if (c[k] === null) delete R[k]; else R[k] = c[k]; }); return copia(R); }
  if (a === 'adminReunion') return { reunion: copia(R), historial: [] };
  return [];
};
reiniciar();
const A = await arrancar(motor, 'ensayo'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); }, igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`);
const toque = async sel => { const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [r] }, S); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await quieto(); await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center' }); true`); await pausa(100); await toque(sel); await pausa(120); };
const H = '.tsheetw:not(.cierra)', enRuta = h => hasta(`location.hash === '#/reunion/r1${h}'`), sinHoja = () => hasta(`!document.querySelector('.tsheetw')`), val = s => ev(`document.querySelector('${s}').value`);
// Todo lo de la hoja: lugar y tamaño. Con cualquier toque tiene que dar lo mismo.
const lugar = () => ev(`JSON.stringify([...document.querySelectorAll('${H} .tsheet, ${H} .tsheet h3, ${H} .horat, ${H} h4, ${H} button')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }))`);
const entera = () => ev(`(() => { const h = [...document.querySelectorAll('${H} .tsheet')].pop(); return h.getBoundingClientRect().top >= 0 && h.scrollHeight <= h.clientHeight && h.scrollWidth <= h.clientWidth && [...h.querySelectorAll('button')].filter(b => b.offsetParent).every(b => b.getBoundingClientRect().height >= 40); })()`);
const elegirHora = async (campo, h, m, n) => { await tocar(campo + ' + .elegir'); await hasta(`!!document.querySelector('${H} .horag')`); await quieto(); const l0 = await lugar(); ok(await entera(), `${n}: la hoja de hora no entra entera`);
  for (const s of ['[data-ho="00"]', '[data-mi="55"]', '[data-ho="23"]', `[data-ho="${h}"]`, `[data-mi="${m}"]`]) { await toque(`${H} ${s}`); await pausa(60); ok(await lugar() === l0, `${n}: la hoja de hora se movió con ${s}`); }
  igual(await txt(H + ' .horat'), [`${h}:${m}`], n + ' hora elegida'); return l0; };
const avisos = () => ev(`[...document.querySelectorAll('#ensa .fila-aj')].map(f => [f.textContent.trim(), f.querySelector('input').checked, f.querySelector('input').disabled])`);
const datos = async () => { await tocar('[data-re="datos"]'); await enRuta('/editar/datos'); await hasta(`!!document.querySelector('#ensd + .elegir')`); await quieto(); };
const editar = async () => { await tocar('#ed'); await enRuta('/editar'); };
const guardarTodo = async () => { await tocar('#edsi'); await enRuta('/editar'); await quieto(); const k = PEDIDOS.length; await tocar('#edsi'); await enRuta(''); await hasta(`!!document.querySelector('#ed')`); await quieto(); return PEDIDOS.slice(k).filter(p => p.a === 'editarReunion').map(p => p.b.cambios); };
const D3 = ['2 días antes a las 10:00', '1 día antes a las 10:00', '2 horas antes'];
let paso = '';
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar();
    paso = n + ' abrir'; await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ed')`, 15000); ok(await ev('innerWidth') === w, `${n}: ancho`); ok(await ev(`!document.querySelector('#ens-l')`), `${n}: sin ensayo, no hay renglón`);
    paso = n + ' sin ensayo'; await editar(); await datos(); igual([await txt('#ensd + .elegir'), await txt('#ensh + .elegir'), await ev(`document.querySelector('#ensa').textContent`)], [['Elegir fecha'], ['Elegir hora'], ''], n + ' campos vacíos');
    // Día, con el calendario de la app; con solo el día, no deja guardar.
    paso = n + ' día'; await tocar('#ensd + .elegir'); await hasta(`!!document.querySelector('${H} .calg')`); while (await ev(`document.querySelector('${H} .calt').textContent !== 'Diciembre 2026'`)) await tocar(H + (await ev(`new Date() < new Date(2026, 11, 1)`) ? ' [data-mes="1"]' : ' [data-mes="-1"]'));
    await tocar(H + ' [data-dia="2026-12-26"]'); await sinHoja(); igual(await val('#ensd'), '2026-12-26', n + ' día');
    igual(await avisos(), D3.map(t => [t, true, false]), n + ' los tres marcados'); await tocar('#edsi'); igual(await txt('#ede'), ['Elegí la hora del ensayo.'], n + ' sin hora');
    // Hora: Cancelar no cambia nada; Listo la pone.
    paso = n + ' hora'; await tocar('#ensh + .elegir'); await hasta(`!!document.querySelector('${H} .horag')`); ok(await ev(`document.querySelector('${H} [data-listo]').disabled`), `${n}: Listo sin hora`); await tocar(H + ' .neutro'); await sinHoja();
    await elegirHora('#ensh', '10', '30', n); await foto('ensayo-hora-' + n); await tocar(H + ' .neutro'); await sinHoja(); igual(await val('#ensh'), '', n + ' Cancelar'); await elegirHora('#ensh', '10', '30', n); await tocar(H + ' [data-listo]'); await sinHoja();
    igual([await val('#ensh'), await txt('#ensh + .elegir')], ['10:30', ['10:30']], n + ' hora puesta');
    // Desmarcar uno, sumar dos personalizados: 4. Marcar el quinto: tope.
    paso = n + ' avisos'; await tocar('[data-av="0"]'); igual((await avisos())[0], [D3[0], false, false], n + ' desmarcado');
    await tocar('#ensm'); await hasta(`!!document.querySelector('${H} .avp')`); await quieto(); const a0 = await lugar(), caja = () => ev(`(() => { const r = document.querySelector('${H} .tsheet').getBoundingClientRect(); return [r.top, r.height]; })()`), c0 = await caja(); await foto('ensayo-personal-' + n); ok(await entera(), `${n}: Aviso personalizado no entra`);
    await tocar(H + ' [data-u="h"]'); igual(await caja(), c0, n + ' Horas antes movió la hoja'); await foto('ensayo-personal-horas-' + n); await tocar(H + ' [data-u="d"]'); ok(await lugar() === a0, `${n}: Días antes no volvió igual`);
    await tocar('#avdn + .elegir'); await hasta(`!!document.querySelector('.elegirh')`); await tocar('.elegirh [data-op="5"]'); await hasta(`!document.querySelector('.elegirh')`);
    await elegirHora('#avlh', '20', '35', n + ' aviso'); await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' }, S); await hasta(`!document.querySelector('.horag')`); ok(await ev(`!!document.querySelector('${H} .avp')`), `${n}: Escape cerró las dos hojas`);
    await elegirHora('#avlh', '20', '35', n + ' aviso'); await tocar(`${H}:last-of-type [data-listo]`.replace(H + ':last-of-type', '.tsheet:has(.horag)')); await hasta(`!document.querySelector('.horag')`); await tocar(H + ' [data-listo]'); await sinHoja();
    await tocar('#ensm'); await tocar(H + ' [data-u="h"]'); await tocar('#avhn + .elegir'); await tocar('.elegirh [data-op="12"]'); await hasta(`!document.querySelector('.elegirh')`); await tocar(H + ' [data-listo]'); await sinHoja();
    const L5 = [...D3, '5 días antes a las 20:35', '12 horas antes']; igual(await avisos(), L5.map((t, i) => [t, i > 0, false]), n + ' con dos personalizados');
    await tocar('[data-av="0"]'); igual([await avisos(), await ev(`document.querySelector('#ensm').disabled`)], [L5.map(t => [t, true, false]), true], n + ' cinco: tope'); await foto('ensayo-datos-' + n);
    await tocar('[data-av="2"]'); ok(!(await ev(`document.querySelector('#ensm').disabled`)), `${n}: con 4 se puede sumar`); await tocar('#ensm'); await tocar(H + ' [data-listo]'); await sinHoja();   // 3 días antes a las 10:00
    igual((await avisos()).map(x => x[2]), [false, false, true, false, false, false], n + ' con 5 marcados, el sin marcar no se puede'); await tocar('[data-av="5"]'); await tocar('[data-av="2"]');
    ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: Datos se ensancha`);
    // Guardar: un pedido, solo el ensayo.
    paso = n + ' guardar'; const G = await guardarTodo(), AV = [{ d: 2, h: '10:00' }, { d: 1, h: '10:00' }, { hs: 2 }, { d: 5, h: '20:35' }, { hs: 12 }]; igual(G, [{ ensayo: { av: AV, f: '2026-12-26', h: '10:30' } }], n + ' pedido');
    igual(await txt('#ens-l'), ['Ensayo: sábado 26-12 · 10:30'], n + ' renglón'); ok(await ev(`(() => { const e = document.querySelector('#ens-l'), a = e.previousElementSibling; return e.querySelector('fe-cha').textContent === '26-12' && a.textContent === 'Dirige Celia' && e.getBoundingClientRect().height < 30 && e.scrollWidth <= e.clientWidth; })()`), `${n}: renglón cortado o fuera de lugar`); await foto('ensayo-reunion-' + n);
    // Volver a entrar: igual, sin cambios que guardar. Recargar: sigue.
    paso = n + ' volver'; await editar(); await datos(); igual(await avisos(), L5.map(t => [t, true, false]), n + ' vuelve igual'); await tocar('a.back'); await enRuta('/editar'); ok(await ev(`!document.querySelector('${H}')`), `${n}: preguntó sin cambios`); await tocar('a.back'); await enRuta('');
    await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ens-l')`, 15000);
    // Quitar.
    paso = n + ' quitar'; await editar(); await datos(); await tocar('#ensq'); igual([await val('#ensd'), await val('#ensh'), await avisos()], ['', '', []], n + ' quitado'); igual(await guardarTodo(), [{ ensayo: null }], n + ' pedido de quitar'); ok(await ev(`!document.querySelector('#ens-l')`), `${n}: el renglón quedó`); }
  // 360: nada se corta ni se ensancha.
  paso = '360'; reiniciar(); R.ensayo = { f: '2026-12-23', h: '20:55', av: [{ d: 30, h: '20:55' }, { hs: 48 }] }; await pantalla(360, false); await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ens-l')`, 15000); await quieto();
  igual(await txt('#ens-l'), ['Ensayo: miércoles 23-12 · 20:55'], '360 renglón'); ok(await ev(`document.querySelector('#ens-l').getBoundingClientRect().height < 30`), '360: renglón cortado');
  await editar(); await datos(); igual((await avisos()).map(x => x[1]), [false, false, false, true, true], '360 avisos'); await elegirHora('#ensh', '19', '05', '360'); await tocar(H + ' .neutro'); await sinHoja(); await tocar('#ensm'); await hasta(`!!document.querySelector('${H} .avp')`); await quieto(); ok(await entera(), '360: Aviso personalizado'); await foto('ensayo-personal-360'); ok(await ev('document.documentElement.scrollWidth <= innerWidth'), '360: se ensancha');
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await foto('ensayo-error'); }
await A.fin();
if (fallas.length) { console.log('ensayo: FALLA', fallas); process.exit(1); }
console.log('ensayo: ok (día, hora sin moverse, avisos, tope de 5, guardar, ver y quitar; 375/412 claro/oscuro y 360)');
process.exit(0);
