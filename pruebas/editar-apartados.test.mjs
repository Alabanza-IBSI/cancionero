// v305: Editar reunión guarda en DOS niveles (v294: índice → Datos, Canciones, Banda, Playlist). Emulación Android con toques
// reales, 375 y 412 px, claro y oscuro (y el índice y los botones también a 360).
// - Guardar de un apartado: pasa al índice, no va al motor. Cancelar: descarta solo ese apartado, sin preguntar.
// - Guardar del índice: todo en UN pedido, solo lo que cambió, y vuelve a la reunión. Dos toques: un pedido. Si falla, avisa y no se pierde nada.
//   Mientras guarda, el atrás no hace nada. Cancelar del índice: descarta todo sin preguntar y sin pedidos.
// - Atrás (flecha y gesto/botón del celular, que es el atrás del historial) con cambios: diálogo; Cancelar deja donde estaba, otro
//   atrás lo cierra, Salir igual descarta. Sin cambios: vuelve directo. El editor de partes vuelve a Canciones sin perder nada.
// - Está todo lo que tenía la pantalla única. El aviso de la banda abre Banda y la flecha va al índice.
// CAPTURAS=<carpeta>. Correr: node pruebas/editar-apartados.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).map((s, i) => ({ ...s, id: 'c' + i }));
const it = (id, quien) => ({ id, tono: 'G', quien, desde: 'base', ordenPropio: false, arr: [] });
let R, FALLA = false, LENTO = 0;
const reiniciar = () => { FALLA = false; LENTO = 0; R = { id: 'r1', nombre: 'Lunes 27-12-2027', fecha: '2027-12-27', director: 'Celia', canciones: [it('c0', 'Celia'), it('c1', 'Benito'), { nota: 'Lectura' }], banda: [{ n: 'Ana', c: '', i: ['Voz'] }] }; };
const copia = x => JSON.parse(JSON.stringify(x));
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: [copia(R)], personas: ['Celia', 'Benito', 'Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'editarReunion') { if (LENTO) await new Promise(ok => setTimeout(ok, LENTO)); if (FALLA) return { __err: { code: 'dato', error: 'No se aceptó.' } };
    const { bandaBase, privOk, clave, ...c } = b.cambios; if (clave) R._clave = clave; Object.keys(c).forEach(k => { if (c[k] === null) delete R[k]; else R[k] = c[k]; }); return copia(R); }
  if (a === 'adminReunion') return { reunion: copia(R), historial: [{ fecha: '2026-12-20T10:00:00Z', quien: 'Yo', que: 'reasignó' }] };
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|misPedidosLink|cuentas|bandaOpciones)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'edapart'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`, 4000).catch(() => {});
const donde = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
const toque = async r => { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [r] }, S); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await quieto(); await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center' }); true`); await pausa(120); await toque(await donde(sel)); await pausa(150); };
const escribir = async (sel, v) => { await tocar(sel); await ev(`document.querySelector(${JSON.stringify(sel)}).select(); true`); await cdp('Input.insertText', { text: v }, S); };
const poner = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const enRuta = h => hasta(`location.hash === '#/reunion/r1${h}'`);
const indice = async () => { await enRuta('/editar'); await hasta(`document.querySelectorAll('.ajidx [data-re]').length === 4`); await quieto(); };
const entrar = async (k, sel) => { await tocar(`[data-re="${k}"]`); await enRuta('/editar/' + k); await hasta(`!!document.querySelector('${sel}')`); await quieto(); };
const guardarSec = async () => { await tocar('#edsi'); await indice(); };
const resumen = async () => Object.fromEntries(await ev(`[...document.querySelectorAll('[data-re]')].map(s => [s.dataset.re, s.textContent])`));
const guardados = () => PEDIDOS.filter(p => p.a === 'editarReunion').map(p => p.b.cambios), otros = () => PEDIDOS.filter(p => p.a === 'adminReunion' && (p.b.clave || p.b.director)).length;
const cortados = () => ev(`[...document.querySelectorAll('[data-re]')].filter(s => s.scrollWidth > s.clientWidth || s.getBoundingClientRect().height > 24).map(s => s.textContent)`);
const atras = { flecha: () => tocar('a.back'), gesto: () => ev('history.back(); true') };
const dialogo = () => hasta(`!!document.querySelector('.tsheetw:not(.cierra) #ed-t')`).then(quieto), sinDialogo = () => ev(`!document.querySelector('.tsheetw:not(.cierra)')`);
// Al pie: los dos botones en un renglón, del mismo alto, Cancelar a la izquierda.
const pie = async n => ok(await ev(`(() => { const a = document.querySelector('#edno').getBoundingClientRect(), b = document.querySelector('#edsi').getBoundingClientRect(); return a.top === b.top && a.height === b.height && a.height >= 44 && a.height < 60 && a.right <= b.left && b.right <= innerWidth && document.querySelector('#edno').textContent === 'Cancelar' && document.querySelector('#edsi').textContent === 'Guardar'; })()`), `${n}: Cancelar y Guardar no están lado a lado`);
const cabecera = async (n, t) => { ok((await txt('h2.title'))[0] === t, `${n}: título ${await txt('h2.title')}`); ok((await txt('a.back'))[0] === 'Editar reunión', `${n} ${t}: la flecha dice ${await txt('a.back')}`);
  ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n} ${t}: se ensancha`); await pie(n + ' ' + t); };
const YT = 'https://youtube.com/playlist?list=PLaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa1', SP = 'https://open.spotify.com/playlist/aaaaaaaaaaaaaaaaaaaaaa';
let paso = '';
const editar = async () => { await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`); await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ed')`, 15000); await tocar('#ed'); await indice(); PEDIDOS.length = 0; };
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); await pantalla(w, osc);
    paso = n + ' índice'; await editar(); ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    ok(JSON.stringify(await txt('.ajrow b')) === '["Datos","Canciones","Banda","Playlist"]', `${n}: filas ${await txt('.ajrow b')}`);
    const R0 = { datos: '27-12 · Dirige Celia', canciones: '2 canciones · 1 nota', banda: '1 integrante', playlist: 'Sin playlist' };
    ok(JSON.stringify(await resumen()) === JSON.stringify(R0), `${n}: resúmenes ${JSON.stringify(await resumen())}`);
    ok(await ev(`!document.querySelector('#ad, #bnd, #plyt, #dr')`), `${n}: el índice trae algo de un apartado`); await pie(n + ' índice');
    ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: el índice se ensancha`); await foto('indice-' + n);

    // Atrás sin cambios: directo, en cada apartado y en el índice, con la flecha y con el gesto.
    paso = n + ' atrás sin cambios';
    for (const [k, sel] of [['datos', '#drd'], ['canciones', 'li.ed'], ['banda', '#bad'], ['playlist', '#plyt']]) for (const g of ['flecha', 'gesto']) { await entrar(k, sel); await atras[g](); await indice(); ok(await sinDialogo(), `${n} ${k} ${g}: preguntó sin cambios`); }
    for (const g of ['flecha', 'gesto']) { await atras[g](); await enRuta(''); ok(await sinDialogo(), `${n} índice ${g}: preguntó sin cambios`); await tocar('#ed'); await indice(); }

    // Atrás con cambios en un apartado.
    paso = n + ' atrás con cambios';
    for (const g of ['flecha', 'gesto']) { await entrar('datos', '#drd'); await poner('#drn', 'Otro nombre'); await atras[g](); await dialogo();
      ok((await txt('#ed-t'))[0] === 'Si salís, no se guardan los cambios.' && JSON.stringify(await txt('.tsheet .cbtn button')) === '["Cancelar","Salir igual"]', `${n} ${g}: diálogo ${await txt('.tsheet')}`);
      ok(await ev(`document.querySelector('#eds').classList.contains('danger') && document.querySelector('#edq').classList.contains('neutro') && location.hash === '#/reunion/r1/editar/datos'`), `${n} ${g}: colores o ruta`); if (g === 'gesto') await foto('salir-' + n);
      await tocar('#edq'); await hasta(`!document.querySelector('#edq')`); ok(await ev(`location.hash === '#/reunion/r1/editar/datos' && document.querySelector('#drn').value === 'Otro nombre'`), `${n} ${g}: Cancelar no dejó donde estaba`);
      await atras[g](); await dialogo(); await atras.gesto(); await hasta(`!document.querySelector('#edq')`); ok(await ev(`location.hash === '#/reunion/r1/editar/datos' && document.querySelector('#drn').value === 'Otro nombre'`), `${n} ${g}: atrás con el diálogo abierto no lo cerró`);
      await atras[g](); await dialogo(); await tocar('#eds'); await indice(); await hasta(`!document.querySelector('#edq')`); ok((await txt('.meta'))[0] === 'Lunes 27-12-2027', `${n} ${g}: Salir igual no descartó`); }

    // Datos. Cancelar descarta solo ese apartado.
    paso = n + ' datos'; await entrar('datos', '#drd'); await cabecera(n, 'Datos'); await foto('datos-' + n);
    ok(await ev(`['#drd', '#drn', '#drp', '#adk', '#adh'].every(s => document.querySelector(s))`), `${n}: falta algo en Datos`);
    await hasta(`/reasignó/.test(document.querySelector('#adh').textContent)`); ok(await ev(`document.activeElement === document.body || !/INPUT|SELECT/.test(document.activeElement.tagName)`), `${n}: Datos abre el teclado`);
    await poner('#drd', '2027-12-28'); ok(await ev(`document.querySelector('#drn').value`) === 'Martes 28-12-2027', `${n}: el nombre no siguió a la fecha`);
    await poner('#drn', ' '); await tocar('#edsi'); ok((await txt('#ede'))[0] === 'Escribí un nombre para la reunión.', `${n}: nombre vacío ${await txt('#ede')}`);
    await poner('#drn', 'Martes 28-12-2027'); await poner('#drp', 'Benito'); await poner('#adk', '4321'); await guardarSec();
    ok((await resumen()).datos === '28-12 · Dirige Benito' && (await txt('.meta'))[0] === 'Martes 28-12-2027', `${n}: índice después de Datos ${(await resumen()).datos}`);
    await entrar('datos', '#drd'); ok(await ev(`document.querySelector('#adk').value`) === '4321', `${n}: la clave escrita se perdió`); await poner('#drp', 'Ana'); await tocar('#edno'); await indice();
    ok(await sinDialogo() && (await resumen()).datos === '28-12 · Dirige Benito', `${n}: Cancelar del apartado: ${(await resumen()).datos}`);

    // Canciones: tono, quién dirige, orden, agregar, nota, medley, partes.
    paso = n + ' canciones'; await entrar('canciones', 'li.ed'); await cabecera(n, 'Canciones'); await foto('canciones-' + n);
    ok(await ev(`['[data-k]', '[data-q]', '[data-up]', '[data-dn]', '[data-rm]', '[data-pa]', '[data-ni]', '#ad', '#mb', '#nn'].every(s => document.querySelector(s))`), `${n}: falta algo en Canciones`);
    await poner('[data-k="0"]', 'A'); await poner('[data-q="0"]', 'Ana'); await tocar('[data-dn="0"]'); await quieto();
    await tocar('#nn'); await hasta(`!!document.querySelector('.tsheet textarea')`); await escribir('.tsheet textarea', 'Oración'); await tocar('.tsheet .primary'); await hasta(`document.querySelectorAll('[data-ni]').length === 2`);
    await tocar('#ad'); await hasta(`!!document.querySelector('#sg [data-a="c2"]')`); await tocar('#sg [data-a="c2"]'); await hasta(`document.querySelectorAll('li.ed').length === 5`);
    await ev('document.activeElement.blur(); true'); await hasta(`!document.querySelector('#sg').innerHTML`); await tocar('#mb'); await hasta(`!document.querySelector('#mbx').hidden`); await tocar('#mbq'); await hasta(`!!document.querySelector('[data-mb="c0"]')`); await tocar('[data-mb="c0"]'); await tocar('[data-mb="c1"]'); await ev('document.activeElement.blur(); true'); await hasta(`!document.querySelector('#mbs').innerHTML`);
    await tocar('#mbok'); await enRuta('/editar/canciones/5'); await hasta(`!!document.querySelector('.pc')`); ok((await txt('a.back'))[0] === 'Canciones', `${n}: la flecha de partes dice ${await txt('a.back')}`);
    await tocar('#ok'); await enRuta('/editar/canciones'); await hasta(`document.querySelectorAll('li.ed').length === 6`);
    await tocar('[data-pa="0"]'); await enRuta('/editar/canciones/0'); await atras.flecha(); await enRuta('/editar/canciones'); await hasta(`document.querySelectorAll('li.ed').length === 6`); ok(await sinDialogo(), `${n}: partes → Canciones preguntó`);
    await guardarSec(); ok((await resumen()).canciones === '4 canciones · 2 notas', `${n}: canciones ${(await resumen()).canciones}`);

    // Banda, con el gesto y Cancelar: solo se pierde eso.
    paso = n + ' banda'; await entrar('banda', '#bad'); await cabecera(n, 'Banda'); await foto('banda-' + n);
    ok(await ev(`['[data-bv]', '[data-bq]', '[data-bk]', '[data-ba]'].every(s => document.querySelector(s))`), `${n}: falta algo en Banda`);
    await tocar('[data-bq="0"]'); await hasta(`!document.querySelector('.bnd > li')`); await tocar('#edno'); await indice(); ok((await resumen()).banda === '1 integrante' && (await resumen()).canciones === '4 canciones · 2 notas', `${n}: Cancelar en Banda ${JSON.stringify(await resumen())}`);
    await entrar('banda', '#bad'); await tocar('#bad'); await tocar('[data-pon]'); await hasta(`!!document.querySelector('#bnd .newp input')`); await escribir('#bnd .newp input', 'Diego'); await tocar('#bnd .newp .primary'); await hasta(`document.querySelectorAll('.bnd > li').length === 2`);
    await guardarSec(); ok((await resumen()).banda === '2 integrantes', `${n}: banda ${(await resumen()).banda}`);

    // Playlist: uno que no sirve no pasa.
    paso = n + ' playlist'; await entrar('playlist', '#plyt'); await cabecera(n, 'Playlist'); await escribir('#plyt', YT); await escribir('#plsp', 'cualquiera'); await tocar('#edsi'); await hasta(`!!document.querySelector('#ede').textContent`); await foto('playlist-' + n);
    ok(await ev(`location.hash`) === '#/reunion/r1/editar/playlist', `${n}: aceptó un link que no sirve`); await escribir('#plsp', SP); await guardarSec();
    ok((await resumen()).playlist === 'YouTube y Spotify', `${n}: playlist ${(await resumen()).playlist}`);
    ok(!guardados().length && !otros() && R.nombre === 'Lunes 27-12-2027', `${n}: algo se guardó solo en el motor`);

    // Índice con cambios: atrás pregunta; Cancelar deja todo.
    paso = n + ' índice con cambios'; const R1 = { datos: '28-12 · Dirige Benito', canciones: '4 canciones · 2 notas', banda: '2 integrantes', playlist: 'YouTube y Spotify' };
    for (const g of ['flecha', 'gesto']) { await atras[g](); await dialogo(); await tocar('#edq'); await hasta(`!document.querySelector('#edq')`); ok(JSON.stringify(await resumen()) === JSON.stringify(R1) && await ev('location.hash') === '#/reunion/r1/editar', `${n} ${g}: Cancelar en el índice perdió algo`); }
    // Falla: avisa y no se pierde nada. Con el motor lento: dos toques y un atrás, un solo pedido.
    paso = n + ' guardar'; FALLA = true; await tocar('#edsi'); await hasta(`document.querySelector('#ede').textContent === 'No se aceptó.'`); ok(await ev(`!document.querySelector('#edsi').disabled && document.querySelector('#edsi').textContent === 'Guardar'`) && JSON.stringify(await resumen()) === JSON.stringify(R1), `${n}: después de fallar`); FALLA = false; PEDIDOS.length = 0;
    LENTO = 1500; await quieto(); const donde1 = await donde('#edsi'); await toque(donde1); await toque(donde1); await hasta(`document.querySelector('#edsi').textContent === 'Guardando…' && document.querySelector('#edsi').disabled && document.querySelector('#edno').disabled`); await foto('guardando-' + n);
    await atras.gesto(); await pausa(400); ok(await ev('location.hash') === '#/reunion/r1/editar' && await sinDialogo(), `${n}: atrás mientras guarda`);
    await enRuta(''); LENTO = 0; const G = guardados(); ok(G.length === 1 && !otros(), `${n}: pedidos ${G.length}`);
    ok(JSON.stringify(Object.keys(G[0]).sort()) === JSON.stringify(['banda', 'bandaBase', 'canciones', 'clave', 'director', 'fecha', 'nombre', 'playlist', 'privOk']), `${n}: el pedido lleva ${Object.keys(G[0])}`);
    ok(R.fecha === '2027-12-28' && R.nombre === 'Martes 28-12-2027' && R.director === 'Benito' && R._clave === '4321' && R.canciones.length === 6 && R.canciones[1].id === 'c0' && R.canciones[1].tono === 'A' && R.canciones[1].quien === 'Ana' && R.canciones[5].tipo === 'medley' && R.banda.length === 2 && R.playlist.yt === YT && R.playlist.sp === SP, `${n}: en el motor quedó ${JSON.stringify(R).slice(0, 300)}`);
    await hasta(`document.querySelector('h2.title').textContent.includes('Martes') && document.querySelectorAll('.setlist > li').length === 6 && /Diego/.test(document.querySelector('.bandav').textContent)`).catch(() => fallas.push(`${n}: la reunión no muestra lo guardado`));
    await ev('history.back(); true'); await hasta(`!/editar/.test(location.hash) && location.hash !== '#/reunion/r1'`).catch(() => fallas.push(`${n}: después de guardar, el atrás volvió a Editar`));

    // Una sola cosa cambiada: solo eso viaja. Sin cambios: ningún pedido. Cancelar del índice: descarta sin preguntar. Salir igual en el índice.
    paso = n + ' cancelar todo'; await editar(); await tocar('#edsi'); await enRuta(''); ok(!guardados().length, `${n}: guardó sin cambios`);
    // v316: lo que se dejó atrás con Cancelar o Salir igual quedó como borrador; al volver a Editar se elige qué hacer con él.
    let dejado = false; const cambiar = async () => { await tocar('#ed'); if (dejado) { await tocar('#cg-desc'); await tocar('#cssi'); await hasta(`!document.querySelector('.tsheetw')`); } dejado = true; await indice(); await entrar('datos', '#drd'); await poner('#drn', 'Vigilia'); await guardarSec(); };
    await cambiar(); await tocar('#edno'); await enRuta(''); ok(await sinDialogo() && !guardados().length && R.nombre === 'Martes 28-12-2027', `${n}: Cancelar del índice`);
    for (const g of ['flecha', 'gesto']) { await cambiar(); await atras[g](); await dialogo(); await tocar('#eds'); await enRuta(''); await hasta(`!document.querySelector('#edq')`); ok(!guardados().length && (await txt('h2.title'))[0] === 'Martes 28-12-2027', `${n} ${g}: Salir igual en el índice`); }
    await cambiar(); ok((await txt('.meta'))[0] === 'Vigilia', `${n}: volver a entrar`); await tocar('#edsi'); await enRuta(''); ok(JSON.stringify(guardados()) === '[{"nombre":"Vigilia"}]' && R.nombre === 'Vigilia', `${n}: solo el nombre ${JSON.stringify(guardados())}`);

    // Desde el aviso: Banda, con el índice y la reunión debajo.
    paso = n + ' aviso'; await abrir('?r=r1&b=1'); await enRuta('/editar/banda'); await hasta(`!!document.querySelector('#bad')`); await atras.flecha(); await indice(); await atras.gesto(); await enRuta('');
  }
  // El resumen entra en un renglón a 360 px aunque haya mucho; los botones, lado a lado en todos los apartados.
  paso = '360'; reiniciar(); Object.assign(R, { director: 'Maximiliano Fernández', canciones: Array.from({ length: 24 }, (_, i) => i % 2 ? { nota: 'Nota' } : it('c' + i % 3, 'Ana')), banda: Array.from({ length: 14 }, (_, i) => ({ n: 'P' + i, c: '', i: [] })), playlist: { yt: YT, sp: SP } });
  for (const w of [360, 375, 412]) { await pantalla(w, false); await editar(); const c = await cortados(); ok(!c.length, `${w}: no entra en un renglón ${JSON.stringify(c)}`); ok(await ev('innerWidth') === w, `${w}: ancho`); await pie(w + ' índice'); await foto('indice-lleno-' + w);
    for (const [k, sel] of [['datos', '#drd'], ['canciones', 'li.ed'], ['banda', '#bad'], ['playlist', '#plyt']]) { await entrar(k, sel); await pie(`${w} ${k}`); await atras.flecha(); await indice(); } }
} catch (e) { fallas.push(`[${paso}] ` + String(e.stack || e)); await foto('falla').catch(() => {}); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 300)')); } catch {} }
finally { await A.fin(); }
if (fallas.length) { console.log('editar-apartados: FALLA', fallas); process.exit(1); }
console.log('editar-apartados: ok (dos niveles, un solo pedido, atrás con y sin cambios, falla sin perder nada, aviso → Banda; 375/412 claro/oscuro con toques reales, 360)');
process.exit(0);
