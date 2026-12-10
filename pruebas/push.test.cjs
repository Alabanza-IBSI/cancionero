// Avisos (motor/Push.js, fase 5) sobre datos falsos: a quién, texto, agrupado y tokens. Correr: node pruebas/push.test.cjs
const fs = require('fs'), vm = require('vm'), M = require('path').join(__dirname, '..', 'motor') + '/';
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(`function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var F = {}; function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }`, ctx);
vm.runInContext(fs.readFileSync(M + 'Banda.js', 'utf8').match(/function cuentasEnReunion_[^\n]*/)[0], ctx);
vm.runInContext(fs.readFileSync(M + 'Push.js', 'utf8'), ctx);
const run = s => vm.runInContext(s, ctx);
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const P = (n, e) => ({ n, c: e ? 'x' : '', e: e || undefined, i: ['Voz'] });
const base = { id: 'r1', nombre: 'Domingo', fecha: '2026-12-13', canciones: [{ id: 'lavado', tono: 'B' }], banda: [P('Ana', 'ana@x'), P('Juan')] };
ctx.J = x => JSON.parse(JSON.stringify(x));
ctx.base = base;
const plan = (cambio, actor, env, t) => { ctx.cb = cambio; ctx.ac = actor; ctx.en = env || {}; ctx.t = t || 1e12; return run(`(() => { const r = J(base); cb(r); return planAvisos_(base, r, ac, en, t); })()`); };
ctx.P = P;

let p = plan(r => r.banda.push(P('Beto', 'beto@x')), 'dir@x');
eq('agregado al nuevo; cambio de banda a los demás', p.msgs.map(m => [m.email, m.body]), [['ana@x', 'Cambiaron la banda.'], ['beto@x', 'Te agregaron a la banda.']]);
p = plan(r => { r.canciones[0].tono = 'C'; }, 'dir@x');
eq('cambio de tono: a la banda con cuenta', p.msgs.map(m => [m.email, m.body, m.rid]), [['ana@x', 'Cambiaron las canciones.', 'r1']]);
p = plan(r => { r.fecha = '2026-12-14'; r.canciones.push({ id: 'otra' }); }, 'dir@x');
eq('varios cambios en un texto', p.msgs[0].body, 'Cambiaron las canciones y la fecha.');
eq('no a quien hizo el cambio', plan(r => { r.canciones[0].tono = 'C'; }, 'ANA@x').msgs, []);
eq('sin cambios que importen (nombre): nada', plan(r => { r.nombre = 'Otro'; }, 'dir@x').msgs, []);
eq('quitado de la banda: no le llega', plan(r => { r.banda = [P('Juan')]; r.fecha = '2026-12-20'; }, 'dir@x').msgs, []);
// Agrupado: un aviso de cambios cada 10 minutos por persona y reunión
const e1 = plan(r => { r.canciones[0].tono = 'C'; }, 'dir@x', {}, 1e12).env;
eq('2.º cambio a los 3 min: agrupado', plan(r => { r.fecha = '2026-12-15'; }, 'dir@x', e1, 1e12 + 3 * 60000).msgs, []);
eq('a los 11 min: otro aviso', plan(r => { r.fecha = '2026-12-15'; }, 'dir@x', e1, 1e12 + 11 * 60000).msgs.length, 1);
eq('agregado no se agrupa', plan(r => r.banda.push(P('Beto', 'beto@x')), 'dir@x', { 'r1|beto@x': 1e12, 'r1|ana@x': 1e12 }, 1e12 + 1000).msgs.map(m => m.email), ['beto@x']);
eq('env viejo se limpia', Object.keys(plan(r => { r.fecha = 'x'; }, 'dir@x', { 'r9|z@x': 1 }, 1e12).env), ['r1|ana@x']);
// Tokens
const ig = { rootId: 'A' }; ctx.ig = ig;
run(`guardarTokenPush_(ig, 'ana@x', 'tok_aaaaaaaaaaaaaaaaaaaaaa')`); run(`guardarTokenPush_(ig, 'beto@x', 'tok_aaaaaaaaaaaaaaaaaaaaaa')`);
eq('un celular pasa a la última cuenta', JSON.parse(ctx.F['A/push.json'] || run('JSON.stringify(F)')) && Object.keys(run(`leerJson_('A', 'push.json', {})`)), ['beto@x']);
run(`guardarTokenPush_(ig, 'beto@x', 'tok_aaaaaaaaaaaaaaaaaaaaaa', true)`);
eq('desactivar lo saca', run(`leerJson_('A', 'push.json', {})`), {});
let err = ''; try { run(`guardarTokenPush_(ig, 'a@x', 'x<y')`); } catch (e) { err = e.code; } eq('token inválido', err, 'formato');
console.log(`push: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
