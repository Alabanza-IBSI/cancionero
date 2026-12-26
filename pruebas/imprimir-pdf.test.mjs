// v321: Imprimir (canción y reunión) baja el mismo PDF del motor en la PC (1280 px) y en el celular (375 y 412 px): mismo
// pedido, mismo nombre y mismo archivo, sin abrir la impresión del navegador; esa queda de respaldo, con aviso, si el motor falla.
// Correr: node pruebas/imprimir-pdf.test.mjs   REAL=1: en vez de los datos inventados, la reunión de fecha FECHA con el motor de PRUEBA (no guarda
// nada); con SALIDA=<carpeta> deja los PDF ahí. MODOS=m, c o mc. DIN=1: con dinámicas inventadas, solo en el pedido del PDF.
import { arrancar } from './app-comun.mjs';
import { CONFIG } from '../js/config.js';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const FECHA = process.env.FECHA || '2026-12-27', J = JSON.stringify;
const L = [{ t: 'sec', v: 'Coro', tono: 'C' }, { t: 'pair', segs: [['C', 'Letra '], ['F', 'inventada']] }];
const S1 = id => ({ id, titulo: 'Prueba ' + id, tono: 'C', fuente: id + '.docx', lineas: L });
const FALSO = { info: { nombre: 'Iglesia' }, canciones: [S1('uno'), S1('dos')], historial: [], personas: [], reuniones: [{ id: 'r1', nombre: 'Domingo 02-03-2031', fecha: '2031-03-02', director: '', canciones: [{ id: 'uno', tono: 'D' }, { nota: 'Nota inventada' }, { id: 'dos', tono: 'C' }] }] };
const alMotor = async b => (await (await fetch(CONFIG.motor.prueba, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: J({ iglesia: CONFIG.iglesia, ...b }), signal: AbortSignal.timeout(120000) })).json());
let DATOS = FALSO, falla = false, real = false;
const A = await arrancar(async (a, b) => { if (a === 'todo') return DATOS; if (a !== 'pdfImprimir') return [];
  if (falla) return { __err: { code: 'pdf', error: 'Falla inventada' } };
  if (real) { const j = await alMotor({ a, canciones: b.canciones, fecha: b.fecha, nombre: b.nombre, modo: b.modo }); return j.ok ? j.data : { __err: j }; }
  return { nombre: (b.fecha ? 'Reunión' : b.nombre) + '.pdf', pdf: Buffer.from('%PDF inventado').toString('base64') }; }, 'imprimir-pdf'), { ev, hasta, abrir, cdp, S, PEDIDOS } = A;
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__print = 0; window.print = () => { window.__print++; }; window.__bajo = [];
  HTMLAnchorElement.prototype.click = new Proxy(HTMLAnchorElement.prototype.click, { apply(f, a, x) { if (!a.download) return Reflect.apply(f, a, x);
    const o = { nombre: a.download, b64: '' }; fetch(a.href).then(r => r.arrayBuffer()).then(b => { let s = ''; new Uint8Array(b).forEach(c => { s += String.fromCharCode(c); }); o.b64 = btoa(s); window.__bajo.push(o); }); } });` }, S);
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', CEL = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const equipo = async w => { await cdp('Emulation.setUserAgentOverride', { userAgent: w > 1000 ? PC : CEL, platform: w > 1000 ? 'Win32' : 'Linux armv81' }, S);
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: w > 1000 ? 800 : 812, deviceScaleFactor: w > 1000 ? 1 : 2, mobile: w < 1000 }, S); };
// La primera vez, la reunión pregunta Cantante o Músico.
const entrar = async ruta => { await abrir(ruta); await hasta(`!!document.querySelector('#pr, [data-mode="m"]')`); await ev(`document.querySelector('#pr') || document.querySelector('[data-mode="m"]').click(); true`); await hasta(`!!document.querySelector('#pr')`); };
const bajar = async (w, ruta, modo = 'm') => { await equipo(w); await entrar(ruta);
  // En la reunión el botón dice el modo en que está; en la canción, al que pasa.
  const enModo = `(b => !!b && /${modo === 'm' ? 'Músico' : 'Cantante'}/.test(b.textContent) === (b.id === 'sm2'))(document.querySelector('#sw, #sm2'))`;
  if (!await ev(enModo)) { await ev(`document.querySelector('#sw, #sm2').click(); true`); await hasta(enModo); }
  const n = PEDIDOS.length;
  ok(await ev(`innerWidth === ${w}`), `${w}: el ancho no es el pedido`);
  await ev(`document.querySelector('#pr').click(); true`); await hasta('window.__bajo.length === 1', real ? 100000 : 8000);
  const x = await ev('({ ...window.__bajo[0], print: window.__print })'), p = PEDIDOS.slice(n).filter(q => q.a === 'pdfImprimir'); ok(p.length === 1, `${w} ${ruta}: ${p.length} pedidos`); ok(!x.print, `${w} ${ruta}: abrió la impresión del navegador`);
  return { nombre: x.nombre, b64: x.b64, pedido: J({ c: p[0].b.canciones, f: p[0].b.fecha, n: p[0].b.nombre, m: p[0].b.modo }), modo: p[0].b.modo }; };
const ANCHOS = [1280, 375, 412];
try {
  if (!process.env.REAL) for (const modo of ['m', 'c']) for (const ruta of ['#/reunion/r1', '#/reunion/r1/0/m', '#/cancion/uno/m']) { const R = []; for (const w of ANCHOS) R.push(await bajar(w, ruta, modo));
    ok(R.every(x => x.modo === modo), `${ruta} ${modo}: mandó el modo ${R.map(x => x.modo)}`);
    ok(R.every(x => J(x) === J(R[0])), `${ruta}: distinto según el aparato ${J(R)}`); ok(R[0].b64 && R[0].nombre.endsWith('.pdf'), `${ruta}: no bajó el PDF`);
    ok(!/Nota inventada/.test(R[0].pedido), `${ruta}: mandó una nota`); }
  falla = true;
  if (!process.env.REAL) for (const w of [1280, 375]) { await equipo(w); await entrar('#/reunion/r1'); await ev(`document.querySelector('#pr').click(); true`); await hasta('window.__print === 1');
    ok(await ev(`/No se pudo armar el PDF/.test(document.querySelector('#toast').textContent) && !window.__bajo.length`), `${w}: respaldo sin aviso`); }
  falla = false;
  if (process.env.REAL) { real = true; const j = await (await fetch(CONFIG.motor.prueba + '?' + new URLSearchParams({ iglesia: CONFIG.iglesia, a: 'todo', fresco: 1 }))).json(); DATOS = j.data; const r = DATOS.reuniones.find(x => x.fecha === FECHA); console.log('PRUEBA, leído', new Date().toLocaleTimeString());
    if (process.env.DIN) r.canciones.filter(c => c.id && c.arr.length > 2).forEach(c => { c.arr[0].din = 'Solo piano (inventada)'; c.arr[1].din = 'Suave (inventada)'; c.arr[2].dinAntes = ['Entra la batería (inventada)']; c.dinFin = ['Terminar suave (inventada)']; });   // solo en el navegador de la prueba
    for (const modo of (process.env.MODOS || 'mc')) { const R = []; for (const w of ANCHOS) { const x = await bajar(w, '#/reunion/' + r.id, modo); R.push(x); console.log(FECHA, modo, w, x.nombre, Buffer.from(x.b64, 'base64').length, 'bytes'); if (process.env.SALIDA) await writeFile(join(process.env.SALIDA, `${FECHA}-${modo}-${w}.pdf`), Buffer.from(x.b64, 'base64')); }
      ok(R.every(x => x.nombre === R[0].nombre && x.pedido === R[0].pedido), `real ${modo}: distinto según el aparato`); } }
} catch (e) { fallas.push(String(e.stack || e)); }
await A.fin();
if (fallas.length) { console.log('imprimir-pdf: FALLA', fallas); process.exit(1); }
console.log('imprimir-pdf: ok (reunión y canción: mismo pedido, nombre y archivo a 1280, 375 y 412; respaldo con aviso)');
process.exit(0);
