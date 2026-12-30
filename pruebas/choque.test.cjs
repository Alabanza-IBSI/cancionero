// v353: dos editando la misma reunión. Nada se pisa sin avisar: si cambiaron cosas distintas se juntan; si cambiaron lo mismo el motor no
// guarda y contesta { choque, base, reunion }; al sobrescribir se manda esa base y, si en el medio cambia otra vez, vuelve a avisar.
// También los acordes de una parte (hoja del músico). Código real del motor por doPost. Correr: node pruebas/choque.test.cjs
const fs = require('fs'), M = require('path').join(__dirname, '..', 'motor') + '/';
const { run, pedido, eq, fin, conPerfil, ctx } = require('./inv-comun.cjs')();
const S = fs.readFileSync(M + 'Store.js', 'utf8').replace(/\r/g, '');
const f = n => { const m = S.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n}\\n')); if (!m) throw new Error('falta ' + n); return m[0]; };
run(`function autorizar_(ig, r, b, que) { if (b.idToken) { const e = verificarAdmin_(ig, b.idToken); if (que) anotarAdmin_(r, e, que); return e; }
  if (b.clave !== '1234') throw apiError_('Clave incorrecta.', 'clave'); return null; }
  function agregarPersonas_() {} function itemsPlanos_() { return []; } function sinBorradores_() {} function activarEnsayos_() {} function avisarReunion_() {}
  function limpiarPlaylist_(p) { return p; } function textoDePlaylist_(p) { return p ? JSON.stringify(p) : ''; } function limpiarEnsayo_(e) { return e; } var NP = 0; function nuevoPid_() { return 'z' + (++NP); }`);
run(S.match(/const conPrivadas_ = [\s\S]*?function versiones_.*\n/)[0] + S.match(/\nconst ensayoPublico_ = .*\n/)[0] + S.match(/\nconst TIPOS_LINEA_ = .*\n/)[0] + S.match(/\nconst LIM_ACORDES_ = [\s\S]*?;\n/)[0]
  + fs.readFileSync(M + 'Editar.js', 'utf8').replace(/\r/g, '').match(/\nconst colsValidas_ = .*\n/)[0]
  + ['renglonesDin_', 'limpiarItem_', 'partesPorPid_', 'notasPrivadas_', 'limpiarLineas_', 'editarAcordes_', 'elegirVariante_'].map(f).join('') + S.match(/\nconst verParte_ = [\s\S]*?const choqueParte_ = .*\n/)[0]);
conPerfil('admin@x', 'Ada'); conPerfil('ana@x', 'Ana Inventada'); conPerfil('beto@x', 'Beto Inventado');
const it = (pid, id, tono, arr = []) => ({ pid, id, tono, quien: 'Celia', arr });
const reset = () => { ctx.__r = { id: 'r1', nombre: 'Domingo', fecha: '2027-01-03', director: 'Celia', canciones: [it('a', 'c1', 'G', [{ pid: 'a1', src: 0, label: 'Coro', rep: 1 }]), it('b', 'c2', 'D')], banda: [{ n: 'Darío', c: '', i: ['Bajo'] }, { n: 'Eva', c: '', i: ['Voz'] }], playlist: { yt: 'y0', sp: 's0' } }; run('REUS = [JSON.parse(JSON.stringify(__r))]'); };
const R = () => run('JSON.parse(JSON.stringify(REUS[0]))'), pub = () => run('publica_(REUS[0], null)'), copia = x => JSON.parse(JSON.stringify(x));
let reloj = Date.now(); run(`var Date0 = Date; Date = class extends Date0 { constructor(...a) { if (a.length) super(...a); else super(AHORA++); } static now() { return AHORA++; } }; var AHORA = ${reloj}`);
/** Guarda como la app: los cambios, con la base que tenía al abrir (B) o la de un choque aceptado (x). */
const guardar = (yo, B, c, x) => pedido('', 'editarReunion', { id: 'r1', clave: '1234', ...(yo ? { yo: 'g:' + yo } : {}), cambios: { ...c, ...(c.banda ? { bandaBase: x && x.bandaBase || B.banda } : {}), base: x ? x.base : { ver: B.ver || {}, playlist: B.playlist || null } } });
const campos = x => (x.choque || []).map(c => [c.campo, c.quien, c.yo]);

// Cosas distintas: se juntan sin preguntar.
reset(); let B = pub();
eq('Ana cambia el director', guardar('ana@x', B, { director: 'Benito' }).choque, undefined);
eq('Beto, con la base vieja, las canciones: sin aviso', guardar('beto@x', B, { canciones: [B.canciones[1], B.canciones[0]], privOk: true }).choque, undefined);
eq('Eva, con la base vieja, el nombre y Spotify', guardar('', B, { nombre: 'Culto', playlist: { yt: 'y0', sp: 's1' } }).choque, undefined);
eq('Ana, con la base vieja, YouTube: Spotify de la otra queda', guardar('ana@x', B, { playlist: { yt: 'y1', sp: 's0' } }).choque, undefined);
eq('quedan los cambios de todos', [R().nombre, R().director, R().canciones.map(c => c.pid), R().playlist], ['Culto', 'Benito', ['b', 'a'], { yt: 'y1', sp: 's1' }]);

// Los dos la lista de canciones.
reset(); B = pub(); const antes = () => JSON.stringify(R());
guardar('ana@x', B, { canciones: [B.canciones[0]], privOk: true }); let g = antes();
let x = guardar('beto@x', B, { canciones: [...B.canciones, it('', 'c3', 'A')], nombre: 'Otro', privOk: true });
eq('choque de canciones, con quién', campos(x), [['canciones', 'Ana', false]]); eq('no se guardó nada (tampoco el nombre)', antes() === g, true);
eq('la respuesta trae cómo quedó', x.reunion.canciones.map(c => c.pid), ['a']);
eq('sin sobrescribir, vuelve a avisar', campos(guardar('beto@x', B, { canciones: B.canciones, privOk: true })), [['canciones', 'Ana', false]]);
guardar('', { ...B, ver: R().historial && pub().ver }, { canciones: [], privOk: true });
eq('un tercero cambió después del aviso: avisa otra vez', campos(guardar('beto@x', B, { canciones: B.canciones, privOk: true }, x)), [['canciones', '', false]]);
x = guardar('beto@x', B, { canciones: B.canciones, nombre: 'Otro', privOk: true });
eq('sobrescribir: queda lo suyo', [guardar('beto@x', B, { canciones: B.canciones, nombre: 'Otro', privOk: true }, x).choque, R().canciones.map(c => c.pid), R().nombre], [undefined, ['a', 'b'], 'Otro']);
eq('repetir el mismo guardado (respuesta cortada) no avisa', guardar('beto@x', B, { canciones: B.canciones, nombre: 'Otro', privOk: true }).choque, undefined);
eq('desde otro aparato de la misma cuenta', campos(guardar('beto@x', B, { canciones: [], privOk: true })), [['canciones', 'Beto', true]]);
eq('app anterior (sin base): guarda como siempre', [pedido('', 'editarReunion', { id: 'r1', clave: '1234', cambios: { canciones: [], nombre: 'Viejo' } }).choque, R().nombre, R().canciones], [undefined, 'Viejo', []]);

// Datos: el mismo campo sí, el mismo valor no.
reset(); B = pub(); guardar('ana@x', B, { director: 'Benito', ensayo: { f: '2027-01-02', h: '20:00', av: [] } });
eq('mismo director: nada que preguntar', guardar('beto@x', B, { director: 'Benito' }).choque, undefined);
eq('otro director y otro ensayo', campos(guardar('beto@x', B, { director: 'Dora', ensayo: { f: '2027-01-02', h: '19:00', av: [] } })).map(c => c[0]), ['director', 'ensayo']);
reset(); B = pub(); guardar('ana@x', B, { playlist: { yt: 'y1', sp: 's0' } }); eq('los dos YouTube', campos(guardar('beto@x', B, { playlist: { yt: 'y2', sp: 's0' } })), [['yt', 'Ana', false]]);
reset(); B = pub(); pedido('admin@x', 'adminReunion', { id: 'r1', director: 'Dora' }); eq('lo cambió un admin desde Ajustes', campos(guardar('beto@x', B, { director: 'Benito' })).map(c => c[0]), ['director']);

// Banda: por persona.
const [D, E] = [{ n: 'Darío', c: '', i: ['Bajo'] }, { n: 'Eva', c: '', i: ['Voz'] }], con = (p, i) => ({ ...p, i });
reset(); B = pub(); guardar('ana@x', B, { banda: [con(D, ['Piano']), E] });
eq('otra persona de la banda: se juntan', [guardar('beto@x', B, { banda: [D] }).choque, R().banda.map(p => [p.n, p.i])], [undefined, [['Darío', ['Piano']]]]);
reset(); B = pub(); guardar('ana@x', B, { banda: [con(D, ['Piano']), E] }); x = guardar('beto@x', B, { banda: [con(D, ['Saxo']), E] });
eq('la misma persona: choque', [campos(x), x.choque[0].personas], [[['banda', 'Ana', false]], ['n:darío']]);
eq('sobrescribir', [guardar('beto@x', B, { banda: [con(D, ['Saxo']), E] }, x).choque, R().banda.map(p => p.i)], [undefined, [['Saxo'], ['Voz']]]);
reset(); B = pub(); guardar('ana@x', B, { banda: [E] }); x = guardar('beto@x', B, { banda: [con(D, ['Saxo']), E] });
eq('una la sacó y otro la cambió', [campos(x)[0][0], guardar('beto@x', B, { banda: [con(D, ['Saxo']), E] }, x).choque, R().banda.map(p => p.n).sort()], ['banda', undefined, ['Darío', 'Eva']]);
eq('las dos la sacaron', (() => { reset(); B = pub(); guardar('ana@x', B, { banda: [E] }); return guardar('beto@x', B, { banda: [E] }).choque; })(), undefined);

// Acordes de una parte (sin nombre ni clave).
const L = v => [{ t: 'ch', v }], ac = (lineas, base) => pedido('', 'editarAcordes', { id: 'r1', item: 'a', parte: 'a1', lineas, base });
reset(); const p1 = ac(L('G C'), ''); eq('primer cambio', [p1.choque, p1.lineas[0].v, !!p1.v], [undefined, 'G C', true]);
let q = ac(L('G D'), ''); eq('otro, con la parte como estaba: avisa y no guarda', [q.choque, q.parte.lineas[0].v, R().canciones[0].arr[0].lineas[0].v], [true, 'G C', 'G C']);
eq('sobrescribir', ac(L('G D'), q.v).lineas[0].v, 'G D'); eq('app anterior (sin base): como siempre', ac(L('G E'), undefined).lineas[0].v, 'G E');
eq('variante sobre una parte cambiada', pedido('', 'elegirVariante', { id: 'r1', item: 'a', parte: 'a1', src: 1, label: 'Coro', base: '' }).choque, true);
B = pub(); eq('lo de los músicos no cuenta como cambio de la lista', guardar('ana@x', { ...B, ver: {} }, { canciones: B.canciones, privOk: true }).choque, undefined);
eq('y se conserva', R().canciones[0].arr[0].lineas[0].v, 'G E');
eq('la app no recibe emails', /@/.test(JSON.stringify([x, pub()])), false);
fin('choque');
