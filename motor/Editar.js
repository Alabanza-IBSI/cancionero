// Editar una canción desde la lista (02-12-2026, pedido por el Dueño; SPEC §13.6):
//   Dueño: el cambio se guarda en el Word de "Letra y Acordes".
//   Administrador: igual, y el Dueño recibe un aviso.
//   Usuario: el cambio queda como sugerencia en "Revisiones pendientes"; un Dueño o Administrador la aprueba (se guarda
//            en el Word, como si la hubiera hecho él) o la rechaza.
// La app manda las líneas de la canción entera (mismo formato que la base, en el tono del Word). El motor arma el texto
// del Word con las medidas de Times New Roman (las mismas que usa el conversor para ubicar los acordes): así, al volver
// a leer el Word, cada acorde cae en la misma sílaba. El Word viejo va a la papelera de Drive (se puede recuperar
// 30 días) y el nuevo toma su lugar con el mismo nombre; la canción conserva su id (reuniones, datos, historial).

const LIM_SUG_ = { porHora: 10, total: 300 };

/**
 * Líneas de la canción → { texto, negrita } del Word, con los acordes en su lugar medido en Times New Roman.
 * negrita: índices (desde 0, sin el renglón del título) de los renglones de acordes, en negrita como en los Word.
 */
function textoWordDeLineas_(lineas, conLado, entera) {   // entera (v363, el PDF): la letra no se estira con "_"; si un acorde no entra, se corre él, como en la pantalla.
  // conLado: los acordes que en el Word van al lado del título vuelven a su lugar (al guardar; el PDF no)
  const ESP = ancho_(' ', false), out = [], negrita = [];
  const ac = t => { negrita.push(out.length); out.push(t); };
  const w = (t, bold) => Array.from(t).reduce((a, ch) => a + ancho_(ch, bold), 0);
  // v222: mixto anclado ("(Eb) (la 4ta vez se mutea)" bajo "Santo, santo"): espacios hasta donde empieza "at" en la letra de arriba,
  // así el conversor lo vuelve a ubicar ahí (CONV 20). Se buscan en la letra sin "_" de estiramiento.
  let ult = '', xsPar = null;   // xsPar (v250): dónde empieza cada letra del último par, en Times
  const sangria = at => {
    const ch = Array.from(ult), pos = []; let pl = '';
    ch.forEach((c, k) => { if (c !== '_') { pos.push(k); pl += c; } });
    const j = pl.lastIndexOf(at.trim()); if (j < 0) return '';
    const x = w(ch.slice(0, pos[j]).join(''), false), e = ancho_(' ', true);
    return ' '.repeat(Math.max(0, Math.round(x / e)));
  };
  let melEsp = null;   // v361: el renglón de melodía ya ubicado con sus acordes
  (lineas || []).forEach((l, n, A) => {
    const xp = xsPar; xsPar = null;
    if (melEsp != null) { out.push(melEsp); melEsp = null; return; }
    // v361: acordes sobre las notas de la melodía de abajo, medidos en Times (el conversor los lee igual), también al lado del título.
    const sig = A[n + 1], tm = (l.t === 'ch' || (l.t === 'mix' && l.at == null && !indicacion_(l.v))) && sig && sig.t === 'mix' && colsValidas_(sig.cols) && melodia_(sig.v) ? String(l.v).split(/\s+/).filter(Boolean) : [];
    if (tm.length && tm.length === sig.cols.length && sig.cols.every(c => c < notasMel_(sig.v).length)) {
      const lado = conLado && l.lado && /^\s*(?:\(\w+\) )?\[/.test(out[out.length - 1] || '');
      let v = String(sig.v).normalize('NFC'), fila = lado ? out.pop() : '', an = w(fila, false);
      tm.forEach((c, q) => { const x = () => w(v.slice(0, notasMel_(v)[sig.cols[q]].i), false), min = fila ? an + ESP : 0;
        if (sig.cols[q] !== sig.cols[q - 1]) while (x() < min) { const i = notasMel_(v)[sig.cols[q]].i; v = v.slice(0, i) + ' ' + v.slice(i); }   // no entra: la melodía se estira
        let e = fila ? 1 : 0; while (an + (e + 1) * ESP <= x() + ESP / 2) e++;
        fila += ' '.repeat(e); an += e * ESP;
        for (;;) { const N = notasMel_(v), s = N[sig.cols[q] + 1]; if (!s || w(v.slice(0, s.i), false) - an > an - x() + ESP / 2) break; v = v.slice(0, s.i) + ' ' + v.slice(s.i); }   // dos acordes en una nota: la siguiente, más lejos
        fila += c; an += w(c, true); });
      if (lado) out.push(fila); else ac(fila);
      melEsp = v; return;
    }
    // v250: renglón de solo acordes debajo de una letra, cada acorde debajo de su letra (el conversor lo lee igual).
    if (l.t === 'ch' && xp && colsValidas_(l.cols)) {
      const tk = String(l.v).split(/\s+/).filter(Boolean);
      if (tk.length === l.cols.length) {
        let fila = '', anchoFila = 0;
        tk.forEach((c, q) => { const x = xp[Math.min(xp.length - 1, l.cols[q])]; let n = fila ? 1 : 0;
          while (anchoFila + (n + 1) * ESP <= x + ESP / 2) n++; fila += ' '.repeat(n) + c; anchoFila += n * ESP + w(c, true); });
        ac(fila); return;
      }
    }
    if (l.t === 'blank') out.push('');
    else if (l.t === 'sec') out.push((l.mod ? '(' + l.mod + ') ' : '') + '[' + l.v + ']');   // "(SUBE) [Inter]"
    else if (conLado && l.lado && /^\s*(?:\(\w+\) )?\[/.test(out[out.length - 1] || '')) out[out.length - 1] += ' ' + String(l.v);
    else if (l.t === 'mix' && indicacion_(l.v)) out.push((l.at ? sangria(String(l.at)) : '') + String(l.v));   // indicación: sin negrita, como en los Word
    else if (l.t === 'ch' || l.t === 'mix') ac(l.t === 'mix' && l.at ? sangria(String(l.at)) + String(l.v) : String(l.v));
    else if (l.t === 'ly') { out.push(String(l.v)); ult = String(l.v); }
    else if (l.t === 'pair') {
      // Letra con los acordes encima, cada acorde sobre el comienzo de su sílaba. Si no entra después del anterior,
      // la letra se estira con "_" justo antes de esa sílaba: el conversor no los cuenta al ubicar el acorde y los borra.
      let fila = '', anchoFila = 0, letra = '';
      const xs = [];
      l.segs.forEach(([c0, t], n0) => {
        if (c0) {
          // "D (F#m)" / "(F#m) A9" se escriben pegados: el conversor los vuelve a separar igual. Una nota con palabras, como está.
          const nota = (String(c0).match(NOTA_RE) || []).some(esNota_);
          const c = !nota ? c0.replace(/\s+(?=\([A-G])/g, '').replace(/\)\s+(?=[A-G])/g, ')') : c0;
          const min = fila ? anchoFila + ESP : 0;           // al menos un espacio después del acorde anterior
          if (!entera && l.segs.slice(n0).some(z => z[1])) while (w(letra, false) < min) letra += '_';   // después de la última letra no hace falta
          const x = w(letra, false);
          let n = fila ? 1 : 0;
          while (anchoFila + (n + 1) * ESP <= x + ESP / 2) n++;
          fila += ' '.repeat(n) + c; anchoFila += n * ESP + w(c, true);
        }
        let x = w(letra, false); for (const ch of String(t)) { xs.push(x); x += ancho_(ch, false); }
        letra += t;
      });
      xs.push(w(letra, false));
      ac(fila); out.push(letra); ult = letra; xsPar = xs;
    }
  });
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return { texto: out.join('\n'), negrita };
}

/** Párrafos del Word (como los lee el conversor). neg: índices de los renglones en negrita, contando el título. */
const parrafosDe_ = (texto, neg) => texto.split('\n').map((l, i) => ({ runs: l ? [{ text: l, bold: neg ? neg.has(i) : i > 0 && !/^\s*\[/.test(l) && !!l.trim() && chordy_(l) }] : [] }));

/** v250: lugar de cada acorde de un renglón de solo acordes en la letra de arriba. */
const colsValidas_ = c => Array.isArray(c) && c.length > 0 && c.length <= 60 && c.every(n => Number.isInteger(n) && n >= 0 && n <= 2000);

/** Valida las líneas que manda la app. */
function lineasValidas_(L) {
  if (!Array.isArray(L) || !L.length || L.length > 1500) throw apiError_('La canción quedó vacía o es demasiado larga.', 'formato');
  const s = v => String(v == null ? '' : v).slice(0, 400);
  const out = L.map(l => {
    if (!l || typeof l !== 'object') throw apiError_('Formato inválido.', 'formato');
    if (l.t === 'blank') return { t: 'blank' };
    if (l.t === 'sec') return Object.assign({ t: 'sec', v: s(l.v).replace(/[\r\n\[\]]/g, ' ').trim() }, /^[A-Za-zÁÉÍÓÚáéíóú ]{2,12}$/.test(l.mod || '') ? { mod: l.mod } : {});
    if (l.t === 'ly' || l.t === 'ch' || l.t === 'mix') return Object.assign({ t: l.t, v: s(l.v).replace(/[\r\n]/g, ' ') },
      l.t === 'mix' && l.at ? { at: s(l.at).replace(/[\r\n]/g, ' ').slice(0, 40) } : {}, l.t !== 'ly' && colsValidas_(l.cols) ? { cols: l.cols.slice() } : {}, l.t !== 'ly' && l.lado ? { lado: true } : {});   // v221: dónde va el mixto (bajo qué frase)
    if (l.t === 'pair' && Array.isArray(l.segs)) return { t: 'pair', segs: l.segs.slice(0, 60).map(x => [s(x && x[0]).replace(/\s+/g, ' ').trim(), s(x && x[1]).replace(/[\r\n]/g, ' ')]) };
    throw apiError_('Formato inválido.', 'formato');
  });
  if (!out.some(l => l.t === 'pair' || l.t === 'ly' || l.t === 'mix' || l.t === 'ch')) throw apiError_('La canción quedó vacía.', 'formato');
  return out;
}

/** El Word de una canción importada: { file, nombre, estado } o error. */
function wordDeCancion_(ig, id) {
  const datos = datos_(ig), estado = leerJson_(datos, 'import-estado.json', { archivos: {}, canciones: {} });
  const fid = Object.keys(estado.archivos || {}).find(k => estado.archivos[k].id === id && !estado.archivos[k].error);
  if (!fid) throw apiError_('Esta canción no tiene Word en "Letra y Acordes" (si es una carga nueva, primero hay que aprobarla).', 'sin-word');
  let file; try { file = medir_('drive', () => DriveApp.getFileById(fid)); if (file.isTrashed()) throw new Error('papelera'); } catch (e) { throw apiError_('No se encontró el Word de esta canción en el Drive. Reimportá y probá de nuevo.', 'sin-word'); }
  return { file, nombre: file.getName(), estado, datos };
}

/**
 * Guarda las líneas en el Word de la canción: una versión nueva del MISMO archivo (mismo id, mismo "Abrir" de la
 * planilla, historial de versiones del Drive; v204, servicio avanzado Drive v3). Devuelve la canción nueva (con datos).
 * Lo lento (armar el .docx y subirlo) va SIN el candado general; los JSON del motor, con el candado (conLock_ es
 * reentrante: si quien llama ya lo tiene, se usa ese).
 */
// v248: fecha del último Word escrito por guardarEnWord_ en este pedido (la app solo dice "Guardado" si la recibe).
var WORD_UPD_ = 0;
function guardarEnWord_(ig, id, lineas, nombreNuevo, pegado, ademas) {   // ademas: lo que se guarda en el mismo viaje (v335)
  if (!ig.letrasId) throw apiError_('Falta configurar la carpeta "Letra y Acordes" de esta iglesia.', 'config');
  const w = wordDeCancion_(ig, id), { file, estado } = w, nombre = nombreNuevo || w.nombre, fid = file.getId();
  const viejo = estado.canciones && estado.canciones[id];
  const tono = (/\[([^\]]+)\]\s*(?:\.docx)?$/i.exec(nombre) || [])[1] || (viejo && viejo.tono) || 'C';
  const titulo = nombre.replace(/\.docx$/i, '').replace(/\s*\[[^\]]*\]\s*$/, '').trim();
  lineas = vecesTitulo_(JSON.parse(JSON.stringify(lineas)));   // v359
  const tw = textoWordDeLineas_(lineas, true), neg = new Set(tw.negrita.map(i => i + 1));
  const texto = titulo + ' [' + tono + ']\n' + tw.texto;
  // Antes de tocar el Drive: el texto se vuelve a convertir; si no queda con letra, no se guarda nada.
  const prueba = convertirParrafos_(parrafosDe_(texto, neg));
  if (!prueba.lineas.some(l => l.t === 'pair' || l.t === 'ly' || l.t === 'mix')) throw apiError_('La canción quedó sin letra: no se guardó.', 'formato');
  const r = cancionDe_(nombre, parrafosDe_(texto, neg), id, {}, []);
  r.song.id = id;
  let upd, rev;
  try {
    const meta = medir_('word-subir', () => medir_('drive', () => Drive.Files.update(nombre !== w.nombre ? { name: nombre } : {}, fid, docxDe_(texto, nombre, neg), { fields: 'id,modifiedTime,headRevisionId', supportsAllDrives: true })));
    rev = meta.headRevisionId; upd = Date.parse(meta.modifiedTime) || Date.now(); WORD_UPD_ = upd;
  } catch (e) { throw apiError_('No se pudo guardar el Word: ' + (e && e.message || e), 'word'); }
  // v335: si los datos no se pueden guardar, el Word vuelve a su versión anterior.
  const volver = () => volverWord_(fid, rev, w.nombre), afuera = !!TODO_; if (afuera) alDeshacer_(volver);
  let sola; try { sola = conLock_(() => todoONada_(ig, () => medir_('word-datos', () => {
    const datos = datos_(ig), est = leerJson_(datos, 'import-estado.json', { archivos: {}, canciones: {} });
    const v0 = est.canciones && est.canciones[id];
    // Lo que no sale del Word se conserva (título de la planilla, intérprete del nombre del archivo, estado).
    if (v0) { if (!nombreNuevo) r.song.titulo = v0.titulo || r.song.titulo; if (v0.interprete && !r.song.interprete) r.song.interprete = v0.interprete; }
    // v245: cargada desde la app → sigue saliendo de sus líneas (por carácter), no del Word; con el texto nuevo del cuadro.
    if (v0 && v0.deTexto) { const src = { lineas: JSON.parse(JSON.stringify(lineas)), tono, pegado: v0.pegado }; try { analizarTonos_(src, tono); } catch (e) {} copiarDeTexto_(r.song, src, pegado); }
    const prev = est.archivos[fid] || {};
    est.canciones[id] = r.song;
    est.archivos[fid] = { upd, v: IMPORT_V, nombre, id, enPlanilla: prev.enPlanilla, dudas: r.dudas, cambio: true };
    escribirJson_(datos, 'import-estado.json', est);
    escribirJson_(subcarpeta_(datos, 'canciones'), id + '.json', r.song);
    const todas = leerJson_(datos, 'cancionero.json', []).map(s => s.id === id ? r.song : s);
    escribirJson_(datos, 'cancionero.json', todas);
    cacheDel_(ck_(ig, 'cancionero'), true);   // v335: sola; el Word sigue siendo de la misma canción, así que las filas de la planilla no cambian
    cacheDel_(ck_(ig, 'reuniones'));   // v216: las reuniones llevan las partes al día con la canción
    anotarNovedad_(ig, id, 'actualizada');
    if (ademas) ademas();
    return conDatos_(r.song, leerJson_(datos, 'datos-canciones.json', {}));
  }))); } catch (e) { if (!afuera) try { volver(); } catch (y) { console.error('volverWord_: ' + (y && y.message)); } throw e; }
  // La canción como la devuelve a=todo (con la planilla y la novedad): si no, en la app faltaban datos al volver.
  try { return cancioneroConDatos_(ig).find(s => s.id === id) || sola; } catch (e) { return sola; }
}

/** Deja el Word como estaba antes de la versión rev (contenido y nombre). Si alguien lo guardó después, no se toca. */
function volverWord_(fid, rev, nombre) { medir_('drive', () => {
  const R = Drive.Revisions.list(fid, { fields: 'revisions(id)', pageSize: 1000 }).revisions || [], i = R.findIndex(x => x.id === rev);
  if (i < 1 || i !== R.length - 1) { console.error('volverWord_: no hay versión anterior o hay una más nueva'); return; }
  const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + fid + '/revisions/' + R[i - 1].id + '?alt=media', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  Drive.Files.update({ name: nombre }, fid, r.getBlob().setContentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document'), { supportsAllDrives: true });
}); }

/** "Digno (Elevation) [C].docx" → { base: "Digno (Elevation)", resto: " [C].docx" }: lo que se puede renombrar y lo que queda. */
function partesNombreWord_(nombre) {
  const i = nombre.indexOf('[');
  return i > 0 ? { base: nombre.slice(0, i).trim(), resto: ' ' + nombre.slice(i).trim() } : { base: nombre.replace(/\.docx$/i, '').trim(), resto: '.docx' };
}

/**
 * Cambiar el nombre de una canción con Word (04-12-2026; Dueño y Administrador). Se cambia lo que va antes del [tono]
 * en el nombre del Word y el título del Word; la canción conserva su id, reuniones e historial. Los datos que venían
 * de la fila de la planilla con el nombre viejo (intérprete, tono original, BPM, links) se copian a la canción para no
 * perderlos (la planilla no se toca: una fila puede servir a varios Word del mismo nombre).
 */
function renombrarCancion_(ig, email, rol, id, nuevo) {
  const base = String(nuevo || '').replace(/\s+/g, ' ').trim();
  if (!base || base.length > 120 || /[[\]/\\:*?"<>|]/.test(base)) throw apiError_('Nombre inválido: sin [ ] ni / \\ : * ? " < > |, hasta 120 letras.', 'formato');
  const s = cancioneroConDatos_(ig).find(x => x.id === id);
  if (!s) throw apiError_('No existe esa canción.', 'no-existe');
  const { nombre, datos } = wordDeCancion_(ig, id), p = partesNombreWord_(nombre);
  if (p.base === base) return { cancion: s };
  const d = leerJson_(datos, 'datos-canciones.json', {}), x = d[id] || { cambios: [] };
  let hay = false;
  CAMPOS_DATOS_.forEach(k => { if (s[k] && x[k] === undefined) { x[k] = s[k]; hay = true; } });
  if (hay) { d[id] = x; escribirJson_(datos, 'datos-canciones.json', d); cacheDel_(ck_(ig, 'datos-canciones')); }
  const cancion = guardarEnWord_(ig, id, lineasValidas_(s.lineas), base + p.resto);
  if (rol === 'admin') agregarAviso_(ig, { quien: email, que: 'nombre', cancion: id, titulo: p.base + ' → ' + base });
  return { cancion };
}

// ---- Sugerencias de cambio (Usuario) ----
function sugerencias_(ig) { return leerJson_(datos_(ig), 'sugerencias.json', []); }

/** Editar la canción: Dueño y Administrador guardan en el Word; un Usuario deja una sugerencia. */
function editarCancion_(ig, t, rol, id, lineas, nota, pegado) {
  // v245: el texto del cuadro (solo canciones cargadas desde la app); null = ya no corresponde (se editó en la hoja).
  pegado = pegado === null ? null : typeof pegado === 'string' ? pegado.slice(0, LIM_CARGA_.bytes) : undefined;
  const s = cancioneroConDatos_(ig).find(x => x.id === id);
  if (!s) throw apiError_('No existe esa canción.', 'no-existe');
  const L = lineasValidas_(lineas);
  // v247: una app vieja (antes de la v245) no manda el texto del cuadro: el guardado ya no corresponde a la canción editada.
  if (pegado === undefined && s.deTexto) pegado = null;
  if (rol === 'duenio' || rol === 'admin') {
    const cancion = guardarEnWord_(ig, id, L, undefined, pegado, () => {   // toma el candado solo para los JSON
      if (rol === 'admin') agregarAviso_(ig, { quien: t.email, que: 'letra', cancion: id, titulo: s.titulo });
      registrarEdicion_(ig, { cancion: id }, t, rol, 'word'); });
    return { guardada: true, cancion, word: new Date(WORD_UPD_).toISOString() };
  }
  const S = sugerencias_(ig), hora = Date.now() - 3600000;
  if (S.filter(x => x.email === t.email && Date.parse(x.fecha) > hora).length >= LIM_SUG_.porHora) throw apiError_('Ya mandaste muchas sugerencias en la última hora. Probá más tarde.', 'limite');
  if (S.filter(x => x.estado === 'pendiente').length >= LIM_SUG_.total) throw apiError_('Hay demasiadas sugerencias esperando revisión.', 'limite');
  const sg = { id: 'g-' + Utilities.getUuid().slice(0, 8), cancion: id, titulo: s.titulo, email: t.email, nombre: t.nombre || '', fecha: new Date().toISOString(),
    estado: 'pendiente', nota: String(nota || '').trim().slice(0, 300), lineas: L };
  if (pegado !== undefined) sg.pegado = pegado;
  conLock_(() => { const S2 = sugerencias_(ig); S2.unshift(sg); if (S2.length > 500) S2.length = 500; escribirJson_(datos_(ig), 'sugerencias.json', S2); });
  avisarRevision_(ig, t.email, quienAviso_(ig, t.email, t.nombre) + ' sugirió un cambio en la letra de ' + s.titulo);   // v260
  return { guardada: false, sugerencia: sg.id };
}

// v248: registro de cada edición recibida (Datos/ediciones.json, las últimas 500), sin el texto: cuándo, qué canción,
// quién, con qué versión de la app y qué pasó. Si no se puede anotar (motor ocupado), la edición sigue igual.
function registrarEdicion_(ig, b, t, rol, resultado, e) {
  try {
    const x = { f: new Date().toISOString(), cancion: String(b.cancion || '').slice(0, 80), email: t ? t.email : '', rol: rol || '',
      v: typeof APP_V_ === 'string' ? APP_V_ : '', resultado };
    if (e) x.error = (e.code ? e.code + ': ' : '') + String(e.message || e).slice(0, 200);
    conLock_(() => { const L = leerJson_(datos_(ig), 'ediciones.json', []); L.unshift(x); if (L.length > 500) L.length = 500;
      escribirJson_(datos_(ig), 'ediciones.json', L); });
  } catch (x) {}
}

/** Sugerencias pendientes (Dueño y Administrador), con las líneas actuales para comparar. */
function sugerenciasPendientes_(ig) {
  const P = sugerencias_(ig).filter(x => x.estado === 'pendiente');
  if (!P.length) return [];   // v237: sin pendientes no se arma el cancionero (lo más caro del pedido de revisiones)
  const C = cancioneroConDatos_(ig);
  return P.map(x => {
    const s = C.find(c => c.id === x.cancion);
    return Object.assign({}, x, { actuales: s ? s.lineas : null, tono: s ? s.tono : '' });
  });
}

function resolverSugerencia_(ig, sid, email, acepta, motivo) {
  const S = sugerencias_(ig), x = S.find(g => g.id === sid);
  if (!x || x.estado !== 'pendiente') throw apiError_('Esa sugerencia ya no está pendiente.', 'no-existe');
  let cancion = null;
  if (acepta) cancion = guardarEnWord_(ig, x.cancion, x.lineas, undefined, x.pegado);
  x.estado = acepta ? 'aceptada' : 'rechazada';
  x.revision = { quien: email, fecha: new Date().toISOString(), motivo: String(motivo || '').trim().slice(0, 300) };
  delete x.lineas; delete x.pegado;   // ya aplicada o descartada: no hace falta guardarla
  escribirJson_(datos_(ig), 'sugerencias.json', S);
  if (acepta) avisarAceptada_(ig, x, email); else avisarRechazada_(ig, x.email, 'sg-' + x.id, '', x.titulo, email);
  return { id: sid, cancion };
}
/** v353: a quien sugirió un cambio que no se aceptó (letra y acordes, datos o links), y solo a esa persona. que: '' o "del BPM", "del link de YouTube"…
 *  Sin cuenta no hay a quién avisar; si la rechaza ella misma, nada. */
const DE_CAMPO_ = { interprete: 'del intérprete', tonoOriginal: 'del tono original', bpm: 'del BPM', link: 'del link de YouTube', spotify: 'del link de Spotify' };
function avisarRechazada_(ig, para, tag, que, titulo, quien) {
  try {
    const email = String(para || '').toLowerCase(); if (!email || email === String(quien || '').toLowerCase()) return;
    enviarPush_(ig, [{ email, tipo: 'aprob', tag, title: 'Cancionero', body: 'Tu sugerencia ' + (que ? que + ' ' : '') + 'para ' + (titulo || 'una canción') + ' no fue aceptada' }]);
  } catch (e) { console.log('aviso de sugerencia rechazada: ' + e.message); }
}
/** v344: a quien hizo la sugerencia, y solo a esa persona, como el aviso de aprobada (Cargas.js); si la acepta ella misma, nada. */
function avisarAceptada_(ig, x, quien) {
  try {
    const email = String(x.email || '').toLowerCase(); if (!email || email === String(quien || '').toLowerCase()) return;
    enviarPush_(ig, [{ email, tipo: 'aprob', tag: 'sg-' + x.id, title: 'Cancionero', body: 'Tu sugerencia para ' + (x.titulo || 'una canción') + ' fue aceptada y ya está en el cancionero' }]);
  } catch (e) { console.log('aviso de sugerencia aceptada: ' + e.message); }
}
