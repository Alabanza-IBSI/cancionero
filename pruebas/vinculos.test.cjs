// Director ↔ cuenta y disponibilidad en bandas (v269, motor/Vinculos.js) sobre una planilla y un Drive falsos, por doPost
// (como llegan del teléfono), cada pedido por separado: regla de parecido, pregunta solo después de guardar el nombre,
// "Sí" vincula (Personas columna C, Reuniones, banda sin cuenta, Registro, respaldo), "No" no vuelve a preguntar,
// corrección por Revisiones, vincular y desvincular a mano, disponible, ocultar (solo Dueño) y guardar el perfil
// sin borrar oculto / noSoy / disponible. Correr: node pruebas/vinculos.test.cjs
const fs = require('fs'), vm = require('vm');
const M = require('path').join(__dirname, '..', 'motor') + '/';

class Hoja {
  constructor(filas) { this.v = filas.map(f => f.slice()); }
  ancho() { return Math.max(0, ...this.v.map(f => f.length)); }
  getLastRow() { return this.v.length; }
  getLastColumn() { return this.ancho(); }
  getDataRange() { const w = this.ancho(); return { getValues: () => this.v.map(f => Array.from({ length: w }, (_, i) => f[i] === undefined ? '' : f[i])) }; }
  deleteRow(r) { this.v.splice(r - 1, 1); }
  appendRow(f) { this.v.push(f.slice()); }
  getRange(r, c, nr = 1, nc = 1) {
    const h = this, celda = (i, j) => { while (h.v.length < r + i) h.v.push([]); return [r - 1 + i, c - 1 + j]; };
    const R = {
      setNumberFormat: () => R,
      getValue: () => { const [a, b] = celda(0, 0); const x = h.v[a][b]; return x === undefined ? '' : x; },
      setValue: x => { const [a, b] = celda(0, 0); h.v[a][b] = x; return R; },
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const [a, b] = celda(i, j); return h.v[a][b] === undefined ? '' : h.v[a][b]; })),
      setValues: m => { m.forEach((f, i) => f.forEach((x, j) => { const [a, b] = celda(i, j); h.v[a][b] = x; })); return R; },
    };
    return R;
  }
}

const reu = (id, fecha, nombre, director, canciones, banda) => [id, nombre, fecha, director, 's:h', JSON.stringify(canciones), '', 'sí', '', '[]', banda ? JSON.stringify(banda) : '', ''];
const H = {
  Personas: new Hoja([['Nombre'], ['Benito'], ['Feli'], ['Magui'], ['Igor'], ['Felicio'], ['Al']]),
  Registro: new Hoja([['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'], ['2026-11-01', 'a', 'G', 'Feli', 'reunión'], ['2026-11-08', 'b', 'D', 'Benito', '']]),
  Reuniones: new Hoja([['id'],
    reu('r1', '2026-12-06', 'Domingo', 'Igor', [{ id: 'a', quien: 'Feli' }, { id: 'b', quien: 'Igor' }], [{ n: 'Feli', c: '', i: ['Voz'] }]),
    reu('r2', '2026-12-13', 'Santa Cena', 'Benito', [{ tipo: 'medley', quien: 'Magui', canciones: [{ id: 'a' }, { id: 'b' }] }]),
    reu('r3', '2026-12-20', 'Navidad', 'Feli', [{ id: 'b', quien: 'Benito' }])]),
  Cuentas: new Hoja([['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'],
    ['due@x.com', 'Dueño', '', '', 0], ['adm@x.com', 'Ana Admin', '', '', 0], ['flo@x.com', 'Felicitas Pérez', '', '', 0],
    ['mag@x.com', 'Magdalena', '', '', 0], ['otra@x.com', 'Felicitas Gómez', '', '', 0]]),
};
const JS = {}, respaldos = [], avisos = [];
const carpeta = { getId: () => 'D', getFilesByName: n => { let u = false; return { hasNext: () => !u && n in JS, next: () => { u = true; return { getBlob: () => ({ getDataAsString: () => JS[n] }), setContent: s => { JS[n] = s; } }; } }; },
  createFile: (n, s) => { JS[n] = s; } };
const TOK = { due: 'due@x.com', adm: 'adm@x.com', flo: 'flo@x.com', mag: 'mag@x.com', otra: 'otra@x.com' };
const NOMBRE_G = { 'due@x.com': 'Dueño', 'adm@x.com': 'Ana Admin', 'flo@x.com': 'Felicitas Pérez', 'mag@x.com': 'Magdalena', 'otra@x.com': 'Felicitas Gómez' };
const ctx = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'secreto de prueba' }) }, Date, JSON, Math,
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => H[n] || null }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, putAll() {}, getAll: () => ({}), remove() {} }) },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), DigestAlgorithm: {}, Charset: {},
    computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(s).digest()).map(x => x > 127 ? x - 256 : x) } };
vm.createContext(ctx);
for (const f of ['Store', 'Vista', 'Directores', 'Perfiles', 'Banda', 'Links', 'Cuentas', 'Borrar', 'Seguridad', 'Push', 'Vinculos', 'Api'])
  vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Invitaciones.js', 'utf8') + '\nfunction exigirPerfil_() {}', ctx, { filename: 'Invitaciones' });   // v281: el perfil obligatorio se prueba en perfil-obligatorio.test.cjs
// Después de cargar: lo que en Apps Script sale de Drive, caché, tokens de Google y el registro maestro.
vm.runInContext(`
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {}
  function datos_() { return __carpeta; } function respaldar_() {} function respaldoAhora_(ig, m) { __respaldos.push(m); }
  function playlistDeTexto_() { return null; } function cancionero_() { return [{ id: 'a', titulo: 'Rey de reyes' }, { id: 'b', titulo: 'Way Maker' }]; }
  function itemAlDia_(x) { return x; } function iglesia_() { return IG; } function conLock_(f) { return f(); } function cargas_() { return []; }
  function tokenInfo_(t) { const e = __TOK[t]; if (!e) throw apiError_('Token inválido.', 'cuenta'); return { email: e, nombre: __NG[e] }; }
  function anotarCuenta_() {} function avisarRevision_(ig, e, linea) { __avisos.push(linea); } function esLlave_() { return false; }
`, ctx);
Object.assign(ctx, { __carpeta: carpeta, __respaldos: respaldos, __avisos: avisos, __TOK: TOK, __NG: NOMBRE_G,
  IG: { rootId: 'A', planillaId: 'P', duenio: 'due@x.com', admins: ['due@x.com', 'adm@x.com'] } });

const run = s => vm.runInContext(s, ctx);
const post = (a, b) => { const r = JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ a, iglesia: 'A' }, b)) } }).s); return r; };
const okp = (a, b) => { const r = post(a, b); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const rechaza = (n, a, b, code) => { const r = post(a, b); if (!r.ok && r.code === code) ok++; else { bad++; console.log('FALLA (no rechazó)', n, JSON.stringify(r).slice(0, 200)); } };
const perfiles = () => JSON.parse(JS['perfiles.json'] || '{}');
const colC = n => { const f = H.Personas.v.find(x => x[0] === n && !x[1]); return f ? f[2] || '' : null; };
const reunion = id => run('reunionesTodas_(IG)').find(r => r.id === id);

// 1. Regla de parecido (pura).
const P = (a, b) => run(`pareceNombre_(${JSON.stringify(a)}, ${JSON.stringify(b)})`);
eq('Feli ↔ Felicitas', P('Feli', 'Felicitas Pérez'), true);
eq('Magui ↔ Magdalena', P('Magui', 'Magdalena'), true);
eq('sin acentos ni mayúsculas', P('florián', 'FLORIAN'), true);
eq('apodo en el segundo nombre', P('Feli', 'María Felicitas'), true);
eq('Benito ↔ Celia no', P('Benito', 'Celia'), false);
eq('menos de 3 letras: solo igual', [P('Al', 'Alberto'), P('Al', 'al')], [false, true]);

// 2. La pregunta aparece solo después de guardar el nombre (no al entrar).
eq('al entrar: sin parecidos', 'parecidos' in okp('cuenta', { idToken: 'flo' }).perfil, false);
const g1 = okp('guardarPerfil', { idToken: 'flo', nombre: 'Felicitas Pérez', instrumentos: ['Voz'] });
eq('después de guardar: Feli y Felicio', g1.parecidos.map(x => x.n), ['Feli', 'Felicio']);
eq('Feli aparece en: dirigió Navidad; en Domingo, una canción', g1.parecidos[0].aparece, [
  { fecha: '2026-12-20', nombre: 'Navidad', dirigio: true, canciones: [] },
  { fecha: '2026-12-06', nombre: 'Domingo', dirigio: false, canciones: ['Rey de reyes'] }]);
eq('se sigue preguntando hasta contestar (Mi perfil)', okp('perfil', { idToken: 'flo' }).parecidos.length, 2);
// Magui nunca dirigió una reunión, pero sí un medley.
const gm = okp('guardarPerfil', { idToken: 'mag', nombre: '', instrumentos: ['Voz'] });
eq('Magui ↔ Magdalena: pregunta con el medley', gm.parecidos, [{ n: 'Magui', aparece: [{ fecha: '2026-12-13', nombre: 'Santa Cena', dirigio: false, canciones: ['Rey de reyes + Way Maker'] }] }]);

// 4. "No soy yo" (confirmado en la app): se guarda y ese nombre no se vuelve a preguntar; el otro sí.
const n1 = okp('contestarParecido', { idToken: 'flo', n: 'Felicio', si: false });
eq('No: guarda noSoy', n1.noSoy, ['Felicio']);
eq('No: queda la otra pregunta', n1.parecidos.map(x => x.n), ['Feli']);
rechaza('contestar uno que no corresponde', 'contestarParecido', { idToken: 'flo', n: 'Benito', si: true }, 'no-existe');

// 3. "Sí, soy yo": columna C, nombre de la cuenta en Personas, Reuniones (director, quién, banda sin cuenta) y Registro.
respaldos.length = 0;
const s1 = okp('contestarParecido', { idToken: 'flo', n: 'Feli', si: true });
eq('Sí: ya no pregunta', 'parecidos' in s1, false);
eq('Sí: Personas con la cuenta', colC('Felicitas Pérez'), 'flo@x.com');
eq('Sí: encabezado C', H.Personas.v[0][2], 'cuenta');
eq('Sí: respaldo antes de renombrar', respaldos.length, 1);
eq('Sí: director', reunion('r3').director, 'Felicitas Pérez');
eq('Sí: quién de la canción', reunion('r1').canciones[0].quien, 'Felicitas Pérez');
eq('Sí: banda escrita por nombre', reunion('r1').banda[0].n, 'Felicitas Pérez');
eq('Sí: Registro (tono por persona)', H.Registro.v[1][3], 'Felicitas Pérez');
eq('Sí: directores con la cuenta', okp('directores', { idToken: 'adm' }).find(x => x.n === 'Felicitas Pérez').cuenta, 'Felicitas Pérez');
// Otra cuenta parecida ya no puede tomar ese nombre.
const g2 = okp('guardarPerfil', { idToken: 'otra', nombre: 'Felicitas Gómez', instrumentos: ['Voz'] });
eq('otra Felicitas: no le pregunta por un nombre vinculado', (g2.parecidos || []).map(x => x.n), ['Felicio']);
// Cambiar el nombre de una cuenta vinculada: el director la sigue.
okp('guardarPerfil', { idToken: 'flo', nombre: 'Feli Pérez', instrumentos: ['Voz'] });
eq('nombre nuevo: Personas lo sigue', colC('Feli Pérez'), 'flo@x.com');
eq('nombre nuevo: reuniones', reunion('r3').director, 'Feli Pérez');

// 5. Corrección: solo quien dijo "No"; va a Revisiones con aviso; aprobar vincula.
rechaza('pedirSoy sin haber dicho No', 'pedirSoy', { idToken: 'mag', n: 'Magui' }, 'no-existe');
okp('contestarParecido', { idToken: 'mag', n: 'Magui', si: false });
avisos.length = 0;
const ps = okp('pedirSoy', { idToken: 'mag', n: 'Magui' });
eq('pedido: queda en pidio', ps.pidio, ['Magui']);
eq('pedido: aviso a Dueño y Admin', avisos, ['Magdalena dice que es Magui']);
const rv = okp('pedidos', { idToken: 'adm' }).filter(p => p.tipo === 'soy');
eq('pedido en Revisiones', rv.map(p => [p.n, p.nombre, p.aparece]), [['Magui', 'Magdalena', 1]]);
rechaza('un usuario no aprueba', 'resolverPedidoSoy', { idToken: 'mag', pid: rv[0].id, acepta: true }, 'admin');
okp('resolverPedidoSoy', { idToken: 'adm', pid: rv[0].id, acepta: true });
eq('aprobado: vinculado', colC('Magdalena'), 'mag@x.com');
eq('aprobado: medley', reunion('r2').canciones[0].quien, 'Magdalena');
eq('aprobado: sin noSoy ni pidio', [perfiles()['mag@x.com'].noSoy, perfiles()['mag@x.com'].pidio], [[], []]);

// 6. Vincular y desvincular a mano (Dueño y Admin); un usuario no puede.
const cv = okp('cuentasVincular', { idToken: 'adm' }), cOtra = cv.find(x => x.nombre === 'Felicitas Gómez').c;
eq('cuentas para vincular: cada una dice de qué director es, o vacío', [cv.find(x => x.nombre === 'Feli Pérez').de, cv.find(x => x.nombre === 'Magdalena').de, cv.find(x => x.nombre === 'Felicitas Gómez').de, cv.some(x => 'e' in x)], ['Feli Pérez', 'Magdalena', '', false]);
rechaza('usuario no vincula', 'vincularDirector', { idToken: 'otra', n: 'Igor', c: cOtra }, 'admin');
rechaza('nombre ya vinculado a otra cuenta', 'vincularDirector', { idToken: 'adm', n: 'Feli Pérez', c: cOtra }, 'existe');
const d1 = okp('desvincularDirector', { idToken: 'due', n: 'Magdalena' });
eq('desvincular: sin cuenta, mismo nombre', [colC('Magdalena'), 'cuenta' in d1.find(x => x.n === 'Magdalena')], ['', false]);
okp('vincularDirector', { idToken: 'adm', n: 'Felicio', c: cOtra });
eq('desvinculada queda libre; vinculada, de su director', ['Magdalena', 'Felicitas Gómez'].map(n => okp('cuentasVincular', { idToken: 'adm' }).find(x => x.nombre === n).de), ['', 'Felicitas Gómez']);
eq('vincular a mano: cuenta y nombre', colC('Felicitas Gómez'), 'otra@x.com');
rechaza('una cuenta, un solo director', 'vincularDirector', { idToken: 'adm', n: 'Igor', c: cOtra }, 'existe');

// 7. Disponible para bandas y ocultar (solo el Dueño, también en el motor).
const ops = () => okp('bandaOpciones', { id: 'r1', idToken: 'due' });
okp('guardarPerfil', { idToken: 'mag', disponible: false });   // v332: solo la disponibilidad
eq('disponible: el nombre y los instrumentos no se tocan', [perfiles()['mag@x.com'].instrumentos, perfiles()['mag@x.com'].disponible], [['Voz'], false]);
eq('no disponible: fuera', ops().find(x => x.nombre === 'Magdalena').fuera, 1);
rechaza('admin no oculta', 'ocultarCuenta', { idToken: 'adm', email: 'otra@x.com', oculto: true }, 'duenio');
eq('admin no oculta: sigue sin ocultar', !!(perfiles()['otra@x.com'] || {}).oculto, false);
const oc = okp('ocultarCuenta', { idToken: 'due', email: 'otra@x.com', oculto: true });
eq('Dueño oculta: Usuarios lo muestra', oc.find(x => x.email === 'otra@x.com').oculto, true);
eq('oculta: fuera', ops().find(x => x.nombre === 'Felicitas Gómez').fuera, 1);
// En la banda: no se puede sumar a alguien fuera; quien ya estaba sigue.
const cMag = ops().find(x => x.nombre === 'Magdalena').c, cFlo = ops().find(x => x.nombre === 'Feli Pérez').c;
const lista = ops(), antes = [{ n: 'Feli Pérez', c: cFlo, e: 'flo@x.com', i: [] }];
eq('banda: suma a una disponible', run(`limpiarBanda_(IG, ${JSON.stringify([{ c: cFlo, i: [] }])}, [])`).length, 1);
let tiro = ''; try { run(`limpiarBanda_(IG, ${JSON.stringify([{ c: cMag, i: [] }])}, [])`); } catch (e) { tiro = e.message; }
eq('banda: no suma a una no disponible', tiro, 'Magdalena no está disponible para bandas.');
eq('banda: la que ya estaba sigue', run(`limpiarBanda_(IG, ${JSON.stringify([{ c: cMag, i: [] }])}, ${JSON.stringify([{ n: 'Magdalena', c: cMag, e: 'mag@x.com', i: [] }])})`).length, 1);

// 8. Guardar el perfil no borra oculto, noSoy, pidio ni disponible.
okp('guardarPerfil', { idToken: 'otra', nombre: 'Felicitas Gómez', instrumentos: ['Bajo'] });
const po = perfiles()['otra@x.com'];
eq('guardar: conserva oculto', po.oculto, true);
okp('guardarPerfil', { idToken: 'mag', nombre: '', instrumentos: ['Voz'] });
eq('guardar sin disponible: sigue apagado', perfiles()['mag@x.com'].disponible, false);
rechaza('ya vinculada: la pregunta no corresponde', 'contestarParecido', { idToken: 'otra', n: 'Felicio', si: false }, 'no-existe');
eq('guardar: conserva noSoy', perfiles()['flo@x.com'].noSoy, ['Felicio']);

console.log(bad ? `${bad} FALLAS, ${ok} bien` : `OK vinculos: ${ok} comprobaciones`);
process.exit(bad ? 1 : 0);
