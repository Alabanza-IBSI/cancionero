// Canciones cargadas desde la app (SPEC §13.3, fase 6): se publican primero y se revisan después.
// Guardadas en Datos/cargas.json: [{ id, estado, email, nombre, fecha, datos, original, texto, motivo?, song? }]
//   estado 'publicada'  → se ve en la app con la marca "Nueva · sin revisar" (song.estado = 'nueva').
//   estado 'solo-letra' → igual, pero sin acordes (song.sinAcordes): en Músico dice "sin acordes todavía".
//   estado 'guardada'   → no se pudo leer ni la letra: no se publica, queda para "Revisiones pendientes" (fase 7).
// La app manda el texto armado con el formato de los Word ("Título [Tono]", "[Coro] x2", acordes arriba de la letra)
// y el motor lo convierte con el MISMO conversor que los Word (convertirParrafos_), así no hay dos conversores.
// Las canciones publicadas se suman a cancionero_ (Store.js): reuniones, datos y búsquedas las ven como a cualquier otra.

const LIM_CARGA_ = { bytes: 20000, porHora: 10, total: 500 };

/** Las cargas SIN borradores: la única forma de leer cargas.json para mostrar, buscar o contar (v243). */
function cargas_(ig) { return cargasTodas_(ig).filter(x => x.estado !== 'borrador'); }
/** Todas, con los borradores: solo para escribir el archivo entero sin perderlos y para los borradores de cada cuenta. */
function cargasTodas_(ig) {
  const k = ck_(ig, 'cargas');
  let c = cacheGet_(k); if (c) return c;
  c = leerJson_(datos_(ig), 'cargas.json', []); cachePut_(k, c); return c;
}
const datosCarga_ = d => { d = d || {}; const txt = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  return { titulo: txt(d.titulo, 120), interprete: txt(d.interprete, 80), tono: txt(d.tono, 12), bpm: Math.max(0, Math.min(400, Math.round(+d.bpm || 0))) || null, link: txt(d.link, 300) }; };
/** Canciones de las cargas publicadas, para sumar al cancionero. */
function cancionesCargadas_(ig) {
  // Las aprobadas con Word (fase 8) ya están en cancionero.json como cualquier Word importado.
  return cargas_(ig).filter(x => x.song && !x.word && (x.estado === 'publicada' || x.estado === 'solo-letra' || x.estado === 'aprobada')).map(x => x.song);
}

// ---- Acordes por carácter (v245, SPEC §0) ----
// Una canción cargada desde la app trae sus líneas armadas en la app (como la vista previa: cada acorde en la columna
// de la letra donde está en lo pegado, contando caracteres) y el texto pegado. El motor guarda esas líneas tal cual, sin
// volver a medirlas en Times (eso es para los Word); la canción queda marcada deTexto y con pegado, que Corregir muestra
// tal cual. Al aprobar, el Word se arma desde las líneas (textoWordDeLineas_, compensado en Times) y la canción sigue
// saliendo de las líneas, no del Word; una reimportación con el Word sin cambios tampoco la pisa (Importar.js).
/** Líneas de la app validadas, o null si no vinieron o no sirven (entonces se usa el conversor, como antes). */
function lineasApp_(L) {
  if (!Array.isArray(L) || !L.length) return null;
  let V; try { V = lineasValidas_(L); } catch (e) { return null; }
  // v246: el acorde tal cual lo escribió la app ("(Gm   F)" con sus espacios, como lo deja el conversor de Word).
  V.forEach((l, i) => { if (l.t === 'pair') l.segs.forEach((x, k) => { const o = L[i].segs[k] && L[i].segs[k][0]; if (o != null) x[0] = String(o).replace(/[\r\n]/g, ' ').trim().slice(0, 400); }); });
  return V;
}
/** Pone en dest la letra y los tonos de src (canción por carácter) y la marca deTexto. pegado: undefined = el de src; null = sin texto. */
function copiarDeTexto_(dest, src, pegado) {
  ['lineas', 'tono', 'tonos', 'modulante', 'modulanteManual'].forEach(k => { if (src[k] !== undefined) dest[k] = JSON.parse(JSON.stringify(src[k])); else delete dest[k]; });
  dest.deTexto = true;
  // v365: con los títulos equivalentes; si el texto pegado valía para estas líneas, sigue valiendo.
  const vale = src.pegadoDe && src.pegadoDe === firmaLineas_(dest.lineas); titulosEquiv_(dest.lineas || []);
  const p = pegado === undefined ? src.pegado : pegado;
  if (typeof p === 'string' && p) dest.pegado = p; else delete dest.pegado;
  // v249: el texto que llega con sus líneas queda firmado con ellas; el que se arrastra de antes conserva su firma (o ninguna).
  const f = typeof pegado === 'string' ? firmaLineas_(dest.lineas) : vale ? firmaLineas_(dest.lineas) : src.pegadoDe;
  if (dest.pegado && f) dest.pegadoDe = f; else delete dest.pegadoDe;
  return dest;
}
// v249: firma de lo que se ve de la canción: la letra sin espacios con cada acorde en su letra, los renglones de acordes y
// los títulos. No cambia con espacios ni con el tono. El texto pegado vale solo si se guardó con estas mismas líneas.
function firmaLineas_(L) {
  const sin = x => String(x == null ? '' : x).replace(/[\s_]+/g, '');
  const t = (L || []).map(l => {
    if (l.t === 'pair') { let txt = ''; const o = []; (l.segs || []).forEach(([c, w]) => { if (c) o.push(txt.length + ':' + sin(c)); txt += sin(w); }); return 'p' + txt + '|' + o.join(','); }
    return l.t === 'ch' || l.t === 'mix' ? 'c' + sin(l.v) + (Array.isArray(l.cols) ? '@' + l.cols.join(',') : '') : l.t === 'ly' ? 'l' + sin(l.v) : l.t === 'sec' ? 's' + sin(l.v) : '';
  }).filter(Boolean).join('\n');
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return t.length.toString(36) + '.' + h.toString(36);
}
/** v249: lo que va a la app: el texto pegado solo si corresponde a la canción actual; si no, Editar la rearma desde sus líneas. */
function pegadoVigente_(s) {
  if (typeof s.pegado !== 'string' || (s.pegadoDe && s.pegadoDe === firmaLineas_(s.lineas))) return s;
  const o = Object.assign({}, s); delete o.pegado; delete o.pegadoDe; return o;
}

/** Texto con el formato de los Word → { estado, song?, motivo? } (publicar y aprobar con corrección).
 *  lineas/pegado (v245): las de la app; si sirven, la canción usa esas líneas (acordes por carácter). */
function convertirCarga_(id, datos, texto, lineas, pegado) {
  const carga = { estado: 'guardada' };
  try {
    // El conversor pide "Título [Tono]" en el primer renglón: sin tono (canción sin acordes) se pone el escrito o C.
    const R = texto.replace(/[​-‍⁠﻿­]/g, '').replace(/[   -   　]/g, ' ').replace(/\r/g, '')
      .replace(/([A-G][#b]?[^\s()]*)\((\d+)([+-])\)/g, (m, a, n, s) => a + '(' + (s === '-' ? 'b' : '#') + n + ')').split('\n'), i0 = R.findIndex(l => l.trim());
    if (i0 < 0) R.unshift((datos.titulo || 'Canción nueva') + ' [' + (datos.tono || 'C') + ']');
    else if (!/\[[^\]]+\]\s*$/.test(R[i0])) R[i0] = R[i0].trim() + ' [' + (datos.tono || 'C') + ']';
    const conv = convertirParrafos_(R.map(l => ({ runs: [{ text: l, bold: false }] })));
    const conAcordes = conv.lineas.some(l => l.t === 'pair' || l.t === 'ch' || l.t === 'mix');
    const conLetra = conv.lineas.some(l => l.t === 'ly' || l.t === 'pair' || l.t === 'mix');
    if (!conLetra && !conAcordes) carga.motivo = 'No se reconoció la letra.';
    else {
      const song = { id, titulo: datos.titulo || 'Canción nueva', interprete: datos.interprete, tono: conv.tono || datos.tono || 'C',
                     lineas: conv.lineas, bpm: datos.bpm, estado: 'nueva', fuente: 'carga' };
      if (datos.tono) song.tonoOriginal = datos.tono;
      if (datos.link) song.link = datos.link;
      const L = lineasApp_(lineas);
      if (L) { song.lineas = vecesTitulo_(L); song.deTexto = true; if (pegado) { song.pegado = String(pegado); song.pegadoDe = firmaLineas_(L); } }   // v249: firmado con sus líneas
      if (!conAcordes) { song.sinAcordes = true; carga.motivo = 'No se reconocieron los acordes.'; }
      else try { analizarTonos_(song, song.tono); } catch (e) { /* sin análisis de tonos: se publica igual */ }
      carga.song = song; carga.estado = conAcordes ? 'publicada' : 'solo-letra';
    }
  } catch (e) { carga.motivo = 'Error al leerla: ' + (e && e.message || e); delete carga.song; carga.estado = 'guardada'; }
  if (!carga.song) delete carga.song;
  return carga;
}

/** Límites al publicar (los borradores no cuentan, v243). */
function limitesPublicar_(L, email) {
  const P = L.filter(x => x.estado !== 'borrador'), hora = Date.now() - 3600000;
  if (P.filter(x => x.email === email && Date.parse(x.fecha) > hora).length >= LIM_CARGA_.porHora)
    throw apiError_('Ya cargaste muchas canciones en la última hora. Probá más tarde.', 'limite');
  if (P.filter(x => SIN_REVISAR_.includes(x.estado)).length >= LIM_CARGA_.total) throw apiError_('Hay demasiadas canciones esperando revisión.', 'limite');
}
/** Publicar una carga. email/nombre: la cuenta verificada. Devuelve { id, estado, cancion? }. */
/** v343: lo que carga el Dueño o un Administrador queda aprobado directo, como al publicar un borrador; lo de los demás, a Revisiones. */
function publicarCarga_(ig, email, nombre, rol, b) {
  const original = String(b.original || ''), texto = String(b.texto || '');
  if (original.length > LIM_CARGA_.bytes || texto.length > LIM_CARGA_.bytes) throw apiError_('La canción es demasiado larga.', 'limite');
  if (!original.trim() && !texto.trim()) throw apiError_('No hay nada para publicar.', 'vacio');
  const L = cargasTodas_(ig).slice();
  const adm = rol === 'duenio' || rol === 'admin';
  if (!adm) limitesPublicar_(L, email);
  const datos = datosCarga_(b.datos);
  const id = 'n-' + Utilities.getUuid().slice(0, 8);
  const carga = Object.assign({ id, email, nombre: nombre || '', fecha: new Date().toISOString(), datos, original, texto }, medir_('convertir', () => convertirCarga_(id, datos, texto, b.lineas, original)));
  let cancion = carga.song || null;
  if (adm) cancion = aprobarDirecto_(ig, carga, email);
  L.unshift(carga);
  medir_('escribir', () => escribirJson_(datos_(ig), 'cargas.json', L));
  cacheDel_(ck_(ig, 'cargas'));
  if (adm) cancion = anunciarDirecta_(ig, carga, cancion, email, rol);
  else if (SIN_REVISAR_.indexOf(carga.estado) >= 0) avisarRevision_(ig, email, quienAviso_(ig, email, nombre) + ' cargó ' + (datos.titulo || 'una canción'));   // v260
  // "Canciones cargadas" (Cuentas) se cuenta de cargas.json: ya no se abre la planilla al publicar (tardaba 1-2 s).
  return { id, estado: carga.estado, motivo: carga.motivo || '', cancion, word: adm ? carga.word.nombre : '' };
}
/** Aprobar en el mismo paso lo que publica el Dueño o un Administrador. Sin letra reconocida no se publica: queda en el editor. */
function aprobarDirecto_(ig, c, email) {
  if (!c.song) throw apiError_(c.motivo || 'No se reconoció la letra.', 'formato');
  return aprobarYa_(ig, c, email);
}
/** Ya guardada: novedad y, si la cargó un Administrador, aviso al Dueño y a los demás Administradores (v332). */
function anunciarDirecta_(ig, c, cancion, email, rol) {
  const id = cancion && cancion.id || c.id, s = conNov_(cancion, anotarNovedad_(ig, id, 'nueva'));
  if (rol === 'admin') agregarAviso_(ig, { quien: email, que: 'cargo', cancion: id, titulo: c.song.titulo });
  return s;
}

// ---- Revisiones pendientes (fase 7, SPEC §13.4; decisiones del Dueño del 01-12-2026) ----
// Dueño y Administrador ven las cargas sin revisar (publicadas, solo letra y guardadas) y las aprueban o rechazan.
//   Aprobar: deja de decir "Nueva · sin revisar" (estado 'aprobada'). Con texto corregido (desde el armador), se vuelve a
//            convertir; tiene que quedar con letra. Se genera el Word en "Letra y Acordes" (fase 8, Word.js).
//   Rechazar: deja de verse (como borrarla); motivo opcional, que ve quien la cargó en Ajustes ("Mis canciones cargadas").
const SIN_REVISAR_ = ['publicada', 'solo-letra', 'guardada'];

function revisiones_(ig) {
  return cargas_(ig).filter(x => SIN_REVISAR_.includes(x.estado)).map(x => ({ id: x.id, estado: x.estado, email: x.email, nombre: x.nombre,
    fecha: x.fecha, datos: x.datos, original: x.original, texto: x.texto, motivo: x.motivo || '', titulo: x.song ? x.song.titulo : (x.datos.titulo || 'Sin nombre') }));
}

function aprobarCarga_(ig, id, email, b) {
  const L = cargasTodas_(ig).slice(), c = L.find(x => x.id === id);
  if (!c || !SIN_REVISAR_.includes(c.estado)) throw apiError_('Esa carga ya no está pendiente.', 'no-existe');
  if (b.texto != null) {
    const texto = String(b.texto);
    if (texto.length > LIM_CARGA_.bytes) throw apiError_('La canción es demasiado larga.', 'limite');
    const datos = datosCarga_(b.datos);
    const original = b.original != null ? String(b.original).slice(0, LIM_CARGA_.bytes) : c.original;
    const r = convertirCarga_(id, datos, texto, b.lineas, original);
    if (!r.song) throw apiError_(r.motivo || 'No se reconoció la letra.', 'formato');
    c.datos = datos; c.texto = texto; c.original = original; c.song = r.song; c.motivo = r.motivo || '';
  }
  // v365: si ninguna reunión usa la canción (lo normal), no hace falta volver a leerlas al final (conReuniones_, Store.js).
  let sola = false; try { sola = !reunionesCon_(ig, id).length; } catch (e) {}
  const cancion = aprobarYa_(ig, c, email);
  escribirJson_(datos_(ig), 'cargas.json', L);
  cacheDel_(ck_(ig, 'cargas'));
  const nov = anotarNovedad_(ig, cancion && cancion.id || id, 'nueva');
  avisarAprobada_(ig, c, cancion, email);
  return Object.assign({ id, cancion: conNov_(cancion, nov), word: c.word.nombre }, sola ? { reuniones: [] } : {});
}
const conNov_ = (s, nov) => s && nov ? Object.assign({}, s, { nov }) : s;   // v336: la app la reemplaza con esta; sin nov perdía el cartel "Nueva"
/** v336: a quien la cargó, y solo a esa persona; si la aprueba ella misma, nada. Nunca hace fallar la aprobación. */
function avisarAprobada_(ig, c, cancion, quien) {
  try {
    const email = String(c.email || '').toLowerCase(); if (!email || email === String(quien || '').toLowerCase()) return;
    enviarPush_(ig, [{ email, tipo: 'aprob', tag: 'ap-' + c.id, title: 'Cancionero', body: (c.datos.titulo || cancion && cancion.titulo || 'Tu canción') + ' fue aprobada y ya está en el cancionero' }]);
  } catch (e) { console.log('aviso de aprobada: ' + e.message); }
}
/** Aprobar la carga c (ya con canción): Word, fila en la planilla y estado. No escribe cargas.json (lo hace quien llama). */
function aprobarYa_(ig, c, email) {
  if (!c.song) throw apiError_('No tiene letra: corregila antes de aprobarla.', 'formato');
  delete c.song.estado;
  // Fase 8: el Word en "Letra y Acordes" (Word.js). Si falla, no se aprueba (nada queda a medias).
  const cancion = wordDeCarga_(ig, c);
  // La app alimenta la planilla (05-12-2026, Planilla.js): fila nueva al final. Si falla, la canción queda aprobada igual y avisa al Dueño.
  // v335: recién con la canción ya guardada; si no, un guardado que falla dejaba una fila sin canción.
  trasGuardar_(() => { try { medir_('planilla', () => { agregarFilaPlanilla_(ig, cancion, c.word); SpreadsheetApp.flush(); }); }
    catch (e) { agregarAviso_(ig, { que: 'planilla', quien: email, cancion: c.id, titulo: cancion.titulo, campos: ['fila nueva'], error: String(e && e.message || e).slice(0, 200) }); } });
  c.estado = 'aprobada'; c.revision = { quien: email, fecha: new Date().toISOString() };
  return cancion;
}

function rechazarCarga_(ig, id, email, motivo) {
  const L = cargasTodas_(ig).slice(), c = L.find(x => x.id === id);
  if (!c || !SIN_REVISAR_.includes(c.estado)) throw apiError_('Esa carga ya no está pendiente.', 'no-existe');
  c.estado = 'rechazada'; c.revision = { quien: email, fecha: new Date().toISOString(), motivo: String(motivo || '').trim().slice(0, 300) };
  escribirJson_(datos_(ig), 'cargas.json', L);
  cacheDel_(ck_(ig, 'cargas')); cacheDel_(ck_(ig, 'reuniones'));   // v369
  return { id };
}

/** Las cargas de una cuenta, para "Mis canciones cargadas" (sin las borradas). */
function misCargasDetalle_(ig, email) {
  return cargas_(ig).filter(x => x.email === email && x.estado !== 'borrada').slice(0, 50).map(x => ({ id: x.id,
    titulo: x.song ? x.song.titulo : (x.datos.titulo || 'Sin nombre'), estado: x.estado, fecha: x.fecha, rechazo: x.estado === 'rechazada' ? (x.revision.motivo || '') : '' }));
}

// ---- Borradores (v243, SPEC §0) ----
// Una canción cargada y guardada sin publicar: estado 'borrador' en cargas.json, con el estado del editor de la app (app).
// Solo la ve y la toca quien la cargó (mismo email): para cualquier otra cuenta, "no existe". cargas_() no los trae, así
// que el cancionero, Revisiones, reuniones, borrar, cuentas, Avisos y Novedades no los ven. Sin Word ni fila en la planilla.
// Publicar: Dueño o Administrador → se publica y se aprueba en un paso (si falla el Word, no cambia nada); Usuario → como
// cualquier carga suya ("Nueva · sin revisar", a Revisiones). Hasta 20 por cuenta; no cuentan para los límites de publicar.
const LIM_BORRADORES_ = 20, LIM_APP_ = 120000;
function borradorDe_(L, id, email) {
  const c = L.find(x => x.id === id && x.estado === 'borrador');
  if (!c || c.email !== email) throw apiError_('No existe ese borrador.', 'no-existe');
  return c;
}
/** Pone en c lo que manda la app (datos, texto, original y el estado del editor), con los mismos límites que publicar. */
function llenarBorrador_(c, b) {
  const original = String(b.original || ''), texto = String(b.texto || ''), app = b.app == null ? '' : JSON.stringify(b.app);
  if (original.length > LIM_CARGA_.bytes || texto.length > LIM_CARGA_.bytes || app.length > LIM_APP_) throw apiError_('La canción es demasiado larga.', 'limite');
  c.datos = datosCarga_(b.datos); c.original = original; c.texto = texto; c.app = app; c.editado = new Date().toISOString();
  const L = lineasApp_(b.lineas); if (L) c.lineas = L; else delete c.lineas;   // v245
}
const resumenBorrador_ = x => ({ id: x.id, titulo: x.datos.titulo || 'Sin nombre', interprete: x.datos.interprete || '', fecha: x.editado || x.fecha });

function guardarBorrador_(ig, email, nombre, b) {
  const L = cargasTodas_(ig).slice(), id = String(b.id || '');
  let c;
  if (id) c = borradorDe_(L, id, email);
  else {
    if (L.filter(x => x.estado === 'borrador' && x.email === email).length >= LIM_BORRADORES_)
      throw apiError_('Ya tenés ' + LIM_BORRADORES_ + ' borradores. Publicá o borrá alguno para guardar otro.', 'limite');
    c = { id: 'n-' + Utilities.getUuid().slice(0, 8), estado: 'borrador', email, nombre: nombre || '', fecha: new Date().toISOString() };
    L.unshift(c);
  }
  llenarBorrador_(c, b);
  escribirJson_(datos_(ig), 'cargas.json', L);
  cacheDel_(ck_(ig, 'cargas'));
  return resumenBorrador_(c);
}
/** Los borradores de esta cuenta (resumen) o, con id, uno entero para seguir editándolo. */
function misBorradores_(ig, email, id) {
  const L = cargasTodas_(ig).filter(x => x.estado === 'borrador' && x.email === email);
  if (!id) return L.map(resumenBorrador_);
  const c = borradorDe_(L, id, email);
  return Object.assign(resumenBorrador_(c), { datos: c.datos, texto: c.texto, original: c.original, app: c.app ? JSON.parse(c.app) : null });
}
function borrarBorrador_(ig, email, id) {
  const L = cargasTodas_(ig), c = borradorDe_(L, String(id || ''), email);
  escribirJson_(datos_(ig), 'cargas.json', L.filter(x => x !== c));
  cacheDel_(ck_(ig, 'cargas'));
  return { id: c.id };
}
/** Publicar un borrador (con lo último del editor, si lo manda). rol: el de quien publica, verificado. */
function publicarBorrador_(ig, email, nombre, rol, b) {
  const L = cargasTodas_(ig).slice(), i = L.indexOf(borradorDe_(L, String(b.id || ''), email));
  // Se trabaja sobre una copia: si algo falla, el borrador queda como estaba.
  const c = JSON.parse(JSON.stringify(L[i]));
  if (b.texto != null || b.datos) llenarBorrador_(c, b);
  if (!c.texto.trim() && !c.original.trim()) throw apiError_('No hay nada para publicar.', 'vacio');
  const adm = rol === 'duenio' || rol === 'admin';
  if (!adm) limitesPublicar_(L, email);
  const conv = convertirCarga_(c.id, c.datos, c.texto, c.lineas, c.original);
  const p = { id: c.id, email, nombre: nombre || c.nombre || '', fecha: new Date().toISOString(), datos: c.datos, original: c.original, texto: c.texto };
  Object.assign(p, conv);
  let cancion = p.song || null, word = '';
  if (adm) { cancion = aprobarDirecto_(ig, p, email); word = p.word.nombre; }
  L[i] = p;
  escribirJson_(datos_(ig), 'cargas.json', L);
  cacheDel_(ck_(ig, 'cargas'));
  if (adm) cancion = anunciarDirecta_(ig, p, cancion, email, rol);
  else if (SIN_REVISAR_.indexOf(p.estado) >= 0) avisarRevision_(ig, email, quienAviso_(ig, email, p.nombre) + ' cargó ' + (p.datos.titulo || 'una canción'));   // v260
  return { id: p.id, estado: p.estado, motivo: p.motivo || '', cancion, word };
}
/** Una reunión no puede tener borradores (canciones sueltas ni dentro de un medley). */
function sinBorradores_(ig, items) {
  const B = {}; cargasTodas_(ig).forEach(x => { if (x.estado === 'borrador') B[x.id] = 1; });
  (items || []).forEach(it => { const ids = it.tipo === 'medley' ? (it.canciones || []).map(c => c.id) : [it.id];
    if (ids.some(i => B[i])) throw apiError_('Esa canción es un borrador: publicala antes de agregarla a una reunión.', 'borrador'); });
}
