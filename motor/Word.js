// Word al aprobar (fase 8, SPEC §13.4): la canción aprobada se guarda como .docx en "Letra y Acordes", con el formato
// de los Word actuales ("Título [Tono]" centrado, "[Coro]", acordes naranja en negrita en el renglón de arriba de
// la letra), y entra a la base como cualquier Word importado: mismo id que tenía (n-…), en import-estado.json y en
// cancionero.json. La próxima importación la lee del Word como a las demás.
// El Dueño autorizó (01-12-2026) que se escriba en la carpeta "Letra y Acordes" real que usa PRUEBA: lo que se aprueba
// son canciones reales.
// Intérprete, tono original y BPM de la carga van a datos-canciones.json (como un ✎), así no se pierden al reimportar.

const DOCX_CT_ = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const DOCX_RELS_ = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';

/**
 * Texto (formato de los Word) → blob .docx, con el formato de los Word actuales (medido en los de Songs, 01-12-2026):
 * Times New Roman; título centrado en 16 pt; letra y títulos de parte en 9 pt (como los originales; 10,5 hasta el 14-12-2026), gris oscuro (212121), sin negrita;
 * renglones de acordes en negrita y naranja (FF7700); renglones pegados (sin espacio después) y márgenes de 1,27 cm.
 */
function docxDe_(texto, nombre, neg) {
  const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const TNR = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
  const R = String(texto).replace(/\r/g, '').split('\n');
  const run = (t, ac, sz) => '<w:r><w:rPr>' + TNR + (ac ? '<w:b/><w:bCs/><w:color w:val="FF7700"/>' : '<w:color w:val="212121"/>') +
    '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/><w:lang w:val="es-AR"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  const esAc = l => !/^\s*\[/.test(l) && !!l.trim() && chordy_(l);
  const ps = R.map((l, i) => {
    const tit = i === 0, ac = !tit && (neg ? neg.has(i) : esAc(l)), titulo = !tit && /^\s*\[/.test(l) && !melodia_(l);
    // Título con acordes al lado ("[Intro] Eb Ab | Fm7 (Sube a E)"): el título normal y los acordes en naranja.
    let rs = '';
    if (!l) rs = '';
    else if (tit) rs = run(l, false, 32);
    else if (titulo) {
      const m = /^(\s*(?:\[[^\]]*\]\s*(?:[xX×]\d+)?\s*)+)(.*?)(\s*\((?:sube|baja)[^)]*\))?$/i.exec(l);
      rs = m && m[2].trim() && chordy_(m[2]) ? run(m[1], false, 18) + run(m[2], true, 18) + (m[3] ? run(m[3], false, 18) : '') : run(l, false, 18);
    } else rs = run(l, ac, 18);
    // Un renglón de acordes no se separa de su letra al cambiar de hoja, ni un título de lo que le sigue (keepNext).
    const sigue = !tit && (ac || titulo) && R[i + 1] && R[i + 1].trim();
    const ppr = '<w:pPr>' + (tit ? '<w:jc w:val="center"/>' : (sigue ? '<w:keepNext/>' : '') + '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>') + '</w:pPr>';
    return '<w:p>' + ppr + rs + '</w:p>';
  }).join('');
  const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + ps +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const z = Utilities.zip([Utilities.newBlob(DOCX_CT_, 'application/xml', '[Content_Types].xml'), Utilities.newBlob(DOCX_RELS_, 'application/xml', '_rels/.rels'),
    Utilities.newBlob(doc, 'application/xml', 'word/document.xml')], nombre);
  return z.setContentType(DOCX).setName(nombre);
}

/** Tono para el nombre y el primer renglón: "Eb" o, si modula, sus tonos una sola vez, como en los Word ("Eb-E"; v364: no "F#-A-F#-A"). */
const tonoWord_ = s => (s.tonos && s.tonos.length > 1 ? [...new Set(s.tonos)].join('-') : s.tono) || 'C';
const INSTR_RE_ = /^\s*\[\s*(intro|introducci[oó]n|inter|interludio|instrumental|final|outro)\b[^\]]*\]\s*(?:[xX×]\d+)?\s*$/i;

/**
 * Texto del Word (pedidos del Dueño, 01-12-2026):
 * - primer renglón "Título [Tono]", con la secuencia si modula ("Cara a cara [Eb-E]");
 * - Intro, Inter y Final con los acordes al lado del título ("[Intro] Eb Ab | Fm7"), como en los Word;
 * - en la parte que cambia de tono, "(Sube a E)" o "(Baja a D)" después del título, como en los Word.
 */
function textoParaWord_(c) {
  let R = String(c.texto || '').replace(/\r/g, '').split('\n');
  const i0 = R.findIndex(l => l.trim());
  const tit = (c.song.titulo || c.datos.titulo || 'Canción nueva').replace(/[\[\]]/g, '').trim();
  const primera = tit + ' [' + tonoWord_(c.song) + ']';
  if (i0 < 0) R.unshift(primera); else { R = R.slice(i0); R[0] = primera; }
  // Intro / Inter / Final: sus renglones de solo acordes suben al lado del título.
  const out = [];
  for (let i = 0; i < R.length; i++) {
    const l = R[i];
    if (i > 0 && INSTR_RE_.test(l)) {
      let j = i + 1; const ac = [];
      while (j < R.length && R[j].trim() && !/^\s*\[/.test(R[j]) && chordy_(R[j])) ac.push(R[j++].trim());
      if (ac.length && !(j < R.length && R[j].trim() && !/^\s*\[/.test(R[j]) && !melodia_(R[j]))) { out.push(l.trimEnd() + ' ' + ac.join(' | ')); i = j - 1; continue; }
    }
    out.push(l);
  }
  R = out;
  // "(Sube a X)": los títulos del texto y las partes de la canción convertida van en el mismo orden.
  const secs = (c.song.lineas || []).filter(l => l.t === 'sec'), tits = [];
  R.forEach((l, i) => { if (i > 0 && /^\s*\[/.test(l) && !melodia_(l)) tits.push(i); });
  if (c.song.tonos && c.song.tonos.length > 1 && secs.length === tits.length) {
    let prev = c.song.tonos[0];
    tits.forEach((i, k) => {
      const t = secs[k].tono; if (!t || t === prev) return;
      if (!/\((?:sube|baja)/i.test(R[i])) R[i] = R[i].trimEnd() + ' (' + (intervalo_(prev, t) < 0 ? 'Baja' : 'Sube') + ' a ' + t + ')';
      prev = t;
    });
  }
  return R.join('\n');
}

/** Crea el Word de una carga aprobada y la registra como canción importada (dentro de todoONada_). Devuelve la canción. */
function wordDeCarga_(ig, c) {
  if (!ig.letrasId) throw apiError_('Falta configurar la carpeta "Letra y Acordes" de esta iglesia.', 'config');
  const carpeta = medir_('drive', () => DriveApp.getFolderById(ig.letrasId));
  // v245: cargada con acordes por carácter → el Word se arma desde sus líneas, cada acorde sobre su letra medido en Times
  // (como al editar, textoWordDeLineas_); los renglones de acordes van en negrita por índice. Si no, como antes.
  let texto, neg = null;
  if (c.song.deTexto) { const tw = textoWordDeLineas_(c.song.lineas); neg = new Set(tw.negrita.map(i => i + 1)); texto = '\n' + tw.texto; }
  else texto = textoParaWord_(c);
  const limpio = s => s.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
  const tit = limpio(c.song.titulo || 'Canción nueva'), tono = limpio(tonoWord_(c.song));
  let nombre = tit + ' [' + tono + '].docx';
  // Ya hay un Word con ese nombre (otra versión): se agrega el intérprete o un número.
  const existe = n => medir_('drive', () => carpeta.getFilesByName(n).hasNext());
  if (existe(nombre) && c.datos.interprete) nombre = tit + ' (' + limpio(c.datos.interprete) + ') [' + tono + '].docx';
  for (let k = 2; existe(nombre); k++) nombre = tit + ' ' + k + ' [' + tono + '].docx';
  if (neg) texto = tit + ' [' + tono + ']' + texto;   // el primer renglón, con el nombre ya decidido
  const f = medir_('word-crear', () => medir_('drive', () => carpeta.createFile(docxDe_(texto, nombre, neg))));
  alDeshacer_(() => f.setTrashed(true));   // v335: si después algo no se pudo guardar, el Word nuevo va a la papelera
  try {
    // Se convierte con los mismos párrafos que tiene el Word (sin volver a bajarlo ni leer la planilla: más rápido).
    const ps = texto.split('\n').map((l, i) => ({ runs: l ? [{ text: l, bold: neg ? neg.has(i) : i > 0 && !/^\s*\[/.test(l) && !!l.trim() && chordy_(l) }] : [] }));
    const r = cancionDe_(nombre, ps, c.id, {}, []);
    r.song.id = c.id;
    if (c.song.deTexto) copiarDeTexto_(r.song, c.song);   // v245: la canción sale de lo cargado, no del Word
    const datos = datos_(ig);
    const estado = leerJson_(datos, 'import-estado.json', { archivos: {}, canciones: {} });
    estado.canciones = estado.canciones || {}; estado.archivos = estado.archivos || {};
    estado.canciones[c.id] = r.song;
    estado.archivos[f.getId()] = { upd: f.getLastUpdated().getTime(), v: IMPORT_V, nombre, id: c.id, enPlanilla: r.enPlanilla, dudas: r.dudas, cambio: true };
    escribirJson_(datos, 'import-estado.json', estado);
    escribirJson_(subcarpeta_(datos, 'canciones'), c.id + '.json', r.song);
    const todas = leerJson_(datos, 'cancionero.json', []).filter(s => s.id !== c.id).concat([r.song]).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
    escribirJson_(datos, 'cancionero.json', todas);
    // Datos de la carga (intérprete, tono original, BPM): solo los que no tenga ya.
    const d = leerJson_(datos, 'datos-canciones.json', {}), x = d[c.id] || { cambios: [] };
    const val = { interprete: c.datos.interprete || '', tonoOriginal: c.datos.tono || '', bpm: c.datos.bpm || null,
      link: linkYoutube_(c.datos.link), spotify: linkSpotify_(c.datos.link) };
    let hay = false;
    CAMPOS_DATOS_.forEach(k => { if (val[k] && x[k] === undefined) { x[k] = val[k]; hay = true;
      if (esCampoLink_(k) && c.email) { x.duenos = x.duenos || {}; x.duenos[k] = { e: c.email, n: c.nombre || '' }; } } });   // el link queda a nombre de quien la cargó
    if (hay) { d[c.id] = x; escribirJson_(datos, 'datos-canciones.json', d); cacheDel_(ck_(ig, 'datos-canciones')); }
    cacheDel_(ck_(ig, 'cancionero')); cacheDel_(ck_(ig, 'reuniones'));   // v216: las reuniones llevan las partes al día con la canción
    c.word = { id: f.getId(), nombre };
    return conDatos_(r.song, d);
  } catch (e) {
    throw apiError_('No se pudo leer el Word generado: ' + (e && e.message || e), 'word');
  }
}
