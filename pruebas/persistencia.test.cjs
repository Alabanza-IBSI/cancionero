// Lo que se guarda en un pedido se lee en otro (v188) sobre datos falsos: banda en la pestaña Reuniones, caché del motor
// sin copias viejas (una lectura que se cruza con un guardado), fresco, y las notificaciones armadas con lo leído.
// Correr: node pruebas/persistencia.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), M = require('path').join(__dirname, '..', 'motor') + '/';
const MEM = new Map();
const CacheService = { getScriptCache: () => ({ get: k => MEM.has(k) ? MEM.get(k) : null, put: (k, v) => MEM.set(k, v),
  putAll: o => Object.entries(o).forEach(([k, v]) => MEM.set(k, v)), getAll: ks => Object.fromEntries(ks.filter(k => MEM.has(k)).map(k => [k, MEM.get(k)])), remove: k => MEM.delete(k), removeAll: L => L.forEach(k => MEM.delete(k)) }) };
// Hoja falsa: una matriz que crece como la de Hojas.
function hoja(filas) {
  const A = filas;
  const rango = (r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (A[r - 1 + i] || [])[c - 1 + j] ?? '')),
    setValues: v => v.forEach((fila, i) => fila.forEach((x, j) => { (A[r - 1 + i] = A[r - 1 + i] || [])[c - 1 + j] = x; })),
    setValue: x => { (A[r - 1] = A[r - 1] || [])[c - 1] = x; }, setNumberFormat() { return this; } });
  return { A, getLastRow: () => A.length, getLastColumn: () => Math.max(...A.map(f => f.length)), getRange: rango, appendRow: f => A.push(f), setFrozenRows() {} };
}
const VIEJA = [['id', 'nombre', 'fecha', 'director', 'clave (sal:hash)', 'canciones (JSON)', 'borrada', 'registrada', 'actualizada', 'historial admin (JSON)'],
  ['r1', 'Domingo', '2026-12-13', 'Ana', 'x', '[{"id":"lavado","tono":"B"}]', '', '', '', '[]']];
let SH = hoja(VIEJA.map(f => f.slice()));
const ctx = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'secreto de prueba' }) }, CacheService, Utilities: { computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 } },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => n === 'Reuniones' ? SH : null }) },
  DriveApp: { getFileById: () => ({ getLastUpdated: () => new Date(MOD) }) } };
let MOD = 1000;   // fecha de modificación de la planilla según Drive (falsa)
vm.createContext(ctx);
vm.runInContext(`function apiError_(m, c) { const e = new Error(m); e.code = c; return e; } function medir_(k, f) { return f(); }
  function itemAlDia_(x) { return x; } function cancionero_() { return []; }`, ctx);
for (const f of ['Store', 'Vista', 'Perfiles', 'Banda', 'Push']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(`function nombreInv_(ig, e) { return ({ 'b@x': 'Beto', 'c@x': 'Caro' })[e] || ''; } respaldar_ = () => {}; var F = {}; datos_ = ig => ig.rootId; leerJson_ = (d, n, def) => F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def;
  escribirJson_ = (d, n, v) => { F[d + '/' + n] = JSON.stringify(v); }; duenioDe_ = ig => ig.duenio;
  filasCuentas_ = ig => [{ email: 'b@x', nombre: 'Beto' }, { email: 'c@x', nombre: 'Caro' }];`, ctx);
const run = s => vm.runInContext(s, ctx);
const ig = { rootId: 'P', planillaId: 'pp', duenio: 'a@x' }; ctx.ig = ig;
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const pedido = s => { run(`GEN_LEIDA_ = {}; FRESCO_ = false; MEM_ = {}; PLAN_ = {}; MOD_ = {};`); return run(s); };   // cada pedido arranca con su estado

// 1) Banda: se guarda en un pedido y se lee en otro
eq('reunión vieja sin columna banda: abre sin banda', pedido(`'banda' in reunionesTodas_(ig)[0]`), false);
const cB = pedido(`cuentasBanda_(ig).find(o => o.nombre === 'Beto').c`); ctx.cB = cB;
pedido(`(() => { const r = reunionesTodas_(ig)[0]; r.banda = limpiarBanda_(ig, [{ c: cB, i: ['Bajo'] }, { n: 'Juan', i: ['Voz'] }], []); guardarReunion_(ig, r); })()`);
eq('se agregó el encabezado de la columna', SH.A[0][10], 'banda (JSON)');
const leida = pedido(`reunionesTodas_(ig)[0].banda`);
eq('otro pedido lee la banda (con email, solo en el motor)', leida.map(x => [x.n, x.e || '', x.i]), [['Beto', 'b@x', ['Bajo']], ['Juan', '', ['Voz']]]);
eq('la app la recibe sin emails', JSON.stringify(pedido(`reuniones_(ig)[0].banda`)).includes('@'), false);
eq('guardar sin cambiar la banda la conserva', (pedido(`(() => { const r = reunionesTodas_(ig)[0]; r.fecha = '2026-12-14'; guardarReunion_(ig, r); return reunionesTodas_(ig)[0].banda.length; })()`)), 2);
eq('fase 5: cuentas en la reunión leída', pedido(`cuentasEnReunion_(reunionesTodas_(ig)[0])`), ['b@x']);
eq('fase 7: instrumento en la reunión leída', pedido(`instrumentosEn_(reunionesTodas_(ig)[0], 'b@x')`), ['Bajo']);

// 2) Notificaciones: el cambio de fecha en un pedido aparte (como la compu de A) se anota para B
const cola = pedido(`(() => { const r = reunionesTodas_(ig)[0], antes = JSON.parse(JSON.stringify(r)); r.fecha = '2026-12-20'; guardarReunion_(ig, r);
  return planAvisos_(antes, reunionesTodas_(ig)[0], 'a@x', {}, 1e12).cola; })()`);
eq('cambio de fecha: B queda en la cola', cola.r1 && cola.r1.p, { 'b@x': ['fecha'] });
ctx.cola = cola;
eq('3 min después: el aviso, con la banda leída de la planilla', pedido(`(() => { const R = {}; reunionesTodas_(ig).forEach(r => { R[r.id] = r; });
  return vencidos_(cola, 1e12 + 4 * 60000, rid => cuentasEnReunion_(R[rid])).msgs.map(m => [m.email, m.body]); })()`), [['b@x', 'Cambiaron la fecha.']]);

// 3) Caché del motor sin copias viejas
pedido(`cacheDel_(ck_(ig, 'reuniones'))`);
eq('primera lectura guarda la caché', pedido(`reuniones_(ig).length`), 1);
eq('la caché tiene la reunión', MEM.has(run(`ck_(ig, 'reuniones')`)), true);
// Lectura que se cruza con un borrado: lee la planilla, otro pedido borra y limpia la caché, la lectura termina después.
pedido(`cacheDel_(ck_(ig, 'reuniones'))`);
run(`GEN_LEIDA_ = {};`);
const k = run(`ck_(ig, 'reuniones')`);
run(`cacheGet_(ck_(ig, 'reuniones'))`);                       // la lectura no encontró la caché (anota la generación)
const vieja = run(`reunionesTodas_(ig).filter(r => !r.borrada).map(publica_)`);
run(`(() => { const r = reunionesTodas_(ig)[0]; r.borrada = true; guardarReunion_(ig, r); })()`);   // borrado de otro dispositivo
ctx.vieja = vieja; run(`cachePut_(ck_(ig, 'reuniones'), vieja)`);                                    // la lectura vieja termina
eq('la copia vieja no queda en la caché', MEM.has(k), false);
eq('el próximo pedido ve la reunión borrada', pedido(`reuniones_(ig).length`), 0);
// v192: "Actualizar" y F5 preguntan a Drive cuándo cambió la planilla y releen solo si cambió
eq('primera vez: anota la fecha', pedido(`revisarPlanilla_(ig)`), true);
eq('sin cambios: no relee', pedido(`revisarPlanilla_(ig)`), false);
// Borrar en un dispositivo y "Actualizar" en otro: el borrado lo hizo el motor, así que la caché ya no la tiene
SH.A[1][6] = ''; pedido(`cacheDel_(ck_(ig, 'reuniones'))`);
eq('B ve la reunión (y queda en caché)', pedido(`reuniones_(ig).map(r => r.id)`), ['r1']);
pedido(`(() => { const r = reunionesTodas_(ig)[0]; r.borrada = true; guardarReunion_(ig, r); })()`);   // A la borra
eq('"Actualizar" en B: ya no la muestra', pedido(`(revisarPlanilla_(ig), reuniones_(ig).map(r => r.id))`), []);
// Editada a mano en la planilla (sin el motor): con la fecha de Drive nueva, "Actualizar" la relee
pedido(`reuniones_(ig)`); SH.A[1][6] = '';
eq('a mano, sin Actualizar: sigue la caché', pedido(`reuniones_(ig).length`), 0);
MOD = 2000;
eq('a mano + Actualizar: la relee', pedido(`(revisarPlanilla_(ig), reuniones_(ig).map(r => r.id))`), ['r1']);
eq('fresco viejo apagado: cacheGet_ usa la caché', run(`FRESCO_`), false);
// Perfil: guardar limpia la caché (antes la ponía; una lectura cruzada podía dejar la vieja)
pedido(`perfilDe_(ig, 'b@x', 'Beto')`); pedido(`guardarPerfil_(ig, 'b@x', 'Beto', { nombre: 'Betito', instrumentos: ['Bajo'] })`);
eq('perfil nuevo en otro pedido', pedido(`perfilDe_(ig, 'b@x', 'Beto').nombre`), 'Betito');

// 4) Playlist de la reunión (v189): se guarda en un pedido y se lee en otro
SH = hoja(VIEJA.map(f => f.slice())); MEM.clear();
const YT = 'https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG', SP = 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M';
ctx.YT = YT; ctx.SP = SP;
pedido(`(() => { const r = reunionesTodas_(ig)[0]; r.playlist = limpiarPlaylist_({ yt: YT, sp: SP }); guardarReunion_(ig, r); })()`);
eq('columna playlist con su encabezado', [SH.A[0][11], SH.A[1][11]], ['playlist', YT + ' ' + SP]);
eq('otro pedido lee la playlist', pedido(`reunionesTodas_(ig)[0].playlist`), { yt: YT, sp: SP });
eq('la app la recibe', pedido(`reuniones_(ig)[0].playlist`), { yt: YT, sp: SP });
eq('video de YouTube también vale', pedido(`limpiarPlaylist_({ yt: 'https://youtu.be/dQw4w9WgXcQ' })`), { yt: 'https://youtu.be/dQw4w9WgXcQ' });
eq('álbum de Spotify vale', pedido(`limpiarPlaylist_({ sp: 'https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy' }).sp.includes('album')`), true);
const err = x => { try { pedido(`limpiarPlaylist_(${JSON.stringify(x)})`); return 'sin error'; } catch (e) { return e.code; } };
eq('link que no es de YouTube', err({ yt: 'https://vimeo.com/123' }), 'formato');
eq('artista de Spotify no vale', err({ sp: 'https://open.spotify.com/artist/4aawyAB9vmqN3uQ7FjRGTy' }), 'formato');
eq('vacío = sin playlist', pedido(`limpiarPlaylist_({ yt: ' ', sp: '' })`), null);
pedido(`(() => { const r = reunionesTodas_(ig)[0]; delete r.playlist; guardarReunion_(ig, r); })()`);
eq('quitarla la borra de la planilla', [SH.A[1][11], 'playlist' in pedido(`reunionesTodas_(ig)[0]`)], ['', false]);
eq('reunión sin playlist: la app no la recibe', 'playlist' in pedido(`reuniones_(ig)[0]`), false);

console.log(`persistencia: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
