// v316: Editar reunión y Nueva reunión dejan borrador (sin tocar el motor) y la app lo ofrece al volver. 375 y 412 px (zoom 100 %),
// claro y oscuro. Correr: node pruebas/borrador-reunion.test.mjs   CAPTURAS=<carpeta>
// REAL=1: los pedidos van al motor de PRUEBA de verdad (js/config.js): crea una reunión lejana, la edita, lee lo guardado en
// otro pedido fresco y la borra. Sin banda ni ensayo guardados, así no avisa a nadie.
import { arrancar, SITIO } from './app-comun.mjs';
import { CONFIG } from '../js/config.js';
const REAL = !!process.env.REAL, F1 = '2031-03-0', copia = x => JSON.parse(JSON.stringify(x));
const linea = (a, b) => ({ t: 'pair', segs: [['G', a], ['C', b]] });
const SONGS = ['Uno', 'Dos'].map((t, i) => ({ id: 'c' + i, titulo: t + ' de prueba', tono: 'G', fuente: t + '.docx', lineas: [{ t: 'sec', v: 'Coro', tono: 'G' }, linea('Letra ', 'inventada')] }));
let R = [], FALLA = false, N = 0;
const real = async (a, b) => { const p = { iglesia: CONFIG.iglesia, a, ...b };
  const r = a === 'todo' ? await fetch(CONFIG.motor.prueba + '?' + new URLSearchParams({ iglesia: CONFIG.iglesia, a, fresco: 1 })) : await fetch(CONFIG.motor.prueba, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) });
  const j = await r.json(); return j.ok ? j.data : { __err: { code: j.code, error: j.error } }; };
const motor = async (a, b) => {
  if (REAL) return /^(todo|crearReunion|verificarClave|editarReunion|borrarReunion|bandaOpciones)$/.test(a) ? real(a, b) : [];
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: copia(R), personas: ['Celia', 'Benito'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'crearReunion') { const r = { id: 'n' + ++N, nombre: b.nombre, fecha: b.fecha, director: b.director, canciones: [] }; R.push(r); return copia(r); }
  if (a === 'editarReunion') { if (FALLA) return { __err: { code: 'dato', error: 'No se aceptó.' } }; const r = R.find(x => x.id === b.id), { bandaBase, privOk, clave, ...c } = b.cambios; Object.keys(c).forEach(k => { if (c[k] === null) delete r[k]; else r[k] = c[k]; }); return copia(r); }
  if (a === 'verificarClave') return true;
  return [];
};
const A = await arrancar(motor, 'borr-reu'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS, URL0 } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
let VER = 900; SITIO.cambia = (p, b) => /sw\.js$/.test(p) ? Buffer.from(String(b).replace(/const VERSION = '[^']+'/, `const VERSION = 'v${VER}-prueba'`).replace(/GRANDES = \{[^}]*\}/, `GRANDES = { beta: ${VER}, alpha: ${VER} }`)) : b;   // cada una, grande: con cartel
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`), J = JSON.stringify, LARGO = REAL ? 60000 : 20000;
const hay = sel => ev(`!!document.querySelector(${J(sel)})`), AV = '.seguir', PEND = '.cgpend:not([hidden])';
const tocar = async sel => { await hasta(`!!document.querySelector(${J(sel)})`); await quieto(); await ev(`document.querySelector(${J(sel)}).click(); true`); };
const poner = (sel, v) => ev(`(() => { const e = document.querySelector(${J(sel)}); e.value = ${J(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const sinClaveB = async (id, n) => ok(!/clave|4821|9753/.test(await ev(`localStorage.getItem('cancionero.reunion.${id}') || ''`)), `${n}: el borrador tiene la clave`);
const enHash = h => hasta(`location.hash === ${J(h)}`, LARGO), borr = async id => JSON.parse(await ev(`localStorage.getItem('cancionero.reunion.${id}')`));
const campos = sels => ev(`JSON.stringify(${J(sels)}.map(s => document.querySelector(s)?.value))`);
const lista = async () => hasta(`!document.querySelector('.esq') && document.body.dataset.screen !== undefined`, LARGO).then(quieto);
const recargar = async () => { await ev('window.__antes = 1; true'); await cdp('Page.reload', {}, S); await hasta(`!window.__antes && document.readyState === 'complete'`, LARGO); await pausa(300); await lista(); };
const reabrir = async () => { await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await hasta(`location.pathname === '/privacidad.html'`); await cdp('Page.navigate', { url: URL0 }, S); await enHash('#/inicio'); await lista(); };
const clave = async CL => { if (CL) { await hasta(`!!document.querySelector('#kk')`); await poner('#kk', CL); await tocar('#af .primary'); } };
const aviso = async (t, n) => { await hasta(`!!document.querySelector('${AV}')`, LARGO); ok((await txt(AV + ' .segir'))[0] === t, `${n}: aviso ${await txt(AV)}`);
  ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: se ensancha`); };
const descartar = async n => { await tocar('#cg-desc'); await hasta(`!!document.querySelector('.tsheetw #cssi')`); ok(J(await txt('.tsheet .cbtn button')) === '["Cancelar","Descartar"]' && await ev(`document.querySelector('#cssi').classList.contains('danger')`), `${n}: confirmación ${await txt('.tsheet')}`); };
let paso = '', idReal = '';
try {
  for (const [w, osc, CL] of [[375, false, '4821'], [412, true, REAL ? '4821' : '']]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`, NOM = 'Reunión de prueba ' + w;
    paso = n + ' nueva'; R = []; FALLA = false; await pantalla(w, osc); await limpio(); if (!CL) await sesion('duenio', { perfilOk: true });
    await abrir('#/reuniones/nueva'); await hasta(`!!document.querySelector('#fk')`, LARGO); ok(await ev(`innerWidth === ${w} && visualViewport.scale === 1`), `${n}: ancho o zoom`);
    await pausa(700); ok(await borr('nueva') === null, `${n}: Nueva reunión sin tocar dejó borrador`);
    const F = ['#fd', '#fn', '#fp', '#fk'], D2 = await ev(`document.querySelector('#fp').options[1].value`);
    await poner('#fn', NOM); await pausa(700); ok(!!await borr('nueva'), `${n}: Nueva no dejó borrador`);
    await poner('#fn', ''); await poner('#fd', await ev(`document.querySelector('#fd').value`)); await pausa(700); ok(await borr('nueva') === null, `${n}: volvió a quedar igual y sigue el borrador`);
    await poner('#fd', F1 + (w === 375 ? 3 : 4)); await poner('#fn', NOM); await poner('#fp', D2); await poner('#fk', '4821'); await pausa(1000); await sinClaveB('nueva', n + ' nueva');
    const c0 = (await campos(F)).replace('4821', ''); await recargar(); await aviso('Seguir editando Nueva reunión', n + ' nueva'); ok(!await hay(PEND), `${n}: aviso y Recuperar a la vez`); await foto('nueva-' + n);
    await tocar(AV + ' .faltanx'); ok(await hay(PEND) && !!await borr('nueva'), `${n}: la ✕`); await foto('nueva-pend-' + n);
    await reabrir(); await aviso('Seguir editando Nueva reunión', n + ' inicio'); await tocar(AV + ' .segir'); await enHash('#/reuniones/nueva'); await hasta(`!!document.querySelector('#fk')`); ok(await campos(F) === c0 && !await hay(PEND + ', ' + AV), `${n}: Nueva no volvió igual: ${await campos(F)} / ${c0}`);
    await poner('#fk', '4821'); await tocar('#f .primary'); await hasta(`/^#\\/reunion\\/[^/]+\\/editar$/.test(location.hash)`, LARGO); const id = idReal = (await ev('location.hash')).split('/')[2];
    await pausa(700); ok(await borr('nueva') === null, `${n}: creada y sigue el borrador`);
    ok(await ev(`!localStorage.getItem('cancionero.reunion.${id}')`), `${n}: borrador sin cambios`);

    paso = n + ' editar'; const P0 = PEDIDOS.length;
    await tocar('[data-re="playlist"]'); await hasta(`!!document.querySelector('#plyt')`); await poner('#plyt', 'https://youtube.com/playlist?list=PLaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa1'); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`);
    await tocar('[data-re="canciones"]'); await tocar('#nn'); await hasta(`!!document.querySelector('.tsheetw textarea')`); await poner('.tsheetw textarea', 'Lectura inventada'); await quieto(); await ev(`[...document.querySelectorAll('.tsheetw button')].find(b => /Guardar|Listo|Agregar/.test(b.textContent)).click(); true`); await hasta(`!!document.querySelector('.ednota')`); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`);
    if (!REAL) { await tocar('[data-re="banda"]'); await tocar('#bad'); await hasta(`!!document.querySelector('#bpq')`); await poner('#bpq', 'Diego'); await tocar('[data-pn]'); await hasta(`/Diego/.test(document.querySelector('#bnd').innerText)`); await quieto(); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`); }
    await tocar('[data-re="datos"]'); await hasta(`!!document.querySelector('#drn')`); await poner('#drn', NOM + ' cambiada'); await poner('#ensd', '2031-03-01'); await poner('#ensh', '19:30'); await tocar('[data-av="0"]'); if (!CL) await poner('#adk', '9753'); await pausa(1000); await sinClaveB(id, n);
    const DS = ['#drd', '#drn', '#drp', '#ensd', '#ensh'], d0 = await campos(DS), av0 = await ev(`[...document.querySelectorAll('[data-av]')].map(x => x.checked).join()`), B0 = await borr(id);
    ok(B0 && B0.r.playlist.yt && B0.r.canciones[0].nota === 'Lectura inventada' && (REAL || B0.r.banda[0].n === 'Diego') && B0.sec.k === 'datos' && B0.sec.r.nombre === NOM + ' cambiada', `${n}: el borrador no tiene todo ${J(B0).slice(0, 400)}`);
    await recargar(); await enHash('#/reunion/' + id); if (!await hay('#ed')) await tocar('[data-mode="m"]');
    await aviso('Seguir editando ' + NOM, n + ' recarga'); ok(!await hay(PEND), `${n}: reunión, aviso y Recuperar a la vez`); await foto('aviso-' + n);
    await tocar(AV + ' .faltanx'); ok(await hay(PEND), `${n}: cerrar el aviso no dejó Recuperar`); await quieto(); await foto('pend-' + n);
    await ev('history.back(); true'); await hasta(`location.hash !== '#/reunion/${id}'`); await quieto(); ok(await ev(`document.querySelector('#app').children.length > 0`), `${n}: el atrás con Recuperar a la vista dejó la pantalla en blanco`);
    await ev(`location.hash = '#/reunion/${id}'; true`); await hasta(`!!document.querySelector('${PEND}')`);
    await tocar('#ed'); await clave(CL); await enHash(`#/reunion/${id}/editar`); ok(await hay(PEND) && !await hay('.ajidx'), `${n}: deja editar encima del borrador`);
    await descartar(n); await tocar('#csno'); await hasta(`!document.querySelector('.tsheetw')`); ok(!!await borr(id), `${n}: cancelar el descarte lo borró`);
    await reabrir(); await aviso('Seguir editando ' + NOM, n + ' reunión inicio'); await tocar(AV + ' .segir'); await clave(CL); await enHash(`#/reunion/${id}/editar/datos`); await hasta(`!!document.querySelector('#drn')`);
    ok(await campos(DS) === d0 && await ev(`[...document.querySelectorAll('[data-av]')].map(x => x.checked).join()`) === av0, `${n}: Datos no volvió igual ${await campos(DS)} / ${d0}`);
    await pausa(700); { const { f, ...x } = await borr(id), { f: g, ...y } = B0; ok(J(x) === J(y), `${n}: recuperar cambió el borrador`); }

    paso = n + ' Actualizar'; VER++; await ev(`navigator.serviceWorker.ready.then(r => r.update()).then(() => true)`); await hasta(`!!document.querySelector('#toast .tac')`, 20000); await ev('window.__sigo = 1; true');
    await tocar('#toast .tac'); await hasta(`!!document.querySelector('.tsheetw #cs-t')`); ok(J(await txt('.tsheet .cbtn button')) === '["Seguir editando","Actualizar igual"]', `${n}: ${await txt('.tsheet')}`); await quieto(); await foto('actualizar-' + n);
    await tocar('#csno'); await hasta(`!document.querySelector('.tsheetw')`); await pausa(300); ok(await ev('window.__sigo === 1') && await campos(DS) === d0, `${n}: Seguir editando recargó`);
    await poner('#drn', NOM + ' final'); await tocar('#toast .tac'); await tocar('#cssi'); await hasta(`!window.__sigo && !!document.querySelector('${AV}')`, LARGO); ok((await borr(id)).sec.r.nombre === NOM + ' final', `${n}: Actualizar no aseguró lo último`);
    ok(!PEDIDOS.slice(P0).some(p => p.a === 'editarReunion'), `${n}: el borrador guardó algo en el motor`);

    paso = n + ' guardar'; await tocar(AV + ' .segir'); await clave(CL); await enHash(`#/reunion/${id}/editar/datos`); if (REAL) await tocar('#ensq'); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`); await hasta(`document.querySelectorAll('[data-re]').length === 4`);
    if (!REAL) { FALLA = true; await tocar('#edsi'); await hasta(`document.querySelector('#ede').textContent === 'No se aceptó.'`); await pausa(600); ok(!!await borr(id), `${n}: falló el guardado y se borró el borrador`); FALLA = false; }
    await tocar('#edsi'); await enHash('#/reunion/' + id); await pausa(700); ok(await borr(id) === null && !await hay(PEND + ', ' + AV), `${n}: guardada y sigue el borrador`);
    const G = (await motor('todo', {})).reuniones.find(x => x.id === id); ok(G.nombre === NOM + ' final' && G.canciones[0].nota === 'Lectura inventada' && /PLaaa/.test(G.playlist.yt) && (REAL || G.banda[0].n === 'Diego' && G.ensayo.h === '19:30'), `${n}: en el motor quedó ${J(G).slice(0, 300)}`);
    await recargar(); ok(!await hay(PEND + ', ' + AV), `${n}: guardada y al recargar vuelve el aviso`);

    paso = n + ' descartar'; await tocar('#ed'); await clave(CL); await tocar('[data-re="datos"]'); await hasta(`!!document.querySelector('#drn')`); await poner('#drn', 'Otra'); await pausa(700); ok(!!await borr(id), `${n}: sin borrador`);
    await poner('#drn', NOM + ' final'); await pausa(700); ok(await borr(id) === null, `${n}: quedó como lo guardado y sigue el borrador`);
    await poner('#drn', 'Otra'); await pausa(700); await recargar(); await tocar(AV + ' .faltanx'); await descartar(n); await quieto(); await foto('descartar-' + n); await tocar('#cssi'); await hasta(`!document.querySelector('.cgpend')`); ok(await borr(id) === null, `${n}: Descartar`);
    // v317: Cancelar y Salir igual son descartar; una salida brusca, no.
    paso = n + ' salir'; const cambiar = async () => { await tocar('#ed'); await clave(CL); await tocar('[data-re="datos"]'); await hasta(`!!document.querySelector('#drn')`); await poner('#drn', 'Otra'); await pausa(700); ok(!!await borr(id), `${n}: sin borrador`); };
    const nada = async q => { ok(await borr(id) === null, `${n} ${q}: quedó borrador`); await recargar(); await pausa(700); ok(await borr(id) === null && !await hay(PEND + ', ' + AV), `${n} ${q}: al recargar hay aviso`); };
    await cambiar(); await tocar('#edno'); await enHash(`#/reunion/${id}/editar`); await nada('Cancelar del apartado');
    await cambiar(); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`); await tocar('#edno'); await enHash('#/reunion/' + id); await nada('Cancelar del índice');
    await cambiar(); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`); await tocar('a.back'); await tocar('#eds'); await enHash('#/reunion/' + id); await nada('Salir igual');
    // Salir igual de un apartado: se va lo de ese apartado y sigue lo ya aceptado en los otros.
    await cambiar(); await tocar('#edsi'); await enHash(`#/reunion/${id}/editar`); await tocar('[data-re="playlist"]'); await hasta(`!!document.querySelector('#plyt')`); await poner('#plyt', ''); await pausa(700); ok((await borr(id)).sec.k === 'playlist', `${n}: apartado abierto`); await ev('history.back(); true'); await tocar('#eds'); await enHash(`#/reunion/${id}/editar`);
    { const b = await borr(id); ok(b && b.sec === null && b.r.nombre === 'Otra' && b.r.playlist.yt, `${n}: Salir igual del apartado ${J(b).slice(0, 200)}`); }
    await recargar(); ok((await borr(id)) && await hay(AV), `${n}: salida brusca sin aviso`); await tocar(AV + ' .faltanx'); await tocar('#cg-desc'); await tocar('#cssi'); await hasta(`!document.querySelector('.cgpend')`);
    await ev(`localStorage.setItem('cancionero.reunion.${id}', JSON.stringify({ f: 1, base: { id: '${id}' }, r: { id: '${id}', claveN: '9753' }, sec: null })); localStorage.setItem('cancionero.reunion.nueva', JSON.stringify({ f: 1, d: { nombre: 'x', clave: '4821' } })); true`); await recargar(); await sinClaveB(id, n + ' de v316'); await sinClaveB('nueva', n + ' de v316'); await ev(`localStorage.removeItem('cancionero.reunion.${id}'); localStorage.removeItem('cancionero.reunion.nueva'); true`);
    if (!CL) { await ev(`localStorage.setItem('cancionero.reunion.${id}', JSON.stringify({ f: 1, yo: 'otra@x.com', base: { id: '${id}' }, r: { id: '${id}', nombre: 'x' }, sec: null })); true`); await reabrir(); ok(!await hay(AV), `${n}: ofrece el borrador de otra cuenta`); }
    paso = n + ' borrar'; await motor('borrarReunion', { id, clave: '4821' }).then(x => ok(REAL ? x === true : true, `${n}: no se borró ${J(x)}`)); idReal = '';
    if (REAL) ok(!(await motor('todo', {})).reuniones.some(x => x.id === id), `${n}: la reunión de prueba sigue en el motor`); }
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await foto('falla').catch(() => {}); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 300)')); } catch {} }
if (REAL && idReal) console.log('limpieza:', idReal, J(await motor('borrarReunion', { id: idReal, clave: '4821' })));
await A.fin();
if (fallas.length) { console.log('borrador-reunion: FALLA', fallas); process.exit(1); }
console.log(`borrador-reunion: ok (${REAL ? 'motor de PRUEBA real' : 'motor simulado'}; Nueva, todos los apartados, Actualizar, guardar, descartar; 375/412)`);
process.exit(0);
