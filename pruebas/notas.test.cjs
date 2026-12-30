// Notas de la reunión "Solo para mí" (v209, motor/Store.js): guardar en un pedido y leer en otro, que otra cuenta no
// la vea, que no se pierda al editar sin verla y que la clave sola no pueda elegirla. Correr: node pruebas/notas.test.cjs
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'motor', 'Store.js'), 'utf8');
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(`const ck_ = (ig, x) => x; function cacheGet_() { return null; } function cachePut_() {} function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  function bandaPublica_(b) { return b; } var HOJA = '[]'; function reunionesTodas_() { return JSON.parse(HOJA); }`, ctx);
vm.runInContext(src.match(/const conPrivadas_ = [\s\S]*?function versiones_.*\r?\n/)[0], ctx);
vm.runInContext(src.slice(src.indexOf('function notasPrivadas_')) + '; this.publica_ = publica_;', ctx);
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
// Un "pedido": lee la hoja, guarda lo que manda el editor y la vuelve a escribir (texto, como la planilla).
const pedido = (L, actor, privOk) => { const r = JSON.parse(ctx.HOJA)[0];
  r.canciones = ctx.notasPrivadas_(r.canciones, L, actor, privOk); ctx.HOJA = JSON.stringify([r]); return ctx.publica_(r, actor); };
const leer = email => ctx.publica_(JSON.parse(ctx.HOJA)[0], email).canciones.map(x => x.nota || x.id);

ctx.HOJA = JSON.stringify([{ id: 'r1', canciones: [{ pid: 'a', id: 'S1' }, { pid: 'n0', nota: 'Vieja' }, { pid: 'b', id: 'S2' }] }]);
eq('las que ya existen son para todos', leer('ana@x'), ['S1', 'Vieja', 'S2']);
pedido([{ pid: 'a', id: 'S1' }, { pid: 'n1', nota: 'Mía', priv: true }, { pid: 'n0', nota: 'Vieja' }, { pid: 'b', id: 'S2' }], 'ana@x', true);
eq('guarda quién la escribió', JSON.parse(ctx.HOJA)[0].canciones[1].de, 'ana@x');
eq('otro pedido: el autor la ve', leer('ana@x'), ['S1', 'Mía', 'Vieja', 'S2']);
eq('otra cuenta no la ve', leer('beto@x'), ['S1', 'Vieja', 'S2']);
eq('la lista pública no la ve', leer(null), ['S1', 'Vieja', 'S2']);
eq('el autor no recibe su email', ctx.publica_(JSON.parse(ctx.HOJA)[0], 'ana@x').canciones[1], { pid: 'n1', nota: 'Mía', priv: true });
eq('misNotas: la mía y dónde va', ctx.misNotas_({}, 'ana@x'), { r1: [{ pid: 'n1', nota: 'Mía', priv: true, tras: 'a' }] });
eq('misNotas de otra cuenta: nada', ctx.misNotas_({}, 'beto@x'), {});
// Beto edita (no la ve): sube S2 arriba de todo. La de Ana no se pierde y sigue detrás de S1.
pedido([{ pid: 'b', id: 'S2' }, { pid: 'a', id: 'S1' }, { pid: 'n0', nota: 'Vieja' }], 'beto@x', true);
eq('editar sin verla no la borra', leer('ana@x'), ['S2', 'S1', 'Mía', 'Vieja']);
// Con la clave sola (sin cuenta): tampoco se pierde, y no puede elegir "Solo para mí".
pedido([{ pid: 'b', id: 'S2' }, { pid: 'a', id: 'S1' }, { pid: 'n0', nota: 'Vieja' }], null, false);
eq('con la clave sola no se pierde', leer('ana@x'), ['S2', 'S1', 'Mía', 'Vieja']);
try { pedido([{ pid: 'b', id: 'S2' }, { pid: 'n2', nota: 'X', priv: true }], null, false); bad++; console.log('FALLA clave sola eligió privada'); } catch (e) { eq('clave sola: error de cuenta', e.code, 'cuenta'); }
// Otro no puede cambiarla aunque mande su pid.
pedido([{ pid: 'b', id: 'S2' }, { pid: 'a', id: 'S1' }, { pid: 'n1', nota: 'Cambiada' }, { pid: 'n0', nota: 'Vieja' }], 'beto@x', true);
eq('otro no la cambia', leer('ana@x'), ['S2', 'S1', 'Mía', 'Vieja']);
// Pública → privada (Beto, la Vieja) y privada → pública (Ana, la suya).
pedido([{ pid: 'b', id: 'S2' }, { pid: 'a', id: 'S1' }, { pid: 'n0', nota: 'Vieja', priv: true }], 'beto@x', true);
eq('pública → privada: Ana ya no la ve', leer('ana@x'), ['S2', 'S1', 'Mía']);
eq('Beto la ve', leer('beto@x'), ['S2', 'S1', 'Vieja']);
pedido([{ pid: 'b', id: 'S2' }, { pid: 'a', id: 'S1' }, { pid: 'n1', nota: 'Mía' }], 'ana@x', true);
eq('privada → pública: todos la ven', leer(null), ['S2', 'S1', 'Mía']);
// El autor sin sus notas cargadas todavía (privOk falso) no las borra; con ellas, quitarla la borra.
pedido([{ pid: 'b', id: 'S2' }, { pid: 'n3', nota: 'Otra mía', priv: true }, { pid: 'n0', nota: 'Vieja', priv: true }], 'beto@x', true);
pedido([{ pid: 'b', id: 'S2' }], 'beto@x', false);
eq('sin cargarlas no se borran', leer('beto@x'), ['S2', 'Otra mía', 'Vieja']);
pedido([{ pid: 'b', id: 'S2' }, { pid: 'n3', nota: 'Otra mía', priv: true }], 'beto@x', true);
eq('quitarla la borra', leer('beto@x'), ['S2', 'Otra mía']);
console.log(`${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
