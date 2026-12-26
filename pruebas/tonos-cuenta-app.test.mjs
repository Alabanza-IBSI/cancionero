// v326: el tono personal sigue a la cuenta. Dos aparatos (dos Chrome, cada uno con lo suyo guardado): celular (375 y 412 px, Android) y
// PC (1280), con la misma cuenta, contra el código real del motor (inv-comun.cjs; datos falsos). Cambio en uno → aparece en el otro al
// abrir y con Actualizar; los dos a la vez → el último; lo de antes de v326 → gana el celular; sin conexión → sube al volver; otra
// cuenta no los ve; sin sesión queda en el aparato y sube al entrar. Correr: node pruebas/tonos-cuenta-app.test.mjs   CAPTURAS=<carpeta>
// REAL=<archivo json { cuentas: [{ email, token }], otra: { email, token } }>: contra el motor de PRUEBA, con cuentas inventadas ya creadas.
// Cada caso que arranca de cero usa una cuenta nueva (4 por ancho). DESDE=<n>: la primera a usar. ANCHO=375 o 412: uno solo.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { arrancar } from './app-comun.mjs';
import { CONFIG } from '../js/config.js';
const J = JSON.stringify, R = process.env.REAL ? JSON.parse(readFileSync(process.env.REAL, 'utf8')) : null, fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const L = [{ t: 'sec', v: 'Coro', tono: 'C' }, { t: 'pair', segs: [['C', 'Letra '], ['F', 'inventada']] }];
let DATOS = { info: { nombre: 'Iglesia' }, historial: [], personas: [], canciones: ['uno', 'dos'].map(id => ({ id, titulo: 'Prueba ' + id, tono: 'C', fuente: id + '.docx', lineas: L })),
  reuniones: [{ id: 'r1', nombre: 'Reunión inventada', fecha: '2031-03-02', director: '', canciones: [{ pid: 'a', id: 'uno', tono: 'D' }, { pid: 'b', id: 'dos', tono: 'G' }] }] };
let motor, MCTX, YO = 'ana@x', OTRA = 'beto@x', tok = e => 'g:' + e;
if (R) {
  const pedir = async (a, b) => { const j = await (await fetch(CONFIG.motor.prueba, { method: 'POST', body: J({ iglesia: CONFIG.iglesia, a, ...b }) })).json(); return j.ok ? j.data : { __err: j }; };
  DATOS = (await (await fetch(CONFIG.motor.prueba + '?' + new URLSearchParams({ iglesia: CONFIG.iglesia, a: 'todo', fresco: 1 }))).json()).data; console.log('PRUEBA, leído', new Date().toLocaleTimeString());
  R.i = +process.env.DESDE || 0; YO = R.cuentas[R.i].email; OTRA = R.otra.email; tok = e => [...R.cuentas, R.otra].find(x => x.email === e).token; motor = pedir;
} else {
  const M = createRequire(import.meta.url)('./inv-comun.cjs')(); vm.runInContext(readFileSync(new URL('../motor/TonosCuenta.js', import.meta.url), 'utf8'), MCTX = M.ctx);
  [YO, OTRA].forEach(e => M.conPerfil(e, e.split('@')[0]));
  motor = async (a, b) => { const x = M.pedido(b.idToken?.slice(2), a, a === 'cuenta' ? { ...b, que: ['tonos'] } : b); if (a === 'cuenta' && !x.code) Object.assign(x, { notas: {}, avisos: [], sesiones: [], borradores: [] }); return x.code ? { __err: x } : x; };
}
const r = R ? DATOS.reuniones.filter(x => x.canciones.filter(c => c.id && !c.tipo).length > 1).sort((x, y) => y.fecha.localeCompare(x.fecha))[0] : DATOS.reuniones[0];
const I = r.canciones.map((c, i) => c.id && !c.tipo && DATOS.canciones.some(s => s.id === c.id) ? i : -1).filter(i => i >= 0), K = n => r.id + '|' + r.canciones[I[n]].id, ruta = n => `#/reunion/${r.id}/${I[n]}/m`;
const contesta = async (a, b) => a === 'todo' ? DATOS : a === 'pdfImprimir' ? { nombre: 'x.pdf', pdf: Buffer.from('%PDF-1.4').toString('base64') } : ['misTonos', 'cuenta'].includes(a) ? motor(a, b) : [];
const [CEL, PC] = await Promise.all(['cel', 'pc'].map(n => arrancar(contesta, 'tonos-' + n)));
await PC.cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' }, PC.S);
await PC.cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, PC.S);
const entrar = (X, e = YO) => X.sesion('usuario', { token: tok(e), email: e, nombre: 'Prueba' });
const ver = (X, n = 0) => X.ev(`(JSON.parse(localStorage.getItem('cancionero:prefs') || '{}').tonos || {})[${J(K(n))}] || 0`);
const espera = (X, d, n = 0) => X.hasta(`((JSON.parse(localStorage.getItem('cancionero:prefs') || '{}').tonos || {})[${J(K(n))}] || 0) === ${d}`, 20000);
const subido = X => X.hasta(`Object.values(JSON.parse(localStorage.getItem('cancionero.tonosCola') || '{"x":{"y":1}}')).every(q => !Object.keys(q).length)`, 20000);
const abrir = async (X, n = 0) => { await X.abrir(ruta(n)); await X.hasta(`!!document.querySelector('#up')`, 15000); };
const mover = async (X, n) => { for (let i = 0; i < Math.abs(n); i++) await X.ev(`document.querySelector('${n > 0 ? '#up' : '#dn'}').click(); true`); };
const llego = async (X, desde, a = 'misTonos') => { for (const t0 = Date.now(); Date.now() - t0 < 20000; await X.pausa(100)) if (X.PEDIDOS.slice(desde).some(p => p.a === a)) return; throw new Error('no pidió ' + a); };
const actualizar = async X => { await X.ev(`document.querySelector('#refresh').click(); true`); await X.hasta(`!/Actualizando/.test(document.querySelector('#status').textContent)`, 30000); };
const vieja = (X, o) => X.ev(`localStorage.setItem('cancionero:prefs', ${J(J({ tonos: o, modos: { [r.id]: 'm' } }))}); true`);   // lo guardado por la versión anterior
const cuentaDe = e => motor('misTonos', { idToken: tok(e) });   // leído en otro pedido
let paso = ''; const ANCHOS = process.env.ANCHO ? [+process.env.ANCHO] : [375, 412];
const tanda = async w => {
  const p = x => { paso = w + ': ' + x; }; await CEL.pantalla(w, false);
  for (const X of [CEL, PC]) { await X.limpio(); await vieja(X, {}); await entrar(X); }
  p('del celular a la PC'); await abrir(CEL); const nota = await CEL.ev(`document.querySelector('#now').textContent`); await mover(CEL, -2); ok(await ver(CEL) === -2, paso + ': no quedó al instante'); await subido(CEL);
  ok(await CEL.ev('innerWidth') === w, paso + ': ancho'); await CEL.foto('cel-' + w);
  await abrir(PC); await espera(PC, -2); await PC.hasta(`document.querySelector('#now').textContent === ${J(await CEL.ev(`document.querySelector('#now').textContent`))}`); ok(nota !== await PC.ev(`document.querySelector('#now').textContent`), paso + ': la PC muestra el de la reunión'); await PC.foto('pc-' + w);
  p('al abrir de nuevo, y con Actualizar'); await mover(CEL, -1); await subido(CEL); ok(await ver(PC) === -2, paso + ': antes'); await PC.abrir('#/ajustes'); await espera(PC, -3);
  await mover(CEL, 1); await subido(CEL); await PC.hasta(`!!document.querySelector('#refresh')`); await actualizar(PC); await espera(PC, -2);
  p('la impresión usa el de la cuenta'); await abrir(PC); let n = PC.PEDIDOS.length; await PC.ev(`document.querySelector('#pr').click(); true`); await llego(PC, n, 'pdfImprimir');
  const c = PC.PEDIDOS.slice(n).find(x => x.a === 'pdfImprimir').b.canciones[0]; ok(c.tono !== r.canciones[I[0]].tono && c.extra === '+1', paso + ': ' + J([c.tono, c.extra]));
  p('los dos casi a la vez'); await abrir(CEL, 1); await abrir(PC, 1); await mover(CEL, 3); await mover(PC, 1); await Promise.all([subido(CEL), subido(PC)]);   // último: la PC
  await actualizarEn(CEL); await actualizarEn(PC); await espera(CEL, 1, 1); await espera(PC, 1, 1);
  await abrir(CEL, 1); await abrir(PC, 1); await mover(PC, 1); await mover(CEL, 3); await Promise.all([subido(CEL), subido(PC)]); await actualizarEn(CEL); await actualizarEn(PC); await espera(CEL, 4, 1); await espera(PC, 4, 1);   // último: el celular
  p('sin conexión'); await abrir(CEL); await CEL.cdp('Network.enable', {}, CEL.S); const red = x => CEL.cdp('Network.emulateNetworkConditions', { offline: x, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, CEL.S);
  await red(true); await CEL.hasta('!navigator.onLine'); n = CEL.PEDIDOS.length; await mover(CEL, 5); ok(await ver(CEL) === 3, paso + ': no anduvo sin conexión'); await CEL.pausa(2000); ok(!CEL.PEDIDOS.slice(n).some(x => x.a === 'misTonos'), paso + ': pidió igual');
  ok((await cuentaDe(YO))[K(0)][0] === -2, paso + ': la cuenta cambió antes'); await red(false); await subido(CEL); ok((await cuentaDe(YO))[K(0)][0] === 3, paso + ': no subió'); await actualizarEn(PC); await espera(PC, 3);
  p('otra cuenta'); ok(J(await cuentaDe(OTRA)) === '{}', paso + ': la otra cuenta los ve'); await PC.limpio(); await vieja(PC, {}); await entrar(PC, OTRA); n = PC.PEDIDOS.length; await abrir(PC); await llego(PC, n, 'cuenta'); await PC.pausa(1500); ok(await ver(PC) === 0 && await ver(PC, 1) === 0, paso + ': aparecen en su aparato');
  p('cerrar sesión no se lleva los tonos'); await CEL.ev(`dispatchEvent(new Event('sesion-cerrada')); true`); await espera(CEL, 0); ok((await cuentaDe(YO))[K(0)][0] === 3, paso);
  for (const orden of [[CEL, PC], [PC, CEL]]) { p('lo de antes de v326, primero ' + (orden[0] === CEL ? 'el celular' : 'la PC')); await enBlanco(); for (const X of [CEL, PC]) { await X.limpio(); await vieja(X, { [K(0)]: X === CEL ? -1 : 2, ...(X === PC ? { [K(1)]: 4 } : {}) }); await entrar(X); }
    for (const X of orden) { await abrir(X); await subido(X); } await actualizarEn(CEL); await actualizarEn(PC); for (const X of [CEL, PC]) { await espera(X, -1); await espera(X, 4, 1); }
    await abrir(PC); await mover(PC, 2); await subido(PC); await actualizarEn(CEL); await espera(CEL, 1); }   // después, el último
  p('sin sesión'); await enBlanco(); await PC.limpio(); await vieja(PC, {}); n = PC.PEDIDOS.length; await abrir(PC); await mover(PC, 2); await PC.pausa(1500); ok(await ver(PC) === 2 && !PC.PEDIDOS.slice(n).some(x => x.a === 'misTonos'), paso + ': mandó algo');
  await entrar(PC); await abrir(PC); await subido(PC); ok((await cuentaDe(YO))[K(0)][0] === 2, paso + ': no subió al entrar');
};
const actualizarEn = async X => { await X.abrir('#/ajustes'); await X.hasta(`!!document.querySelector('#refresh')`, 15000); await actualizar(X); };
const enBlanco = R ? async () => { YO = R.cuentas[++R.i].email; } : async () => vm.runInContext("delete F['A/tonos.json']", MCTX);
try { for (const w of ANCHOS) { if (w !== ANCHOS[0]) await enBlanco(); await tanda(w); } } catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await CEL.foto('falla-cel'); await PC.foto('falla-pc'); }
await CEL.fin(); await PC.fin();
if (fallas.length) { console.log('tonos-cuenta-app: FALLA', fallas); process.exit(1); }
console.log('tonos-cuenta-app: ok (celular 375/412 y PC: abrir, Actualizar, a la vez, primera vez, sin conexión, otra cuenta, sin sesión, PDF)' + (R ? ' · motor real' : ''));
process.exit(0);
