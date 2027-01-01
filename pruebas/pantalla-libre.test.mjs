// v337. Pantalla libre en la canción de una reunión y en la suelta, con toques y gestos reales a 375 y 412 px, como Android (pantalla
// completa; el atrás la cierra sin tocar el historial) y como iPhone (sin pantalla completa; el gesto es un atrás del historial).
// Además: la fila de botones entra entera, el pie mide 49 px y en Cantante las partes sin letra muestran solo su título.
// Correr: node pruebas/pantalla-libre.test.mjs
import { arrancar } from './app-comun.mjs';
const es = n => [{ t: 'sec', v: n }, ...['Un renglón de letra inventada', 'para probar cómo se lee', 'otro renglón de la canción', 'y el último de la parte'].map(x => ({ t: 'pair', segs: [['D', x.slice(0, 10)], ['G', x.slice(10)]] })), { t: 'blank' }];
const L = [{ t: 'sec', v: 'Intro x2' }, { t: 'ch', v: 'D  G  Bm  A' }, { t: 'blank' }, ...['Estrofa 1', 'Coro', 'Estrofa 2', 'Puente', 'Estrofa 3', 'Estrofa 4', 'Estrofa 5', ...Array.from({ length: 21 }, (_, i) => 'Estrofa ' + (i + 6))].flatMap(es), { t: 'sec', v: 'Final' }, { t: 'ch', v: 'D  A' }];
// Larga a propósito: con la máquina cargada, el impulso del dedo llegaba al final y el desplazamiento se detenía solo (v354).
const SONGS = ['Canción de ejemplo', 'Canto inventado de prueba', 'Otra canción'].map((titulo, i) => ({ id: 's' + i, titulo, interprete: 'Grupo Inventado', bpm: 72, tono: 'D', tonos: ['D'], tonoOriginal: 'E', lineas: L, estado: 'oficial' }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2030-01-03', director: 'Feli', canciones: SONGS.map((s, i) => ({ pid: 'p' + i, id: s.id, tono: ['D', 'A', 'G'][i], quien: 'Feli', arr: [] })) }];
const A = await arrancar(a => a === 'todo' ? { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Feli'] } : /^(sesiones|avisos|pedidos|misNotas|misBorradores)$/.test(a) ? [] : null, 'libre');
const { cdp, S, ev, hasta, pausa, abrir, foto, pantalla, limpio, URL0 } = A, fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__lock = 0; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { __lock++; const t = new EventTarget(); t.release = async () => { __lock--; }; return t; } } });
  if (/iPhone/.test(navigator.userAgent)) { delete Element.prototype.requestFullscreen; delete Document.prototype.exitFullscreen; }` }, S);
const dedo = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }, S);
const toque = async (x, y) => { await dedo('touchStart', x, y); await pausa(40); await dedo('touchEnd'); await pausa(120); };
const centro = sel => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); return toque(...await centro(sel)); };   // v356: con la máquina cargada podía no estar dibujado todavía
// v368: los controles duran 3 s. Con la máquina cargada se iban antes de tocarlos: si ya no están, otro toque los muestra.
const tocarControl = async (x, sel) => { for (let k = 0; k < 5; k++) { await toque(x, 300); if (await hasta(`!!document.querySelector(${JSON.stringify(sel)})`, 1000).then(() => 1, () => 0)) return toque(...await centro(sel)); } throw new Error('los controles no aparecen: ' + sel); };
const mover = async (x0, y0, x1, y1) => { await dedo('touchStart', x0, y0); for (let k = 1; k <= 6; k++) { await dedo('touchMove', x0 + (x1 - x0) * k / 6, y0 + (y1 - y0) * k / 6); await pausa(16); } await dedo('touchEnd'); };
const libre = () => ev(`document.body.classList.contains('libre')`), y = () => ev('scrollY');
const seVe = sel => ev(`!!document.querySelector(${JSON.stringify(sel)})?.checkVisibility({ visibilityProperty: true })`);
const renglon = () => ev(`(() => { const e = [...document.querySelectorAll('.lines .parte > *')].find(x => x.getBoundingClientRect().bottom > 0), r = e.getBoundingClientRect(); return [[...document.querySelectorAll('.lines .parte > *')].indexOf(e), Math.round(r.top)]; })()`);
const cerca = (a, b) => a[0] === b[0] && Math.abs(a[1] - b[1]) <= 2;
let n = '';
// El atrás de cada teléfono. Android en pantalla completa: Chrome sale de ella y no hay popstate.
const atras = async ios => { await ev(ios ? 'history.back(); true' : 'document.exitFullscreen(); true'); await hasta(`!document.body.classList.contains('libre')`); await pausa(400); };
const fila = async () => ev(`(() => { const F = document.querySelector('.ctl-c'), f = F.getBoundingClientRect(), B = [...F.querySelectorAll('button, .now')].map(b => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = b.id === 'sw' ? b.querySelector('svg').getBoundingClientRect() : g.getBoundingClientRect(); return { id: b.id, l: r.left, r: r.right, ok: t.left >= r.left - .5 && t.right <= r.right + .5, y: Math.round(r.top + r.height / 2) }; });
  return { mal: B.filter(b => !b.ok).map(b => b.id), fuera: B.some(b => b.l < f.left - 1 || b.r > f.right + 1), filas: new Set(B.map(b => b.y)).size, pisa: B.some((b, i) => i && b.l < B[i - 1].r - 1.5), sw: document.documentElement.scrollWidth <= innerWidth }; })()`);
const filaBien = async q => { const f = await fila(); ok(!f.mal.length && !f.fuera && f.filas === 1 && !f.pisa && f.sw, `${n}: fila de botones ${q} ${JSON.stringify(f)}`); };
const UA = { a: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', i: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
try {
  for (const [w, osc, ios] of [[375, false, false], [412, true, false], [375, true, true], [412, false, true]]) {
    n = `${w}-${osc ? 'oscuro' : 'claro'}-${ios ? 'iphone' : 'android'}`;
    await cdp('Emulation.setUserAgentOverride', { userAgent: UA[ios ? 'i' : 'a'] }, S); await pantalla(w, osc); await limpio();
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('#/reunion/r1/0'); await hasta(`!!document.querySelector('#libre')`, 15000); await pausa(500);
    ok(await ev('innerWidth') === w, `${n}: ancho`); await filaBien('Músico');
    const pie = await ev(`document.querySelector('.snav').getBoundingClientRect().height`); ok(Math.round(pie) === 49, `${n}: pie ${pie}`); await foto('normal-' + n);
    // Entrar a mitad de la canción: el mismo renglón en el mismo lugar.
    await ev('scrollTo(0, 420); true'); await pausa(200); const a0 = await renglon();
    await ev('scrollTo(0, 0); true'); await tocar('#libre'); await hasta(`document.body.classList.contains('libre')`); await pausa(300); ok(await y() === 0, `${n}: entrar desde arriba queda arriba`);
    ok(await ev('!!document.fullscreenElement') === !ios, `${n}: pantalla completa`); ok(await ev('__lock') === 1, `${n}: pantalla encendida`);
    for (const s of ['.ctl', '.stamp', '.songhead .meta', '.sheetend', '.back', '.edm', '.snav .pv', '#volverf']) ok(!await seVe(s), `${n}: se ve ${s}`);
    ok(await seVe('.title') && await seVe('.snav .pos') && await seVe('.snav .nx b'), `${n}: falta el título o el pie`);
    const m = await ev(`({ t: getComputedStyle(document.querySelector('.title')).fontSize, p: document.querySelector('.snav').getBoundingClientRect().height, f: Math.round(innerHeight - document.querySelector('.snav').getBoundingClientRect().bottom), k: document.querySelector('.lines .sg b').textContent, x: document.querySelector('.snav').innerText.replace(/\\s+/g, ' ').trim() })`);
    ok(m.t === '15px' && m.p === 24 && m.f === 0 && m.k === 'D' && /^1 de 3 Canto inventado de prueba A$/.test(m.x), `${n}: medidas ${JSON.stringify(m)}`); await foto('libre-' + n);
    // v340: con la franja de la cámara (40 px), en Android el título va arriba, a 12 px del borde (v341); en iPhone queda abajo de la hora. Entre partes, un tercio.
    const sep = () => ev(`(() => { const P = [...document.querySelectorAll('.lines .parte')], e = getComputedStyle(P[1]), L = getComputedStyle(document.querySelector('.lines')); return [+(parseFloat(e.marginTop) / parseFloat(e.fontSize)).toFixed(2), L.fontSize, getComputedStyle(document.querySelector('.lines .pair')).marginBottom, document.querySelector('.lines .pair').getBoundingClientRect().height]; })()`);
    await cdp('Emulation.setSafeAreaInsetsOverride', { insets: { top: 40, topMax: 40 } }, S); await pausa(150);
    const tit = await ev(`document.querySelector('.title').getBoundingClientRect().top`); ok(tit === (ios ? 44 : 12), `${n}: título a ${tit} px`); await cdp('Emulation.setSafeAreaInsetsOverride', { insets: {} }, S); await pausa(150);
    const s1 = await sep(), s2 = await ev(`(() => { document.body.classList.remove('libre'); return true; })()`) && await sep(); await ev(`document.body.classList.add('libre'); true`);
    ok(s1[0] === .35 && s2[0] === 1.1 && JSON.stringify(s1.slice(1)) === JSON.stringify(s2.slice(1)), `${n}: entre partes ${JSON.stringify([s1, s2])}`);
    // Un toque sobre un acorde: controles, sin diagrama; se van solos a los 3 s. A+ agranda.
    await toque(...await ev(`(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('.lines .sg b')); const r = g.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`));
    ok(await seVe('#librec') && !await ev(`!!document.querySelector('.tsheetw')`), `${n}: el toque no muestra los controles o abre el diagrama`); await foto('controles-' + n);
    const fs = () => ev(`parseFloat(getComputedStyle(document.querySelector('.lines')).fontSize)`), f0 = await fs(); await tocar('#librec [data-l="bg"]'); ok(await fs() > f0, `${n}: A+`); await tocar('#librec [data-l="sm"]'); ok(await fs() === f0, `${n}: A−`);
    const t0 = Date.now(); await hasta(`!document.querySelector('#librec')`, 6000); const dt = Date.now() - t0; ok(dt > 2300 && dt < 3600, `${n}: controles ${dt} ms`);
    // Desplazamiento: ▶, un toque no lo pausa, moverla con el dedo tampoco, ❚❚ sí.
    await tocarControl(w / 2, '#librec [data-lp]'); await hasta('scrollY > 3'); await toque(w / 2, 300); const y1 = await y(); await hasta(`scrollY > ${y1} + 3`).catch(() => fallas.push(`${n}: el toque pausó`));
    ok(await ev(`document.querySelector('#librec [data-lp]')?.textContent`) === '❚❚', `${n}: botón de pausa`); ok(!await seVe('#autop'), `${n}: se ve la pastilla`);
    await mover(w / 2, 600, w / 2, 350); const y2 = await y(); ok(y2 > y1 + 120, `${n}: el dedo no la mueve ${y1} ${y2}`); await pausa(900); const y3 = await y(); await hasta(`scrollY > ${y3} + 3`).catch(() => fallas.push(`${n}: moverla con el dedo la pausó`)); ok(await y() >= y2, `${n}: no sigue desde ahí`);
    // Deslizar de costado: siguiente, sin salir; el desplazamiento sigue desde arriba. En el borde, no.
    await mover(10, 400, 200, 400); await pausa(300); ok(await libre() && await ev('location.hash') === '#/reunion/r1/0', `${n}: el borde cambió de canción o salió`);
    await mover(w - 60, 400, 60, 400); await hasta(`location.hash === '#/reunion/r1/1' && document.querySelector('.title').textContent.includes('Canto inventado')`); await pausa(500);
    ok(await libre() && await y() < 60 && await ev(`document.querySelector('.lines .sg b').textContent`) === 'A', `${n}: siguiente canción`); const y4 = await y(); await hasta(`scrollY > ${y4} + 3`).catch(() => fallas.push(`${n}: el desplazamiento no siguió en la canción nueva`));
    await tocarControl(w / 2, '#librec [data-lp]'); const y5 = await y(); await pausa(400); ok(await y() === y5, `${n}: ❚❚ no pausa`);
    // Ir y volver deslizando: siempre dentro del modo (Chrome no suma su propio atrás/adelante).
    for (const [x0, x1, k] of [[60, w - 60, 0], [w - 60, 60, 1], [60, w - 60, 0], [w - 60, 60, 1]]) { await mover(x0, 400, x1, 400); await hasta(`location.hash === '#/reunion/r1/${k}' && document.querySelector('.snav .pos').textContent === '${k + 1} de 3'`); await pausa(450); ok(await libre(), `${n}: deslizar a la ${k + 1} salió del modo`); }
    if (!ios) ok(await ev('!!document.fullscreenElement'), `${n}: cambiar de canción salió de la pantalla completa`);
    // Atrás: vista normal, la misma canción y el mismo renglón. Otro atrás: la reunión.
    await ev('scrollTo(0, 520); true'); await pausa(150); const r0 = await renglon(); await atras(ios); const r1 = await renglon();
    ok(cerca(r0, r1), `${n}: salir movió la letra ${r0} ${r1}`); ok(await ev('location.hash') === '#/reunion/r1/1' && await ev(`document.querySelector('.title').textContent.includes('Canto inventado')`), `${n}: canción al salir`);
    ok(await seVe('.ctl') && !await ev(`!!document.querySelector('#librec')`) && await ev('__lock') === 0, `${n}: quedó algo del modo`); ok(await ev('!document.fullscreenElement'), `${n}: quedó en pantalla completa`);
    await ev('history.back(); true'); await hasta(`location.hash === '#/reunion/r1' && !!document.querySelector('.setlist')`).catch(() => fallas.push(`${n}: el segundo atrás no fue a la reunión`)); await pausa(400);
    // Cantante, canción suelta: solo el título de las partes sin letra.
    await ev(`location.hash = '#/cancion/s2/c'; true`); await hasta(`!!document.querySelector('.lines.singer') && !!document.querySelector('#libre')`); await pausa(400); await filaBien('Cantante');
    const P = await ev(`[...document.querySelectorAll('.lines .parte')].map(p => p.innerText.trim())`); ok(P[0] === '[Intro] x2' && P[P.length - 1] === '[Final]' && P[1].startsWith('[Estrofa 1]'), `${n}: Cantante ${JSON.stringify([P[0], P[P.length - 1]])}`); await foto('cantante-' + n);
    await ev('scrollTo(0, 400); true'); await pausa(150); const s0 = await renglon(); await ev(`document.querySelector('#libre').click(); true`); await pausa(400); ok(await libre() && cerca(s0, await renglon()), `${n}: suelta, entrar movió la letra`); await foto('libre-suelta-' + n);
    await (ios || !await ev('!!document.fullscreenElement') ? atras(true) : atras(false)); ok(await ev('location.hash') === '#/cancion/s2/c' && cerca(s0, await renglon()), `${n}: suelta, salir`);
    ok(a0.length === 2, n);
  }
  // 360 px: la fila también entra (v85).
  n = '360'; await cdp('Emulation.setUserAgentOverride', { userAgent: UA.a }, S); await pantalla(360, false); await ev(`location.hash = '#/reunion/r1/0'; true`); await hasta(`!!document.querySelector('.snav #nx') && !!document.querySelector('#dn')`); await pausa(500); await filaBien('Músico'); await foto('normal-360');
} catch (e) { fallas.push(n + ': ' + e.message); } finally { await A.fin(); }
if (fallas.length) { console.log('pantalla-libre: FALLA\n' + fallas.join('\n')); process.exit(1); }
console.log('pantalla-libre: ok (375/412, Android e iPhone, claro/oscuro)'); process.exit(0);
