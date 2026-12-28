// v336, en la app: (1) dos canciones con el mismo título y una reunión con cada una: Última vez, tono, tonos por persona y tono al
// abrir son de cada versión; otro Word de la misma versión suma. (2) Vista en la reunión y abierta después desde Canciones, abre en
// su tono. (3) Banda en un renglón, cerrada al entrar, se abre y se cierra ahí mismo. (4) Cartel "Nueva" 48 h desde que entró.
// (5) "X fue aprobada…" con la app abierta. 375 y 412 px, claro y oscuro, toques reales. Correr: node pruebas/versiones-app.test.mjs
import { arrancar } from './app-comun.mjs';
const lin = [{ t: 'sec', v: 'Coro' }, { t: 'pair', segs: [['A', 'Canto '], ['D', 'nuevo']] }];
const S = (id, interprete, tono, mas = {}) => ({ id, titulo: 'Canto inventado', interprete, tono, tonos: [tono], lineas: lin, estado: 'oficial', ...mas });
const hace = h => new Date(Date.now() - h * 36e5).toISOString();
const nueva = (d, f = d) => ({ nov: { tipo: 'nueva', d: hace(d), f: hace(f) } });
const SONGS = [S('uno', 'Grupo Uno', 'A', { tonoOriginal: 'A' }), S('uno-g', 'Grupo Uno', 'G', { tonoOriginal: 'A' }), S('dos', 'Grupo Dos', 'D', { tonoOriginal: 'D', ...nueva(47) }), S('tres', 'Grupo Tres', 'E'),
  { ...S('vieja', 'X', 'C', nueva(49, 1)), titulo: 'Entró hace más de 48' }, { ...S('corregida', 'X', 'C', { nov: { tipo: 'actualizada', f: hace(1) } }), titulo: 'Solo corregida' },
  { ...S('n-rev', 'X', 'C'), titulo: 'Sin revisar', estado: 'nueva' }];
const BANDA = [['Feli', ['Voz']], ['Benito', ['Piano', 'Voz']], ['Celia', ['Bajo']], ['Elio', ['Batería']], ['Ramona', ['Voz']], ['Vilma', ['Guitarra acústica']]].map(([n, i]) => ({ n, c: '', i }));
const R = (id, fecha, cancion, tono, quien, mas = {}) => ({ id, nombre: 'Reunión ' + id, fecha, director: quien, canciones: [{ pid: 'a', id: cancion, tono, quien, arr: [] }], ...mas });
// r1 (uno en F) ya está en el Registro; r2 (dos en C) todavía no.
const REUS = [R('r1', '2026-12-06', 'uno', 'F', 'Feli', { registrada: true }), R('r2', '2026-12-13', 'dos', 'C', 'Benito', { banda: BANDA })];
const HIST = [{ f: '2026-11-01', id: 'uno-g', t: 'G', q: 'Celia', o: 'domingo' }, { f: '2026-12-06', id: 'uno', t: 'F', q: 'Feli', o: 'reunión r1#a#uno' }];
const A = await arrancar(a => a === 'todo' ? { info: {}, canciones: SONGS, historial: HIST, reuniones: REUS, personas: ['Feli', 'Benito', 'Celia'] } : /^(sesiones|avisos|pedidos|misNotas|misBorradores)$/.test(a) ? [] : null, 'vers');
const { cdp, S: SS, ev, hasta, pausa, abrir, foto, pantalla, limpio, txt } = A, fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const tocar = async sel => { const p = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }, SS); await pausa(50); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, SS); await pausa(500); };
const ir = async (h, sel) => { await ev(`location.hash = ${JSON.stringify(h)}; true`); await hasta(`location.hash === ${JSON.stringify(h)} && !!document.querySelector(${JSON.stringify(sel)})`); await pausa(500); };
let n = '';
try {
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    n = `${w}-${osc ? 'oscuro' : 'claro'}`; await pantalla(w, osc); await limpio();
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm', r2: 'm' } })); true`);
    // 1. Cada versión, lo suyo.
    const ficha = async id => { await ir('#/cancion/' + id, '[data-mode]'); if (await ev(`!!document.querySelector('#ppb')`)) await tocar('#ppb');
      return { h: (await txt('.hist-row')).join(' | '), p: (await txt('.ppl li')).join(' | '), k: (await txt('.stamp-k'))[0] }; };
    await abrir('#/cancion/uno'); await hasta(`!!document.querySelector('[data-mode]')`, 15000); ok(await ev('innerWidth') === w, `${n}: ancho`);
    const u = await ficha('uno'); ok(/06-12-2026 · Feli/.test(u.h) && /Tono última vez\s*F/.test(u.h) && /Feli F/.test(u.p) && /Celia G/.test(u.p) && !/Benito/.test(u.p) && u.k === 'A', `${n}: uno ${JSON.stringify(u)}`);
    const d = await ficha('dos'); ok(/13-12-2026 · Benito/.test(d.h) && /Tono última vez\s*C/.test(d.h) && /^Benito C[^|]*$/.test(d.p) && d.k === 'D', `${n}: dos ${JSON.stringify(d)}`); await foto('version-dos-' + n);
    const t = await ficha('tres'); ok(!t.h && !t.p && t.k === 'E', `${n}: tres, sin historial propio ${JSON.stringify(t)}`);
    // 2. En la reunión (C) y después desde Canciones: su tono (D).
    const acordes = `document.querySelector('#app .pair').textContent.replace(/\\s+/g, ' ')`;
    await ir('#/reunion/r2/0', '#dn'); const enR = await ev(acordes);
    await ir('#/cancion/dos/m', '#dn'); const suelta = await ev(acordes);
    ok(/^GCanto ?Cnuevo/.test(enR) && /^ACanto ?Dnuevo/.test(suelta), `${n}: en la reunión ${enR}, suelta ${suelta}`); await foto('hoja-dos-' + n);
    // 3. Banda.
    await ir('#/reunion/r2', '.bandad'); const B = () => ev(`(() => { const b = document.querySelector('.bandad'), l = document.querySelector('.setlist'), r = b.getBoundingClientRect(); return { t: b.querySelector('summary').textContent, o: b.open, alto: Math.round(r.height), hueco: Math.round(l.getBoundingClientRect().top - r.bottom), v: b.querySelector('.bandav').checkVisibility({ contentVisibilityAuto: true, checkVisibilityCSS: true }), sw: document.documentElement.scrollWidth, h: location.hash }; })()`);
    let b = await B(); ok(b.t === 'Banda · 6 integrantes' && !b.o && !b.v && b.alto <= 48 && b.alto >= 44 && b.hueco <= 16 && b.sw <= w, `${n}: banda cerrada ${JSON.stringify(b)}`); await foto('banda-cerrada-' + n);
    await tocar('.bandad summary'); b = await B(); ok(b.o && b.v && b.h === '#/reunion/r2' && b.sw <= w && (await txt('.bvi')).includes('Vilma · Guitarra acústica'), `${n}: banda abierta ${JSON.stringify(b)}`); await foto('banda-abierta-' + n);
    await tocar('#sm2'); ok((await B()).o, `${n}: cambiar de modo la cerró`);
    await tocar('.bandad summary'); ok(!(await B()).o, `${n}: no se cierra`); await tocar('.bandad summary');
    await ir('#/reuniones', '#nw'); await ir('#/reunion/r2', '.bandad'); ok(!(await B()).o, `${n}: al volver a entrar no está cerrada`);
    // 4. Cartel "Nueva".
    await ir('#/canciones', '[data-id="dos"]'); const C = await ev(`[...document.querySelectorAll('[data-id]')].filter(e => e.querySelector('.nueva')).map(e => e.dataset.id).sort()`);
    ok(JSON.stringify(C) === '["dos","n-rev"]', `${n}: con cartel ${JSON.stringify(C)}`);
    await ir('#/cancion/dos', '[data-mode]'); await ir('#/canciones', '[data-id="dos"]'); ok(await ev(`!!document.querySelector('[data-id="dos"] .nueva')`), `${n}: abrirla sacó el cartel`); await foto('canciones-' + n);
    // 5. Aviso con la app abierta.
    await ev(`navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { aviso: 'Canto inventado fue aprobada y ya está en el cancionero' } })); true`);
    await hasta(`!document.querySelector('#toast').hidden`); ok((await txt('#toast'))[0].includes('Canto inventado fue aprobada y ya está en el cancionero'), `${n}: aviso ${await txt('#toast')}`); await foto('aviso-' + n);
  }
} catch (e) { fallas.push(`${n} error: ${e.stack || e}`); }
await A.fin();
if (fallas.length) { console.log('versiones-app: FALLA\n' + fallas.join('\n')); process.exit(1); }
console.log('versiones-app: ok (375/412 claro/oscuro)'); process.exit(0);
