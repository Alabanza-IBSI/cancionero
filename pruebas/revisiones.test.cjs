// Revisiones pendientes en el motor (v237), con el código real (Cargas.js y Editar.js) y datos falsos: sin sugerencias
// pendientes no se arma el cancionero; con pendientes, sí. Rechazar una carga o una sugerencia se guarda en un pedido y
// el siguiente pedido ya no la trae. Correr: node pruebas/revisiones.test.cjs
const fs = require('fs'), vm = require('vm');
const M = require('path').join(__dirname, '..', 'motor') + '/';
let armados = 0;
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(`
  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var F = {}, CACHE = {};
  const ck_ = (ig, w) => ig.rootId + ':' + w;
  function cacheGet_(k) { return CACHE[k] ? JSON.parse(CACHE[k]) : null; } function cachePut_(k, v) { CACHE[k] = JSON.stringify(v); } function cacheDel_(k) { delete CACHE[k]; }
  function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }
`, ctx);
for (const f of ['Cargas', 'Editar']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
ctx.cancioneroConDatos_ = () => { armados++; return [{ id: 'c1', lineas: [{ t: 'ly', v: 'hola' }], tono: 'G' }]; };
const run = s => vm.runInContext(s, ctx);
ctx.A = { rootId: 'A' };
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
// Un pedido = leer de nuevo lo guardado (se vacía la caché del motor entre pedidos, como otra ejecución).
const pedido = s => { ctx.CACHE = {}; vm.runInContext('CACHE = {}', ctx); return run(s); };
const revisiones = () => pedido(`({ cargas: revisiones_(A).map(x => x.id), sugerencias: sugerenciasPendientes_(A).map(x => x.id + ':' + x.tono) })`);

ctx.F['A/cargas.json'] = JSON.stringify([
  { id: 'n-1', estado: 'guardada', email: 'a@x', fecha: '2026-12-14', datos: { titulo: 'Uno' } },
  { id: 'n-2', estado: 'publicada', email: 'b@x', fecha: '2026-12-13', datos: { titulo: 'Dos' } },
  { id: 'n-3', estado: 'rechazada', email: 'b@x', fecha: '2026-12-12', datos: { titulo: 'Tres' } }]);
ctx.F['A/sugerencias.json'] = JSON.stringify([{ id: 'g1', estado: 'aceptada', cancion: 'c1' }]);
armados = 0; const r0 = revisiones();
eq('sin sugerencias pendientes: no arma el cancionero', armados, 0);
eq('sin sugerencias pendientes: lista vacía', r0.sugerencias, []);
eq('cargas sin revisar, en orden', r0.cargas, ['n-1', 'n-2']);

ctx.F['A/sugerencias.json'] = JSON.stringify([{ id: 'g1', estado: 'aceptada', cancion: 'c1' }, { id: 'g2', estado: 'pendiente', cancion: 'c1', lineas: [] }]);
armados = 0; const r1 = revisiones();
eq('con una pendiente: arma el cancionero una vez', armados, 1);
eq('con una pendiente: trae las líneas actuales', r1.sugerencias, ['g2:G']);

// Pedido 1: rechazar la carga y la sugerencia. Pedido 2: ya no aparecen.
pedido(`rechazarCarga_(A, 'n-1', 'duenio@x', 'no'); resolverSugerencia_(A, 'g2', 'duenio@x', false, 'no')`);
armados = 0; const r2 = revisiones();
eq('la carga rechazada no vuelve', r2.cargas.includes('n-1'), false);
eq('la sugerencia rechazada no vuelve', r2.sugerencias, []);
eq('y sin pendientes ya no arma el cancionero', armados, 0);
eq('quedó guardado quién y por qué', JSON.parse(ctx.F['A/cargas.json'])[0].revision.motivo, 'no');
console.log(`revisiones: ${ok} ok, ${bad} fallas`); if (bad) process.exit(1);
