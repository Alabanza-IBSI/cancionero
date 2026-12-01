// Word al aprobar (fase 8, SPEC §13.4): la canción aprobada se guarda como .docx en "Letra y Acordes", con el formato
// de los Word actuales ("Título [Tono]" en el primer renglón, "[Coro]" en negrita, acordes en el renglón de arriba de
// la letra), y entra a la base como cualquier Word importado: mismo id que tenía (n-…), en import-estado.json y en
// cancionero.json. La próxima importación la lee del Word como a las demás.
// Lautaro autorizó (01-12-2026) que se escriba en la carpeta "Letra y Acordes" real que usa PRUEBA: lo que se aprueba
// son canciones reales.
// Intérprete, tono original y BPM de la carga van a datos-canciones.json (como un ✎), así no se pierden al reimportar.

const DOCX_CT_ = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const DOCX_RELS_ = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';

/** Texto (formato de los Word) → blob .docx. Fuente de ancho fijo para que los acordes queden sobre su sílaba. */
function docxDe_(texto, nombre) {
  const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const R = String(texto).replace(/\r/g, '').split('\n');
  const ps = R.map((l, i) => {
    const b = i === 0 || /^\s*\[/.test(l);
    const rpr = '<w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>' + (b ? '<w:b/>' : '') + '<w:sz w:val="22"/></w:rPr>';
    return '<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>' + (l ? '<w:r>' + rpr + '<w:t xml:space="preserve">' + x(l) + '</w:t></w:r>' : '') + '</w:p>';
  }).join('');
  const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + ps +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const z = Utilities.zip([Utilities.newBlob(DOCX_CT_, 'application/xml', '[Content_Types].xml'), Utilities.newBlob(DOCX_RELS_, 'application/xml', '_rels/.rels'),
    Utilities.newBlob(doc, 'application/xml', 'word/document.xml')], nombre);
  return z.setContentType(DOCX).setName(nombre);
}

/** Primer renglón "Título [Tono]" con el título y el tono de la canción convertida. */
function textoParaWord_(c) {
  const R = String(c.texto || '').replace(/\r/g, '').split('\n'), i0 = R.findIndex(l => l.trim());
  const tit = (c.song.titulo || c.datos.titulo || 'Canción nueva').replace(/[\[\]]/g, '').trim(), tono = c.song.tono || 'C';
  const primera = tit + ' [' + tono + ']';
  if (i0 < 0) R.unshift(primera); else R[i0] = primera;
  return R.join('\n').replace(/^\s*\n/, '');
}

/** Crea el Word de una carga aprobada y la registra como canción importada. Devuelve la canción. */
function wordDeCarga_(ig, c) {
  if (!ig.letrasId) throw apiError_('Falta configurar la carpeta "Letra y Acordes" de esta iglesia.', 'config');
  const carpeta = DriveApp.getFolderById(ig.letrasId), texto = textoParaWord_(c);
  const limpio = s => s.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
  const tit = limpio(c.song.titulo || 'Canción nueva'), tono = limpio(c.song.tono || 'C');
  let nombre = tit + ' [' + tono + '].docx';
  // Ya hay un Word con ese nombre (otra versión): se agrega el intérprete o un número.
  const existe = n => carpeta.getFilesByName(n).hasNext();
  if (existe(nombre) && c.datos.interprete) nombre = tit + ' (' + limpio(c.datos.interprete) + ') [' + tono + '].docx';
  for (let k = 2; existe(nombre); k++) nombre = tit + ' ' + k + ' [' + tono + '].docx';
  const f = carpeta.createFile(docxDe_(texto, nombre));
  try {
    // Se lee como cualquier Word importado: así queda igual a como la va a ver la próxima importación.
    const ps = compactar_(leerDocx_(f.getBlob()));
    const r = cancionDe_(nombre, ps, c.id, catalogo_(ig), []);
    r.song.id = c.id;
    const datos = datos_(ig);
    const estado = leerJson_(datos, 'import-estado.json', { archivos: {}, canciones: {} });
    estado.canciones = estado.canciones || {}; estado.archivos = estado.archivos || {};
    estado.canciones[c.id] = r.song;
    estado.archivos[f.getId()] = { upd: f.getLastUpdated().getTime(), v: CONV_V, nombre, id: c.id, enPlanilla: r.enPlanilla, dudas: r.dudas, cambio: true };
    escribirJson_(datos, 'import-estado.json', estado);
    escribirJson_(subcarpeta_(datos, 'canciones'), c.id + '.json', r.song);
    const todas = leerJson_(datos, 'cancionero.json', []).filter(s => s.id !== c.id).concat([r.song]).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
    escribirJson_(datos, 'cancionero.json', todas);
    // Datos de la carga (intérprete, tono original, BPM): solo los que no tenga ya.
    const d = leerJson_(datos, 'datos-canciones.json', {}), x = d[c.id] || { cambios: [] };
    const val = { interprete: c.datos.interprete || '', tonoOriginal: c.datos.tono || '', bpm: c.datos.bpm || null };
    let hay = false;
    CAMPOS_DATOS_.forEach(k => { if (val[k] && x[k] === undefined) { x[k] = val[k]; hay = true; } });
    if (hay) { d[c.id] = x; escribirJson_(datos, 'datos-canciones.json', d); cacheDel_(ck_(ig, 'datos-canciones')); }
    cacheDel_(ck_(ig, 'cancionero'));
    c.word = { id: f.getId(), nombre };
    return conDatos_(r.song, d);
  } catch (e) {
    try { f.setTrashed(true); } catch (e2) { /* queda el Word; la próxima importación lo toma */ }
    throw apiError_('No se pudo leer el Word generado: ' + (e && e.message || e), 'word');
  }
}
