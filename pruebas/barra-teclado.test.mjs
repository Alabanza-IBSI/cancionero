// v367: con el teclado abierto (Android achica la pantalla) la barra de abajo no sube con él. El teclado se simula achicando el alto.
import { arrancar } from './app-comun.mjs';
import { readFileSync } from 'node:fs';
const base = Object.values(JSON.parse(readFileSync(new URL('./canciones-prueba.json', import.meta.url), 'utf8')));
const SONGS = Array.from({ length: 60 }, (_, i) => ({ ...base[i % base.length], id: 'c' + i, titulo: 'Canción ' + String(i).padStart(2, '0') }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2099-01-04', director: 'Ana', canciones: [{ id: 'c0', tono: 'G' }, { id: 'c1', tono: 'G' }] }, { id: 'r0', nombre: 'Pasada', fecha: '2026-01-04', director: 'Ana', canciones: [{ id: 'c0', tono: 'G' }] }];
const motor = a => a === 'todo' ? { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] }
  : a === 'cuenta' ? { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', opciones: [], instrumentos: [], google: 'Yo' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] }
  : a === 'miRol' ? { email: 'yo@x.com', rol: 'duenio' } : a === 'revisiones' ? { cargas: [], pedidos: [], sugerencias: [], planilla: [] } : [];
const { cdp, S, ev, hasta, abrir, foto, pausa, sesion, limpio, fin } = await arrancar(motor, 'barra-teclado');
let f = 0, n = 0; const ok = (b, m) => { n++; if (!b) { f++; console.log('✗ ' + m); } };
// Pantalla del teléfono de 892; la app, 820 sin teclado. El ancho y el alto de la pantalla no cambian al abrirlo.
const alto = async (w, h, sw = w, sh = 892, mobile = true) => { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: sw, screenHeight: sh, deviceScaleFactor: 2, mobile }, S); await hasta(`innerHeight === ${h} && innerWidth === ${w}`); await ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'); };
// Lo de abajo que se ve, en la mitad visible de la pantalla.
const abajo = () => ev(`[...document.querySelectorAll('.tabbar, .status, .snav, .fab:not(.arriba)')].filter(e => { const r = e.getBoundingClientRect(); return r.height && r.top < innerHeight && getComputedStyle(e).visibility === 'visible'; }).map(e => e.className.split(' ')[0]).join()`);
await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }, S);   // un celular: (pointer: coarse)
try {
  for (const w of [375, 412]) {
    await limpio(); await sesion('duenio'); await alto(w, 820); await abrir('#/canciones'); await hasta("!!document.querySelector('#q') && document.querySelectorAll('#res li').length > 5");
    const ant = await abajo(); ok(ant.includes('tabbar'), `${w}: la barra no está sin teclado (${ant})`);
    await ev("document.querySelector('#q').focus(), true"); ok((await abajo()).includes('tabbar'), `${w}: se fue con solo el foco`);
    await alto(w, 480); ok(await abajo() === '', `${w}: con el teclado se ve ${await abajo()}`); await foto(`teclado-${w}`);
    await ev("document.querySelector('#q').value = 'Canción 1', document.querySelector('#q').dispatchEvent(new Event('input', { bubbles: true })), true"); await pausa(300);
    ok(await ev("(() => { const L = [...document.querySelectorAll('#res li')].filter(l => { const r = l.getBoundingClientRect(); return r.height && r.bottom <= innerHeight && r.bottom > innerHeight - 70; }), l = L[L.length - 1], r = l && l.getBoundingClientRect(); return !!l && l.contains(document.elementFromPoint(r.left + 20, r.top + r.height / 2)); })()"), `${w}: el último resultado a la vista está tapado`);
    // El atrás de Android cierra el teclado y deja el foco en el campo.
    await alto(w, 820); ok(await abajo() === ant, `${w}: no volvió al cerrar el teclado (${await abajo()})`); await foto(`sin-teclado-${w}`);
    await alto(820, 380, 892, w); ok((await abajo()).includes('tabbar'), `${w} acostado, sin teclado: no está la barra`);
    await alto(820, 190, 892, w); ok(await abajo() === '', `${w} acostado, con teclado: se ve ${await abajo()}`);
    await alto(w, 820); await ev("document.activeElement.blur(), true"); await alto(w, 430); ok((await abajo()).includes('tabbar'), `${w}: en pantalla partida, sin escribir, falta la barra`);
    // Las otras con barra de abajo y campos: crear una reunión, y una hoja de escribir sobre una canción de la reunión.
    await alto(w, 820);
    for (const h of ['#/reuniones', '#/reunion/r1/0', '#/ajustes']) { await abrir(h); await pausa(400); const a = await abajo(); ok(a !== '', `${w} ${h}: sin nada abajo`);
      await ev("(() => { const i = document.createElement('input'); i.id = 'zz'; document.querySelector('#app').prepend(i); i.focus({ preventScroll: true }); })()"); await alto(w, 480); ok(await abajo() === '', `${w} ${h}: con el teclado se ve ${await abajo()}`);
      await alto(w, 820); ok(await abajo() === a, `${w} ${h}: no volvió (${a} → ${await abajo()})`); }
  }
  // En la compu, achicar la ventana escribiendo no saca nada.
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }, S); await alto(900, 800, 1920, 1080, false); await abrir('#/canciones'); await hasta("!!document.querySelector('#q')"); await ev("document.querySelector('#q').focus(), true"); await alto(900, 400, 1920, 1080, false);
  ok((await abajo()).includes('tabbar'), 'compu: se fue la barra con la ventana baja');
} catch (e) { f++; console.log('✗ ' + e.message); }
await fin(); console.log(f ? `barra-teclado: ${f} FALLAS de ${n}` : `barra-teclado: ${n} bien`); process.exit(f ? 1 : 0);
