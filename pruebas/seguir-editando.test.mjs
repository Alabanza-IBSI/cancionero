// v315: una salida brusca con una canción en Corregir no pierde nada y la app lo ofrece al volver. 375 y 412 px (zoom 100 %):
// recargar o abrir de nuevo → "Seguir editando X" → el editor con todo igual; "Actualizar" con cambios pregunta (sw.js nuevo de
// verdad); cerrar el aviso no borra el borrador ("Recuperar" sigue); con varios, el más nuevo y "y N más"; guardar los saca.
// Además, Cargar canción vuelve con lo escrito. Correr: node pruebas/seguir-editando.test.mjs   CAPTURAS=<carpeta>
// DATOS=<archivo> usa la respuesta de a=todo de PRUEBA guardada ahí (guardar sigue siendo simulado: no escribe ningún Word).
import { readFileSync } from 'node:fs';
import { arrancar, SITIO } from './app-comun.mjs';
const linea = (a, b) => ({ t: 'pair', segs: [['G', a], ['C', b]] });
const inv = (id, titulo) => ({ id, titulo, tono: 'G', fuente: titulo + ' [G].docx', lineas: [{ t: 'sec', v: 'Estrofa', tono: 'G' }, linea('Letra inventada ', 'uno'), linea('para probar ', 'dos'), { t: 'blank' }, { t: 'sec', v: 'Coro', tono: 'G' }, linea('Coro inventado ', 'tres')] });
const TODO = process.env.DATOS ? JSON.parse(readFileSync(process.env.DATOS, 'utf8')).data : { info: { nombre: 'Iglesia' }, canciones: [inv('s1', 'Uno de prueba'), inv('s2', 'Dos de prueba con un nombre bastante más largo')], historial: [], reuniones: [], personas: [] };
const [S1, S2] = process.env.DATOS ? ['Autoridad', 'Lavado'].map(t => TODO.canciones.find(s => s.titulo === t && /\.docx$/.test(s.fuente))) : TODO.canciones;
const CARGA = { id: 'k1', titulo: 'Carga inventada', email: 'otro@x.com', nombre: 'Otro', fecha: '2026-12-20T10:00:00Z', estado: 'publicada', datos: { titulo: 'Carga inventada', tono: 'G' }, original: '[Coro]\nG     C\nLetra cargada' };
const REVS = { cargas: [CARGA], pedidos: [], sugerencias: [], planilla: [] };
const motor = (a, b) => {
  if (a === 'todo') return TODO;
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: REVS, avisos: [], sesiones: [], borradores: [] };
  if (a === 'revisiones') return REVS;
  if (a === 'editarCancion') return { guardada: true, word: '2026-12-26T10:00:00Z', cancion: { ...TODO.canciones.find(s => s.id === b.cancion), lineas: b.lineas } };
  return [];
};
const A = await arrancar(motor, 'seguir'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS, URL0 } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
let VER = 900; SITIO.cambia = (p, b) => /sw\.js$/.test(p) ? Buffer.from(String(b).replace(/const VERSION = '[^']+'/, `const VERSION = 'v${VER}-prueba'`).replace(/GRANDES = \{[^}]*\}/, `GRANDES = { beta: ${VER}, alpha: ${VER} }`)) : b;   // cada una, grande: con cartel
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`);
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await quieto(); await ev(`document.querySelector(${JSON.stringify(sel)}).click(); true`); };
const K = id => 'cancionero.corrige.' + id, borr = id => ev(`localStorage.getItem('${K(id)}')`), cont = async id => JSON.stringify(JSON.parse(await borr(id)).C);
const enHash = h => hasta(`location.hash === ${JSON.stringify(h)}`), AV = '.seguir';
const recargar = async () => { await ev('window.__antes = 1; true'); await cdp('Page.reload', {}, S); await hasta(`!window.__antes && document.readyState === 'complete' && !document.querySelector('.esq')`, 20000); await quieto(); };
const reabrir = async () => { await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await hasta(`location.pathname === '/privacidad.html'`); await cdp('Page.navigate', { url: URL0 }, S); await hasta(`location.hash === '#/inicio' && !document.querySelector('.esq')`, 20000); await quieto(); };
const corregir = async (s, agrega) => { await ev(`location.hash = '#/cancion/${s.id}/m'; true`); await tocar('#edm'); await enHash('#/canciones/corregir'); await tocar('#cg-rec'); await tocar('#cg-corr'); await escribir(agrega); };
const escribir = async t => { await hasta(`!!document.querySelector('[data-tx="0"]')`); await ev(`(() => { const e = document.querySelector('[data-tx="0"]'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); return true; })()`); await cdp('Input.insertText', { text: t }, S); };
const editor = () => ev(`JSON.stringify([...document.querySelectorAll('[data-tx], [data-rep], #cg-todo')].map(e => e.value))`);
const limpiarAv = async t => (await txt(AV + ' .segir'))[0] === t;
let paso = '';
try {
  for (const [w, osc] of [[375, false], [412, true]]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`;
    paso = n + ' recargar'; await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await abrir('#/canciones'); ok(await ev(`innerWidth === ${w} && visualViewport.scale === 1`), `${n}: ancho o zoom`);
    ok(await ev(`!document.querySelector('${AV}')`), `${n}: aviso sin borrador`);
    // v316: mirar no es cambiar: abrir, "Ver cómo queda" (dos veces), las partes, Músico/Cantante, escribir y borrar.
    const mirar = async () => { await ev(`location.hash = '#/cancion/${S1.id}/m'; true`); await tocar('#edm'); await tocar('#cg-rec'); if (await ev(`!!document.querySelector('.cgask #y')`)) await tocar('.cgask #y'); await tocar('[data-cgm="c"]'); await tocar('#cg-corr'); await tocar('[data-forma="pegar"]'); await tocar('[data-forma="armar"]'); };
    await mirar(); ok(await borr(S1.id) === null, `${n}: "Ver cómo queda" sin cambios dejó borrador`); await escribir('x'); ok(!!await borr(S1.id), `${n}: escribir no dejó borrador`); await tocar('#cg-und'); ok(await borr(S1.id) === null, `${n}: deshacer todo y sigue el borrador`);
    await recargar(); ok(await ev(`!document.querySelector('${AV}') && !localStorage.getItem('${K(S1.id)}')`), `${n}: aviso sin cambios`);
    await corregir(S1, '\nG\nrenglón nuevo'); let antes = await cont(S1.id), vis = await editor(); ok(/renglón nuevo/.test(antes), `${n}: no se guardó el borrador`);
    await recargar(); await hasta(`!!document.querySelector('${AV}')`); ok(await limpiarAv('Seguir editando ' + S1.titulo), `${n}: aviso ${await txt(AV)}`); ok(await cont(S1.id) === antes, `${n}: la recarga cambió el borrador`);
    ok(await ev(`(() => { const r = document.querySelector('${AV}').getBoundingClientRect(), x = document.querySelector('${AV} .faltanx').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && x.width >= 44 && x.height >= 44 && document.documentElement.scrollWidth <= innerWidth; })()`), `${n}: el aviso no entra`); await foto('seguir-' + n);
    await tocar(AV + ' .segir'); await hasta(`!!document.querySelector('[data-tx="0"]')`); ok(await editor() === vis && await cont(S1.id) === antes, `${n}: no volvió todo igual`); ok(await ev(`!document.querySelector('.cgpend, ${AV}')`), `${n}: en el editor sigue preguntando`);

    paso = n + ' Actualizar'; await escribir(' más'); antes = await cont(S1.id); vis = await editor(); VER++;
    await ev(`navigator.serviceWorker.ready.then(r => r.update()).then(() => true)`); await hasta(`!!document.querySelector('#toast .tac')`, 20000); await ev('window.__sigo = 1; true');
    const pedir = async () => { await tocar('#toast .tac'); await hasta(`!!document.querySelector('.tsheetw:not(.cierra) #cs-t')`); await quieto(); };
    await pedir(); ok(JSON.stringify([await txt('#cs-t'), await txt('.tsheet .cbtn button')]) === '[["Tenés cambios sin guardar"],["Seguir editando","Actualizar igual"]]', `${n}: diálogo ${await txt('.tsheet')}`);
    ok(await ev(`(() => { const a = document.querySelector('#csno').getBoundingClientRect(), b = document.querySelector('#cssi').getBoundingClientRect(); return document.querySelector('#cssi').classList.contains('danger') && a.top === b.top && b.right <= innerWidth && ['#csno', '#cssi'].every(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return [.05, .5, .95].every(x => document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2) === e); }); })()`), `${n}: botones o algo los tapa`); await foto('actualizar-' + n);
    for (const q of ['botón', 'atrás']) { if (q === 'atrás') await pedir(); await (q === 'atrás' ? ev('history.back(); true') : tocar('#csno')); await hasta(`!document.querySelector('.tsheetw')`); await pausa(400);
      ok(await ev(`window.__sigo === 1 && location.hash === '#/canciones/corregir' && !!document.querySelector('#toast .tac')`) && await editor() === vis, `${n}: Seguir editando (${q}) recargó o cambió algo`); }
    // Sin lugar para el borrador: no actualiza.
    await ev(`Storage.prototype.__s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.includes('corrige')) throw new Error('lleno'); return this.__s(k, v); }; localStorage.removeItem('${K(S1.id)}'); true`);
    await pedir(); await tocar('#cssi'); await hasta(`/No se pudo guardar el borrador/.test(document.querySelector('#toast').innerText)`); await pausa(300); ok(await ev('window.__sigo === 1'), `${n}: actualizó sin borrador`);
    await ev(`Storage.prototype.setItem = Storage.prototype.__s; true`); await tocar('#toast .tok'); await hasta(`!!document.querySelector('#toast .tac')`);
    await pedir(); await tocar('#cssi'); await hasta(`!window.__sigo && !!document.querySelector('${AV}')`, 20000); ok(await limpiarAv('Seguir editando ' + S1.titulo) && await cont(S1.id) === antes, `${n}: después de actualizar`);

    paso = n + ' cerrar el aviso'; await tocar(AV + ' .faltanx'); ok(await ev(`!document.querySelector('${AV}')`) && await cont(S1.id) === antes, `${n}: cerrar el aviso borró algo`);
    await ev(`location.hash = '#/inicio'; true`); await hasta(`document.body.dataset.screen === 'inicio'`); ok(await ev(`!document.querySelector('${AV}')`), `${n}: cerrado, volvió a salir`);
    await ev(`location.hash = '#/cancion/${S1.id}/m'; true`); await tocar('#edm'); await hasta(`!!document.querySelector('#cg-recu')`); await tocar('#cg-recu'); await hasta(`!document.querySelector('#cg-recu')`); ok(await editor() === vis, `${n}: Recuperar`);
    await ev(`location.hash = '#/inicio'; true`); await hasta(`document.body.dataset.screen === 'inicio'`); await mirar(); ok(await cont(S1.id) === antes && await ev(`!!document.querySelector('#cg-recu')`), `${n}: mirar pisó el borrador que había`);

    paso = n + ' varios'; await pausa(5); await corregir(S2, '\notro'); await reabrir(); await hasta(`!!document.querySelector('${AV}')`); ok(await limpiarAv(`Seguir editando ${S2.titulo} y 1 más`), `${n}: con dos ${await txt(AV)}`); ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: se ensancha`); await foto('varios-' + n);

    paso = n + ' guardar'; for (const [s, q] of [[S2, S1.titulo], [S1, '']]) { await tocar(AV + ' .segir'); await tocar('#cg-pub'); await tocar('#cg-pres #y, .cgfin #y'); await enHash('#/cancion/' + encodeURIComponent(s.id)); ok(await borr(s.id) === null, `${n}: guardado y sigue el borrador de ${s.titulo}`);
      await ev(`location.hash = '#/inicio'; true`); await hasta(`document.body.dataset.screen === 'inicio'`); ok(q ? await limpiarAv('Seguir editando ' + q) : await ev(`!document.querySelector('${AV}')`), `${n}: aviso después de guardar ${s.titulo}: ${await txt(AV)}`); }
    await recargar(); ok(await ev(`!document.querySelector('${AV}')`), `${n}: guardadas, volvió a salir`);

    paso = n + ' carga en revisión'; await ev(`location.hash = '#/ajustes/revisiones'; true`); await tocar('[data-cor]'); await tocar('#cg-rec'); await tocar('#cg-corr'); await escribir('\nmás'); vis = await editor(); await reabrir(); await hasta(`!!document.querySelector('${AV}')`);
    ok(await limpiarAv('Seguir editando Carga inventada'), `${n}: revisión ${await txt(AV)}`); await tocar(AV + ' .segir'); await enHash('#/ajustes/revisiones/corregir'); await hasta(`!!document.querySelector('[data-tx="0"]')`); ok(await editor() === vis, `${n}: revisión, no volvió igual`);
    await sesion('usuario'); await reabrir(); ok(await ev(`!document.querySelector('${AV}')`), `${n}: a un Usuario le ofrece una revisión`);

    paso = n + ' Cargar canción'; await sesion('duenio', { perfilOk: true }); await ev(`localStorage.removeItem('cancionero.corrige.r-k1'); location.hash = '#/canciones/cargar'; true`); await hasta(`!!document.querySelector('#cg-todo')`); await ev(`document.querySelector('#cg-todo').focus(); true`); await cdp('Input.insertText', { text: '[Coro]\nG\nLo pegado' }, S);
    await recargar(); ok(await ev(`document.querySelector('#cg-todo')?.value`) === '[Coro]\nG\nLo pegado', `${n}: Cargar canción perdió lo pegado`);
    await tocar('#cg-can'); await tocar('.cgask #y'); await enHash('#/canciones'); await ev(`location.hash = '#/canciones/cargar'; true`); await hasta(`!!document.querySelector('#cg-todo')`); await recargar(); ok(await ev(`document.querySelector('#cg-todo')?.value`) === '', `${n}: Cancelar en Cargar canción dejó lo pegado`); }
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 300)')); } catch {} }
await A.fin();
if (fallas.length) { console.log('seguir-editando: FALLA', fallas); process.exit(1); }
console.log('seguir-editando: ok (recarga, app reabierta, Actualizar, cerrar el aviso, varios, revisión, guardar y Cargar canción; 375/412)');
process.exit(0);
