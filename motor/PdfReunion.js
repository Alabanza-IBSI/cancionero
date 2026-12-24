// PDF de la reunión en el Drive (13-12-2026, pedido por el Dueño): como los que armaba a mano, el Word de cada canción
// uno detrás del otro. Al registrarse la reunión (pasa al Registro) se encola y un activador lo arma al minuto (afuera
// del candado y de la lectura que la registró). Cada canción en el tono de la reunión: si hay un Word en ese tono va
// tal cual; si no, el Word transportado con docxDe_ (mismo armado que al aprobar). Todo se junta en un solo .docx,
// cada canción en hoja nueva; Google lo convierte a PDF. Los Word originales no se tocan (solo se leen).
// Carpeta: <carpeta de "Letra y Acordes">/Reuniones/Domingos | Sábados | Otros días, según la FECHA.

/** "2026-12-13", "Bautismo" → { carpeta: 'Domingos', nombre: 'Domingo 13-12 - Bautismo' }. Sin APIs: se prueba con Node. */
function pdfCarpetaYNombre_(fecha, nombre) {
  const [y, m, d] = String(fecha).split('-').map(Number), w = new Date(y, m - 1, d).getDay(), dia = DIAS_[w];
  const dd = n => String(n).padStart(2, '0'), base = dia + ' ' + d + '-' + dd(m);   // como los del Dueño: "Domingo 4-10", "Domingo 12-04"
  const sin = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  let n = String(nombre || '');
  if (/GMT|\d{1,2}:\d{2}:\d{2}/.test(n)) n = '';     // nombre que Hojas convirtió en fecha con hora
  n = n.replace(/\b\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?\b/g, ' ').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  const solo = !n || DIAS_.some(x => sin(x) === sin(n));
  return { carpeta: w === 0 ? 'Domingos' : w === 6 ? 'Sábados' : 'Otros días', nombre: solo ? base : base + ' - ' + n };
}

// ---- Transporte de las líneas (mismo criterio que transposer de js/music.js: nombre de la nota según el tono) ----
const PDF_SH_ = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], PDF_FL_ = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const PDF_LET_ = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], PDF_LPC_ = [0, 2, 4, 5, 7, 9, 11], PDF_PASO_ = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
function pdfNota_(pc, key) {
  const r = key.replace(/m$/, ''), L0 = PDF_LET_.indexOf(r[0]), t = tonoPc_(r);
  if (L0 < 0 || !t) return PDF_SH_[pc];
  const L = (L0 + PDF_PASO_[(pc - t.pc + 12) % 12]) % 7, acc = ((pc - PDF_LPC_[L]) % 12 + 18) % 12 - 6;
  const n = acc === 0 ? PDF_LET_[L] : acc === 1 ? PDF_LET_[L] + '#' : acc === -1 ? PDF_LET_[L] + 'b' : null;
  return !n || /^(E#|B#|Cb|Fb)$/.test(n) ? (NOMBRE_MAY_[pc].length === 1 ? NOMBRE_MAY_[pc] : (acc > 0 ? PDF_SH_[pc] : PDF_FL_[pc])) : n;
}
/** Texto de acordes transportado sh semitonos al tono key; las palabras ("(la 4ta vez)") quedan como están. */
function pdfAcordes_(text, sh, key) {
  const nota = n => { const k = tonoPc_(n); return k ? pdfNota_((k.pc + sh + 120) % 12, key) : n; };
  const acorde = c => c.replace(/^([(\[{]*)([A-G][#b]?)/, (m, p, r) => p + nota(r)).replace(/\/([A-G][#b]?)/, (m, r) => '/' + nota(r));
  const pza = p => { const m = /^([(\[{\/]*)(.*?)([)\]}\/,.]*)$/.exec(p); return CH_RE.test(m[2]) ? m[1] + acorde(m[2]) + m[3] : p; };
  return String(text).replace(/\S+/g, tok => tok.split(/([-–|])/).map(pza).join(''));
}
function pdfLineasEn_(lineas, sh, key) {
  if (!sh) return lineas;
  return lineas.map(l => l.t === 'pair' ? Object.assign({}, l, { segs: l.segs.map(([c, t]) => [c ? pdfAcordes_(c, sh, key) : c, t]) })
    : l.t === 'ch' || l.t === 'mix' ? Object.assign({}, l, { v: pdfAcordes_(l.v, sh, key) }) : l);
}

// ---- Armado ----
const pdfTonoNombre_ = n => ((/\[([^\]]+)\]\s*(?:\.docx)?$/i.exec(n) || [])[1] || '').replace(/\s/g, '');

/** Un .docx por canción de la reunión, en orden: { blob, original } (original = Word tal cual, con sus estilos). */
function pdfDocxs_(ig, r) {
  const songs = {}; cancionero_(ig).forEach(s => { songs[s.id] = s; });
  const est = leerJson_(datos_(ig), 'import-estado.json', { archivos: {} }).archivos || {};
  const W = Object.keys(est).filter(f => est[f] && est[f].nombre && !est[f].error).map(f => ({ fid: f, id: est[f].id, nombre: est[f].nombre }));
  const out = [];
  itemsPlanos_(ig, r).forEach(it => {
    const s = songs[it.id]; if (!s || !s.lineas) return;
    const tonos = String(it.tono || '').split('→').filter(Boolean), t0 = tonos[0] || s.tono;
    const propio = W.find(w => w.id === s.id), base = propio ? partesNombreWord_(propio.nombre).base : s.titulo;
    const quiere = (tonos.length ? tonos : [s.tono]).join('-');
    const w = W.find(x => x.id === s.id && pdfTonoNombre_(x.nombre) === quiere) ||
      W.find(x => norm_(partesNombreWord_(x.nombre).base) === norm_(base) && pdfTonoNombre_(x.nombre) === quiere);
    if (w) { try { const f = DriveApp.getFileById(w.fid); if (!f.isTrashed()) { out.push({ blob: f.getBlob(), original: true, extra: it.extra }); return; } } catch (e) {} }
    let sh = ((tonoPc_(t0) || { pc: 0 }).pc - (tonoPc_(s.tono) || { pc: 0 }).pc + 12) % 12; if (sh > 6) sh -= 12;
    const key = tonoMas_(s.tono, sh), tw = textoWordDeLineas_(pdfLineasEn_(s.lineas, sh, key));
    const tt = (s.tonos && s.tonos.length > 1 ? s.tonos.map(t => tonoMas_(t, sh)).join('-') : key);
    out.push({ blob: docxDe_(base + ' [' + tt + ']\n' + tw.texto, base + '.docx', new Set(tw.negrita.map(i => i + 1))), original: false, extra: it.extra });
  });
  return out;
}

/** Junta los .docx en uno: el paquete (estilos) de un Word original si hay; cada canción desde una hoja nueva. */
function pdfUnir_(docs) {
  const xmlDe = files => files.find(f => f.getName() === 'word/document.xml').getDataAsString('UTF-8');
  const Z = docs.map(d => Utilities.unzip(d.blob.setContentType('application/zip')));
  const bi = Math.max(0, docs.findIndex(d => d.original)), base = xmlDe(Z[bi]);
  const cuerpo = x => { const a = x.indexOf('>', x.indexOf('<w:body')) + 1, z = x.lastIndexOf('</w:body>'), s = x.lastIndexOf('<w:sectPr', z);
    return x.slice(a, s > a ? s : z); };
  const hojaNueva = b => b.replace(/<w:p(?=[ >])[^>]*>(<w:pPr>(?:<w:pStyle [^>]*\/>)?)?/, (m, ppr) =>
    ppr ? m + '<w:pageBreakBefore/>' : m + '<w:pPr><w:pageBreakBefore/></w:pPr>');
  // Tono personal (imprimir a pedido): "(+½)" al final del título, con el formato de su último pedazo de texto.
  const conExtra = (b, x) => !x ? b : b.replace(/<\/w:p>/, m => { const p = b.slice(0, b.indexOf(m)), rp = (p.match(/<w:rPr>[\s\S]*?<\/w:rPr>/g) || ['']).pop();
    return '<w:r>' + rp + '<w:t xml:space="preserve"> (' + String(x).replace(/[<>&]/g, '') + ')</w:t></w:r>' + m; });
  const todo = Z.map((f, k) => { const c = pdfEnUnaHoja_(conExtra(cuerpo(xmlDe(f)), docs[k].extra)); return k ? hojaNueva(c) : c; }).join('');
  const a = base.indexOf('>', base.indexOf('<w:body')) + 1, z = base.lastIndexOf('</w:body>'), s = base.lastIndexOf('<w:sectPr', z);
  // Los prefijos (w14:, wp14:…) que usa cada Word, declarados en la raíz: si la base es un Word que armó la app (solo w:)
  // y otro es de Word, Google rechazaba el documento ("Bad Request"; v233).
  const raiz = base.slice(0, base.indexOf('>', base.indexOf('<w:document')) + 1), ns = {};
  Z.forEach(f => { const x = xmlDe(f), r = x.slice(x.indexOf('<w:document'), x.indexOf('>', x.indexOf('<w:document')));
    (r.match(/xmlns:\w+="[^"]*"/g) || []).forEach(d => { const k = d.split('=')[0]; if (raiz.indexOf(k + '=') < 0) ns[k] = d; }); });
  const raizNs = Object.keys(ns).length ? raiz.replace('<w:document', '<w:document ' + Object.values(ns).join(' ')) : raiz;
  const doc = raizNs + base.slice(raiz.length, a) + todo + base.slice(s > a ? s : z);
  const files = Z[bi].map(f => f.getName() === 'word/document.xml' ? Utilities.newBlob(doc, 'application/xml', 'word/document.xml') : f);
  return Utilities.zip(files, 'reunion.docx').setContentType(DOCX);
}

/**
 * Una hoja por canción, siempre (14-12-2026): si el cuerpo no entra en una A4 (márgenes de 1,27 cm), se achica la letra
 * (w:sz) en proporción y el interlineado de los renglones con alto fijo. Solo en la copia que va al PDF: el Word no se toca.
 * shortcut: el alto se estima (renglón ≈ 1,15 × letra, más el espacio después; largos que se parten por ~0,45 em por letra);
 * si alguna vez sale una segunda hoja, bajar PDF_ALTO_.
 */
const PDF_ALTO_ = (16838 - 1440) / 20 * 0.96, PDF_ANCHO_ = (11906 - 1440) / 20;   // pt útiles, con 4 % de resguardo
function pdfAlto_(cuerpo, f) {
  let alto = 0;
  (cuerpo.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g) || []).forEach(p => {
    const sz = Math.max(0, ...(p.match(/<w:sz w:val="(\d+)"/g) || []).map(x => +/\d+/.exec(x)[0])) || 22;
    const tx = (p.match(/<w:t[^>]*>[^<]*/g) || []).map(t => t.replace(/<w:t[^>]*>/, '')).join('');
    const pt = sz / 2 * f, lineas = Math.max(1, Math.ceil(tx.length * pt * 0.45 / PDF_ANCHO_));
    const after = +((/w:after="(\d+)"/.exec(p) || [])[1] || 0) / 20;
    const min = +((/w:line="(\d+)"\s+w:lineRule="(?:atLeast|exact)"/.exec(p) || [])[1] || 0) / 20 * f;   // alto mínimo del renglón
    alto += lineas * Math.max(pt * 1.15, min) + after;
  });
  return alto;
}
function pdfEnUnaHoja_(cuerpo) {
  if (pdfAlto_(cuerpo, 1) <= PDF_ALTO_) return cuerpo;
  let f = 1; while (f > 0.4 && pdfAlto_(cuerpo, f) > PDF_ALTO_) f -= 0.02;
  return cuerpo.replace(/(<w:sz(?:Cs)? w:val=")(\d+)"/g, (m, a, n) => a + Math.max(10, Math.floor(n * f)) + '"')
    .replace(/(w:line=")(\d+)("\s+w:lineRule="(?:exact|atLeast)")/g, (m, a, n, b) => a + Math.floor(n * f) + b);
}

/** Convierte los .docx en un PDF por un Documento de Google temporal (en la carpeta dada, o en Mi unidad), que se borra. */
function pdfDeDocs_(docs, nombre, carpetaId) {
  const meta = { name: 'tmp ' + nombre, mimeType: 'application/vnd.google-apps.document' };
  if (carpetaId) meta.parents = [carpetaId];
  const g = Drive.Files.create(meta, pdfUnir_(docs), { fields: 'id', supportsAllDrives: true });
  try { return DriveApp.getFileById(g.id).getAs('application/pdf').setName(nombre + '.pdf'); }
  finally { try { Drive.Files.remove(g.id, { supportsAllDrives: true }); } catch (e) { DriveApp.getFileById(g.id).setTrashed(true); } }
}

/**
 * Imprimir desde el celular (v233): el diálogo de Chrome en Android arranca siempre en Carta, así que la app pide el PDF ya
 * hecho en A4. Mismo armado que el de la reunión (Word en el tono pedido, una hoja por canción), sin guardarlo en el Drive:
 * vuelve en base64. b = { canciones: [ítems como los de una reunión, con extra "+½" opcional], fecha?, nombre }.
 * Con fecha, el nombre es el de la reunión ("Domingo 4-10"); sin fecha, el que manda la app ("Nombre [Tono]").
 */
function pdfAPedido_(ig, b) {
  const canciones = (Array.isArray(b.canciones) ? b.canciones : []).slice(0, 40);
  if (!canciones.length) throw apiError_('No hay canciones para imprimir.', 'datos');
  const docs = pdfDocxs_(ig, { id: 'imprimir', canciones });
  if (!docs.length) throw apiError_('No se pudo armar el PDF de esas canciones.', 'datos');
  const nombre = b.fecha ? pdfCarpetaYNombre_(b.fecha, b.nombre).nombre : String(b.nombre || 'Cancionero').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 120);
  let pdf; try { pdf = pdfDeDocs_(docs, nombre, ''); } catch (e) { console.error(e && e.stack || e); throw apiError_('No se pudo armar el PDF (' + String(e && e.message || e).slice(0, 200) + ').', 'pdf'); }
  return { nombre: nombre + '.pdf', pdf: Utilities.base64Encode(pdf.getBytes()), canciones: docs.length };
}

/** Arma (o reemplaza, como versión nueva) el PDF de la reunión. Devuelve { id, nombre, carpeta, canciones }. */
function pdfDeReunion_(ig, r) {
  const docs = pdfDocxs_(ig, r);
  if (!docs.length) return null;
  const { carpeta, nombre } = pdfCarpetaYNombre_(r.fecha, r.nombre);
  let raiz; try { raiz = DriveApp.getFolderById(ig.letrasId).getParents().next(); } catch (e) { raiz = DriveApp.getFolderById(ig.rootId); }
  const reu = subcarpeta_(raiz, 'Reuniones');
  const dest = buscarSubcarpeta_(reu, carpeta) || (carpeta === 'Sábados' && buscarSubcarpeta_(reu, 'Sabados')) || reu.createFolder(carpeta);   // si ya hay "Sabados", esa
  const pdf = pdfDeDocs_(docs, nombre, dest.getId());
  const marca = 'reunion:' + r.id, it = dest.getFiles();
  let ya = null; while (it.hasNext() && !ya) { const f = it.next(); if (f.getDescription() === marca && !f.isTrashed()) ya = f; }
  let id;
  if (ya) { id = ya.getId(); Drive.Files.update({ name: nombre + '.pdf' }, id, pdf, { supportsAllDrives: true }); }   // versión nueva del mismo archivo
  else { const f = dest.createFile(pdf); f.setDescription(marca); id = f.getId(); }
  return { id, nombre: nombre + '.pdf', carpeta, canciones: docs.length };
}

// ---- Cola: registrar no espera al PDF ----
const PDF_COLA_ = 'pdfCola';
function encolarPdf_(ig, r) {
  try {
    const P = PropertiesService.getScriptProperties(), c = JSON.parse(P.getProperty(PDF_COLA_) || '[]');
    if (!c.some(x => x.root === ig.rootId && x.id === r.id)) c.push({ root: ig.rootId, id: r.id });
    P.setProperty(PDF_COLA_, JSON.stringify(c));
    if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'pdfsPendientes')) ScriptApp.newTrigger('pdfsPendientes').timeBased().after(60 * 1000).create();
  } catch (e) { console.error('encolarPdf', e && e.stack || e); }   // nunca hace fallar el registro
}
/** Lo corre el activador de un solo uso: arma los PDF encolados. */
function pdfsPendientes() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'pdfsPendientes').forEach(t => ScriptApp.deleteTrigger(t));
  const P = PropertiesService.getScriptProperties(), c = JSON.parse(P.getProperty(PDF_COLA_) || '[]');
  P.deleteProperty(PDF_COLA_);
  c.forEach(x => { try { const ig = iglesia_(x.root), r = reunionesTodas_(ig).find(y => y.id === x.id && !y.borrada); if (r) pdfDeReunion_(ig, r); }
    catch (e) { console.error('pdfReunion', x.id, e && e.stack || e); } });
}
