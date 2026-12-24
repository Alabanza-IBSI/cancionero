// Avisos (motor/Push.js, fase 5) sobre datos falsos: a quién, texto, agrupado y tokens. Correr: node pruebas/push.test.cjs
const fs = require('fs'), vm = require('vm'), M = require('path').join(__dirname, '..', 'motor') + '/';
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(`function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var F = {}; function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function perfiles_() { return {}; } function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }`, ctx);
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

const T0 = 1e12, MIN = 60000;
ctx.R = { r1: ['ana@x', 'beto@x'] };
const venc = (cola, t, banda) => { ctx.co = cola; ctx.tt = t; ctx.bb = banda || ['ana@x']; return run(`vencidos_(co, tt, () => bb)`); };
const plan2 = (antes, cambio, actor, cola, t) => { ctx.an = antes; ctx.cb = cambio; ctx.ac = actor; ctx.en = cola || {}; ctx.t = t;
  return run(`(() => { const r = J(an); cb(r); return { r, p: planAvisos_(an, r, ac, en, t) }; })()`); };

let p = plan(r => r.banda.push(P('Beto', 'beto@x')), 'dir@x');
eq('agregado: enseguida, solo al nuevo', p.msgs.map(m => [m.email, m.body]), [['beto@x', 'Te agregaron a la banda.']]);
eq('agregado: el cambio de banda a los demás va a la cola', p.cola.r1.p, { 'ana@x': ['banda'] });
p = plan(r => { r.canciones[0].tono = 'C'; }, 'dir@x');
eq('cambio de tono: no sale enseguida', p.msgs, []);
eq('cambio de tono: queda en la cola', [p.cola.r1.p, p.cola.r1.t], [{ 'ana@x': ['tonos'] }, 1e12]);
eq('no a quien hizo el cambio', plan(r => { r.canciones[0].tono = 'C'; }, 'ANA@x').cola, {});
eq('sin cambios que importen (nombre): nada', plan(r => { r.nombre = 'Otro'; }, 'dir@x').cola, {});
eq('canción nueva = canciones', plan(r => { r.canciones.push({ id: 'otra' }); }, 'dir@x').cola.r1.p['ana@x'], ['canciones']);

// Tono y después la fecha (el caso del pedido): un solo aviso con las dos cosas, 3 min después del último cambio
const a1 = plan2(base, r => { r.canciones[0].tono = 'C'; }, 'dir@x', {}, T0);
const a2 = plan2(a1.r, r => { r.fecha = '2026-12-14'; }, 'dir@x', a1.p.cola, T0 + 2 * MIN);
eq('se junta lo de los dos cambios', a2.p.cola.r1.p['ana@x'], ['tonos', 'fecha']);
eq('el reloj arranca de nuevo con cada cambio', a2.p.cola.r1.t, T0 + 2 * MIN);
eq('a los 2 min del último: todavía no', venc(a2.p.cola, T0 + 4 * MIN).msgs, []);
let v = venc(a2.p.cola, T0 + 5 * MIN);
eq('a los 3 min sin cambios: UN aviso con todo', v.msgs.map(m => [m.email, m.title, m.body, m.rid]), [['ana@x', 'Domingo', 'Cambiaron los tonos y la fecha.', 'r1']]);
eq('la cola queda vacía', v.cola, {});
eq('texto de cuatro cosas', run(`textoCambios_(['banda', 'fecha', 'tonos', 'canciones'])`), 'Cambiaron las canciones, los tonos, la fecha y la banda.');
eq('quien salió de la banda antes del envío: no', venc(a2.p.cola, T0 + 5 * MIN, []).msgs, []);
eq('otra reunión que todavía espera queda', Object.keys(venc({ r1: { t: T0, nombre: 'A', p: { 'ana@x': ['fecha'] } }, r2: { t: T0 + 4 * MIN, nombre: 'B', p: { 'ana@x': ['fecha'] } } }, T0 + 5 * MIN).cola), ['r2']);
// Tokens
const ig = { rootId: 'A' }; ctx.ig = ig;
run(`guardarTokenPush_(ig, 'ana@x', 'tok_aaaaaaaaaaaaaaaaaaaaaa')`); run(`guardarTokenPush_(ig, 'beto@x', 'tok_aaaaaaaaaaaaaaaaaaaaaa')`);
eq('un celular pasa a la última cuenta', JSON.parse(ctx.F['A/push.json'] || run('JSON.stringify(F)')) && Object.keys(run(`leerJson_('A', 'push.json', {})`)), ['beto@x']);
run(`guardarTokenPush_(ig, 'beto@x', 'tok_aaaaaaaaaaaaaaaaaaaaaa', true)`);
eq('desactivar lo saca', run(`leerJson_('A', 'push.json', {})`), {});
let err = ''; try { run(`guardarTokenPush_(ig, 'a@x', 'x<y')`); } catch (e) { err = e.code; } eq('token inválido', err, 'formato');
console.log(`push: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
