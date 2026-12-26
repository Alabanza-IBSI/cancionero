// PDF de la reunión en el Drive (13-12-2026, pedido por el Dueño): como los que armaba a mano, el Word de cada canción
// uno detrás del otro. Al registrarse la reunión (pasa al Registro) se encola y un activador lo arma al minuto (afuera
// del candado y de la lectura que la registró). Cada canción en el tono de la reunión: si hay un Word en ese tono va
// tal cual; si no, el Word transportado con docxDe_ (mismo armado que al aprobar). Todo se junta en un solo .docx,
// cada canción en hoja nueva; Google lo convierte a PDF. Los Word originales no se tocan (solo se leen).
// Carpeta: <carpeta de "Letra y Acordes">/Reuniones/Domingos | Sábados | Otros días, según la FECHA.

/** Carpeta según la fecha y nombre de la reunión con su fecha DD-MM-AAAA (v321), el mismo en el Drive y al imprimir: "Domingo 13-12-2026";
 *  "Bautismo" → "Bautismo - 13-12-2026"; si el nombre ya trae la fecha entera, el nombre tal cual. Sin APIs: se prueba con Node. */
function pdfCarpetaYNombre_(fecha, nombre) {
  const [y, m, d] = String(fecha).split('-').map(Number), w = new Date(y, m - 1, d).getDay(), dia = DIAS_[w];
  const dd = n => String(n).padStart(2, '0'), f = dd(d) + '-' + dd(m) + '-' + y;
  const sin = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  let n = String(nombre || '');
  if (/GMT|\d{1,2}:\d{2}:\d{2}/.test(n)) n = '';     // nombre que Hojas convirtió en fecha con hora
  n = n.replace(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g, (x, a, b, c) => dd(a) + '-' + dd(b) + '-' + c);
  const entera = /\b\d\d-\d\d-\d{4}\b/.test(n);
  n = (entera ? n : n.replace(/\b\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2})?\b/g, ' ')).replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  const solo = !n || DIAS_.some(x => sin(x) === sin(n));
  return { carpeta: w === 0 ? 'Domingos' : w === 6 ? 'Sábados' : 'Otros días', nombre: entera ? n : solo ? dia + ' ' + f : n + ' - ' + f };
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

/** Junta los .docx en uno: el paquete (estilos) de un Word original si hay; cada canción desde una hoja nueva, siempre A4.
 *  Devuelve { docx, hojas } (hojas: las que tiene que ocupar según la cuenta; res: resguardo del alto, ver pdfDeDocs_). */
function pdfUnir_(docs, res) {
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
  const estilos = files => { const e = files.find(f => f.getName() === 'word/styles.xml'); return e ? e.getDataAsString('UTF-8') : ''; };
  let hojas = 0;
  const todo = Z.map((f, k) => { const h = pdfEnUnaHoja_(conExtra(pdfLimpiar_(cuerpo(xmlDe(f)), estilos(f)), docs[k].extra), res); hojas += h.hojas; return k ? hojaNueva(h.cuerpo) : h.cuerpo; }).join('');
  const a = base.indexOf('>', base.indexOf('<w:body')) + 1, z = base.lastIndexOf('</w:body>');
  // Los prefijos (w14:, wp14:…) que usa cada Word, declarados en la raíz: si la base es un Word que armó la app (solo w:)
  // y otro es de Word, Google rechazaba el documento ("Bad Request"; v233).
  const raiz = base.slice(0, base.indexOf('>', base.indexOf('<w:document')) + 1), ns = {};
  Z.forEach(f => { const x = xmlDe(f), r = x.slice(x.indexOf('<w:document'), x.indexOf('>', x.indexOf('<w:document')));
    (r.match(/xmlns:\w+="[^"]*"/g) || []).forEach(d => { const k = d.split('=')[0]; if (raiz.indexOf(k + '=') < 0) ns[k] = d; }); });
  const raizNs = Object.keys(ns).length ? raiz.replace('<w:document', '<w:document ' + Object.values(ns).join(' ')) : raiz;
  const doc = raizNs + base.slice(raiz.length, a) + todo + PDF_HOJA_ + base.slice(z);
  const files = Z[bi].map(f => f.getName() === 'word/document.xml' ? Utilities.newBlob(doc, 'application/xml', 'word/document.xml') : f);
  return { docx: Utilities.zip(files, 'reunion.docx').setContentType(DOCX), hojas };
}

// ---- Una hoja por canción (26-12-2026, el Dueño) ----
// Todo sobre la copia que va al PDF: el Word no se toca. Primero se sacan los espacios de más (pdfLimpiar_); si no entra, se
// achica la letra de esa canción de a medio punto hasta 8 pt (pdfEnUnaHoja_); si ni así, sigue en otra hoja.
const PDF_HOJA_ = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="567" w:right="720" w:bottom="720" w:left="720" w:header="283" w:footer="283" w:gutter="0"/></w:sectPr>';
const PDF_ALTO_ = (16838 - 567 - 720) / 20, PDF_ANCHO_ = (11906 - 1440) / 20;   // pt útiles
const PDF_HUECO_ = 120, PDF_MIN_ = 16;   // entre partes: 6 pt; letra mínima: 8 pt (en medios puntos)
const PDF_P_ = /<w:p(?: [^>]*)?\/>|<w:p(?: [^>]*)?>[\s\S]*?<\/w:p>/g, PDF_R_ = /<w:r(?: [^>]*)?>[\s\S]*?<\/w:r>/g;
const pdfTexto_ = p => (p.match(/<w:t(?: [^>]*)?>[^<]*/g) || []).map(x => x.replace(/^[^>]*>/, '')).join('');

/** Tamaño de letra (medios puntos) de un estilo del Word, con los que hereda; sin estilo, el normal. */
function pdfTamanos_(xml) {
  const E = {}; let normal = '';
  (xml.match(/<w:style [^>]*[^>\/]>[\s\S]*?<\/w:style>/g) || []).forEach(s => { const id = (/w:styleId="([^"]*)"/.exec(s) || [])[1];
    E[id] = { sz: +(/<w:sz w:val="(\d+)"/.exec(s) || [])[1] || 0, de: (/<w:basedOn w:val="([^"]*)"/.exec(s) || [])[1] };
    if (/^<w:style [^>]*w:type="paragraph"[^>]*w:default="1"|^<w:style [^>]*w:default="1"[^>]*w:type="paragraph"/.test(s)) normal = id; });
  const def = +(/<w:docDefaults>[\s\S]*?<w:sz w:val="(\d+)"[\s\S]*?<\/w:docDefaults>/.exec(xml) || [])[1] || 20;
  const propio = id => { for (let n = 0; E[id] && n < 10; n++) { if (E[id].sz) return E[id].sz; id = E[id].de; } return 0; };
  return { propio, normal: propio(normal) || def };
}
/** Pone un elemento en un pPr o rPr en su lugar (antes de los que van después según el formato); saca el que hubiera. */
function pdfPoner_(pr, quitar, nuevo, despues) {
  pr = pr.replace(quitar, ''); const i = pr.search(despues);
  return i < 0 ? pr + nuevo : pr.slice(0, i) + nuevo + pr.slice(i);
}
/**
 * Saca los espacios de más: nada antes del nombre de la canción; el mismo hueco chico antes de cada título de parte, tenga o no
 * contenido la anterior (v321); ningún renglón vacío debajo del título; los demás, uno chico (como espacio antes del que sigue). Los "_" de
 * alineación pasan a un espacio del mismo ancho (U+2002, medio cuadratín como el "_" en Times): los acordes no se corren.
 * Los saltos de página y secciones del Word se sacan. Deja el tamaño de letra escrito en cada pedazo de texto.
 */
function pdfLimpiar_(cuerpo, estilos) {
  const T = pdfTamanos_(estilos || '');
  const c = cuerpo.replace(/<w:lastRenderedPageBreak\/>|<w:br w:type="page"\/>|<w:pageBreakBefore(?: [^>]*)?\/>/g, '').replace(/<w:sectPr[\s\S]*?<\/w:sectPr>/g, '')
    .replace(/(<w:t(?: [^>]*)?>)([^<]*)/g, (m, a, x) => a + x.replace(/_/g, ' '));
  const raro = /<w:(?:tbl|txbxContent|sdt)[ >]/.test(c);   // tablas y cuadros: sus renglones vacíos hacen falta
  let antes = 'inicio', hueco = false;
  return c.replace(PDF_P_, p => {
    const tx = pdfTexto_(p), vacio = !tx.trim() && !/<w:(?:drawing|pict|object)[ >]/.test(p);
    if (vacio && !raro) { hueco = true; return ''; }
    const titulo = /^\s*\[/.test(tx), arriba = antes === 'nombre' || (antes !== 'inicio' && titulo) || (hueco && antes === 'texto') ? PDF_HUECO_ : 0;
    antes = antes === 'inicio' ? 'nombre' : titulo ? 'parte' : 'texto'; hueco = false;
    if (/^<w:p(?: [^>]*)?\/>$/.test(p)) return p;
    const m = /^(<w:p(?: [^>]*)?>)(?:<w:pPr>([\s\S]*?)<\/w:pPr>|<w:pPr\/>)?([\s\S]*)$/.exec(p);
    const ppr = pdfPoner_(m[2] || '', /<w:(?:spacing|contextualSpacing)(?: [^>]*)?\/>/g, '<w:spacing w:before="' + arriba + '" w:beforeAutospacing="0" w:after="0" w:afterAutospacing="0" w:line="240" w:lineRule="auto"/>',
      /<w:(?:ind|mirrorIndents|suppressOverlap|jc|textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|rPr|pPrChange)[ \/>]/);
    const est = T.propio((/<w:pStyle w:val="([^"]*)"/.exec(ppr) || [])[1]) || T.normal;
    return m[1] + '<w:pPr>' + ppr + '</w:pPr>' + m[3].replace(PDF_R_, r => {
      if (/<w:sz w:val/.test(r)) return r;
      const sz = T.propio((/<w:rStyle w:val="([^"]*)"/.exec(r) || [])[1]) || est, q = /^(<w:r(?: [^>]*)?>)(?:<w:rPr>([\s\S]*?)<\/w:rPr>|<w:rPr\/>)?([\s\S]*)$/.exec(r);
      return q[1] + '<w:rPr>' + pdfPoner_(q[2] || '', /<w:szCs [^>]*\/>/g, '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>',
        /<w:(?:highlight|u|effect|bdr|shd|fitText|vertAlign|rtl|cs|em|lang|eastAsianLayout|specVanish|oMath|rPrChange)[ \/>]|<w14:/) + '</w:rPr>' + q[3];
    });
  });
}

// Ancho de cada letra en Times (milésimas del tamaño), del espacio (32) a "~" (126). Las de afuera cuentan como "a" u "o".
const PDF_ANCHOS_ = [250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541];
const PDF_ENT_ = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
/** Los renglones del cuerpo ya limpio: { arriba (pt), R: [{ x: texto, sz, n: negrita }] }. */
function pdfRenglones_(cuerpo) {
  return (cuerpo.match(PDF_P_) || []).map(p => ({ arriba: +(/w:before="(\d+)"/.exec(p) || [])[1] / 20 || 0,
    R: (p.match(PDF_R_) || []).map(r => ({ sz: +(/<w:sz w:val="(\d+)"/.exec(r) || [])[1] || 20, n: /<w:b\/>/.test(r),
      x: (r.match(/<w:t(?: [^>]*)?>[^<]*|<w:(?:br|cr)(?: [^>]*)?\/>|<w:tab\/>/g) || []).map(y => /^<w:t[ >]/.test(y) ? y.replace(/^[^>]*>/, '').replace(/&\w+;/g, e => PDF_ENT_[e] || 'a') : /tab/.test(y) ? '          ' : '\n').join('') })) }));
}
/** Letra de una canción a otro tamaño (medios puntos): todo en proporción, nada por debajo de 8 pt (salvo lo que ya lo estaba). */
const pdfEscala_ = (n, de, a) => a === de ? n : Math.max(Math.min(n, PDF_MIN_), Math.round(n * a / de));
/** Alto en pt con la letra pasada de `de` a `a`: renglón de 1,15 × la letra más grande, partiendo por palabras los que no entran. */
function pdfAlto_(L, de, a) {
  return L.reduce((alto, l) => {
    const mayor = Math.max(...l.R.map(r => pdfEscala_(r.sz, de, a)), 0) || a; let n = 1, x = 0, pal = 0;
    l.R.forEach(r => { const k = pdfEscala_(r.sz, de, a) / 2000 * (r.n ? 1.06 : 1);
      for (const ch of r.x.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
        if (ch === '\n') { n++; x = pal = 0; continue; }
        const w = ch === ' ' ? 500 : PDF_ANCHOS_[ch.charCodeAt(0) - 32] || 500;
        x += w * k; if (/\s/.test(ch)) { pal = 0; continue; }
        pal += w * k; if (x > PDF_ANCHO_ && x > pal) { n++; x = pal; }
      } });
    return alto + l.arriba + n * mayor / 2 * 1.15;
  }, 0);
}
/** { cuerpo, hojas, letra (pt) }. El tamaño de una canción es el que más se usa en ella. res: qué parte de la hoja se usa. */
function pdfEnUnaHoja_(cuerpo, res) {
  const L = pdfRenglones_(cuerpo), usa = {}, alto = PDF_ALTO_ * (res || 0.98);
  L.slice(1).forEach(l => l.R.forEach(r => { usa[r.sz] = (usa[r.sz] || 0) + r.x.trim().length; }));
  const de = +Object.keys(usa).sort((a, b) => usa[b] - usa[a])[0] || 18; let a = de;
  while (a > PDF_MIN_ && pdfAlto_(L, de, a) > alto) a--;
  return { cuerpo: a === de ? cuerpo : cuerpo.replace(/(<w:sz(?:Cs)? w:val=")(\d+)"/g, (m, b, n) => b + pdfEscala_(+n, de, a) + '"'),
    hojas: Math.max(1, Math.ceil(pdfAlto_(L, de, a) / alto)), letra: a / 2 };
}

/** Convierte los .docx en un PDF por un Documento de Google temporal (en la carpeta dada, o en Mi unidad), que se borra. La cuenta
 *  del alto es una estimación: si salen más hojas que las previstas, se arma de nuevo usando menos de cada hoja. */
function pdfDeDocs_(docs, nombre, carpetaId) {
  pdfBorrarTemporales_();
  let pdf;
  for (const res of [0.98, 0.91, 0.84]) {
    const u = pdfUnir_(docs, res); pdf = pdfConvertir_(u.docx, nombre, carpetaId);
    if (pdfHojas_(pdf) <= u.hojas) break;
  }
  return pdf;
}
const pdfHojas_ = pdf => Math.max(0, ...(pdf.getDataAsString('ISO-8859-1').match(/<<[^<>]*\/Type\s*\/Pages\b[^<>]*>>/g) || []).map(x => +(/\/Count\s+(\d+)/.exec(x) || [])[1] || 0));   // 0: no se pudo contar
const PDF_TMP_ = 'cancioneroTmp';   // marca de los Documentos temporales
function pdfConvertir_(docx, nombre, carpetaId) {
  const meta = { name: 'tmp ' + nombre, mimeType: 'application/vnd.google-apps.document', appProperties: { [PDF_TMP_]: 'pdf' } };
  if (carpetaId) meta.parents = [carpetaId];
  const g = Drive.Files.create(meta, docx, { fields: 'id', supportsAllDrives: true });
  try { return DriveApp.getFileById(g.id).getAs('application/pdf').setName(nombre + '.pdf'); }
  finally { try { Drive.Files.remove(g.id, { supportsAllDrives: true }); } catch (e) { DriveApp.getFileById(g.id).setTrashed(true); } }
}
/** Si Google cortó el motor a la mitad, el temporal no llegó a borrarse: se borran los marcados de hace más de 15 minutos (al armar
 *  otro PDF y en calentarCache). Solo ve los que creó el motor con esa marca. */
function pdfBorrarTemporales_() {
  try {
    const q = "appProperties has { key='" + PDF_TMP_ + "' and value='pdf' } and trashed = false and createdTime < '" + new Date(Date.now() - 15 * 60000).toISOString() + "'";
    (Drive.Files.list({ q, fields: 'files(id)', pageSize: 50 }).files || []).forEach(f => { try { Drive.Files.remove(f.id); } catch (e) { console.warn('tmp pdf', e && e.message); } });
  } catch (e) { console.warn('tmp pdf', e && e.message); }
}

/**
 * Imprimir, en cualquier aparato (v233 en el celular; v321 también en la PC): la app pide el PDF ya hecho en A4. Mismo armado que el de la reunión (Word en el tono pedido, una hoja por canción), sin guardarlo en el Drive:
 * vuelve en base64. b = { canciones: [ítems como los de una reunión, con extra "+½" opcional], fecha?, nombre }.
 * Con fecha, el nombre es el de la reunión ("Domingo 04-10-2026"); sin fecha, el que manda la app ("Nombre [Tono]").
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
