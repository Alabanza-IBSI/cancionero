// v307: ensayo de la reunión. Toques reales a 375 y 412 px, claro y oscuro (y sin cortes a 360).
// - Datos → Ensayo: día con el calendario y hora con las ruedas (v308: 24 h; v309: minutos de 1 en 1): deslizar y soltar encaja en el más cercano,
//   tocar arriba o abajo cambia, arranca en la cargada o en 10:00, Listo devuelve la que está al medio. Tamaño fijo, nada se mueve.
// - Avisos: los tres de siempre marcados; desmarcar, sumar personalizados (días a una hora, horas antes) y el tope de 5.
// - Se guarda con el Guardar de Editar, en el pedido de la reunión; se ve debajo de "Dirige …" en un renglón; se borra.
// CAPTURAS=<carpeta>. Correr: node pruebas/ensayo.test.mjs
import { arrancar } from './app-comun.mjs';
let R; const copia = x => JSON.parse(JSON.stringify(x));
const reiniciar = () => { R = { id: 'r1', nombre: 'Domingo 27-12-2026', fecha: '2026-12-27', director: 'Celia', canciones: [], banda: [{ n: 'Ana', c: '', i: ['Voz'] }] }; };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [copia(R)], personas: ['Celia', 'Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'editarReunion') { const { bandaBase, base, privOk, clave, ...c } = b.cambios; Object.keys(c).forEach(k => { if (c[k] === null) delete R[k]; else R[k] = c[k]; }); return copia(R); }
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
const lugar = () => ev(`JSON.stringify([...document.querySelectorAll('${H} .tsheet, ${H} .tsheet h3, ${H} .ruedas, ${H} .rueda, ${H} button')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }))`);
const entera = () => ev(`(() => { const h = document.querySelector('${H} .tsheet'); return h.getBoundingClientRect().top >= 0 && h.scrollHeight <= h.clientHeight && h.scrollWidth <= h.clientWidth && [...h.querySelectorAll('button')].every(b => b.getBoundingClientRect().height >= 40); })()`);
// Una rueda: lo que dice, lo que se ve al medio (grande) y a los lados (chico y apagado), y si quedó encajada.
const R0 = q => `${H} [data-r="${q}"]`;
const rueda = q => ev(`(() => { const e = document.querySelector('${R0(q)}'), r = e.getBoundingClientRect(), F = [...e.children].map(f => { const b = f.getBoundingClientRect(); return { t: f.textContent, d: Math.round(((b.top + b.bottom) / 2 - r.top - r.height / 2) / 56 * 100) / 100, a: b.height, o: +getComputedStyle(f).opacity }; }).filter(f => Math.abs(f.d) < 1.5);
  return { v: e.getAttribute('aria-valuetext'), top: e.scrollTop, F }; })()`);
// Quieta de verdad: 400 ms seguidos sin moverse (un toque tarda un par de cuadros en arrancar).
const encajada = async q => { await ev('window.__q = null; true'); await hasta(`(() => { const e = document.querySelector('${R0(q)}'), t = e.scrollTop, y = performance.now(); if (!window.__q || __q.t !== t) window.__q = { t, y }; return y - __q.y > 400; })()`);
  // v364: Chrome avisa del movimiento recién al dibujar el cuadro siguiente; con la máquina cargada, en 400 ms podía no haber ninguno y se leía la hora de antes.
  await ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'); return rueda(q); };
const bien = (x, m) => { const c = x.F.find(f => f.d === 0); ok(c && c.t === x.v && c.o === 1 && c.a > 50, `${m}: no encajó ${JSON.stringify(x)}`); ok(x.F.filter(f => f !== c).every(f => Math.abs(f.d) === 1 && f.o < .5 && f.a < 40), `${m}: los de los lados ${JSON.stringify(x.F)}`); };
const T = (type, p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] }, S);
// Deslizar dy píxeles, quedarse quieto y soltar: tiene que ir al más cercano de donde estaba.
const arrastrar = async (q, dy, m) => { const c = await ev(`(() => { const r = document.querySelector('${R0(q)}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`), a = await rueda(q);
  await T('touchStart', c); for (let k = 1; k <= 10; k++) { await T('touchMove', { x: c.x, y: c.y + dy * k / 10 }); await pausa(16); } await pausa(150); const e = await rueda(q), cerca = e.F.reduce((x, y) => Math.abs(y.d) < Math.abs(x.d) ? y : x).t; await T('touchEnd');
  const f = await encajada(q); bien(f, m); ok(e.top !== a.top, `${m}: no se deslizó`); ok(f.v === cerca, `${m}: al soltar dio ${f.v}, el más cercano era ${cerca}`); return f.v; };
const tocarEn = async (q, n) => { const c = await ev(`(() => { const r = document.querySelector('${R0(q)}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + ${n} * 56 }; })()`); await T('touchStart', c); await T('touchEnd'); const f = await encajada(q); bien(f, `tocar ${n} en ${q}`); return f.v; };
// Lleva la rueda a un valor de un salto (los toques y el dedo se prueban aparte).
const llevar = async (q, v) => { await ev(`(() => { const e = document.querySelector('${R0(q)}'), k = Math.round(e.scrollTop / 56); let m = null; [...e.children].forEach((f, j) => { if (f.textContent === '${v}' && (m === null || Math.abs(j - k) < Math.abs(m - k))) m = j; }); e.scrollTo({ top: m * 56, behavior: 'instant' }); return true; })()`); const f = await encajada(q); bien(f, 'llevar ' + q); igual(f.v, v, 'llevar ' + q); };
const hora = async () => `${(await rueda('ho')).v}:${(await rueda('mi')).v}`;
const avisos = () => ev(`[...document.querySelectorAll('#ensa .fila-aj')].map(f => [f.textContent.trim(), f.querySelector('input').checked, f.querySelector('input').disabled])`);
const datos = async () => { await tocar('[data-re="datos"]'); await enRuta('/editar/datos'); await hasta(`!!document.querySelector('#ensd + .elegir')`); await quieto(); };
const editar = async () => { await tocar('#ed'); await enRuta('/editar'); };
const guardarTodo = async () => { await tocar('#edsi'); await enRuta('/editar'); await quieto(); const k = PEDIDOS.length; await tocar('#edsi'); await enRuta(''); await hasta(`!!document.querySelector('#ed')`); await quieto(); return PEDIDOS.slice(k).filter(p => p.a === 'editarReunion').map(p => { const { base, ...c } = p.b.cambios; return base?.ver ? c : 'sin base'; }); };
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
    // Hora: arranca en 10:00, con Listo activo. Deslizar, tocar, dar la vuelta. Cancelar no cambia nada; Listo la pone.
    paso = n + ' hora'; const abrirHora = async () => { await tocar('#ensh + .elegir'); await hasta(`!!document.querySelector('${H} .rueda')`); await quieto(); };
    await abrirHora(); igual([await hora(), await ev(`document.querySelector('${H} [data-listo]').disabled`)], ['10:00', false], n + ' hora inicial'); bien(await rueda('ho'), n + ' inicial'); ok(await entera(), `${n}: la hoja no entra`); const l0 = await lugar(); await foto('ensayo-hora-' + n);
    igual((await rueda('mi')).F.map(f => f.t), ['59', '00', '01'], n + ' minutos dan la vuelta');
    const h1 = await arrastrar('ho', -190, n + ' deslizar horas'); ok(+h1 > 11 && +h1 < 15, `${n}: hacia arriba suben: ${h1}`); const h2 = await arrastrar('ho', 95, n + ' volver'); ok(+h2 < +h1, `${n}: hacia abajo bajan: ${h2}`); await arrastrar('mi', -45, n + ' un poco'); await arrastrar('mi', 130, n + ' minutos');
    // Un envión: sigue solo y encaja.
    { const c = await ev(`(() => { const r = document.querySelector('${R0('ho')}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 150 }; })()`), a = (await rueda('ho')).top; await T('touchStart', c); for (let k = 1; k <= 5; k++) await T('touchMove', { x: c.x, y: c.y - 26 * k }); await T('touchEnd'); const f = await encajada('ho'); bien(f, n + ' envión'); ok(f.top !== a, `${n}: el envión no movió`); }
    await llevar('ho', '10'); await llevar('mi', '00'); igual([await tocarEn('ho', 1), await tocarEn('ho', -1), await tocarEn('mi', -1), await tocarEn('mi', 1), await tocarEn('mi', 1)], ['11', '10', '59', '00', '01'], n + ' tocar arriba y abajo');
    await llevar('ho', '23'); igual([await tocarEn('ho', 1), await tocarEn('ho', -1)], ['00', '23'], n + ' de 23 a 00'); ok(await lugar() === l0, `${n}: la hoja se movió`);
    await tocar(H + ' .neutro'); await sinHoja(); igual(await val('#ensh'), '', n + ' Cancelar'); await abrirHora(); igual(await hora(), '10:00', n + ' de nuevo 10:00'); await llevar('mi', '30'); await tocar(H + ' [data-listo]'); await sinHoja();
    igual([await val('#ensh'), await txt('#ensh + .elegir')], ['10:30', ['10:30']], n + ' hora puesta'); await abrirHora(); igual(await hora(), '10:30', n + ' abre en la cargada'); await llevar('mi', '37'); igual(await hora(), '10:37', n + ' un minuto cualquiera'); await tocar(H + ' .neutro'); await sinHoja();
    // Desmarcar uno, sumar dos personalizados: 4. Marcar el quinto: tope.
    paso = n + ' avisos'; await tocar('[data-av="0"]'); igual((await avisos())[0], [D3[0], false, false], n + ' desmarcado');
    const abrirAv = async () => { await tocar('#ensm'); await hasta(`!!document.querySelector('${H} [data-r="n"]')`); await quieto(); }, av = async () => [(await rueda('n')).v, (await rueda('u')).v];
    await abrirAv(); const a0 = await lugar(); igual([await av(), await hora()], [['3', 'días antes'], '10:00'], n + ' personalizado inicial'); await foto('ensayo-personal-' + n); ok(await entera(), `${n}: Aviso personalizado no entra`);
    // v310: las dos filas, alineadas: el número con la hora y "días antes" con los minutos; misma letra y misma franja.
    const col = await ev(`(() => { const q = s => document.querySelector('${H} ' + s), t = r => { const e = q('[data-r="' + r + '"]'), m = e.getBoundingClientRect(), f = [...e.children].find(x => { const b = x.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - (m.top + m.bottom) / 2) < 2; }), g = document.createRange(); g.selectNodeContents(f); const b = g.getBoundingClientRect(), c = getComputedStyle(f); return { x: (b.left + b.right) / 2, letra: c.fontSize + ' ' + c.fontWeight + ' ' + c.fontFamily + ' ' + c.color, entra: b.left >= m.left && b.right <= m.right }; };
      const franja = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e, '::before'); return [r.left, r.width, c.top, c.height, c.backgroundColor, c.borderTopWidth, c.borderRadius].join(); }, R = [...document.querySelectorAll('${H} .ruedas')].map(franja); return { n: t('n'), u: t('u'), ho: t('ho'), mi: t('mi'), R }; })()`);
    ok(Math.abs(col.n.x - col.ho.x) <= 1 && Math.abs(col.u.x - col.mi.x) <= 1, `${n}: columnas corridas ${JSON.stringify([col.n.x, col.ho.x, col.u.x, col.mi.x])}`); ok(new Set(['n', 'u', 'ho', 'mi'].map(k => col[k].letra)).size === 1 && col.R[0] === col.R[1], `${n}: letra o franja distinta ${JSON.stringify(col)}`); if (!osc) console.log(n, 'centros', col.n.x, col.ho.x, col.u.x, col.mi.x, col.n.letra.slice(0, 9));
    // v311: la línea, en el medio de las dos ruedas y de lado a lado, en el aire que ya había (12 px); con "horas antes" se va con la hora.
    const linea = () => ev(`(() => { const a = document.querySelector('${H} #avho'), c = getComputedStyle(a, '::before'), r = a.getBoundingClientRect(), [x, y] = [...document.querySelectorAll('${H} .ruedas')].map(e => e.getBoundingClientRect()); return { arriba: r.top + parseFloat(c.top) - x.bottom, abajo: y.top - r.top - parseFloat(c.top), ancho: r.width === x.width, alto: c.borderTopWidth, ve: c.visibility }; })()`);
    igual(await linea(), { arriba: 6, abajo: 6, ancho: true, alto: '1px', ve: 'visible' }, n + ' línea divisoria');
    const cabe = async m => ok(await ev(`[...document.querySelectorAll('${H} [data-r="u"] > div')].every(f => f.scrollWidth <= f.clientWidth)`), m); await cabe(`${n}: "horas antes" no entra`);
    await llevar('ho', '09'); igual([await hora(), (await av())[0]], ['09:00', '3'], n + ' dos dígitos en la hora, uno en los días'); await llevar('ho', '10');
    igual(await tocarEn('u', 1), 'horas antes', n + ' a horas'); ok(await ev(`getComputedStyle(document.querySelector('${H} [data-r="ho"]')).visibility === 'hidden'`) && await lugar() === a0 && (await linea()).ve === 'hidden', `${n}: Horas antes movió la hoja o dejó la hora`); await foto('ensayo-personal-horas-' + n); igual(await tocarEn('u', -1), 'días antes', n + ' a días');
    await llevar('n', '1'); igual((await rueda('u')).F.map(f => f.t), ['día antes', 'hora antes'], n + ' singular'); await arrastrar('n', -200, n + ' deslizar días');
    await llevar('n', '5'); await llevar('ho', '20'); await llevar('mi', '35'); ok(await lugar() === a0, `${n}: Aviso personalizado se movió`); await tocar(H + ' [data-listo]'); await sinHoja();
    await abrirAv(); await tocarEn('u', 1); await llevar('n', '12'); await tocar(H + ' [data-listo]'); await sinHoja();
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
  await editar(); await datos(); igual((await avisos()).map(x => x[1]), [false, false, false, true, true], '360 avisos'); await tocar('#ensh + .elegir'); await quieto(); igual(await hora(), '20:55', '360 hora'); ok(await entera(), '360: hora'); await tocar(H + ' .neutro'); await sinHoja(); await tocar('#ensm'); await hasta(`!!document.querySelector('${H} .rueda')`); await quieto(); ok(await entera(), '360: Aviso personalizado'); ok(await ev(`[...document.querySelectorAll('${H} [data-r="u"] > div')].every(f => f.scrollWidth <= f.clientWidth)`), '360: "horas antes" no entra'); await foto('ensayo-personal-360'); ok(await ev('document.documentElement.scrollWidth <= innerWidth'), '360: se ensancha');
  // v311: Inicio, en la tarjeta de la próxima reunión (lejos en el tiempo, para que siempre sea la próxima): un renglón debajo de "Dirige".
  R.fecha = '2099-12-27';
  for (const [w, osc] of [[360, false], [375, false], [375, true], [412, false], [412, true]]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`; paso = n + ' inicio'; await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await abrir('#/inicio');
    await hasta(`!!document.querySelector('.next-ens')`, 15000); await quieto(); igual(await txt('.next-ens'), ['Ensayo: miércoles 23-12 · 20:55'], n + ' Inicio');
    ok(await ev(`(() => { const e = document.querySelector('.next-ens'), a = e.previousElementSibling, r = e.getBoundingClientRect(), d = a.getBoundingClientRect(); return a.textContent === 'Dirige Celia' && r.height < 24 && Math.round(r.top - d.bottom) === 4 && r.left === d.left && getComputedStyle(e).fontSize === getComputedStyle(a).fontSize && e.scrollWidth <= e.clientWidth; })()`), `${n}: Inicio, renglón cortado o fuera de lugar`); await foto('ensayo-inicio-' + n); }
  delete R.ensayo; await abrir('#/inicio'); await hasta(`!!document.querySelector('.next') && !document.querySelector('.next-ens')`, 15000);
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await foto('ensayo-error'); }
await A.fin();
if (fallas.length) { console.log('ensayo: FALLA', fallas); process.exit(1); }
console.log('ensayo: ok (día, ruedas de hora y de avisos, tope de 5, guardar, ver y quitar; 375/412 claro/oscuro y 360)');
process.exit(0);
