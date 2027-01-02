// Importación de canciones: Word de "Letra y Acordes" → Datos/canciones/<id>.json + Datos/cancionero.json.
// Solo escribe dentro de Datos/. Lee (sin modificar) la pestaña Canciones para intérprete, BPM y estado.

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function slug_(t) {
  return norm_(t).replace(/ñ/g, 'n').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'cancion';
}

/** Datos de la pestaña Canciones por título normalizado (solo lectura). */
function catalogo_(ig) {
  const t = filasCanciones_(ig), H = t.headers, out = {};
  const cT = col_(H, /cancion|titulo|nombre/), cI = col_(H, /interprete|artista|autor/), cK = col_(H, /tono original/) >= 0 ? col_(H, /tono original/) : col_(H, /^tono$/),
        cB = col_(H, /bpm/), cE = col_(H, /estado/), cId = H.findIndex(h => norm_(h) === 'id');
  t.rows.forEach(r => {
    const titulo = cT >= 0 ? String(r[cT]).trim() : ''; if (!titulo) return;
    out[norm_(titulo)] = { id: cId >= 0 ? String(r[cId]).trim() : '', titulo, interprete: cI >= 0 ? String(r[cI]).trim() : '',
      tono: cK >= 0 ? String(r[cK]).trim() : '', bpm: cB >= 0 && +r[cB] ? +r[cB] : null, estado: cE >= 0 ? String(r[cE]).trim() : '' };
  });
  return out;
}

// Paréntesis del nombre del archivo que son el intérprete (persona o grupo). Los demás ("(Simple)", "(New)",
// "(Con subida)", subtítulos como "(Abba Padre)" o nombres dudosos) quedan en el título.
// "Anástasis" no: es parte del título ("Alabaré al Señor (Anástasis)"), 28-11-2026.
const INTERPRETES_ = ['Jaime Murrel', 'Elevation', 'Hillsong', 'Majo Solis', 'Marcos Brunet'];
// Paréntesis que son una versión de la canción: quedan en el título sin aviso.
const VERSIONES_ = ['simple', 'new', 'con subida', 'chorus', 'himno', 'en vivo', 'live', 'acustico', 'version corta'];
// Un paréntesis que no es intérprete conocido ni versión (p. ej. un nombre abreviado: "(Evan)") no se adivina:
// queda en el título y se marca en el registro de importación para que el admin complete el intérprete.

/** "Título (Intérprete) [Tono] (Versión).docx" → { titulo, tono, interprete } */
function nombreArchivo_(n, conocidos) {
  const base = n.replace(/\.docx$/i, '').trim(), m = /^(.*?)\s*\[([^\]]+)\]\s*(\(.*\))?\s*$/.exec(base);
  let titulo = m ? m[1].trim() + (m[3] ? ' ' + m[3].trim() : '') : base, interprete = '';
  const dudosos = [];
  const lista = INTERPRETES_.concat(conocidos || []).map(norm_);
  titulo = titulo.replace(/\s*\(([^()]+)\)/g, (all, x) => {
    if (!interprete && lista.indexOf(norm_(x)) >= 0) { interprete = x.trim(); return ''; }
    if (VERSIONES_.indexOf(norm_(x).trim()) < 0) dudosos.push(x.trim());
    return all;
  }).trim();
  return { titulo, tono: m ? m[2].trim() : '', interprete, dudosos };
}

// Apps Script corta cada ejecución a los 6 min: la importación avanza por tandas.
// El progreso queda en Datos/import-estado.json; los Word que no cambiaron no se vuelven a convertir.
const TANDA_MS = 4.5 * 60 * 1000;
// Subir cuando cambia Convertir.js o Tonos.js. Los Word sin cambios se reconvierten desde la copia de sus
// párrafos (Datos/import-parrafos.json, sin volver a bajarlos) y solo se reescriben las canciones cuyo resultado cambia.
const CONV_V = 26; // 26: títulos con su equivalencia (Verso → Estrofa…), "[Coro] (x2)" al título, y un acorde casi en el medio entre la primera consonante y la letra que sigue va al comienzo de la palabra.  25: indicación con palabras y acordes en renglón propio ("Subida a F: (Bb/C C)") o al lado del título, mixta.  24: cada acorde sobre la nota de melodía que tiene debajo (cols), y ">>>Melody: …".  23: veces de un renglón de acordes ("x2", "2x"…) al título si la parte tiene uno solo, y nunca sobre la letra; "Melodía - E, Eb" y "Melodía E, Eb".  22: renglón de notas de melodía ("[Melodía] …", "Melody: …"), mixto dentro de su parte.  21: cada acorde en la letra que tiene debajo en el Word (sin factor de espacio ni ajuste a la sílaba), guiones y espacios de la letra como están, "x2" y "{>>>}" no rompen el renglón, indicaciones entre paréntesis (mixto), acordes al lado del título (lado).  20: renglón que empieza con un acorde y sigue texto ("(Eb) (la 4ta vez se mutea)") es mixto, anclado a la letra de arriba. 19: un ( ) con varias notas o acordes es UN grupo tal cual ("(F# B C# F#)", "(B-F#-B)"), voz del piano. 18: acordes entre barras ("/B-E-F#-G#m-F#-B/", "/Bsus2/") son renglón de acordes. 17: un ( ) con varios acordes los hace opcionales a todos, cada uno con el suyo ("(Gm   F)" → "(Gm)   (F)"). 16: los pegados se separan ("D(F#m)" → "D (F#m)"). 15: acordes 7M (A7M/C#), 7dim, 7aug5, alteraciones (E7(#9)) y barras de tiempo "/". 14: título con acordes seguido de otro título son dos partes; títulos con espacios adelante ("  [Estrofa 1]"). 13: título escrito como en la planilla; "Anástasis" queda en el título. 12: "[Parte] [x2]" es un solo título. 11: "Coro en Eb" en el título fija el tono de la parte; sin caracteres invisibles
// v250: versión de lo que se hace en Importar.js después del conversor (anclarAbajo_). El estado guarda CONV_V + esta:
// al subirla se vuelven a leer los Word (desde la copia de los párrafos) sin cambiar Convertir.js ni CONV_V.
const ANCLA_V = 1, IMPORT_V = CONV_V + '.' + ANCLA_V;
// Subir cuando cambia leerDocx_ (lo que se guarda de cada Word): descarta la copia de los párrafos.
const LECTOR_V = 2;   // 2: un Shift+Enter es un renglón nuevo

/** Párrafos sin runs vacíos y con los runs seguidos de igual negrita unidos (mismo texto y mismos anchos). */
function compactar_(ps) {
  return ps.map(p => {
    const runs = [];
    p.runs.forEach(r => { if (!r.text) return; const u = runs[runs.length - 1];
      if (u && !!u.bold === !!r.bold) u.text += r.text; else runs.push(r.bold ? { text: r.text, bold: true } : { text: r.text }); });
    return { runs };
  });
}

/**
 * v250: renglón de solo acordes DEBAJO de una letra (que tiene sus acordes arriba): cada acorde queda en su letra
 * (cols: lugar en el texto de la letra), medido en Times como los mixtos. Los párrafos se buscan en orden y solo se
 * anclan si sus acordes son los mismos que convirtió el conversor. Intro, Inter y finales sueltos no cambian.
 */
function anclarAbajo_(ps, L) {
  const tx = p => texto_(p).replace(/\s+$/, ''), toks = t => t.trim().split(/\s+/).map(x => x.replace(/[()[\]{}]/g, '')).join(' ');
  const letra = t => !!t.trim() && !chordy_(t) && !chordyNota_(t) && !LAB_RE.test(t) && !melodia_(t);
  const cand = [];
  for (let i = 2; i < ps.length; i++) {
    const t = tx(ps[i]), lt = tx(ps[i - 1]), at = tx(ps[i - 2]), nt = i + 1 < ps.length ? tx(ps[i + 1]) : '';
    if (!t.trim() || !chordy_(t) || LAB_RE.test(t) || !letra(lt) || !(chordy_(at) || chordyNota_(at)) || LAB_RE.test(at) || letra(nt)) continue;
    const tc = Array.from(t), lc = Array.from(lt), cx = xs_(ps[i]), lx = xs_(ps[i - 1]), off = lc.length - Array.from(lt.replace(/^\s+/, '')).length;
    const cols = [];
    for (let k = 0; k < tc.length; k++) if (!/\s/.test(tc[k]) && (k === 0 || /\s/.test(tc[k - 1]))) {
      let j = 0; for (let q = 1; q < lx.length; q++) if (Math.abs(lx[q] - cx[k]) < Math.abs(lx[j] - cx[k])) j = q;
      j = Math.max(0, Math.min(lc.length - off, j - off));
      cols.push(lc.slice(off, off + j).filter(c => c !== '_').join('').length);   // en la letra sin "_" (como el conversor)
    }
    cand.push({ k: toks(t), cols });
  }
  let c = 0;
  L.forEach((l, n) => {
    if (l.t !== 'ch' || n === 0 || L[n - 1].t !== 'pair') return;
    const k = toks(l.v), q = cand.findIndex((x, m) => m >= c && x.k === k); if (q < 0) return;
    c = q + 1; const largo = L[n - 1].segs.map(x => x[1]).join('').length;
    if (cand[q].cols.length === String(l.v).trim().split(/\s+/).length) l.cols = cand[q].cols.map(x => Math.min(largo, x));
  });
  return L;
}

/** Canción a partir de los párrafos de un Word (convertirParrafos_ modifica los párrafos: se le pasa una copia). */
function cancionDe_(nombre, ps, id, cat, conocidos) {
  const { titulo, tono: tonoArchivo, interprete: intArchivo, dudosos } = nombreArchivo_(nombre, conocidos);
  const conv = convertirParrafos_(JSON.parse(JSON.stringify(ps)).map(p => ({ runs: p.runs.map(r => ({ text: r.text, bold: !!r.bold })) })));
  const c = cat[norm_(titulo)] || {};
  // De la planilla se toma solo cómo se escribe el título (misma clave: tildes, mayúsculas, guiones; aprobado por
  // El Dueño el 28-11-2026). Intérprete, tono original y BPM se aplican al leer (conPlanilla_ en Store.js, por nombre de Word).
  const song = { id, titulo: c.titulo || titulo, interprete: intArchivo || '', tono: conv.tono || tonoArchivo,
                 lineas: anclarAbajo_(ps, conv.lineas), bpm: null, estado: 'oficial', fuente: nombre };
  if (!song.lineas.length) throw new Error('El documento no tiene letra.');
  // Tono por parte, transiciones, puentes y Modulante (SPEC §6). song.tono pasa a ser el tono de inicio.
  const dudas = analizarTonos_(song, song.tono);
  if (!song.interprete && dudosos.length)
    dudas.push({ parte: 'Intérprete', motivo: 'Sin intérprete. ¿"(' + dudosos.join('), (') + ')" del nombre del archivo es el intérprete? Completalo como corrección.' });
  return { song, dudas, enPlanilla: !!c.titulo, idPlanilla: c.id, titulo };
}

function importarCanciones_(ig, desdeCero) {
  if (!ig.letrasId) throw apiError_('Falta configurar la carpeta "Letra y Acordes" de esta iglesia.', 'config');
  // Tiempo de cada paso (08-12-2026, medir por qué reimportar tarda): va en la respuesta y en import-log.json.
  const T = {}; let tm = Date.now(); const paso = k => { const n = Date.now(); T[k] = (T[k] || 0) + (n - tm); tm = n; };
  const t0 = Date.now(), datos = datos_(ig), dirCanciones = subcarpeta_(datos, 'canciones');
  const estado = desdeCero ? { archivos: {}, canciones: {} } : leerJson_(datos, 'import-estado.json', { archivos: {}, canciones: {} });
  let parrafos = desdeCero ? null : leerJson_(datos, 'import-parrafos.json', null);
  if (!parrafos || parrafos.lector !== LECTOR_V) parrafos = { lector: LECTOR_V, archivos: {} };
  paso('leerEstado');
  let parrafosCambian = false, iguales = 0;
  // Una importación nueva (no la continuación de una por tandas) empieza la lista de canciones reescritas.
  if (!estado.enCurso) { Object.keys(estado.archivos).forEach(k => { delete estado.archivos[k].cambio; }); estado.enCurso = true; }
  const cat = catalogo_(ig); paso('planilla');
  // Los intérpretes de la planilla todavía no cuentan como "conocidos": sacarían paréntesis de los títulos (SPEC §5).
  const conocidos = [];
  const it = DriveApp.getFolderById(ig.letrasId).getFiles(), lista = [];
  while (it.hasNext()) lista.push(it.next());
  lista.sort((a, b) => a.getName().localeCompare(b.getName(), 'es'));
  paso('listaDrive');

  // Ids de los .json de cada canción (08-12-2026): guardar por id es más rápido que buscar el archivo por nombre.
  const jsonIds = estado.jsonIds || (estado.jsonIds = {});
  const guardarCancion = (id, data) => {
    const txt = JSON.stringify(data);
    if (jsonIds[id]) { try { const f = DriveApp.getFileById(jsonIds[id]); if (!f.isTrashed()) { f.setContent(txt); return; } } catch (e) { /* se borró: se busca por nombre */ } }
    const it = dirCanciones.getFilesByName(id + '.json');
    jsonIds[id] = (it.hasNext() ? it.next().setContent(txt) : dirCanciones.createFile(id + '.json', txt, 'application/json')).getId();
  };
  let hechos = 0, pendientes = 0, borrados = 0;
  const yaHabia = Object.keys(estado.canciones).length > 0;   // primera importación: todo es nuevo, no son novedades
  for (const f of lista) {
    const fid = f.getId(), nombre = f.getName(), upd = f.getLastUpdated().getTime(), prev = estado.archivos[fid];
    const copia = parrafos.archivos[fid], conCopia = !!(copia && copia.upd === upd);
    // Ya convertido, sin cambios y con su copia de párrafos (o con error, que no se guarda copia): nada que hacer.
    if (prev && prev.upd === upd && prev.v === IMPORT_V && (conCopia || prev.error)) { paso('comparar'); continue; }
    paso('comparar');
    if (Date.now() - t0 > TANDA_MS) { pendientes++; continue; }
    try {
      if (f.getMimeType() !== DOCX) throw new Error('No es un .docx (' + f.getMimeType() + ')');
      // Word sin cambios: desde la copia de sus párrafos. Nuevo o modificado: se baja y se lee.
      let ps;
      if (conCopia) ps = copia.ps;
      else { ps = compactar_(leerDocx_(f.getBlob())); parrafos.archivos[fid] = { upd, ps }; parrafosCambian = true; }
      paso('bajarWord');
      // id estable: se conserva el de una importación anterior del mismo archivo
      let id = prev && prev.id;
      // Caracteres invisibles (espacio de ancho cero, BOM) pegados desde la web: se sacan antes de convertir.
      ps = ps.map(p => ({ runs: p.runs.map(x => Object.assign({}, x, { text: String(x.text).replace(/[\u200B-\u200D\u2060\uFEFF]/g, '') })) }));
      const r = cancionDe_(nombre, ps, id || 'x', cat, conocidos);
      // v245: cargada desde la app (acordes por carácter) y el Word sin cambios desde que lo escribió la app: sigue saliendo
      // de sus líneas (p. ej. con una versión nueva del conversor). Si alguien cambió el Word en el Drive, manda el Word.
      if (id && prev && prev.upd === upd && estado.canciones[id] && estado.canciones[id].deTexto) copiarDeTexto_(r.song, estado.canciones[id]);
      if (!id) {
        id = r.idPlanilla || slug_(r.titulo);
        const usado = x => Object.keys(estado.archivos).some(k => k !== fid && estado.archivos[k].id === x);
        if (usado(id)) { let n = 2; while (usado(id + '-' + n)) n++; id = id + '-' + n; }
        r.song.id = id;
      }
      // Solo se reescribe si el resultado cambió.
      paso('convertir');
      const cambio = JSON.stringify(estado.canciones[id]) !== JSON.stringify(r.song);
      if (cambio) guardarCancion(id, r.song); else iguales++;
      paso('guardarCancion');
      // Novedad: Word nuevo, o cambiado por alguien (no la primera importación ni una versión nueva del conversor). v358: si el conversor es
      // nuevo, cuenta igual cuando cambió el texto del Word (antes no se anotaba ninguna; por eso la beta y la alpha daban distinto).
      const otroTexto = !!prev && prev.upd !== upd && JSON.stringify((copia || {}).ps) !== JSON.stringify(parrafos.archivos[fid].ps);
      if (cambio && yaHabia && (!prev || prev.v === IMPORT_V || otroTexto)) anotarNovedad_(ig, id, prev ? 'actualizada' : 'nueva');
      estado.canciones[id] = r.song;
      estado.archivos[fid] = { upd, v: IMPORT_V, nombre, id, enPlanilla: r.enPlanilla, dudas: r.dudas, cambio };
      paso('novedad');
    } catch (e) {
      estado.archivos[fid] = { upd, v: IMPORT_V, nombre, error: String(e && e.message || e) };
    }
    hechos++;
  }

  // Archivos que ya no están en la carpeta: se quitan del cancionero.
  const vivos = {}; lista.forEach(f => { vivos[f.getId()] = 1; });
  const idos = Object.keys(estado.archivos).filter(k => !vivos[k] && estado.archivos[k].id).map(k => estado.archivos[k].id);
  if (idos.length) anotarBorradas_(ig, idos);   // v369
  Object.keys(estado.archivos).forEach(k => { if (!vivos[k]) { const id = estado.archivos[k].id; if (id) delete estado.canciones[id]; delete estado.archivos[k]; borrados++; } });
  Object.keys(parrafos.archivos).forEach(k => { if (!vivos[k]) { delete parrafos.archivos[k]; parrafosCambian = true; } });
  if (pendientes === 0) estado.enCurso = false;
  paso('comparar');
  // Sin Word nuevos, cambiados ni borrados, el estado queda igual: no se vuelve a guardar (son ~MB en el Drive).
  const nada = hechos === 0 && borrados === 0;
  if (!nada) { escribirJson_(datos, 'import-estado.json', estado); ['planilla-filas', 'word-ids'].forEach(k => cacheDel_(ck_(ig, k))); paso('guardarEstado'); }
  if (parrafosCambian) { escribirJson_(datos, 'import-parrafos.json', parrafos); paso('guardarParrafos'); }

  const A = Object.keys(estado.archivos).map(k => estado.archivos[k]);
  const ok = A.filter(a => a.id), fallidas = A.filter(a => a.error).map(a => ({ archivo: a.nombre, error: a.error }));
  const res = { completo: pendientes === 0, hechosEnEstaTanda: hechos, igualesEnEstaTanda: iguales, pendientes, total: lista.length, listos: lista.length - pendientes, importadas: ok.length, fallidas };
  if (res.completo) {
    // Correcciones del admin sobre la base (Datos/correcciones.json): se aplican después de cada importación.
    const corr = leerJson_(datos, 'correcciones.json', {});
    // Solo se vuelve a guardar una canción con corrección si su Word cambió en esta importación (08-12-2026: antes se
    // guardaban todas, ~30 s). Una corrección nueva la guarda corregirCancion_ en el momento.
    const cambiaron = {}; ok.forEach(a => { if (a.cambio) cambiaron[a.id] = 1; });
    const canciones = ok.map(a => estado.canciones[a.id]).filter(Boolean).map(s => {
      if (!corr[s.id]) return s;
      const c = aplicarCorreccion_(s, corr[s.id]); if (cambiaron[s.id]) guardarCancion(s.id, c); return c;
    }).sort((x, y) => x.titulo.localeCompare(y.titulo, 'es'));
    paso('correcciones');
    const dudas = [].concat(...ok.filter(a => a.dudas && a.dudas.length && !corr[a.id]).map(a => a.dudas.map(d => Object.assign({ archivo: a.nombre, id: a.id }, d))));
    const fecha = new Date().toISOString();
    const reescritas = ok.filter(a => a.cambio).map(a => a.id);
    // El cancionero y el registro solo se guardan si cambió alguna canción o se borró un Word.
    if (reescritas.length || borrados) {
      escribirJson_(datos, 'cancionero.json', canciones); paso('guardarCancionero');
      escribirJson_(datos, 'import-log.json', { fecha, conv: CONV_V, reescritas, ok: ok.map(a => ({ archivo: a.nombre, id: a.id, enPlanilla: a.enPlanilla })), fallidas, dudas });
      paso('guardarLog');
    }
    res.reescritas = reescritas.length;
    res.dudas = dudas;
    registrarIglesia_(ig.rootId, { importado: fecha });
    // Las reuniones se devuelven con sus partes al día con las canciones (itemAlDia_): se recalculan.
    cacheDel_(ck_(ig, 'cancionero')); cacheDel_(ck_(ig, 'registro')); cacheDel_(ck_(ig, 'reuniones'));
    paso('final');
  }
  res.tiempos = Object.keys(T).reduce((o, k) => (o[k] = Math.round(T[k] / 100) / 10, o), { total: Math.round((Date.now() - t0) / 100) / 10 });
  return res;
}

/** Para correr a mano desde el editor. Repetir hasta que diga "Importación completa". */
function importarPrueba() {
  const m = iglesias_(), root = Object.keys(m).find(k => m[k].prueba);
  if (!root) throw new Error('Primero corré crearIglesiaPrueba().');
  const r = importarCanciones_(iglesia_(root));
  if (!r.completo) {
    Logger.log('Tanda guardada: ' + r.hechosEnEstaTanda + ' archivos en esta ejecución, faltan ' + r.pendientes + '. Volvé a ejecutar importarPrueba.');
    return;
  }
  Logger.log('Importación completa. Canciones: ' + r.importadas + ' · Fallidas: ' + r.fallidas.length);
  r.fallidas.forEach(x => Logger.log('FALLÓ ' + x.archivo + ': ' + x.error));
  (r.dudas || []).forEach(x => Logger.log('REVISAR ' + x.archivo + ' · ' + x.parte + ': ' + x.motivo));
}

/** Admin: guarda (o borra, con null) la corrección de una canción y la aplica ya, sin reimportar. */
function corregirCancion_(ig, id, correccion) {
  const datos = datos_(ig), corr = leerJson_(datos, 'correcciones.json', {});
  const estado = leerJson_(datos, 'import-estado.json', { canciones: {} });
  const base = estado.canciones[id];
  if (!base) throw apiError_('No existe esa canción.', 'no-existe');
  if (correccion == null) delete corr[id];
  else {
    if (typeof correccion !== 'object' || JSON.stringify(correccion).length > 50000) throw apiError_('Corrección inválida.', 'formato');
    corr[id] = { modulante: correccion.modulante == null ? undefined : !!correccion.modulante, partes: correccion.partes || {},
                 titulo: correccion.titulo ? String(correccion.titulo).slice(0, 200) : undefined,
                 interprete: correccion.interprete ? String(correccion.interprete).slice(0, 200) : undefined };
  }
  escribirJson_(datos, 'correcciones.json', corr);
  const song = corr[id] ? aplicarCorreccion_(base, corr[id]) : base;
  escribirJson_(subcarpeta_(datos, 'canciones'), id + '.json', song);
  const todas = leerJson_(datos, 'cancionero.json', []).map(s => s.id === id ? song : s);
  escribirJson_(datos, 'cancionero.json', todas);
  cacheDel_(ck_(ig, 'cancionero')); cacheDel_(ck_(ig, 'reuniones'));
  anotarNovedad_(ig, id, 'actualizada');
  return song;
}
