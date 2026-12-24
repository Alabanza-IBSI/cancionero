// v294: Editar reunión en apartados (índice → Datos, Canciones, Banda, Playlist). Emulación Android con toques reales, 375 y
// 412 px, claro y oscuro (y el índice también a 360).
// - Índice: las cuatro filas, el resumen de cada una en un renglón y sin cortar, también con mucho; el mismo molde que Ajustes.
// - Cada apartado: se entra, se guarda desde ahí, "‹ Editar reunión" vuelve al índice y el resumen ya dice lo nuevo.
// - Nada se pierde al volver: Datos sin Guardar sigue escrito; un link de Playlist recién escrito se guarda con el atrás del
//   celular; el editor de partes vuelve a Canciones. El aviso de la banda abre Banda y la flecha va al índice.
// - Está todo lo que tenía la pantalla única.
// CAPTURAS=<carpeta>. Correr: node pruebas/editar-apartados.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).map((s, i) => ({ ...s, id: 'c' + i }));
const it = (id, quien) => ({ id, tono: 'G', quien, desde: 'base', ordenPropio: false, arr: [] });
let R, FALLA = false;
const reiniciar = () => { FALLA = false; R = { id: 'r1', nombre: 'Lunes 27-12-2027', fecha: '2027-12-27', director: 'Celia', canciones: [it('c0', 'Celia'), it('c1', 'Benito'), { nota: 'Lectura' }], banda: [{ n: 'Ana', c: '', i: ['Voz'] }] }; };
const copia = x => JSON.parse(JSON.stringify(x));
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: [copia(R)], personas: ['Celia', 'Benito', 'Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'editarReunion') { if (FALLA) return { __err: { code: 'dato', error: 'No se aceptó.' } };
    const { bandaBase, privOk, ...c } = b.cambios; Object.keys(c).forEach(k => { if (c[k] === null) delete R[k]; else R[k] = c[k]; }); return copia(R); }
  if (a === 'adminReunion') { if (b.director) R.director = b.director; if (b.clave) R._clave = b.clave; return { reunion: copia(R), historial: [{ fecha: '2026-12-20T10:00:00Z', quien: 'Yo', que: 'reasignó' }] }; }
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|misPedidosLink|cuentas|bandaOpciones)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'edapart'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`, 4000).catch(() => {});
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await quieto(); await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center' }); true`); await pausa(120);
  const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(150); };
const escribir = async (sel, v) => { await tocar(sel); await ev(`document.querySelector(${JSON.stringify(sel)}).select(); true`); await cdp('Input.insertText', { text: v }, S); };
const poner = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const enRuta = h => hasta(`location.hash === '#/reunion/r1${h}'`);
const indice = async () => { await enRuta('/editar'); await hasta(`document.querySelectorAll('.ajidx [data-re]').length === 4`); };
const volver = async () => { await tocar('a.back'); await indice(); };
const entrar = async (k, sel) => { await tocar(`[data-re="${k}"]`); await enRuta('/editar/' + k); await hasta(`!!document.querySelector('${sel}')`); };
const resumen = async () => Object.fromEntries(await ev(`[...document.querySelectorAll('[data-re]')].map(s => [s.dataset.re, s.textContent])`));
const espera = (cond, m) => (async () => { for (const t0 = Date.now(); Date.now() - t0 < 8000; await pausa(50)) if (cond()) return; fallas.push(m); })();
const cortados = () => ev(`[...document.querySelectorAll('[data-re]')].filter(s => s.scrollWidth > s.clientWidth || s.getBoundingClientRect().height > 24).map(s => s.textContent)`);
const cabecera = async (n, t) => { ok((await txt('h2.title'))[0] === t, `${n}: título ${await txt('h2.title')}`); ok((await txt('a.back'))[0] === 'Editar reunión', `${n} ${t}: la flecha dice ${await txt('a.back')}`);
  ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n} ${t}: se ensancha`); };
const YT = 'https://youtube.com/playlist?list=PLaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa1', SP = 'https://open.spotify.com/playlist/aaaaaaaaaaaaaaaaaaaaaa';
let paso = '';
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); await pantalla(w, osc);
    await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    paso = n + ' índice'; await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ed')`, 15000); await tocar('#ed'); await indice(); await quieto();
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    ok(JSON.stringify(await txt('.ajrow b')) === '["Datos","Canciones","Banda","Playlist"]', `${n}: filas ${await txt('.ajrow b')}`);
    ok(JSON.stringify(await resumen()) === JSON.stringify({ datos: '27-12 · Dirige Celia', canciones: '2 canciones · 1 nota', banda: '1 integrante', playlist: 'Sin playlist' }), `${n}: resúmenes ${JSON.stringify(await resumen())}`);
    ok(await ev(`!document.querySelector('#ad, #bnd, #plyt, #dr') && !!document.querySelector('#ok')`), `${n}: el índice trae algo de un apartado o no tiene Listo`);
    ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: el índice se ensancha`); await foto('indice-' + n);

    // Datos: sin Guardar no se pierde; Cancelar descarta; Guardar vuelve al índice.
    paso = n + ' datos'; await entrar('datos', '#drd'); await quieto(); await cabecera(n, 'Datos'); await foto('datos-' + n);
    ok(await ev(`['#drd', '#drn', '#drp', '#adk', '#drc', '#dr .primary', '#adh'].every(s => document.querySelector(s))`), `${n}: falta algo en Datos`);
    await hasta(`/reasignó/.test(document.querySelector('#adh').textContent)`);
    ok(await ev(`document.activeElement === document.body || !/INPUT|SELECT/.test(document.activeElement.tagName)`), `${n}: Datos abre el teclado`);
    await poner('#drd', '2027-12-28'); ok(await ev(`document.querySelector('#drn').value`) === 'Martes 28-12-2027', `${n}: el nombre no siguió a la fecha`);
    await volver(); ok((await resumen()).datos === 'Cambios sin guardar', `${n}: Datos sin guardar, el índice dice ${(await resumen()).datos}`); ok(R.fecha === '2027-12-27', `${n}: guardó sin tocar Guardar`);
    await entrar('datos', '#drd'); ok(await ev(`document.querySelector('#drd').value + document.querySelector('#drn').value`) === '2027-12-28Martes 28-12-2027', `${n}: se perdió lo escrito en Datos`);
    await tocar('#drc'); await indice(); ok((await resumen()).datos === '27-12 · Dirige Celia', `${n}: Cancelar no descartó`);
    await entrar('datos', '#drd'); await poner('#drd', '2027-12-28'); await poner('#drp', 'Benito'); await poner('#adk', '4321');
    FALLA = true; await tocar('#dr .primary'); await hasta(`document.querySelector('#dre').textContent === 'No se aceptó.'`); FALLA = false;
    await tocar('#dr .primary'); await indice();
    ok(R.fecha === '2027-12-28' && R.nombre === 'Martes 28-12-2027' && R.director === 'Benito' && R._clave === '4321', `${n}: Datos guardó ${R.fecha} ${R.nombre} ${R.director}`);
    ok((await resumen()).datos === '28-12 · Dirige Benito', `${n}: índice después de guardar ${(await resumen()).datos}`);

    // Canciones: tono, quién dirige, orden, agregar, nota, medley, partes.
    paso = n + ' canciones'; await entrar('canciones', 'li.ed'); await quieto(); await cabecera(n, 'Canciones'); await foto('canciones-' + n);
    ok(await ev(`['[data-k]', '[data-q]', '[data-up]', '[data-dn]', '[data-rm]', '[data-pa]', '[data-ni]', '#ad', '#mb', '#nn'].every(s => document.querySelector(s))`), `${n}: falta algo en Canciones`);
    ok(await ev(`!document.querySelector('#bnd, #plyt')`), `${n}: Canciones trae otro apartado`);
    await poner('[data-k="0"]', 'A'); await poner('[data-q="0"]', 'Ana'); await espera(() => R.canciones[0].quien === 'Ana', `${n}: tono y Dirige no se guardaron`);
    await tocar('[data-dn="0"]'); await espera(() => R.canciones[1].id === 'c0', `${n}: el orden no se guardó`);
    await tocar('#nn'); await hasta(`!!document.querySelector('.tsheet textarea')`); await quieto(); await escribir('.tsheet textarea', 'Oración'); await tocar('.tsheet .primary'); await espera(() => R.canciones.length === 4, `${n}: la nota no se guardó`);
    await hasta(`document.querySelectorAll('[data-ni]').length === 2`); await quieto(); await tocar('#ad'); await hasta(`!!document.querySelector('#sg [data-a="c2"]')`); await tocar('#sg [data-a="c2"]'); await espera(() => R.canciones.length === 5, `${n}: la canción no se agregó`);
    await ev('document.activeElement.blur(); true'); await hasta(`!document.querySelector('#sg').innerHTML`); await tocar('#mb'); await hasta(`!document.querySelector('#mbx').hidden`); await tocar('#mbq'); await hasta(`!!document.querySelector('[data-mb="c0"]')`); await tocar('[data-mb="c0"]'); await tocar('[data-mb="c1"]'); await ev('document.activeElement.blur(); true'); await hasta(`!document.querySelector('#mbs').innerHTML`);
    await tocar('#mbok'); await enRuta('/editar/canciones/5'); await espera(() => R.canciones[5]?.tipo === 'medley', `${n}: el medley no se guardó`);
    await hasta(`!!document.querySelector('.pc')`); ok((await txt('a.back'))[0] === 'Canciones', `${n}: la flecha de partes dice ${await txt('a.back')}`);
    await tocar('#ok'); await enRuta('/editar/canciones'); await hasta(`document.querySelectorAll('li.ed').length === 6`);
    await tocar('[data-pa="0"]'); await enRuta('/editar/canciones/0'); await tocar('a.back'); await enRuta('/editar/canciones');
    await volver(); ok((await resumen()).canciones === '4 canciones · 2 notas', `${n}: canciones ${(await resumen()).canciones}`);

    // Banda.
    paso = n + ' banda'; await entrar('banda', '#bad'); await quieto(); await cabecera(n, 'Banda'); await foto('banda-' + n);
    ok(await ev(`['[data-bv]', '[data-bq]', '[data-bk]', '[data-ba]'].every(s => document.querySelector(s))`), `${n}: falta algo en Banda`);
    await tocar('#bad'); await tocar('[data-pon]'); await hasta(`!!document.querySelector('#bnd .newp input')`); await quieto(); await escribir('#bnd .newp input', 'Diego'); await tocar('#bnd .newp .primary');
    await hasta(`document.querySelectorAll('.bnd > li').length === 2`); await volver();   // sin esperar a que se guarde
    ok((await resumen()).banda === '2 integrantes', `${n}: banda ${(await resumen()).banda}`); await espera(() => R.banda.length === 2, `${n}: la banda no se guardó`);

    // Playlist: YouTube se guarda al salir del campo; Spotify, con el atrás del celular sin haber salido. Uno que no sirve, se avisa.
    paso = n + ' playlist'; await entrar('playlist', '#plyt'); await quieto(); await cabecera(n, 'Playlist'); await escribir('#plyt', YT); await foto('playlist-' + n); await volver();
    ok((await resumen()).playlist === 'YouTube', `${n}: playlist ${(await resumen()).playlist}`); await espera(() => R.playlist?.yt === YT, `${n}: YouTube no se guardó`);
    await entrar('playlist', '#plsp'); await quieto(); await escribir('#plsp', SP); await ev('history.back(); true'); await indice();
    await espera(() => R.playlist?.sp === SP, `${n}: Spotify se perdió con el atrás`); ok((await resumen()).playlist === 'YouTube y Spotify', `${n}: playlist ${(await resumen()).playlist}`);
    await entrar('playlist', '#plsp'); await quieto(); await escribir('#plsp', 'cualquiera'); await ev('history.back(); true'); await indice();
    ok(/La playlist no se guardó/.test((await txt('#toast'))[0]), `${n}: link que no sirve sin aviso`); ok(R.playlist.sp === SP, `${n}: pisó el link bueno`); await tocar('#toast .tok');

    // Todo junto sigue ahí y Listo vuelve a la reunión.
    paso = n + ' listo'; ok(JSON.stringify(await resumen()) === JSON.stringify({ datos: '28-12 · Dirige Benito', canciones: '4 canciones · 2 notas', banda: '2 integrantes', playlist: 'YouTube y Spotify' }), `${n}: al final ${JSON.stringify(await resumen())}`);
    await tocar('#ok'); await enRuta(''); ok(R.canciones.length === 6 && R.banda.length === 2 && R.playlist.yt === YT, `${n}: algo se perdió`);

    // Desde el aviso: Banda, con el índice y la reunión debajo.
    paso = n + ' aviso'; await abrir('?r=r1&b=1'); await enRuta('/editar/banda'); await hasta(`!!document.querySelector('#bad')`); await volver(); await ev('history.back(); true'); await enRuta('');
  }
  // El resumen entra en un renglón a 360 px aunque haya mucho.
  paso = '360'; reiniciar(); Object.assign(R, { director: 'Maximiliano Fernández', canciones: Array.from({ length: 24 }, (_, i) => i % 2 ? { nota: 'Nota' } : it('c' + i % 3, 'Ana')), banda: Array.from({ length: 14 }, (_, i) => ({ n: 'P' + i, c: '', i: [] })), playlist: { yt: YT, sp: SP } });
  for (const w of [360, 375, 412]) { await pantalla(w, false); await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('#/reunion/r1'); await tocar('#ed'); await indice(); await quieto(); const c = await cortados(); ok(!c.length, `${w}: no entra en un renglón ${JSON.stringify(c)}`); ok(await ev('innerWidth') === w, `${w}: ancho`); await foto('indice-lleno-' + w); }
} catch (e) { fallas.push(`[${paso}] ` + String(e.stack || e)); }
finally { await A.fin(); }
if (fallas.length) { console.log('editar-apartados: FALLA', fallas); process.exit(1); }
console.log('editar-apartados: ok (índice, entrar y salir, guardar desde cada apartado, nada se pierde al volver, aviso → Banda; 375/412 claro/oscuro con toques reales, resúmenes a 360)');
process.exit(0);
