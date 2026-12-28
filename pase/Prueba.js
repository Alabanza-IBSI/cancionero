// Pase a estable: lo que corre en el proyecto de PRUEBA (ver README.md). Temporal.
const PASE_ROOT_ = '1BjV_7ZrAKoO0IW6F92YGLj8bGyMfjDnc';   // "Cancionero PRUEBA"
const igPrueba_ = () => { const ig = iglesia_(PASE_ROOT_); if (!ig.prueba || enEstable_()) throw new Error('Esto corre solo en PRUEBA.'); return ig; };
const setPase_ = v => { const P = PropertiesService.getScriptProperties(); v ? P.setProperty('pase', v) : P.deleteProperty('pase'); };
/** Lo que estable necesita y vive en las propiedades de este proyecto. Lleva el secreto de las invitaciones: migrar() manda el archivo a la papelera. */
function entrega_(ig, frenado) {
  escribirUno_(datos_(ig), 'pase.json', JSON.stringify({ rootId: ig.rootId, planillaId: ig.planillaId, datosId: datos_(ig).getId(), letrasId: ig.letrasId, duenio: ig.duenio || '', admins: ig.admins || [],
    importado: ig.importado || null, invSecreto: PropertiesService.getScriptProperties().getProperty('invSecreto') || '', frenado: frenado ? new Date().toISOString() : '' }));
}
/** Para el ensayo: entrega sin frenar a nadie. */
function entregarEnsayo() { const ig = igPrueba_(); pasarInvitaciones_(ig); entrega_(ig, false); Logger.log('Listo para el ensayo.'); }
/** Desde acá nadie guarda en PRUEBA; leer sigue andando. */
function frenar() {
  const ig = igPrueba_(); pdfsPendientes(); pasarInvitaciones_(ig);
  conLock_(() => { SpreadsheetApp.flush(); setPase_('freno'); });   // con el candado: lo que se estaba guardando ya terminó
  if (invNuevas_(ig).length) { setPase_(''); throw new Error('Entró una invitación justo antes del freno: volvé a correr frenar.'); }
  entrega_(ig, true); Logger.log('PRUEBA frenada.');
}
/** Vuelta atrás: PRUEBA vuelve a guardar como siempre. */
function soltar() { igPrueba_(); setPase_(''); Logger.log('PRUEBA vuelve a guardar.'); }

// ---------- Limpieza del Registro (el Dueño, 28-12-2026) ----------
// Bautismo del 29-11, anotado dos veces: queda una de cada una. La reunión del 20-11 no existió: se van sus 4 anotaciones.
const LIMPIA_ = { repetida: ['rmwzwrmifyfn', '2026-11-29', 5], borrada: ['rmwzf22ifqc7', '2026-11-20', 4] };
/** Filas a borrar: [{ fila, por, texto }]. Si no son exactamente las que aprobó el Dueño, no sigue. */
function filasALimpiar_(ig) {
  const t = tabla_(planilla_(ig), 'Registro'), cF = col_(t.headers, /fecha/), cO = col_(t.headers, /origen/), vistas = {}, out = [], n = { repetida: 0, borrada: 0 };
  t.rows.forEach((r, i) => {
    const id = (/^reuni[oó]n ([^#\s]+)#/.exec(String(r[cO] || '')) || [])[1], por = Object.keys(LIMPIA_).find(k => LIMPIA_[k][0] === id); if (!por) return;
    const texto = r.map(x => x instanceof Date ? isoDe_(x) : String(x)).join(' · ');
    if (isoDe_(r[cF]) !== LIMPIA_[por][1]) throw new Error('Una fila de esa reunión tiene otra fecha: ' + texto);
    if (por === 'repetida' && !vistas[texto]) { vistas[texto] = 1; return; }
    n[por]++; out.push({ fila: i + 2, por, texto });
  });
  if (out.length && Object.keys(n).some(k => n[k] !== LIMPIA_[k][2])) throw new Error('No son las filas aprobadas: ' + JSON.stringify(n));
  return { filas: out, total: t.rows.length, t };
}
/** Antes (solo lee): qué filas se borrarían. */
function verLimpieza() { const x = filasALimpiar_(igPrueba_()); Logger.log('Registro: ' + x.total + ' filas. A borrar: ' + x.filas.length); x.filas.forEach(f => Logger.log(f.por + ' · fila ' + f.fila + ' · ' + f.texto)); return x.filas; }
/** Borra esas filas, con respaldo de la planilla, y comprueba que lo demás quedó igual. Repetirlo no borra nada más. */
function limpiarRegistro() {
  const ig = igPrueba_(); let antes = 0, borradas = 0;
  if (!filasALimpiar_(ig).filas.length) { Logger.log('Ya estaba limpio.'); return 0; }
  respaldoAhora_(ig, 'antes de limpiar el Registro');
  conLock_(() => {
    const x = filasALimpiar_(ig), van = {}; x.filas.forEach(f => { van[f.fila] = 1; }); antes = x.total; borradas = x.filas.length;
    const quedan = JSON.stringify(x.t.rows.filter((r, i) => !van[i + 2]));
    x.filas.slice().reverse().forEach(f => x.t.sh.deleteRow(f.fila));   // de abajo hacia arriba: los números de fila no se corren
    SpreadsheetApp.flush(); PLAN_ = {}; MEM_ = {}; cacheDel_(ck_(ig, 'registro'));
    if (JSON.stringify(tabla_(planilla_(ig), 'Registro').rows) !== quedan) throw new Error('El Registro no quedó como se esperaba: restaurar del respaldo.');
  });
  Logger.log('Registro: antes ' + antes + ' filas, después ' + (antes - borradas) + '. Borradas: ' + borradas + '.'); return borradas;
}

// ---------- Los Word de la beta ----------
const exigirFreno_ = () => { if (pase_() !== 'freno') throw new Error('Primero hay que frenar PRUEBA.'); };
const carpetaCopia_ = () => subcarpeta_(DriveApp.getFolderById(PASE_ROOT_), 'Letra y Acordes');
/** Copia los Word reales (solo los lee). Por tandas: repetir hasta "faltan 0". Un Word que cambió después de copiarlo se copia de nuevo. */
function copiarWords(limite) {
  const ig = igPrueba_(), d = datos_(ig), dest = carpetaCopia_(), t0 = Date.now(); if (dest.getId() === ig.letrasId) throw new Error('PRUEBA ya usa la copia.');
  const M = leerJson_(d, 'pase-words.json', {}), vivos = {}, it = DriveApp.getFolderById(ig.letrasId).getFiles(), faltan = [];
  while (it.hasNext()) { const f = it.next(), x = f.getId(), upd = f.getLastUpdated().getTime(); vivos[x] = 1; if (!M[x] || M[x].de !== upd || M[x].nombre !== f.getName()) faltan.push([f, upd]); }
  const tirar = x => { try { DriveApp.getFileById(M[x].id).setTrashed(true); } catch (e) {} delete M[x]; };
  Object.keys(M).filter(x => !vivos[x]).forEach(tirar);
  let n = 0;
  try { for (const [f, upd] of faltan) { if (n >= (typeof limite === 'number' ? limite : 1e9) || Date.now() - t0 > 4.5 * 60000) break;
    if (M[f.getId()]) tirar(f.getId());
    const c = f.makeCopy(f.getName(), dest); M[f.getId()] = { id: c.getId(), de: upd, nombre: f.getName() }; n++; } }
  finally { escribirUno_(d, 'pase-words.json', JSON.stringify(M)); }
  Logger.log('Copiados ' + n + ', faltan ' + (faltan.length - n) + '.'); return faltan.length - n;
}
/** Cambia en un texto cada id de Word real por el de su copia. */
const cambiarIds_ = (s, M) => String(s).replace(/[\w-]{20,}/g, x => M[x] ? M[x].id : x);
/** import-estado o import-parrafos con los ids y las fechas de la copia: así ninguna canción cambia de id ni se vuelve a leer. */
function conCopia_(A, M, upd) { const o = {}; Object.keys(A || {}).forEach(k => { if (!M[k]) { o[k] = A[k]; return; } o[M[k].id] = Object.assign({}, A[k], A[k].upd === M[k].de ? { upd: upd(M[k].id) } : {}); }); return o; }
/** PRUEBA pasa a usar la copia: archivos de Datos/, links "Abrir" y la carpeta. Con PRUEBA frenada y estable ya migrado. */
function usarCopia() {
  exigirFreno_(); const ig = igPrueba_(), d = datos_(ig), real = ig.letrasId, dest = carpetaCopia_(); if (dest.getId() === real) { Logger.log('Ya usaba la copia.'); return; }
  if (copiarWords()) throw new Error('Faltan Word por copiar: repetí copiarWords.');
  const M = leerJson_(d, 'pase-words.json', {}), U = {}, it = dest.getFiles(); while (it.hasNext()) { const f = it.next(); U[f.getId()] = f.getLastUpdated().getTime(); }
  const est = leerJson_(d, 'import-estado.json', {}), par = leerJson_(d, 'import-parrafos.json', null), sin = Object.keys(est.archivos || {}).filter(k => !M[k] && !U[k]);
  if (sin.length) throw new Error('Hay ' + sin.length + ' Word del cancionero sin copia (¿borrados o movidos en el Drive?).');
  est.archivos = conCopia_(est.archivos, M, x => U[x]); escribirUno_(d, 'import-estado.json', JSON.stringify(est));
  if (par) { par.archivos = conCopia_(par.archivos, M, x => U[x]); escribirUno_(d, 'import-parrafos.json', JSON.stringify(par)); }
  const L = d.getFiles(), otros = []; while (L.hasNext()) { const f = L.next(), n = f.getName(); if (/\.json$/.test(n) && !/^(pase|import-)/.test(n)) otros.push(n); }
  otros.forEach(n => { const s = textoJson_(d, n), s2 = cambiarIds_(s, M); if (s2 !== s) escribirUno_(d, n, s2); });
  const t = hojaCanciones_(ig), j = col_(t.H, /letra y acordes|abrir/), n = t.sh.getLastRow() - t.h - 1;
  if (j >= 0 && n > 0) { const r = t.sh.getRange(t.h + 2, j + 1, n, 1); r.getFormulas().forEach((f, i) => { const g = cambiarIds_(f[0], M); if (g !== f[0]) t.sh.getRange(t.h + 2 + i, j + 1).setFormula(g); }); }
  SpreadsheetApp.flush(); registrarIglesia_(ig.rootId, { letrasId: dest.getId() }); olvidar_(ig);
  // Control: nada de PRUEBA apunta a un Word de la carpeta real.
  const quedan = otros.concat('import-estado.json', 'import-parrafos.json').filter(n => { const s = textoJson_(d, n) || ''; return cambiarIds_(s, M) !== s; });
  if (quedan.length) throw new Error('Todavía apuntan a la carpeta real: ' + quedan.join(', '));
  Logger.log('PRUEBA usa la copia: ' + Object.keys(M).length + ' Word.');
}
const olvidar_ = ig => { ['cancionero', 'cargas', 'datos-canciones', 'novedades', 'perfiles', 'sesiones', 'cuentas', 'personas', 'registro', 'reuniones', 'notas', 'planilla-filas', 'word-ids', 'personas-filas'].forEach(x => cacheDel_(ck_(ig, x))); MEM_ = {}; PLAN_ = {}; };
/** Sin avisos para nadie de la banda: tokens, colas, sesiones ajenas y avisos de ensayo. Quiénes quedan: propiedad 'pase-quedan', emails separados por coma. */
function limpiarPrueba() {
  exigirFreno_(); const ig = igPrueba_(), d = datos_(ig), Q = (PropertiesService.getScriptProperties().getProperty('pase-quedan') || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  if (!Q.length) throw new Error("Falta la propiedad 'pase-quedan'.");
  escribirUno_(d, 'sesiones.json', JSON.stringify(leerJson_(d, 'sesiones.json', []).filter(s => Q.indexOf(String(s.email).toLowerCase()) >= 0)));
  // Todos los tokens, también los de quienes quedan (el Dueño, 28-12-2026): son de la app que ya es la alpha y lo de la beta sonaría ahí.
  [['push.json', {}], ['pushcola.json', {}], ['pushpend.json', {}]].forEach(x => escribirUno_(d, x[0], JSON.stringify(x[1])));
  let n = 0; reunionesTodas_(ig).forEach(r => { if (r.ensayo && (r.ensayo.av || []).length) { r.ensayo.av = []; guardarReunion_(ig, r); n++; } });
  SpreadsheetApp.flush(); olvidar_(ig); Logger.log('Limpio. Reuniones sin avisos de ensayo: ' + n + '.');
}
/** La beta empieza a guardar; las apps de antes de la v340, no. */
function abrirBeta() {
  exigirFreno_(); const ig = igPrueba_(), d = datos_(ig);
  if (ig.letrasId !== carpetaCopia_().getId()) throw new Error('PRUEBA todavía usa los Word reales: corré usarCopia.');
  if (Object.keys(leerJson_(d, 'push.json', {})).length) throw new Error('Quedan tokens: corré limpiarPrueba.');
  setPase_('beta'); Logger.log('Beta abierta.');
}
