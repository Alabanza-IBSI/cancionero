// Pase a estable: lo que corre en el proyecto ESTABLE (ver README.md). Temporal. PRUEBA solo se lee.
const PRUEBA_ROOT_ = '1BjV_7ZrAKoO0IW6F92YGLj8bGyMfjDnc', NOMBRE_ENSAYO_ = 'Cancionero ENSAYO DEL PASE';
// Lo que decidió el Dueño con el informe (28-12-2026). huella: la de ese informe; si cambia algo de lo que había para decidir, migrar() no sigue.
//   canciones (filas que están solo en la real y se conservan): 'todas' o una lista de claves.
//   registro y personas (choques): 'real' o 'prueba' para todos, o { clave: 'real' | 'prueba' }.
const DECIDIDO_ = { huella: '4c935043', canciones: 'todas', registro: 'prueba', personas: {} };
const decidido_ = (D, que, k) => typeof D[que] === 'string' ? D[que] : D[que][k];
const conservar_ = (C, D) => C.soloReal.filter(y => D.canciones === 'todas' || D.canciones.indexOf(y.k) >= 0);

const exigirEstable_ = () => { if (!enEstable_()) throw new Error('Esto corre solo en el proyecto ESTABLE.'); };
/** De dónde se copia y adónde. Con la carpeta del ensayo registrada va al ensayo; si no, a IBSI. */
function lados_() {
  exigirEstable_(); const m = iglesias_(), root = Object.keys(m).find(k => m[k].ensayo) || IBSI.rootId, ig = iglesia_(root);
  const da = buscarSubcarpeta_(DriveApp.getFolderById(PRUEBA_ROOT_), 'Datos'), it = da.getFilesByName('pase.json'); if (!it.hasNext()) throw new Error('Falta la entrega de PRUEBA (entregarEnsayo o frenar).');
  const p = JSON.parse(it.next().getBlob().getDataAsString('UTF-8'));
  if (!ig.ensayo && !p.frenado) throw new Error('PRUEBA no está frenada.');
  return { p, ig, da, db: datos_(ig), A: SpreadsheetApp.openById(p.planillaId), B: SpreadsheetApp.openById(ig.planillaId) };
}
function crearEnsayo() {
  exigirEstable_(); const r = DriveApp.getRootFolder().createFolder(NOMBRE_ENSAYO_), pl = DriveApp.getFileById(IBSI.planillaId).makeCopy('Planilla del ensayo', r), d = r.createFolder('Datos');
  registrarIglesia_(r.getId(), { nombre: 'ENSAYO', planillaId: pl.getId(), letrasId: buscarSubcarpeta_(DriveApp.getFolderById(IBSI.rootId), 'Letra y Acordes').getId(), datosId: d.getId(), admins: [], version: '1', prueba: false, ensayo: true });
  ponerFreno(); Logger.log('Ensayo listo.');
}
/** Al terminar el ensayo: lo saca del registro y manda la carpeta a la papelera. */
function borrarEnsayo() { exigirEstable_(); const m = iglesias_(); Object.keys(m).filter(k => m[k].ensayo).forEach(k => { DriveApp.getFolderById(k).setTrashed(true); delete m[k]; PropertiesService.getScriptProperties().deleteProperty('pase-pestanas:' + k); PropertiesService.getScriptProperties().deleteProperty('pase-hecho:' + k); PropertiesService.getScriptProperties().deleteProperty('pase-conservadas:' + k); }); guardarIglesias_(m); }
function ponerFreno() { exigirEstable_(); PropertiesService.getScriptProperties().setProperty('pase', 'freno'); }
/** Punto sin retorno: la alpha empieza a guardar. */
function abrir() { const x = lados_(); const V = verificar(); if (V.length) throw new Error('Hay diferencias: no se abre.'); if (x.ig.ensayo) throw new Error('Sigue registrado el ensayo: corré borrarEnsayo.');
  PropertiesService.getScriptProperties().deleteProperty('pase');
  const e = x.da.getFilesByName('pase.json'); while (e.hasNext()) e.next().setTrashed(true);   // tenía el secreto de las invitaciones
  activarEnsayos_();   // si no, los ensayos ya cargados no avisan hasta que se guarde otro
  activarRegistroDiario(); if (Object.keys(leerJson_(x.db, 'pushcola.json', {})).length) programarAvisos_(1); Logger.log('ALPHA ABIERTA.'); }

// ---------- Comparar (puro) ----------
const txt_ = v => v instanceof Date ? isoDe_(v) : String(v == null ? '' : v).trim(), vacio_ = v => txt_(v) === '' || txt_(v) === '-';
const colsReg_ = H => ({ f: col_(H, /fecha/), c: col_(H, /cancion/), t: col_(H, /tono/), q: col_(H, /quien|dirig/), o: col_(H, /origen/) });
/** Filas de un Registro (con encabezado) → [{ i, k, f, c, t, q, o }]; i: número de fila. */
function filasReg_(v) { const C = colsReg_(v[0] || []); return v.slice(1).map((r, i) => { const g = x => C[x] >= 0 ? r[C[x]] : ''; const f = isoDe_(g('f')) || txt_(g('f')), c = txt_(g('c')); return { i: i + 2, k: f + '|' + norm_(c), f, c, t: txt_(g('t')), q: txt_(g('q')), o: txt_(g('o')) }; }).filter(x => x.c); }
/** Qué le falta al Registro real. Una canción puede estar dos veces el mismo día: se emparejan de a una. */
function compararRegistro_(real, prueba) {
  const R = filasReg_(real), libres = {}, out = { faltan: [], origen: [], choques: [], iguales: 0 }, resto = []; R.forEach(x => (libres[x.k] = libres[x.k] || []).push(x));
  const tomar = (x, fn) => { const L = libres[x.k] || [], n = L.findIndex(fn); return n < 0 ? null : L.splice(n, 1)[0]; };
  filasReg_(prueba).forEach(x => { const y = tomar(x, z => z.t === x.t && z.q === x.q && z.o === x.o) || tomar(x, z => z.t === x.t && z.q === x.q && !z.o); if (!y) return resto.push(x);
    out.iguales++; if (x.o && !y.o) out.origen.push({ i: y.i, o: x.o }); });
  const veces = {}; resto.forEach(x => { const y = tomar(x, () => true); if (!y) return out.faltan.push(x); veces[x.k] = (veces[x.k] || 0) + 1; out.choques.push({ k: x.k + (veces[x.k] > 1 ? '#' + veces[x.k] : ''), real: y, prueba: x }); });
  out.soloReal = Object.keys(libres).reduce((n, k) => n + libres[k].length, 0); return out;
}
/** Personas: nombre · borrada · cuenta. Lo vacío se completa; dos cuentas distintas para el mismo nombre, o borrada en una sola, es un choque. */
function compararPersonas_(real, prueba) {
  const P = v => v.slice(1).map((r, i) => ({ i: i + 2, n: txt_(r[0]), b: r[1] || '', c: txt_(r[2]).toLowerCase() })).filter(x => x.n), R = {}, out = { faltan: [], cuenta: [], choques: [] }; P(real).forEach(x => { const k = clavePer_(x.n); if (!R[k]) R[k] = x; });
  P(prueba).forEach(x => { const k = clavePer_(x.n), y = R[k]; if (!y) { R[k] = x; out.faltan.push(x); return; } if (y === x) return;
    if ((y.c && x.c && y.c !== x.c) || !!y.b !== !!x.b) out.choques.push({ k, real: y, prueba: x }); else if (x.c && !y.c) out.cuenta.push({ i: y.i, c: x.c }); });
  return out;
}
const encCanciones_ = v => v.slice(0, 10).findIndex(r => r.some(x => /^(cancion|titulo)$/.test(norm_(x))));
function filasCan_(v) { const h = encCanciones_(v); if (h < 0) throw new Error('No encuentro los encabezados de Canciones.'); const H = v[h].map(String), cT = col_(H, /cancion|titulo|nombre/), cI = col_(H, /interprete|artista|autor/);
  const D = [['intérprete', cI], ['tono', col_(H, /tono original/)], ['bpm', col_(H, /bpm/)], ['link', col_(H, /^link$|^enlace$/)]];
  return v.slice(h + 1).map((r, i) => ({ i: h + 2 + i, n: txt_(r[cT]), k: norm_(r[cT]) + '|' + norm_(vacio_(r[cI]) ? '' : r[cI]), d: D.reduce((o, x) => { o[x[0]] = x[1] >= 0 && !vacio_(r[x[1]]) ? txt_(r[x[1]]) : ''; return o; }, {}), r })).filter(x => x.n); }
/** Canciones: gana PRUEBA. Se listan las filas que están solo en la real y los datos de la real que se van a pisar. */
function compararCanciones_(real, prueba) {
  const R = filasCan_(real), P = filasCan_(prueba), hay = {}, porN = {}, out = { soloReal: [], pisa: [], nuevas: 0 }, vistos = {};
  P.forEach(x => { hay[x.k] = x; (porN[norm_(x.n)] = porN[norm_(x.n)] || []).push(x); });
  R.forEach(x => { const L = porN[norm_(x.n)] || [], y = hay[x.k] || (L.length === 1 ? L[0] : null); if (!y) return out.soloReal.push(x); vistos[y.i] = 1;
    Object.keys(x.d).forEach(c => { if (x.d[c] && norm_(x.d[c]) !== norm_(y.d[c])) out.pisa.push({ n: x.n, campo: c, real: x.d[c], prueba: y.d[c] }); }); });
  out.nuevas = P.filter(x => !vistos[x.i]).length; return out;
}
/** Lo que falta decidir según DECIDIDO_ (vacío: se puede migrar). */
function sinDecidir_(I, D) { const F = [];
  if (D.huella !== I.huella) F.push('la huella del informe (' + I.huella + ')'); const v = x => x === 'real' || x === 'prueba';
  I.registro.choques.forEach(x => { if (!v(decidido_(D, 'registro', x.k))) F.push('registro ' + x.k); }); I.personas.choques.forEach(x => { if (!v(decidido_(D, 'personas', x.k))) F.push('personas ' + x.k); });
  if (D.canciones !== 'todas') D.canciones.forEach(k => { if (!I.canciones.soloReal.some(x => x.k === k)) F.push('canción desconocida ' + k); }); return F; }

// ---------- Cuentas: su código depende de la carpeta de la iglesia (cuentaVieja_; los de la v366, con "k", no se pasan: el pase ya se hizo) ----------
/** Todos los emails de los textos → { código en PRUEBA: código en la nueva }. */
function mapaCuentas_(textos, a, b) { const E = {}, M = {}; textos.forEach(s => (String(s).toLowerCase().match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || []).forEach(e => { E[e] = 1; })); Object.keys(E).forEach(e => { M[cuentaVieja_({ rootId: a }, e)] = cuentaVieja_({ rootId: b }, e); }); return M; }
const cambiarCuentas_ = (s, M) => String(s).replace(/(^|[^\w-])([0-9a-f]{12})(?![\w-])/g, (t, x, c) => x + (M[c] || c));
/** Cómo tiene que quedar un archivo de Datos/. import-estado: sin las direcciones de los JSON de PRUEBA, o estable escribiría ahí. */
function archivoMigrado_(nombre, s, M) { if (nombre === 'import-estado.json') { const e = JSON.parse(s); delete e.jsonIds; return JSON.stringify(e); } return /^import-/.test(nombre) || nombre === 'cancionero.json' ? s : cambiarCuentas_(s, M); }

// ---------- Leer ----------
const valores_ = (ss, n) => { const sh = ss.getSheetByName(n); return sh && sh.getLastRow() ? sh.getDataRange().getValues() : []; };
function archivosDatos_(d) { const o = {}, it = d.getFiles(); while (it.hasNext()) { const f = it.next(), n = f.getName(); if (/\.json$/.test(n) && !/^(pase|tmp-)/.test(n)) o[n] = f.getBlob().getDataAsString('UTF-8'); } return o; }
function informeDe_(x) { const I = { registro: compararRegistro_(valores_(x.B, 'Registro'), valores_(x.A, 'Registro')), personas: compararPersonas_(valores_(x.B, 'Personas'), valores_(x.A, 'Personas')), canciones: compararCanciones_(valores_(x.B, 'Canciones'), valores_(x.A, 'Canciones')) };
  // La huella cubre lo que hay que decidir, no las filas que se suman solas: que se registre otra reunión no invalida lo aprobado.
  I.huella = hashLlave_(JSON.stringify([I.registro.choques.map(c => [c.k, c.real.t, c.real.q, c.prueba.t, c.prueba.q]), I.personas.choques.map(c => [c.k, c.real.c, c.prueba.c, !!c.real.b]), I.canciones.soloReal.map(c => c.k), I.canciones.pisa])).slice(0, 8); return I; }
/** Filas de Canciones de PRUEBA cuyo link "Abrir" va a un Word que ya no está en la app: borrar una canción deja su fila (SPEC §0, 28-12-2026). No entra en la huella. */
function sobran_(x) { const t = filasCanciones_({ rootId: x.p.rootId, planillaId: x.p.planillaId }, true), A = leerJson_(x.da, 'import-estado.json', {}).archivos; if (!A) throw new Error('No se pudo leer import-estado.json de PRUEBA.');
  const cT = col_(t.headers, /cancion|titulo|nombre/), cI = col_(t.headers, /interprete|artista|autor/), F = t.rows.map((r, q) => ({ i: t.n0 + q, n: txt_(r[cT]), a: txt_(r[cI]), w: idDeAbrir_(t.abrir[q]) })).filter(y => y.n);
  return { sobran: F.filter(y => y.w && !A[y.w]), sinLink: F.filter(y => !y.w).length }; }
/** Solo lee. */
function informe() { const x = lados_(), I = informeDe_(x), Z = sobran_(x), R = I.registro, P = I.personas, C = I.canciones, L = ['HUELLA ' + I.huella,
  'REGISTRO: iguales ' + R.iguales + ', se suman ' + R.faltan.length + ', solo en la real ' + R.soloReal + ' (quedan), se completa el origen en ' + R.origen.length + ', a decidir ' + R.choques.length].concat(
  R.choques.map(c => '  ' + c.k + ' · real: ' + [c.real.t, c.real.q].join(' / ') + ' · prueba: ' + [c.prueba.t, c.prueba.q].join(' / ')),
  'PERSONAS: se suman ' + P.faltan.length + ', se vinculan ' + P.cuenta.length + ', a decidir ' + P.choques.length, P.choques.map(c => '  ' + c.real.n + ' · borrada en la real: ' + (c.real.b ? 'sí' : 'no') + ', en prueba: ' + (c.prueba.b ? 'sí' : 'no') + ' · misma cuenta: ' + (c.real.c === c.prueba.c ? 'sí' : 'no')),
  'CANCIONES: nuevas ' + C.nuevas + ', solo en la real ' + C.soloReal.length + ', datos de la real que se pisan ' + C.pisa.length, C.soloReal.map(c => '  SOLO REAL ' + c.k), C.pisa.map(c => '  ' + c.n + ' · ' + c.campo + ' · real: ' + c.real + ' · prueba: ' + (c.prueba || '(vacío)')),
  Z.sobran.length ? 'OJO: ' + Z.sobran.length + ' filas de Canciones de PRUEBA son de canciones que ya no están en la app. Borrarlas antes de migrar:' : 'Filas de canciones que ya no están en la app: ninguna.', Z.sobran.map(y => '  FILA ' + y.i + ' · ' + y.n + ' · ' + y.a), '  (sin link a un Word, no se pueden revisar: ' + Z.sinLink + ')');
  L.forEach(l => Logger.log(l)); I.sobran = Z.sobran; return I; }

// ---------- Migrar ----------
/** { nombre: { id, md5 } } de una carpeta, en pocos viajes. */
function md5s_(folder) { const o = {}; let t; do { const r = Drive.Files.list({ q: "'" + folder.getId() + "' in parents and trashed = false", fields: 'nextPageToken,files(id,name,md5Checksum)', pageSize: 1000, pageToken: t, supportsAllDrives: true, includeItemsFromAllDrives: true }); r.files.forEach(f => { o[f.name] = { id: f.id, md5: f.md5Checksum }; }); t = r.nextPageToken; } while (t); return o; }
/** canciones/<id>.json (unos 300): por tandas y antes del freno; el día, solo lo que cambió. Repetir hasta "faltan 0". */
function adelantarCanciones(limite) {
  const x = lados0_(), a = subcarpeta_(x.da, 'canciones'), b = subcarpeta_(x.db, 'canciones'), A = md5s_(a), B = md5s_(b), t0 = Date.now(); let n = 0;
  Object.keys(B).filter(k => !A[k]).forEach(k => DriveApp.getFileById(B[k].id).setTrashed(true));
  const F = Object.keys(A).filter(k => !B[k] || B[k].md5 !== A[k].md5);
  for (const k of F) { if (n >= (typeof limite === 'number' ? limite : 1e9) || Date.now() - t0 > 4.5 * 60000) break; const f = DriveApp.getFileById(A[k].id);
    if (B[k]) DriveApp.getFileById(B[k].id).setContent(f.getBlob().getDataAsString('UTF-8')); else f.makeCopy(k, b); n++; }
  Logger.log('Canciones copiadas ' + n + ', faltan ' + (F.length - n) + '.'); return F.length - n;
}
/** Como lados_ pero sin pedir el freno: solo para adelantar canciones. */
function lados0_() { exigirEstable_(); const m = iglesias_(), ig = iglesia_(Object.keys(m).find(k => m[k].ensayo) || IBSI.rootId); return { ig, da: buscarSubcarpeta_(DriveApp.getFolderById(PRUEBA_ROOT_), 'Datos'), db: datos_(ig) }; }
// Las reuniones borradas en la app (la fila marcada en "borrada") no pasan (el Dueño, 28-12-2026).
const sinBorradas_ = v => { const j = col_(v[0] || [], /^borrada$/); return j < 0 ? v : v.filter((r, i) => !i || !r[j]); };
/** Pestaña entera de PRUEBA, con formato (Reuniones y Cuentas: en la real no existen). Si ya estaba y no la puso el pase, no la toca. */
function traerPestana_(x, nombre, M) {
  const P = PropertiesService.getScriptProperties(), k = 'pase-pestanas:' + x.ig.rootId, mias = (P.getProperty(k) || '').split(','), vieja = x.B.getSheetByName(nombre);
  if (vieja && mias.indexOf(nombre) < 0) throw new Error('La planilla real ya tiene una pestaña ' + nombre + ' que no puso el pase.');
  if (mias.indexOf(nombre) < 0) P.setProperty(k, mias.concat(nombre).filter(Boolean).join(','));
  const sh = x.A.getSheetByName(nombre); if (!sh) throw new Error('PRUEBA no tiene ' + nombre + '.');
  const n = sh.copyTo(x.B); if (vieja) x.B.deleteSheet(vieja); n.setName(nombre);
  if (nombre === 'Reuniones') { const w = n.getDataRange().getValues(), j = col_(w[0], /^borrada$/); for (let i = w.length - 1; i > 0; i--) if (j >= 0 && w[i][j]) n.deleteRow(i + 1); }
  const v = n.getDataRange().getValues(); v.forEach((r, i) => r.forEach((c, j) => { if (typeof c === 'string') { const d = cambiarCuentas_(c, M); if (d !== c) n.getRange(i + 1, j + 1).setValue(d); } }));
}
function pasarRegistro_(x, R) {
  const sh = x.B.getSheetByName('Registro'); let H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), C = colsReg_(H);
  if (C.o < 0) { sh.getRange(1, H.length + 1).setValue('Origen'); H = H.concat('Origen'); C = colsReg_(H); }
  R.origen.forEach(y => sh.getRange(y.i, C.o + 1).setValue(y.o));
  R.choques.forEach(c => { if (decidido_(DECIDIDO_, 'registro', c.k) !== 'prueba') return; if (C.t >= 0) sh.getRange(c.real.i, C.t + 1).setValue(c.prueba.t); if (C.q >= 0) sh.getRange(c.real.i, C.q + 1).setValue(c.prueba.q); if (c.prueba.o) sh.getRange(c.real.i, C.o + 1).setValue(c.prueba.o); });
  const filas = R.faltan.map(y => { const f = H.map(() => ''), m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(y.f); if (C.f >= 0) f[C.f] = m ? new Date(+m[1], +m[2] - 1, +m[3]) : y.f; f[C.c] = y.c; if (C.t >= 0) f[C.t] = y.t; if (C.q >= 0) f[C.q] = y.q; f[C.o] = y.o; return f; });
  if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, H.length).setValues(filas);
}
function pasarPersonas_(x, P) {
  const sh = x.B.getSheetByName('Personas'); ['borrada', 'cuenta'].forEach((n, i) => { if (!txt_(sh.getRange(1, i + 2).getValue())) sh.getRange(1, i + 2).setValue(n); });
  P.cuenta.forEach(y => sh.getRange(y.i, 3).setValue(y.c));
  P.choques.forEach(c => { if (decidido_(DECIDIDO_, 'personas', c.k) === 'prueba') sh.getRange(c.real.i, 2, 1, 2).setValues([[c.prueba.b, c.prueba.c]]); });
  if (P.faltan.length) sh.getRange(sh.getLastRow() + 1, 1, P.faltan.length, 3).setValues(P.faltan.map(y => [y.n, y.b, y.c]));
}
// "Tono de <nombre>" y "Última vez de <nombre>" cambian con el nombre elegido en B1: son la misma columna.
const colCan_ = h => norm_(h).replace(/^(tono|ultima vez) de( .*)?$/, '$1 de'), esAbrir_ = h => /letra y acordes|abrir/.test(h);
const SACADAS_ = ['confianza del dato'];   // el Dueño, 28-12-2026: no pasa; queda en el respaldo
/** Solo lee. Las filas de la real que se conservan, con su link "Abrir" (la fórmula, o el link de la celda), y sus columnas. */
function planCanciones_(x, C) {
  const b = x.B.getSheetByName('Canciones'), v = valores_(x.B, 'Canciones'), HR = v[encCanciones_(v)].map(colCan_), quedan = conservar_(C, DECIDIDO_), jA = HR.findIndex(esAbrir_);
  const link = quedan.map(y => { if (jA < 0) return ''; const c = b.getRange(y.i, jA + 1), f = c.getFormula(); if (f) return f;
    const u = c.getRichTextValue && c.getRichTextValue() && c.getRichTextValue().getLinkUrl(); return u ? '=HYPERLINK("' + u + '","' + (txt_(y.r[jA]) || 'Abrir') + '")' : y.r[jA]; });
  return { HR, quedan, link };
}
/** Solo lee. Todo lo que haría fallar a migrar() después de empezar a escribir (vacío: puede). primera: la planilla todavía no se tocó. */
function revisar_(x, I, plan, primera) {
  const E = [], mias = (PropertiesService.getScriptProperties().getProperty('pase-pestanas:' + x.ig.rootId) || '').split(',');
  ['Reuniones', 'Cuentas'].forEach(n => { if (!x.A.getSheetByName(n)) E.push('PRUEBA no tiene la pestaña ' + n); if (x.B.getSheetByName(n) && mias.indexOf(n) < 0) E.push('la planilla real ya tiene una pestaña ' + n + ' que no puso el pase'); });
  if (!primera) return E;
  const reg = valores_(x.B, 'Registro'), C = colsReg_(reg[0] || []); ['f', 'c', 't', 'q'].forEach((c, i) => { if (C[c] < 0) E.push('al Registro de la real le falta la columna ' + ['Fecha', 'Canción', 'Tono', 'Quién'][i]); });
  if (!valores_(x.B, 'Personas').length) E.push('la real no tiene la pestaña Personas');
  const vp = valores_(x.A, 'Canciones'), HP = vp[encCanciones_(vp)].map(colCan_), F = filasCan_(vp);
  if (!F.length || F[F.length - 1].i !== vp.length) E.push('la última fila de Canciones de PRUEBA no es una canción');   // es el molde de las que se conservan
  plan.quedan.forEach(y => plan.HR.forEach((h, q) => { if (h && SACADAS_.indexOf(h) < 0 && HP.indexOf(h) < 0 && !vacio_(y.r[q])) E.push('la fila "' + y.n + '" tiene datos en la columna "' + h + '", que PRUEBA no tiene'); }));
  if (E.length) return E;
  // Cómo se vería la app con las filas que se conservan: igual que en PRUEBA.
  const p = { rootId: x.p.rootId, planillaId: x.p.planillaId, datosId: x.p.datosId }, t = filasCanciones_(p, true), H = t.headers, ids = wordIds_(p), songs = leerJson_(x.da, 'cancionero.json', []);
  const cols = { cT: col_(H, /cancion|titulo|nombre/), cI: col_(H, /interprete|artista|autor/), cK: col_(H, /tono original/), cB: col_(H, /bpm/), cL: col_(H, /^link$|^enlace$/) };
  const ver = (rows, abrir) => conPlanilla_(songs, filasPlanilla_(rows, cols, abrir, t.n0, w => ids[w] || null)), mas = plan.quedan.map(y => H.map(h => { const q = plan.HR.indexOf(colCan_(h)); return h && q >= 0 ? y.r[q] : ''; }));
  return distintas_(ver(t.rows, t.abrir), ver(t.rows.concat(mas), t.abrir.concat(plan.link))).map(d => 'en la app se vería distinta: ' + d);
}
const distintas_ = (a, b) => a.map((s, i) => JSON.stringify(s) === JSON.stringify(b[i]) ? '' : s.titulo + ' · ' + JSON.stringify([s.interprete, s.tonoOriginal, s.bpm, s.versiones]) + ' → ' + JSON.stringify([b[i].interprete, b[i].tonoOriginal, b[i].bpm, b[i].versiones])).filter(Boolean);
/** Contenido de Canciones de PRUEBA dentro de la pestaña que ya está (así no se rompe lo que la nombra en otras pestañas). */
function pasarCanciones_(x, plan) {
  const a = x.A.getSheetByName('Canciones'), b = x.B.getSheetByName('Canciones'), t = a.copyTo(x.B), nf = a.getLastRow(), nc = a.getLastColumn(), F = a.getRange(1, 1, nf, nc).getFormulas(), { HR, quedan, link } = plan;
  try { b.clear(); if (b.getMaxRows() < nf) b.insertRowsAfter(b.getMaxRows(), nf - b.getMaxRows()); if (b.getMaxColumns() < nc) b.insertColumnsAfter(b.getMaxColumns(), nc - b.getMaxColumns());
    t.getRange(1, 1, nf, nc).copyTo(b.getRange(1, 1, nf, nc)); } finally { x.B.deleteSheet(t); }
  // Las fórmulas, otra vez desde el texto: al venir de otra planilla, una que nombra otra pestaña puede quedar en #REF!.
  for (let j = 0; j < nc; j++) for (let i = 0; i < nf; i++) if (F[i][j]) { let n = i; while (n < nf && F[n][j]) n++; b.getRange(i + 1, j + 1, n - i, 1).setFormulas(F.slice(i, n).map(r => [r[j]])); i = n; }
  const v = b.getRange(1, 1, nf, nc).getValues(), H = v[encCanciones_(v)].map(colCan_);
  quedan.forEach((y, n) => { const f = b.getLastRow() + 1; b.getRange(f - 1, 1, 1, nc).copyTo(b.getRange(f, 1, 1, nc));
    H.forEach((h, j) => { const q = HR.indexOf(h); if (esAbrir_(h)) b.getRange(f, j + 1).setValue(link[n]); else if (!F[nf - 1][j]) b.getRange(f, j + 1).setValue(h && q >= 0 ? y.r[q] : ''); }); });
  PropertiesService.getScriptProperties().setProperty('pase-conservadas:' + x.ig.rootId, String(quedan.length));
}
const PESTANAS_ = ['cancionero', 'cargas', 'datos-canciones', 'novedades', 'perfiles', 'sesiones', 'cuentas', 'personas', 'registro', 'reuniones', 'notas', 'planilla-filas', 'word-ids', 'personas-filas'];
function migrar() {
  const x = lados_(), P = PropertiesService.getScriptProperties(); if (pase_() !== 'freno') throw new Error('Estable no está frenado: corré ponerFreno.');
  const k = 'pase-hecho:' + x.ig.rootId, hecho = P.getProperty(k);
  // Primero se revisa todo, sin escribir nada; recién después, el respaldo y los cambios.
  if (hecho && hecho !== 'si') throw new Error('Una migración anterior quedó cortada: restaurar la planilla del respaldo y borrar la propiedad ' + k + '.');
  const I = informeDe_(x), F = hecho ? [] : sinDecidir_(I, DECIDIDO_); if (F.length) throw new Error('Falta decidir: ' + F.join(' · '));
  const plan = hecho ? null : planCanciones_(x, I.canciones), E = revisar_(x, I, plan, !hecho); if (E.length) throw new Error('No se cambió nada. ' + E.length + ' para resolver: ' + E.join(' · '));
  const D = archivosDatos_(x.da), M = mapaCuentas_(Object.keys(D).map(n => D[n]).concat(JSON.stringify(['Cuentas', 'Personas', 'Reuniones'].map(n => valores_(x.A, n))), JSON.stringify([x.p.duenio, x.p.admins])), x.p.rootId, x.ig.rootId), nuevos = {};
  Object.keys(D).forEach(n => { nuevos[n] = archivoMigrado_(n, D[n], M); });
  if (adelantarCanciones()) throw new Error('Faltan canciones: repetí adelantarCanciones.');
  if (!hecho) respaldoAhora_(x.ig, 'antes del pase');
  Object.keys(D).forEach(n => escribirUno_(x.db, n, nuevos[n]));
  ['Reuniones', 'Cuentas'].forEach(n => traerPestana_(x, n, M));
  // Estas tres cambian filas de la real: van una sola vez. Si se cortó en el medio, se restaura la planilla del respaldo y se borra la marca.
  if (!hecho) { P.setProperty(k, 'empezado'); pasarRegistro_(x, I.registro); pasarPersonas_(x, I.personas); pasarCanciones_(x, plan); SpreadsheetApp.flush(); P.setProperty(k, 'si'); }
  SpreadsheetApp.flush();
  if (x.p.invSecreto) P.setProperty('invSecreto', x.p.invSecreto); P.setProperty('fotosBanda:' + x.ig.rootId, JSON.stringify({ n: 0, cuando: new Date().toISOString() }));
  registrarIglesia_(x.ig.rootId, Object.assign({ admins: x.p.admins, importado: x.p.importado }, x.p.duenio ? { duenio: x.p.duenio } : {}));
  PESTANAS_.forEach(n => cacheDel_(ck_(x.ig, n))); MEM_ = {}; PLAN_ = {}; Logger.log('Migrado. Ahora, verificar.');
}
/** Canciones que la app mostraría distinto con la planilla nueva que con la de PRUEBA (las filas que están solo en la real no tienen que aparecer). */
function enLaApp_(x, songs) {
  PLAN_ = {}; const con = ig => { const P = datosPlanilla_(ig, true); if (!P.f) throw new Error('No se pudo leer la pestaña Canciones.'); return conPlanilla_(songs, P); };
  const a = con({ rootId: x.p.rootId, planillaId: x.p.planillaId, datosId: x.p.datosId }), b = con(x.ig);
  return distintas_(a, b);
}
/** Solo lee. Devuelve las diferencias que no se explican (vacío: todo llegó). */
function verificar() {
  const x = lados_(), E = [], D = archivosDatos_(x.da), N = archivosDatos_(x.db), J = JSON.stringify;
  const M = mapaCuentas_(Object.keys(D).map(n => D[n]).concat(J(['Cuentas', 'Personas', 'Reuniones'].map(n => valores_(x.A, n))), J([x.p.duenio, x.p.admins])), x.p.rootId, x.ig.rootId);
  Object.keys(D).forEach(n => { if (N[n] !== archivoMigrado_(n, D[n], M)) E.push('Datos/' + n); }); Object.keys(N).forEach(n => { if (!(n in D)) E.push('Datos/' + n + ' sobra'); });
  const a = md5s_(subcarpeta_(x.da, 'canciones')), b = md5s_(subcarpeta_(x.db, 'canciones')); Object.keys(Object.assign({}, a, b)).forEach(n => { if (!a[n] || !b[n] || a[n].md5 !== b[n].md5) E.push('canciones/' + n); });
  const plano = (v, m) => v.map(r => r.map(c => m ? cambiarCuentas_(txt_(c), M) : txt_(c)));
  ['Reuniones', 'Cuentas'].forEach(n => { const A = plano(n === 'Reuniones' ? sinBorradas_(valores_(x.A, n)) : valores_(x.A, n), true), B = plano(valores_(x.B, n)); if (A.length !== B.length) E.push(n + ': ' + A.length + ' filas contra ' + B.length); A.forEach((r, i) => { if (B[i] && J(r) !== J(B[i])) E.push(n + ' fila ' + (i + 1)); }); });
  const R = compararRegistro_(valores_(x.B, 'Registro'), valores_(x.A, 'Registro')); R.faltan.forEach(y => E.push('Registro ' + y.k)); if (R.origen.length) E.push('Registro: ' + R.origen.length + ' sin origen'); R.choques.forEach(c => { if (decidido_(DECIDIDO_, 'registro', c.k) !== 'real') E.push('Registro ' + c.k); });
  const Q = compararPersonas_(valores_(x.B, 'Personas'), valores_(x.A, 'Personas')); Q.faltan.concat(Q.cuenta).forEach(y => E.push('Personas fila ' + y.i)); Q.choques.forEach(c => { if (decidido_(DECIDIDO_, 'personas', c.k) !== 'real') E.push('Personas ' + c.k); });
  const ca = x.A.getSheetByName('Canciones'), cb = x.B.getSheetByName('Canciones'), nf = ca.getLastRow(), nc = ca.getLastColumn(), va = ca.getRange(1, 1, nf, nc), vb = cb.getRange(1, 1, nf, nc), Fa = va.getFormulas(), Fb = vb.getFormulas(), Va = va.getValues(), Vb = vb.getValues();
  Va.forEach((r, i) => r.forEach((c, j) => { if (Fa[i][j] !== Fb[i][j]) E.push('Canciones ' + (i + 1) + ',' + (j + 1) + ' fórmula'); else if (!Fa[i][j] && txt_(c) !== txt_(Vb[i][j])) E.push('Canciones ' + (i + 1) + ',' + (j + 1)); else if (/^#(REF|NAME|ERROR|N\/A|VALUE)/.test(txt_(Vb[i][j])) && txt_(c) !== txt_(Vb[i][j])) E.push('Canciones ' + (i + 1) + ',' + (j + 1) + ' da error'); }));
  const mas = +PropertiesService.getScriptProperties().getProperty('pase-conservadas:' + x.ig.rootId) || 0; if (cb.getLastRow() !== nf + mas) E.push('Canciones: ' + cb.getLastRow() + ' filas, se esperaban ' + (nf + mas));
  enLaApp_(x, JSON.parse(D['cancionero.json'] || '[]')).forEach(t => E.push('En la app se vería distinta: ' + t));
  Logger.log(E.length ? 'DIFERENCIAS: ' + E.length + '\n' + E.slice(0, 100).join('\n') : 'TODO LLEGÓ: ' + Object.keys(D).length + ' archivos, ' + Object.keys(a).length + ' canciones, ' + (valores_(x.B, 'Reuniones').length - 1) + ' reuniones.'); return E;
}
