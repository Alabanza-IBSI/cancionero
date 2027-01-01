// Acordes por carácter (v245): lo pegado en la app → publicar → aprobar (Word) → Corregir → guardar, con el código real
// de la app (texto.js, pegar.js, limpiar.js y las funciones de Cargar de app.js) y del motor (conversor, Cargas, Word,
// Editar, Importar), y Drive falso. Cada pedido vuelve a leer lo guardado (caché vacía, como otra ejecución).
// Correr: node pruebas/pegado.test.mjs
import fs from 'fs'; import vm from 'vm'; import crypto from 'crypto'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(fileURLToPath(import.meta.url)), R = path.join(D, '..');
const T = await import('../js/texto.js'), P = await import('../js/pegar.js'), Lm = await import('../js/limpiar.js'), Mu = await import('../js/music.js');

let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, '\n  ', JSON.stringify(a), '\n≠ ', JSON.stringify(b)); } };

// ---- App: las funciones reales de Cargar (sacadas de app.js) ----
const APP = fs.readFileSync(path.join(R, 'js/app.js'), 'utf8').replace(/\r/g, '');
const fn = n => { const i = APP.indexOf('\nfunction ' + n + '('); if (i < 0) throw new Error('falta ' + n); return APP.slice(i, APP.indexOf('\n}\n', i) + 3); };
const app = new Function('juntarAcordes', 'textoALineas', 'sugerirTono', 'intervalo', 'tonoMas', 'partirCancion', 'vecesDeParte',
  ['nombresPartes', 'conVeces', 'conTitulos', 'tonoSugerido', 'armarCancion', 'textoCanonico', 'cargaParaMotor'].map(fn).join('\n') + '\nreturn { nombresPartes, conTitulos, armarCancion, textoCanonico, cargaParaMotor };')(
  T.juntarAcordes, T.textoALineas, Mu.sugerirTono, Mu.intervalo, Mu.tonoMas, P.partirCancion, T.vecesDeParte);
let nid = 0;
/** Lo que hace la app al tocar Reconocer con el cuadro (reconocer() en app.js). */
function cargaDe(pegado, datos) {
  const l = Lm.limpiarSitio(pegado), r = P.partirCancion(l.texto), ids = new Map(); r.partes.forEach(p => ids.set(p, 'p' + nid++));
  return { datos: Object.assign({ titulo: r.titulo, interprete: '', tono: r.tono, bpm: '', link: '' }, datos), forma: 'pegar', pegado: l.texto, reconocido: true,
    partes: r.partes.map(p => ({ id: ids.get(p), tipo: p.tipo, nombre: p.nombre, texto: p.texto, rep: p.rep, ...(p.px ? { px: true } : {}), ...(p.mod ? { mod: p.mod } : {}), ...(p.sin ? { sin: true } : {}), ...(p.de ? { de: ids.get(p.de) } : {}) })) };
}
/** Lo que muestra el cuadro de Corregir abierto desde la canción (editarConCarga en app.js). */
const cuadroDesdeCancion = s => typeof s.pegado === 'string' ? s.pegado : T.lineasATexto(s.lineas, c => c, l => l).replace(/^\s*\n+/, '').replace(/\s+$/, '');
const sinTitulo = t => t.replace(/^[^\n]*\[[^\]\n]+\][ \t]*(?:\n|$)/, x => /^\s*\[/.test(x) ? x : '');   // "Título [G]" no es parte del texto

// ---- Motor real con Drive falso ----
const ctx = { console, Utilities: { getUuid: () => crypto.randomUUID(), zip: (b, n) => ({ setContentType() { return this; }, setName() { return this; } }), newBlob: () => ({}) } };
vm.createContext(ctx);
vm.runInContext("function avisarRevision_() {} function quienAviso_() { return ''; }", ctx);   // v260: avisos al celular (revaviso.test.cjs)
for (const f of ['Convertir', 'Tonos', 'Importar', 'Word', 'Editar', 'Cargas', 'Links']) vm.runInContext(fs.readFileSync(path.join(R, 'motor', f + '.js'), 'utf8'), ctx, { filename: f });
vm.runInContext(`
  var F = {}, CACHE = {}, WORDS = [], ARCH = {}, n = 0;
  function cacheGet_(k) { return CACHE[k] ? JSON.parse(CACHE[k]) : null; } function cachePut_(k, v) { CACHE[k] = JSON.stringify(v); } function cacheDel_(k) { delete CACHE[k]; }
  function ck_(ig, w) { return ig.rootId + ':' + w; }
  function datos_(ig) { return ig.rootId; } function subcarpeta_(d, n) { const r = d + '/' + n; return { toString: () => r, getFilesByName: () => ({ hasNext: () => false }), createFile: (k, t) => { F[r + '/' + k] = t; return { getId: () => r + '/' + k }; } }; }
  function leerJson_(d, k, def) { return F[d + '/' + k] ? JSON.parse(F[d + '/' + k]) : def; }
  function escribirJson_(d, k, v) { F[d + '/' + k] = JSON.stringify(v); }
  function medir_(k, f) { return f(); } function conLock_(f) { return f(); } var TODO_ = null; function todoONada_(ig, f) { return f(); } function alDeshacer_() {} function trasGuardar_(f) { f(); }
  const norm_ = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const CAMPOS_DATOS_ = ['interprete', 'tonoOriginal', 'bpm', 'link', 'spotify']; function linkYoutube_(v) { return v; } function linkSpotify_(v) { return v; }
  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var NOV = []; function anotarNovedad_(ig, id, tipo) { NOV.push(id + ':' + tipo); } function agregarAviso_() {} function agregarFilaPlanilla_() {}
  function cancionero_(ig) { return leerJson_(datos_(ig), 'cancionero.json', []).concat(cancionesCargadas_(ig)); }
  function cancioneroConDatos_(ig) { return cancionero_(ig); }
  function conDatos_(s) { return s; }
  // docxDe_ real arma el XML; acá se guarda además el texto y la negrita de cada Word, para medirlos.
  const docxReal_ = docxDe_;
  docxDe_ = function (texto, nombre, neg) { WORDS.push({ texto, neg: neg ? [...neg] : null, nombre }); return docxReal_(texto, nombre, neg); };
  // El Word que sube cada archivo (crear o actualizar), para la reimportación.
  const ultimo = () => WORDS[WORDS.length - 1];
  const archivo = nombre => { const id = 'f' + (++n); ARCH[id] = { nombre, upd: 1000 + n, word: ultimo() }; return { getId: () => id, getName: () => ARCH[id].nombre, getLastUpdated: () => new Date(ARCH[id].upd), isTrashed: () => false, setTrashed() {} }; };
  var DriveApp = { getFolderById: () => ({ getFiles: () => { const L = Object.keys(ARCH).filter(k => ARCH[k].word).map(fileDe); return { hasNext: () => L.length > 0, next: () => L.shift() }; }, createFolder: () => ({}), getFilesByName: n => ({ hasNext: () => Object.values(ARCH).some(a => a.nombre === n) }), createFile: b => archivo(WORDS[WORDS.length - 1].nombre) }), getFileById: id => ARCH[id] ? fileDe(id) : { isTrashed: () => true, setContent() { return this; } } };
  // Importar: la carpeta lista los Word creados; cada uno se "lee" con los párrafos con que se escribió.
  const fileDe = id => ({ getId: () => id, getName: () => ARCH[id].nombre, getLastUpdated: () => new Date(ARCH[id].upd), getMimeType: () => DOCX, getBlob: () => id, isTrashed: () => false, setContent() { return this; } });
  function leerDocx_(id) { const w = ARCH[id].word; return w.texto.split('\\n').map((l, i) => ({ runs: l ? [{ text: l, bold: w.neg ? w.neg.includes(i) : i > 0 && !/^\\s*\\[/.test(l) && !!l.trim() && chordy_(l) }] : [] })); }
  function catalogo_() { return {}; } function registrarIglesia_() {} function aplicarCorreccion_(s) { return s; }
  var Drive = { Files: { update: (m, id) => { ARCH[id].upd += 1; ARCH[id].word = ultimo(); if (m && m.name) ARCH[id].nombre = m.name; return { modifiedTime: new Date(ARCH[id].upd).toISOString() }; } } };
  const IG = { rootId: 'A', letrasId: 'L' };
`, ctx);
const run = s => vm.runInContext(s, ctx);
// Un pedido: caché vacía, entra y sale como JSON (como por la red).
const pedido = (f, ...a) => { run('CACHE = {}'); ctx.__a = JSON.parse(JSON.stringify(a)); return JSON.parse(JSON.stringify(vm.runInContext(f + '(IG, ...__a)', ctx))); };
const cancion = id => (run('CACHE = {}'), JSON.parse(JSON.stringify(run(`cancionero_(IG).find(s => s.id === ${JSON.stringify(id)})`))));
const ultimoWord = () => JSON.parse(JSON.stringify(run('WORDS[WORDS.length - 1]')));
const cargaMotor = (C, extra) => Object.assign({ datos: C.datos }, (({ original, texto, lineas, app: a }) => ({ original, texto, lineas, app: a }))(app.cargaParaMotor(C)), extra);

// ---- Comprobaciones ----
/** Cada acorde de lo pegado: [renglón de letra, columna, acorde, letra que tiene abajo]. */
function acordesDelTexto(t) {
  const L = t.split('\n'), out = [];
  const letra = l => l != null && l.trim() && !T.chordy(l) && !/^\s*(?:\((?:sube|baja)\)\s*)?\[/i.test(l) && !/^\s*\(.*\)\s*$/.test(l);
  L.forEach((l, i) => { if (!T.chordy(l) || /^\s*\[/.test(l) || !letra(L[i + 1])) return; const ly = L[i + 1];
    for (const m of juntarParentesis(l)) out.push([ly.trim(), m.index, m[0].replace(/\s+/g, ' '), ly[m.index] ?? '·']); });
  return out;
}
/** Lo mismo desde la canción (lo que dibujan Cantante y Músico: un par por acorde, el acorde sobre el comienzo de su trozo). */
function acordesDeLaCancion(s) {
  const out = [];
  s.lineas.filter(l => l.t === 'pair').forEach(l => { const ly = l.segs.map(x => x[1]).join(''); let col = 0;
    l.segs.forEach(([c, t]) => { if (c) out.push([ly.trim(), col, c.replace(/\s+/g, ' ').replace(/^(\S+) (\()/, '$1$2'), ly[col] ?? '·']); col += t.length; }); });
  return out;
}
/** El Word medido en Times (como lo dibuja Word): cada acorde, la letra de abajo que le queda debajo (sin los "_"). */
function acordesDelWord(w) {
  const A = (ch, b) => run(`ancho_(${JSON.stringify(ch)}, ${b})`), ancho = (s, b) => Array.from(s).reduce((a, c) => a + A(c, b), 0);
  const L = w.texto.split('\n'), neg = new Set(w.neg || []), out = [];
  L.forEach((l, i) => { const ly = L[i + 1]; if (!neg.has(i) || ly == null || !ly.trim() || neg.has(i + 1) || /^\s*(?:\(\w+\)\s*)?\[/.test(ly)) return;
    for (const m of juntarParentesis(l)) {
      const x = ancho(l.slice(0, m.index), true);
      // La letra que tiene abajo: la que empieza más cerca de x (Word dibuja el acorde desde x).
      let k = 0, best = Infinity; for (let j = 0; j <= ly.length; j++) { const d = Math.abs(ancho(ly.slice(0, j), false) - x); if (d < best) { best = d; k = j; } }
      const limpia = ly.slice(0, k).replace(/_/g, '').length;
      out.push([ly.replace(/_/g, '').trim(), limpia, m[0].replace(/\s+/g, ' '), ly.replace(/_/g, '')[limpia] ?? '·', +(best / A(' ', true)).toFixed(2)]);
    } });
  return out;
}
/** Los acordes de un renglón: un ( ) con varios es uno solo ("(Gm   F)", "(F# B C# F#)"), como en la canción. */
const juntarParentesis = l => [...l.matchAll(/\([^()]*\)|\S+/g)];
const vaciosCancion = L => L.flatMap((l, i) => l.t === 'sec' ? [(() => { let k = 0; while (L[i + 1 + k] && L[i + 1 + k].t === 'blank') k++; return k; })()] : []);
const sinDist = L => L.map(x => x.slice(0, 4));

// ======== 1. El texto de la prueba (exacto) ========
const ORIG = fs.readFileSync(path.join(D, 'fixtures', 'puente.txt'), 'utf8').replace(/\r/g, '').replace(/\n$/, '');
eq('fixture: 25/23/25/25 espacios', ORIG.split('\n').filter(l => T.chordy(l)).map(l => l.indexOf(' ', 1) >= 0 ? l.match(/^\S+( +)/)[1].length : 0), [25, 23, 25, 25]);

function circuito(nombre, pegado, datos, rolAprueba) {
  const C = cargaDe(pegado, datos), esperado = acordesDelTexto(pegado);
  // Vista previa = canción en la app = lo pegado.
  eq(nombre + ': vista previa, cada acorde sobre la misma letra', acordesDeLaCancion(app.armarCancion(C).song), esperado);
  // Renglones vacíos después de cada título: los mismos que en lo pegado.
  const vaciosTexto = pegado.split('\n').flatMap((l, i, L) => /^\s*(?:\((?:sube|baja)\)\s*)?\[/i.test(l) ? [(() => { let k = 0; while (L[i + 1 + k] === '') k++; return k; })()] : []);
  // (La canción de casos tiene títulos con acordes al lado y "(Baja) Coro": ahí se cuentan aparte.)
  const chV = nombre !== 'Casos' ? eq : () => {};
  chV(nombre + ': renglones vacíos después de cada título (vista previa)', vaciosCancion(app.armarCancion(C).song.lineas), vaciosTexto);
  // Publicar (Usuario).
  const pub = pedido('publicarCarga_', 'u@x', 'U', 'usuario', cargaMotor(C));
  eq(nombre + ': publicada', pub.estado, 'publicada');
  const id = pub.id;
  let s = cancion(id);
  eq(nombre + ': publicada, acordes por carácter', acordesDeLaCancion(s), esperado);
  chV(nombre + ': publicada, renglones vacíos después de cada título', vaciosCancion(s.lineas), vaciosTexto);
  eq(nombre + ': publicada, Corregir desde la canción = lo pegado', cuadroDesdeCancion(s), pegado);
  const rev = JSON.parse(F()['A/cargas.json']).find(x => x.id === id);
  eq(nombre + ': Corregir desde Revisiones = lo pegado', rev.original, pegado);
  // Aprobar (Admin) con corrección sin cambios, desde el cuadro de Revisiones.
  const C2 = cargaDe(rev.original, rev.datos);
  const ap = pedido('aprobarCarga_', id, 'admin@x', cargaMotor(C2));
  s = cancion(id);
  eq(nombre + ': aprobada, con Word', !!ap.word, true);
  eq(nombre + ': aprobada, sigue saliendo de lo pegado (no del Word)', [s.deTexto, acordesDeLaCancion(s)], [true, esperado]);
  eq(nombre + ': aprobada, Corregir desde la canción = lo pegado', cuadroDesdeCancion(s), pegado);
  chV(nombre + ': aprobada, renglones vacíos después de cada título', vaciosCancion(s.lineas), vaciosTexto);
  const aprobada = s;
  if (process.env.VOLCAR) fs.writeFileSync(process.env.VOLCAR + '-' + nombre + '.json', JSON.stringify(s));   // para mirarla en el navegador
  const w = ultimoWord(), aw = acordesDelWord(w);
  eq(nombre + ': Word medido en Times, cada acorde sobre la misma letra', sinDist(aw), esperado);
  eq(nombre + ': Word, a menos de medio espacio de su letra', aw.every(x => x[4] <= 0.5), true);
  // Corregir desde la canción y guardar sin cambios (Dueño).
  const C3 = cargaDe(cuadroDesdeCancion(s), s);
  const ed = pedido('editarCancion_', { email: 'duenio@x' }, 'duenio', id, app.armarCancion(C3).song.lineas, '', app.cargaParaMotor(C3).original);
  eq(nombre + ': guardada, el motor confirma con la fecha del Word', [ed.guardada, !isNaN(Date.parse(ed.word))], [true, true]);   // v248
  s = cancion(id);
  eq(nombre + ': corregida y guardada, Corregir = lo pegado', cuadroDesdeCancion(s), pegado);
  eq(nombre + ': corregida, acordes por carácter', acordesDeLaCancion(s), esperado);
  eq(nombre + ': corregida, Word medido en Times', sinDist(acordesDelWord(ultimoWord())), esperado);
  // Corregir con un cambio: el cuadro muestra el texto nuevo.
  const nuevo = pegado.replace('El creador', 'El Creador');
  const C4 = cargaDe(nuevo, s);
  pedido('editarCancion_', { email: 'duenio@x' }, 'duenio', id, app.armarCancion(C4).song.lineas, '', app.cargaParaMotor(C4).original);
  eq(nombre + ': con un cambio, Corregir = el texto nuevo', cuadroDesdeCancion(cancion(id)), nuevo);
  // Reimportar (otra versión del conversor, Word sin tocar): la canción sigue saliendo de lo pegado.
  const antes = cancion(id);
  run(`(() => { const e = leerJson_('A', 'import-estado.json', {}); Object.values(e.archivos).forEach(a => { a.v = -1; }); escribirJson_('A', 'import-estado.json', e); })()`);
  eq(nombre + ': reimportación (otro conversor) sin errores', pedido('importarCanciones_', false).fallidas, []);
  const re = cancion(id);
  eq(nombre + ': reimportada (Word sin tocar), igual que antes', [re.lineas, re.pegado, re.deTexto], [antes.lineas, antes.pegado, true]);
  // Alguien cambió el Word en el Drive: manda el Word (como cualquier Word), sin texto pegado.
  const fid = Object.entries(JSON.parse(ctx.F['A/import-estado.json']).archivos).find(([k, a]) => a.id === id)[0];
  run(`ARCH[${JSON.stringify(fid)}].upd += 5`);
  const ri = pedido('importarCanciones_', false);
  eq(nombre + ': reimportación sin errores', ri.fallidas, []);
  const w2 = cancion(id);
  eq(nombre + ': Word cambiado en el Drive → sale del Word', [w2.deTexto, w2.pegado], [undefined, undefined]);
  return { id, aprobada };
}
const F = () => ctx.F;
circuito('Puente', ORIG, { titulo: 'Puente prueba', tono: 'D' });
// v358, Novedades al importar: solo los Word que alguien cambió, también si esa importación trae un conversor nuevo.
{
  const E = () => JSON.parse(ctx.F['A/import-estado.json']).archivos, fid = Object.keys(E())[0], id = E()[fid].id, importa = () => { ctx.NOV.length = 0; pedido('importarCanciones_', false); return [...ctx.NOV]; };
  const viejo = () => run(`(() => { const e = leerJson_('A', 'import-estado.json', {}); Object.values(e.archivos).forEach(a => { a.v = -1; }); Object.values(e.canciones).forEach(c => { c.lineas = c.lineas.concat([{ t: 'ly', v: 'x' }]); }); escribirJson_('A', 'import-estado.json', e); })()`);
  const cambia = () => run(`(() => { const a = ARCH[${JSON.stringify(fid)}]; a.upd += 5; a.word = Object.assign({}, a.word, { texto: a.word.texto + '\\nOtro renglón' }); })()`);
  eq('novedades: conversor nuevo, Word sin tocar', (viejo(), importa()), []);
  eq('novedades: Word cambiado', (cambia(), importa()), [id + ':actualizada']);
  eq('novedades: Word cambiado y conversor nuevo', (cambia(), viejo(), importa()), [id + ':actualizada']);
  eq('novedades: conversor nuevo y Word solo con otra fecha', (viejo(), run(`ARCH[${JSON.stringify(fid)}].upd += 5`), importa()), []);
}

// v247: una app vieja (antes de la v245) edita una canción cargada desde la app sin mandar el texto pegado: el guardado
// se descarta y Corregir muestra la canción editada (no el texto de antes de la edición).
{
  const C = cargaDe(ORIG, { titulo: 'Puente vieja', tono: 'D' });
  const id = pedido('publicarCarga_', 'u@x', 'U', 'usuario', cargaMotor(C)).id;
  pedido('aprobarCarga_', id, 'admin@x', {});
  const antes = cancion(id);
  eq('app vieja: antes de editar, Corregir = lo pegado', cuadroDesdeCancion(antes), ORIG);
  const L = JSON.parse(JSON.stringify(antes.lineas)); const pr = L.find(l => l.t === 'pair'); pr.segs[0][1] = pr.segs[0][1].replace('El creador', 'El Creador');
  pedido('editarCancion_', { email: 'duenio@x' }, 'duenio', id, L, '');   // sin texto pegado, como la v211
  const s = cancion(id);
  eq('app vieja: el texto pegado viejo se descartó', s.pegado, undefined);
  eq('app vieja: Corregir muestra la edición', cuadroDesdeCancion(s).includes('El Creador se hizo hombre'), true);
  eq('app vieja: sigue con acordes por carácter', [s.deTexto, acordesDeLaCancion(s).length], [true, acordesDelTexto(ORIG).length]);
  // Un Usuario con app vieja: la sugerencia, al aceptarla, también descarta el texto viejo.
  const sg = pedido('editarCancion_', { email: 'u@x' }, 'usuario', id, L, 'cambio');
  eq('app vieja (Usuario): la sugerencia lleva "sin texto"', JSON.parse(ctx.F['A/sugerencias.json']).find(x => x.id === sg.sugerencia).pegado, null);
}

// v249: el texto pegado va a la app solo si se guardó con las líneas actuales (firma). Pedidos separados.
{
  const vigente = id => JSON.parse(JSON.stringify(run(`pegadoVigente_(cancionero_(IG).find(s => s.id === ${JSON.stringify(id)}))`)));
  const C = cargaDe(ORIG, { titulo: 'Firma', tono: 'D' });
  const id = pedido('publicarCarga_', 'u@x', 'U', 'usuario', cargaMotor(C)).id;
  pedido('aprobarCarga_', id, 'admin@x', {});
  eq('firma: aprobada, Editar muestra lo pegado exacto (ida y vuelta)', cuadroDesdeCancion(vigente(id)), ORIG);
  const C2 = cargaDe(cuadroDesdeCancion(vigente(id)), cancion(id));
  pedido('editarCancion_', { email: 'duenio@x' }, 'duenio', id, app.armarCancion(C2).song.lineas, '', app.cargaParaMotor(C2).original);
  eq('firma: guardada desde Editar sin cambios, sigue exacto', cuadroDesdeCancion(vigente(id)), ORIG);
  // Como quedó El pesebre: un motor anterior (@130) guardó líneas nuevas de una app vieja y dejó el texto de antes, sin firma.
  run(`CACHE = {}; (() => { const f = s => { if (s.id !== ${JSON.stringify(id)}) return s; delete s.pegadoDe;
    const pr = s.lineas.find(l => l.t === 'pair' && l.segs.length > 1); pr.segs[1][0] = 'Bm'; return s; };
    const e = leerJson_('A', 'import-estado.json', {}); f(e.canciones[${JSON.stringify(id)}]); escribirJson_('A', 'import-estado.json', e);
    escribirJson_('A', 'cancionero.json', leerJson_('A', 'cancionero.json', []).map(f)); })()`);
  const s = vigente(id);
  eq('firma: editada antes del arreglo → sin el texto viejo', s.pegado, undefined);
  eq('firma: Editar rearma desde la canción (con el acorde nuevo)', cuadroDesdeCancion(s), T.lineasATexto(s.lineas, c => c, l => l).replace(/^\s*\n+/, '').replace(/\s+$/, ''));
  eq('firma: la canción no cambió', JSON.stringify(s.lineas) === JSON.stringify(cancion(id).lineas), true);
  // Firmada pero las líneas cambiaron por otro lado → tampoco.
  run(`CACHE = {}; (() => { const e = leerJson_('A', 'cancionero.json', []); const s = e.find(x => x.id === ${JSON.stringify(id)}); s.pegado = 'viejo'; s.pegadoDe = 'x.1'; escribirJson_('A', 'cancionero.json', e); })()`);
  eq('firma: firma de otras líneas → sin el texto', vigente(id).pegado, undefined);
  eq('firma: no cambia con espacios ni con el tono', run(`firmaLineas_([{ t: 'sec', v: 'Coro', tono: 'D' }, { t: 'pair', segs: [['', 'Ho  la '], ['G', 'mun do']] }]) === firmaLineas_([{ t: 'sec', v: 'Coro', tono: 'E' }, { t: 'pair', segs: [['', 'Hola'], ['G', 'mundo']] }])`), true);
}

// Borrador publicado por el Dueño (publica y aprueba): igual.
{
  const C = cargaDe(ORIG, { titulo: 'Puente borrador', tono: 'D' });
  const g = pedido('guardarBorrador_', 'duenio@x', 'D', cargaMotor(C));
  const p = pedido('publicarBorrador_', 'duenio@x', 'D', 'duenio', { id: g.id });
  const s = cancion(g.id);
  eq('borrador: aprobado con Word', !!p.word || p.estado === 'aprobada', true);
  eq('borrador: Corregir desde la canción = lo pegado', cuadroDesdeCancion(s), ORIG);
  eq('borrador: acordes por carácter', acordesDeLaCancion(s), acordesDelTexto(ORIG));
  eq('borrador: Word medido en Times', sinDist(acordesDelWord(ultimoWord())), acordesDelTexto(ORIG));
}

// ======== 2. Acordes al principio, al medio y al final; acordes largos ========
const OTRA = `Otra prueba [D]

[Estrofa]
D          A/C#        Bm
Cantaré de tu amor por siempre
F#m7             G            Bbmaj7
Tu fidelidad es grande, oh Señor
A/C#   F#m7    Bbmaj7 D
Gloria, gloria, aleluya amén

[Coro]

G      D/F#       Em7   A7sus4
Santo, santo, santo es el Señor`;
circuito('Otra', OTRA, {});

// ======== 2b. Cada caso que el conversor de Word ya resuelve: la cargada desde la app queda igual (v246) ========
const CASOS = `Casos [D]

[Intro] D  A  Bm  G

[Estrofa]
D              A
Hola mundo bonito
G    (Gm   F)    D(F#m)     (A)
Te canto esta canción
Eb
Santo, santo es el Señor
            (Eb) (la 4ta vez se mutea)

[Inter]
D - A - Bm - G
/Bsus2/

[Coro] (Sube a E)
E   (F# B C# F#)   B
Santo es el Señor

(SUBE) [Puente]
F#           C#
Digno es el Cordero

(Baja) Coro

[Final]
E  B  C#m  A
(E)`;
{
  const { aprobada: s } = circuito('Casos', CASOS, {});
  const ps = CASOS.split('\n').map((l, i) => ({ runs: l ? [{ text: l, bold: i > 0 && !/^\s*\[/.test(l) && T.chordy(l) }] : [] }));
  const w = JSON.parse(JSON.stringify(run(`cancionDe_('Casos [D].docx', ${JSON.stringify(ps)}, 'w', {}, [])`))).song;
  const secs = L => L.filter(l => l.t === 'sec').map(l => [l.v.replace(/ \d+$/, ''), l.mod || '', l.tono]);
  const solos = L => L.filter(l => l.t === 'ch' || l.t === 'mix' || l.t === 'ly').map(l => [l.t, String(l.v).replace(/\s+/g, ' ').trim(), l.t === 'mix' ? l.at != null : '', !!l.puente]);
  const acs = L => L.flatMap(l => l.t === 'pair' ? l.segs.map(x => x[0]).filter(Boolean) : []);
  eq('casos: partes, (SUBE)/(Baja) y tono de cada parte, igual que Word', secs(s.lineas), secs(w.lineas));
  // Renglones de solo acordes seguidos: la app los junta en uno con " | " (juntarAcordes, desde antes de la v245).
  const juntos = L => L.reduce((o, l, i) => { const p = o[o.length - 1]; if (l.t === 'ch' && p && p.t === 'ch' && L[i - 1].t === 'ch') p.v += '  |  ' + l.v; else o.push({ ...l }); return o; }, []);
  eq('casos: renglones de solo acordes, mixtos anclados, notas y puentes, igual que Word', solos(s.lineas), solos(juntos(w.lineas)));
  eq('casos: vacíos después de cada título, igual que Word', vaciosCancion(s.lineas), vaciosCancion(w.lineas));
  eq('casos: los acordes (paréntesis, grupos, pegados), igual que Word', acs(s.lineas), acs(w.lineas));
  eq('casos: tonos y Modulante, igual que Word', [s.tonos, !!s.modulante], [w.tonos, !!w.modulante]);
}

// ======== 3. Un Word importado: Corregir y guardar sin cambios la deja igual ========
{
  const WORD = 'Importada [G]\n\n[Estrofa]\nG             D\nUna canción de Word\nEm        C\ncon sus acordes\n\n[Coro]\nC    G\nCoro del Word';
  const ps = WORD.split('\n').map((l, i) => ({ runs: l ? [{ text: l, bold: i > 0 && !/^\s*\[/.test(l) && T.chordy(l) }] : [] }));
  const r = JSON.parse(JSON.stringify(run(`cancionDe_('Importada [G].docx', ${JSON.stringify(ps)}, 'imp', {}, [])`)));
  ctx.F['A/cancionero.json'] = JSON.stringify(JSON.parse(ctx.F['A/cancionero.json'] || '[]').concat([r.song]));
  ctx.F['A/import-estado.json'] = JSON.stringify(Object.assign(JSON.parse(ctx.F['A/import-estado.json'] || '{"archivos":{},"canciones":{}}'), {}));
  run(`(() => { const e = leerJson_('A', 'import-estado.json', { archivos: {}, canciones: {} }); e.archivos.fimp = { id: 'imp', nombre: 'Importada [G].docx', upd: 1, v: IMPORT_V };
    e.canciones.imp = ${JSON.stringify(r.song)}; escribirJson_('A', 'import-estado.json', e); ARCH.fimp = { nombre: 'Importada [G].docx', upd: 1 }; })()`);
  const s0 = cancion('imp');
  const C = cargaDe(cuadroDesdeCancion(s0), s0);
  eq('Word importado: sin texto pegado', s0.pegado, undefined);
  pedido('editarCancion_', { email: 'duenio@x' }, 'duenio', 'imp', app.armarCancion(C).song.lineas, '', undefined);
  const s1 = cancion('imp');
  eq('Word importado: guardado sin cambios, mismas líneas', s1.lineas, s0.lineas);
  eq('Word importado: sigue siendo de Word', [s1.deTexto, s1.pegado], [undefined, undefined]);
}

// ======== 4. Renglones vacíos del principio de cada parte ========
{
  // Dos renglones vacíos seguidos el limpiador los deja en uno (y así queda en el cuadro): acá, uno.
  const t = '[Estrofa]\n\nG\nHola\n[Coro]\nD\nChau\n\n[Puente]\n\nEm\nAdiós';
  const C = cargaDe(t, { titulo: 'Vacíos', tono: 'G' });
  eq('partir: la parte conserva sus renglones vacíos del principio', C.partes.map(p => p.texto.split('\n').findIndex(l => l.trim())), [1, 0, 1]);
  eq('texto publicado: con los renglones vacíos', app.textoCanonico(C), 'Vacíos [G]\n\n[Estrofa]\n\nG\nHola\n\n[Coro]\nD\nChau\n\n[Puente]\n\nEm\nAdiós');
  eq('vista previa: los renglones vacíos de lo pegado, ni más ni menos', app.armarCancion(C).song.lineas.map(l => l.t).join(' '), 'blank sec blank pair blank sec pair blank sec blank pair');
}

// ======== 5. Los títulos: solo cambia la palabra de la lista y los números romanos (v328, v330) ========
{
  const cuerpo = (a, b) => `F         G\n${a} inventado\nC\n${b} inventada`;
  const WORD = ['Títulos [C]', '', '[Intro x2] C - F', '', '[Verso I]', cuerpo('Uno', 'dos'), '', '[Coro 1 (y 2)]', cuerpo('Tres', 'cuatro'), '', '[Instrumental 1 x2] Dm7 - F - Am7 - G', '',
    '[Coro 2] (x4)', '', cuerpo('Cinco', 'seis'), '', '[Instrumental 1]', '', '[Coro 2]', '', '[Instrumental 1]', '', '[Coro 2] (x2)', '', '(SUBE) [PRE-CORO]', cuerpo('Siete', 'ocho'), '', '[Coro 3]', cuerpo('Tres', 'cuatro'), '', '[Puente 1 x3]', cuerpo('Nueve', 'diez')].join('\n');
  const conv = t => { const ps = t.split('\n').map((l, i) => ({ runs: l ? [{ text: l, bold: i > 0 && !/^\s*\[/.test(l) && T.chordy(l) }] : [] }));
    return JSON.parse(JSON.stringify(run(`cancionDe_('Titulos [C].docx', ${JSON.stringify(ps)}, 'tit', {}, [])`))).song; };
  const tit = L => L.filter((l, i) => l.t === 'sec' || l.t === 'ly' && /^\(x\d+\)$/.test(l.v)).map(l => (l.mod ? l.mod + ' ' : '') + l.v);
  const s = conv(WORD), C = cargaDe(cuadroDesdeCancion(s), s), nom = app.nombresPartes(C.partes);
  eq('títulos: en las partes de Corregir, con sus veces en el campo x', C.partes.map(p => [nom[p.id], p.rep]), [['Intro', 2], ['Estrofa 1', 1], ['Coro 1 (y 2)', 1], ['Instrumental 1', 2],
    ['Coro 2', 4], ['Instrumental 1', 1], ['Coro 2', 1], ['Instrumental 1', 1], ['Coro 2', 2], ['PreCoro', 1], ['Coro 3', 1], ['Puente 1', 3]]);
  eq('títulos: las veces nunca quedan como texto', C.partes.filter(p => /\(x\d/.test(p.texto)), []);
  const L = app.armarCancion(C).song.lineas;
  const EQ = x => x.replace('Verso I', 'Estrofa 1').replace('PRE-CORO', 'PreCoro');
  eq('títulos: guardar sin cambios deja los mismos títulos y (xN), con sus equivalencias', tit(L), tit(s.lineas).map(EQ));
  const w = JSON.parse(JSON.stringify(run(`textoWordDeLineas_(${JSON.stringify(L)})`))).texto;
  eq('títulos: el Word que se escribe, leído otra vez, igual', tit(conv('Títulos [C]\n' + w).lineas), tit(L));
  eq('títulos: el texto que se publica', app.textoCanonico(C).split('\n').filter(l => /\[/.test(l)).slice(1), ['[Intro] x2', '[Estrofa 1]', '[Coro 1 (y 2)]', '[Instrumental 1] x2', '[Coro 2] (x4)', '[Instrumental 1]', '[Coro 2]',
    '[Instrumental 1]', '[Coro 2] (x2)', '(SUBE) [PreCoro]', '[Coro 3]', '[Puente 1] x3']);
  // "(x2)" y "x2" en el mismo renglón, y con contenido abajo.
  const v = t => P.partirCancion(t).partes.map(p => [p.nombre, p.rep, p.texto]);
  eq('veces: (x2), (2x), x2 y dentro del corchete', v('[A] (x2)\nG\nuno\n[B] (3x)\nG\ndos\n[C] x4\nG\ntres\n[D x5]\nG\ncuatro'), [['A', 2, 'G\nuno'], ['B', 3, 'G\ndos'], ['C', 4, 'G\ntres'], ['D', 5, 'G\ncuatro']]);
  eq('veces: una nota al lado no son veces', v('[Coro 3] (Coro 1 cambiando letra)')[0].slice(0, 2), ['Coro 3', 1]);
  // Equivalencias (v330).
  for (const [a, b] of Object.entries({ 'Verso I': 'Estrofa 1', 'Coro II': 'Coro 2', 'Verso': 'Estrofa', 'Verse 2': 'Estrofa 2', 'Parte 3': 'Estrofa 3', 'Verso 1 y 2': 'Estrofa 1 y 2', 'Verso ii': 'Estrofa 2', 'Parte IV (bis)': 'Estrofa 4 (bis)',
    'Primera Parte': 'Estrofa 1', 'Segunda Estrofa': 'Estrofa 2', 'Tercer Verso': 'Estrofa 3', 'Estribillo': 'Coro', 'Chorus 2': 'Coro 2', 'Refrão': 'Coro', 'Refrain': 'Coro', 'Pre-Coro': 'PreCoro', 'Pre coro 2': 'PreCoro 2', 'Precoro': 'PreCoro',
    'Pre-estribillo': 'PreCoro', 'Pre-Chorus': 'PreCoro', 'Pré-Refrão': 'PreCoro', 'Interludio': 'Inter', 'Interlude 2': 'Inter 2', 'Ponte 2': 'Puente 2', 'Bridge': 'Puente', 'Introducción': 'Intro', 'Introdução': 'Intro', 'Outro': 'Final',
    'CORO': 'Coro', 'PUENTE 2a': 'Puente 2a', 'CORO (Dm)': 'Coro (Dm)', 'Instrumental II': 'Instrumental 2', 'Tag III': 'Tag 3' })) eq('equivalencia: ' + a, P.equivalente(a), b);
  for (const a of ['Coro 1 (y 2)', 'Coro 2', 'Coro (verso II)', 'Instrumental', 'INSTRUMENTAL', 'Instrumental 1', 'Solo', 'Riff 2', 'Tag', 'Bis', 'CODA', 'Ending', 'Parte Final', 'Parte D', 'Estribillo Final', 'Coro en Eb', 'Inter para subir a A', 'Letra', 'Estrofa’'])
    eq('sin cambio: ' + a, P.equivalente(a), a);
  // v331: si dos partes distintas quedarían con el mismo título, conservan la palabra escrita; si son la misma parte, no.
  const nm = t => P.partirCancion(t).partes.map(p => p.nombre + (p.de ? '=' + p.de.nombre : ''));
  eq('choque: Coro y Refrain, y cada repetida con la suya', nm('[Verso 1]\nG\nuno\n[Coro x2]\nG\ndos\n[Refrain]\nC\ntres\n[Coro]\n[Refrain]'), ['Estrofa 1', 'Coro', 'Refrain', 'Coro=Coro', 'Refrain=Refrain']);
  eq('choque: también si una va solo con el título', nm('[Estribillo]\nG\nuno\n[Coro]\n[Puente]\nC\ndos'), ['Estribillo', 'Coro', 'Puente']);
  eq('choque: con número romano', nm('[Verso I]\nG\nuno\n[Estrofa 1]\nC\ndos'), ['Verso I', 'Estrofa 1']);
  eq('choque: la mayúscula no cuenta', nm('[CORO]\nG\nuno\n[Coro]\nC\ndos\n[Outro]\nG\ntres'), ['Coro', 'Coro', 'Final']);
  eq('sin choque: la misma parte con otra palabra', nm('[Estribillo]\nG\nuno\n[Coro]\nG\nuno'), ['Coro', 'Coro=Coro']);
  // v331: lo de antes del primer título queda sin título, en el texto, en las líneas y en el Word leído otra vez.
  {
    const s = conv('Títulos [C]\n\nG       C\nLetra inventada\n\n[Coro]\nF\nOtra inventada'), C = cargaDe(cuadroDesdeCancion(s), s), L = app.armarCancion(C).song.lineas;
    eq('sin título: la canción guardada, igual', L, s.lineas);
    const w = JSON.parse(JSON.stringify(run(`textoWordDeLineas_(${JSON.stringify(L)})`))).texto;
    eq('sin título: el Word, leído otra vez, igual', conv('Títulos [C]\n' + w).lineas, s.lineas);
    eq('sin título: el texto que se publica', app.textoCanonico(C).split('\n').filter(l => /\[/.test(l)), ['Titulos [C]', '[Coro]']);
    eq('sin título: borrador viejo con "Letra"', app.conTitulos({ reconocido: true, pegado: '\nG\nuno\n[Coro]\nC\ndos', partes: [{ id: 'a', tipo: 'Otro', nombre: 'Letra', texto: 'G\nuno' }, { id: 'b', tipo: 'Coro', nombre: 'Coro', texto: 'C\ndos' }] }).partes.map(p => p.nombre), ['', 'Coro']);
    eq('sin título: con un nombre escrito a mano, ese; si deja de ser la primera, nunca "Letra"', [[{ id: 'a', tipo: 'Otro', sin: true, nombre: 'Intro' }], [{ id: 'b', tipo: 'Coro', nombre: 'Coro' }, { id: 'a', tipo: 'Otro', sin: true, nombre: '' }]].map(l => app.nombresPartes(l).a), ['Intro', 'Otro']);
  }
  // v352: título y acordes en el mismo renglón, sin corchetes: igual que con corchetes (el limpiador de páginas borraba el título).
  {
    const ver = (t, d) => { const C = cargaDe(t + '\n\n[Otra]\nC    F    G\nbla bla bla', d); return { C, L: app.armarCancion(C).song.lineas }; };
    const NOM = { Intro: 'Intro', INTRO: 'Intro', 'Introducción': 'Intro', Inter: 'Inter', 'Inter 2': 'Inter 2', Interludio: 'Inter', Instrumental: 'Instrumental', Final: 'Final', Outro: 'Final', Solo: 'Solo', Riff: 'Riff', Tag: 'Tag',
      Verso: 'Estrofa', 'Verso II': 'Estrofa 2', 'Primera parte': 'Estrofa 1', Estribillo: 'Coro', 'Refrão': 'Coro', Puente: 'Puente', Bridge: 'Puente', 'Pre-Coro': 'PreCoro', 'Pre-Chorus': 'PreCoro', 'Pré-Refrão': 'PreCoro' };
    for (const [a, b] of Object.entries(NOM)) for (const [sep, fin, rep] of [[' ', '', 1], [': ', '', 1], [' - ', '', 1], [' – ', '', 1], ['- ', '', 1], [' ', ' (x2)', 2], [': ', ' (x2)', 2], [' - ', ' x2', 2], [' (x2) ', '', 2], [' (2x): ', '', 2], [' x2 - ', '', 2]])
      for (const ac of ['C F G Am', 'C - F/A - G', 'Am']) {
        const t = a + sep + ac + fin, { C, L } = ver(t), p = C.partes[0], s = L.find(l => l.t === 'sec'), ch = L.find(l => l.t === 'ch');
        eq('título con acordes: ' + t, [C.partes.length, app.nombresPartes(C.partes)[p.id], p.rep, s && s.v, ch && ch.v.trim()], [2, b, rep, b + (rep > 1 ? ' x' + rep : ''), ac]);
      }
    const igual = (a, b, d) => eq('título con acordes, como con corchetes: ' + a, ver(a, d).L, ver(b, d).L);
    igual('Intro C F G Am', '[Intro] C F G Am'); igual('Inter - C F (x2)', '[Inter] x2 C F'); igual('(SUBE) Inter C F', '(SUBE) [Inter] C F');
    // Con letra abajo, cada acorde sigue sobre su sílaba.
    for (const t of ['Coro C     F', 'Coro: C     F', 'Solo - C     F']) { const x = t.search(/C {5}F$/), l = ' '.repeat(x) + 'vida nueva';
      eq('título con acordes y letra abajo: ' + t, ver(t + '\n' + l).L.find(y => y.t === 'pair').segs, ver('[Uno]\n' + ' '.repeat(x) + t.slice(x) + '\n' + l).L.find(y => y.t === 'pair').segs); }
    // Un renglón de letra que empieza igual que un título sigue siendo letra.
    for (const t of ['Final de la historia', 'Solo a Dios la gloria', 'Intro a la vida', 'Coro de ángeles', 'Parte de mi vida', 'Solo C de verdad'])
      eq('letra, no título: ' + t, ver('[Uno]\n' + t).L.filter(l => l.t !== 'blank').slice(0, 2).map(l => [l.t, l.v]), [['sec', 'Uno'], ['ly', t]]);
    // La marca suelta de Cifra Club se sigue sacando.
    eq('marca al lado de los acordes', Lm.limpiarSitio('[Uno]\nG D      Riff').texto, '[Uno]\nG D');
    // Corregir: el mismo cuadro, con los datos de una canción que ya existe.
    igual('Intro C F G Am', '[Intro] C F G Am', { titulo: 'Inventada', tono: 'C' });
  }
  // Partes agregadas a mano: numeradas, sin repetir un título escrito; la repetición, el nombre de su original.
  const M = [{ id: 'a', tipo: 'Coro', nombre: 'Coro 2' }, { id: 'b', tipo: 'Coro', nombre: '' }, { id: 'c', tipo: 'Coro', nombre: '', de: 'b' }, { id: 'd', tipo: 'Estrofa', nombre: '' }];
  eq('a mano: numeradas sin pisar las escritas', Object.values(app.nombresPartes(M)), ['Coro 2', 'Coro 3', 'Estrofa', 'Coro 3']);
  // Un borrador de una app anterior (sin títulos escritos y con "(x4)" como texto) los recupera de su texto.
  const viejo = { reconocido: true, pegado: C.pegado || cuadroDesdeCancion(s), partes: C.partes.map(({ px, ...p }) => ({ ...p, nombre: p.tipo === 'Otro' ? p.nombre : '', ...(px ? { rep: 1, texto: p.de ? '' : '(x4)\n' + p.texto } : {}) })) };
  eq('borrador viejo: recupera títulos y veces', app.conTitulos(viejo).partes.map(p => [p.nombre, p.rep, p.texto]), C.partes.map(p => [p.nombre, p.rep, p.texto]));
}

console.log(bad ? `pegado: ${bad} FALLAS, ${ok} bien` : `pegado: ${ok} bien`);
if (bad) process.exit(1);
