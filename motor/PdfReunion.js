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
/** El bajo de un acorde, con el nombre que le toca según la raíz (v365, el Dueño): "E/Gb" → "E/F#", "C#/Eb" → "C#/D#". Sin cambio (null) si es el
 *  semitono de arriba, la quinta de un aumentado o si quedaría E#, B#, Cb, Fb o una doble alteración. Igual en bajoDe de js/music.js. */
function pdfBajo_(raiz, pc, resto) {
  const t = (tonoPc_(raiz) || {}).pc, d = (pc - t + 12) % 12, L = (PDF_LET_.indexOf(raiz[0]) + (d === 6 && /dim|º|°|b5/.test(resto) ? 4 : PDF_PASO_[d])) % 7, a = ((pc - PDF_LPC_[L]) % 12 + 18) % 12 - 6, n = PDF_LET_[L] + (a === 1 ? '#' : a === -1 ? 'b' : '');
  return t == null || d === 1 || (d === 8 && /aug|\+|#5/.test(resto)) || Math.abs(a) > 1 || /^(E#|B#|Cb|Fb)$/.test(n) ? null : n;
}
/** Texto de acordes transportado sh semitonos al tono key (sin key: tal como está escrito, solo el bajo); las palabras ("(la 4ta vez)") quedan como están. */
function pdfAcordes_(text, sh, key) {
  const nota = n => { const k = tonoPc_(n); return k && key ? pdfNota_((k.pc + sh + 120) % 12, key) : n; };
  const acorde = c => { let raiz = ''; return c.replace(/^([(\[{]*)([A-G][#b]?)/, (m, p, r) => p + (raiz = nota(r))).replace(/\/(\(?)([A-G][#b]?)/, (m, p, r) => '/' + p + (raiz && pdfBajo_(raiz, (tonoPc_(r).pc + sh + 120) % 12, c) || nota(r))); };
  const pza = p => { const m = /^([(\[{\/]*)(.*?)([)\]}\/,.:]*)$/.exec(p); return CH_RE.test(m[2]) || CH_RE.test(m[2].replace(/\/?\([^()]*\)?$/, '')) ? m[1] + acorde(m[2]) + m[3] : p; };
  return String(text).replace(/\S+/g, tok => tok.split(/([-–|])/).map(pza).join(''));
}
/** El tono con el nombre anotado en la ficha (v358, igual que escrito() de js/app.js): "Db" → "C#" si la ficha dice C#; los demás, igual. */
function pdfEscrito_(s, t) {
  const k = tonoPc_(t), o = k && secuenciaTitulo_(s && s.tonoOriginal).find(x => { const y = tonoPc_(x); return y.pc === k.pc && y.menor === k.menor; });
  return o ? o.replace(/^(E#|B#|Fb|Cb)/, x => ({ 'E#': 'F', 'B#': 'C', Fb: 'E', Cb: 'B' })[x]) : t;
}
/** de: el tono en que están escritas; si key es el mismo con otro nombre, se nombran los acordes de nuevo. */
function pdfLineasEn_(lineas, sh, key, de) {
  if (!sh && (!de || key === de)) key = '';   // v365: queda como está escrita, menos el bajo de "E/Gb"
  return lineas.map(l => l.t === 'pair' ? Object.assign({}, l, { segs: l.segs.map(([c, t]) => [c ? pdfAcordes_(c, sh, key) : c, t]) })
    : l.t === 'ch' || l.t === 'mix' ? Object.assign({}, l, { v: pdfAcordes_(l.v, sh, key) }) : l);
}

// ---- Armado ----
const pdfTonoNombre_ = n => ((/\[([^\]]+)\]\s*(?:\.docx)?$/i.exec(n) || [])[1] || '').replace(/\s/g, '');

// ---- Lo que la reunión cambia y el modo Cantante (v322): la canción se arma con sus partes, con el criterio de la pantalla (sheetRows de js/app.js) ----
const PDF_INSTR_ = /^(intro|introducci[oó]n|inter|interludio|instrumental|solo|riff)\b/i, PDF_SUBA_ = /^\(?\s*(sube|baja|subida|bajada)\s+(?:a|al)\s+([A-G][#b]?m?)\s*\)?\.?$/i;
// "Inter para subir a A": el tono del título se transporta (igual que tituloTransportado de js/music.js).
const PDF_TONO_TIT_ = /((?:[Ss]u[bv]|SU[BV]|[Bb]aj|BAJ)[A-Za-zÁÉÍÓÚáéíóú]*\s+(?:(?:a|al|A|AL)\s+)?)([A-G][#b]?m?)(?![A-Za-z0-9#])/g;
// Indicación con acordes escrita entre la letra ("Subida a F: (Bb/C C)", "(Solo D)"): en Cantante no va. Una letra puede empezar con "A".
// Un renglón con letra nunca se borra (v338): "A" y "E" también son palabras ("A ti me rindo, A ti me rindo"), y con letra al lado no cuentan como acordes.
const pdfConAcordes_ = v => {
  const T = v.split(/[\s–\-,:()|]+|\/\//).filter(Boolean), ac = T.filter(x => /^[A-G][#b]?(?:m|maj|sus|add|dim)?\d*(?:\/[A-G][#b]?)?\.*$/.test(x));
  if (ac.every(x => /^[AE]\.*$/.test(x)) && T.some(x => !ac.includes(x) && /[a-zà-ÿ]{2}/i.test(x))) return false;
  return ac.length >= (/^\(.*\)$/.test(v) ? 1 : 2);
};
const pdfDins_ = L => (Array.isArray(L) ? L : []).map(t => String(t || '').trim().slice(0, 140)).filter(Boolean).slice(0, 20);
/** ¿La reunión le cambió algo a la canción respecto del Word? (orden, partes, tonos o acordes propios, dinámicas) */
function pdfPropio_(it, s) {
  const A = it.arr || [], B = bloques_(s.lineas);
  return it.tipo === 'medley' || !!pdfDins_(it.dinFin).length || (it.modulante != null && !!it.modulante !== !!s.modulante) ||
    A.some(p => p.din || pdfDins_(p.dinAntes).length || p.lineas || p.nueva || p.variante || p.tono || p.mostrar) ||
    (A.length > 0 && it.ordenPropio !== false && firmaArr_(A, B) !== firmaArr_(arrBase_(s), B));
}
/** Las partes del ítem con su tono, como tonosDelItem de js/music.js: { e, s, b, escrito, tono, sh, oculta, cambia, sig }. */
function pdfPartes_(it, songs) {
  const medley = it.tipo === 'medley', ids = medley ? (it.canciones || []).map(c => c.id) : [it.id], s0 = songs[ids[0]];
  const modul = medley || (it.modulante != null ? !!it.modulante : !!(s0 && s0.modulante)), B = {};
  ids.forEach(id => { if (songs[id]) B[id] = bloques_(songs[id].lineas); });
  const arr = (it.arr || []).length ? it.arr : [].concat(...ids.filter(id => B[id]).map(id => arrBase_(songs[id]).map(p => Object.assign({ cancion: id }, p))));
  let tocado = null, escrito = null, ant = null;
  const P = arr.map(e => { const id = medley ? e.cancion : it.id; return { e, id, s: songs[id], b: B[id] && e.src != null ? B[id][e.src] : null, B: B[id] }; }).filter(o => o.s);
  P.forEach(o => {
    o.nom = t => medley ? t : pdfEscrito_(o.s, t);
    const sec = o.b && o.b.sec; o.escrito = sec && sec.tono || o.s.tono; o.trans = !!(sec && sec.transicion);
    if (o.trans) { o.escrito = sec.destino || o.escrito; return; }
    o.tono = !modul ? it.tono || s0.tono : o.e.tono ? o.e.tono : tocado == null ? it.tono || o.escrito : o.id === ant && escrito ? tonoMas_(tocado, intervalo_(escrito, o.escrito)) : tocado;
    tocado = o.tono; escrito = o.escrito; ant = o.id;
  });
  let prev = null;
  P.forEach((o, k) => {
    const n = P.slice(k + 1).find(x => !x.trans);
    if (o.trans) { o.tono = n ? n.tono : prev ? prev.tono : o.escrito; o.oculta = !(o.e.mostrar || (n && prev && intervalo_(prev.tono, n.tono))); }
    o.sh = intervalo_(o.escrito, o.tono); if (o.trans) return;
    const cambia = !!n && intervalo_(o.tono, n.tono) !== 0;
    // [ ] = para modular: solo si la que sigue cambia de tono (o es la última); { } = para repetir: solo si queda igual.
    o.modula = modul && (!n || cambia || !!o.e.mostrar); o.shMod = n ? intervalo_(n.escrito, n.tono) : o.sh; o.repite = !cambia;
    o.sube = prev ? intervalo_(prev.tono, o.tono) : 0; prev = o;
  });
  return P;
}
/** Líneas de una parte en su tono, sin los acordes [ ] o { } que no van. */
function pdfLineasParte_(o, L) {
  const key = o.nom(o.sh ? tonoMas_(o.escrito, o.sh) : o.escrito), ver = { '[': o.modula !== false, '{': o.repite !== false };
  return L.map(l => {
    if (l.t !== 'pair' && l.t !== 'ch' && l.t !== 'mix') return l;
    if (!l.modula && !l.repite) return pdfLineasEn_([l], o.sh, key, o.escrito)[0];
    let g = '';   // el grupo puede abrir en un acorde y cerrar en otro
    const pasa = c => String(c).split(/(\[[^\]]*\]?|\{[^}]*\}?|[^\[\]{}]*[\]}])/).filter(Boolean).map(x => {
      const en = /^[\[{]/.test(x) ? x[0] : g; g = /[\]}]$/.test(x) ? '' : en;
      return en && !ver[en] ? '' : pdfAcordes_(x, en === '[' && o.shMod != null ? o.shMod : o.sh, key); }).join('');
    return l.t === 'pair' ? Object.assign({}, l, { segs: l.segs.map(([c, t]) => [c ? pasa(c) : c, t]) }) : Object.assign({}, l, { v: pasa(l.v).trimEnd() });
  }).filter(l => (l.t !== 'ch' && l.t !== 'mix') || l.v.trim());
}
/**
 * La canción (o el medley) armada con las partes de la reunión: { texto, negrita: Set, extras }, contando el título como renglón 0.
 * Músico: una parte repetida igual va solo con su título. Cantante: solo letra, las repetidas completas; una parte de solo acordes
 * va con su título y su (xN), sin acordes (v337). En los dos, el cambio de tono va con el título: "(Sube a X)" (Cantante, v339). extras: { renglón: { t, din, propio } }, lo que se agrega sin ser del Word (pdfExtras_).
 */
function pdfArmar_(titulo, it, songs, mus) {
  const R = [titulo], negrita = new Set(), extras = {}, vistas = {}, acInter = {}; let ant = null;
  const propio = (t, din) => { R.push('', ''); extras[R.length - 1] = { t, din, propio: true }; };
  const esAc = l => l.t === 'ch' || (l.t === 'mix' && l.at == null && !melodia_(l.v)), blanco = l => l.t === 'blank';
  const esIn = l => esAc(l) || (l.t === 'mix' && melodia_(l.v));   // v362: una Intro o Inter repetida lleva también la melodía, como en la pantalla
  pdfPartes_(it, songs).forEach(o => {
    const e = o.e; pdfDins_(e.dinAntes).forEach(t => propio('▸ ' + t, true));
    if (it.tipo === 'medley' && o.id !== ant) { propio(o.s.titulo, false); ant = o.id; }
    if (o.oculta) return;
    // Un bloque que solo trae "(Baja a F#)" repite el anterior con el mismo nombre (contenidoDe de js/songs.js).
    let b = o.b; const solo = x => { const L = x.lines.filter(l => !blanco(l)); return L.length > 0 && L.every(l => l.t === 'ly' && PDF_SUBA_.test(l.v.trim())); };
    if (b && solo(b)) { b = o.B.slice(0, b.id).reverse().find(x => x.base === o.b.base && x.has && !solo(x)) || b; if (b !== o.b && b.sec && b.sec.tono) o = Object.assign({}, o, { escrito: b.sec.tono, sh: intervalo_(b.sec.tono, o.tono) }); }
    const base = e.lineas || (b && b.lines), rep = e.rep || repLabel_(e.label), nom = e.label == null ? '' : baseLabel_(e.label) + (rep > 1 ? ' x' + rep : ''), instr = PDF_INSTR_.test(nom);
    const clave = o.id + '#' + (b ? b.id : e.src) + (e.lineas ? JSON.stringify(e.lineas) : '') + '@' + (tonoPc_(o.tono) || {}).pc, vista = !!vistas[clave], ya = mus && vista;
    let L = !base ? [] : !ya ? base : instr ? base.filter(esIn) : [];
    if (base) vistas[clave] = 1;
    if (mus && instr) { const k = o.id + '|' + baseLabel_(e.label).toLowerCase(); if (L.some(esIn)) acInter[k] = acInter[k] || L.filter(esIn); else if (acInter[k] && L.every(blanco)) L = acInter[k]; }
    L = L.filter(l => !(l.t === 'ly' && PDF_SUBA_.test(l.v.trim())));
    if (mus) L = pdfLineasParte_(o, L);
    else {
      L = L.filter(l => l.t !== 'ch' && l.t !== 'mix').map(l => blanco(l) ? l : { t: 'ly', v: (l.t === 'pair' ? l.segs.map(x => x[1]).join('') : String(l.v)).trim() }).filter(l => blanco(l) || (l.v && !pdfConAcordes_(l.v) && !(o.sube && /^\(\s*(sube|baja)\s*\)$/i.test(l.v))));   // "(Sube)" sobra al lado de "(Sube a X)"
      const letra = L.some(l => !blanco(l) && /[a-zà-ÿ]/i.test(l.v) && !/^\(.*\)$/.test(l.v) && !chordy_(l.v));
      if (!letra) L = L.filter(l => /^\(.*\)$/.test(l.v || '') && !(vista && /^\(\s*(?:[x×]\s*\d+|\d+\s*[x×])\s*\)$/i.test(l.v))).slice(0, 1);   // su "(xN)" o aclaración, al lado del título; al repetirse, sin las veces, como en la pantalla
    }
    while (L.length && blanco(L[0])) L = L.slice(1);
    while (L.length && blanco(L[L.length - 1])) L = L.slice(0, -1);
    // Título: con su aclaración "(…)", o los acordes si es un solo renglón; "(Sube a X)" si cambia el tono, como en los Word.
    let tit = nom ? '[' + (o.sh ? nom.replace(PDF_TONO_TIT_, (m, x, k) => x + o.nom(tonoMas_(k, o.sh))) : nom) + ']' : '';
    if (tit && L[0] && L[0].t === 'ly' && /^\(.*\)$/.test(L[0].v.trim())) { tit += ' ' + L[0].v.trim(); L = L.slice(1); }
    else if (tit && L.length === 1 && esAc(L[0]) && pdfSoloAc_(L[0].v)) { tit += ' ' + L[0].v.trim(); L = []; }
    if (o.sube && !/(sube|baja) a/i.test(tit)) tit = (tit + ' (' + (o.sube < 0 ? 'Baja' : 'Sube') + ' a ' + o.nom(o.tono) + ')').trim();
    if (!tit && !e.din && !L.length) return;
    R.push('');
    if (tit || e.din) { R.push(tit); if (e.din) extras[R.length - 1] = { t: (tit ? '  ' : '') + '▸ ' + String(e.din).slice(0, 140), din: true }; }
    const w = textoWordDeLineas_(L, false, true), n = R.length; if (w.texto) { R.push(...w.texto.split('\n')); w.negrita.forEach(i => negrita.add(n + i)); }
  });
  pdfDins_(it.dinFin).forEach(t => propio('▸ ' + t, true));
  return { texto: R.join('\n'), negrita, extras };
}
const PDF_PROPIO_ = '<w:p w:rsidR="00CA0CA0">';   // renglón que no es del Word: lleva su hueco aunque venga después de un título
/** Agrega al documento de docxDe_ (un párrafo por renglón) lo que no es del Word; las dinámicas, en cursiva gris. */
function pdfExtras_(cuerpo, extras) {
  if (!extras) return cuerpo;
  let i = -1; const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return cuerpo.replace(PDF_P_, p => { const e = extras[++i]; if (!e) return p;
    return (e.propio ? p.replace(/^<w:p>/, PDF_PROPIO_) : p).replace(/<\/w:p>$/, () => '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' +
      (e.din ? '<w:i/><w:iCs/><w:color w:val="666666"/>' : '<w:color w:val="212121"/>') + '<w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="es-AR"/></w:rPr><w:t xml:space="preserve">' + x(e.t) + '</w:t></w:r></w:p>'); });
}

/** Un .docx por canción de la reunión, en orden: { blob, original, extra, extras }. Músico y sin cambios: el Word en ese tono tal
 *  cual (original) o transportado; en Cantante, o si la reunión le cambió algo, armada con sus partes (pdfArmar_). */
function pdfDocxs_(ig, r, cantante) {
  const songs = {}; cancionero_(ig).forEach(s => { if (s.lineas) songs[s.id] = s; });
  const est = leerJson_(datos_(ig), 'import-estado.json', { archivos: {} }).archivos || {};
  const W = Object.keys(est).filter(f => est[f] && est[f].nombre && !est[f].error).map(f => ({ fid: f, id: est[f].id, nombre: est[f].nombre }));
  const nombre = s => { const w = W.find(x => x.id === s.id); return w ? partesNombreWord_(w.nombre).base : s.titulo; };
  const I = {}; cancioneroConDatos_(ig).forEach(s => { I[s.id] = norm_(s.interprete || ''); if (songs[s.id] && s.tonoOriginal) songs[s.id] = Object.assign({}, songs[s.id], { tonoOriginal: s.tonoOriginal }); });
  const interp = id => I[id];
  // v358: los tonos del título, como en el nombre del Word ("[F# - A]"), no la secuencia de todas las partes ("F#-A-F#-A-F#").
  const titulo = s => { const w = W.find(x => x.id === s.id), t = w ? ((/\[([^\]]+)\]\s*(?:\([^()]*\)\s*)?(?:\.docx)?$/i.exec(w.nombre) || [])[1] || '').trim() : ''; return secuenciaTitulo_(t).length ? t : (s.tonos && s.tonos.length ? s.tonos : [s.tono]).join('-'); };
  const out = [], vigente = reemplazoDe_(ig, songs);
  (r.canciones || []).map(vigente).forEach(x => {
    if (!x || x.nota != null) return;                          // nota de la reunión: no se imprime (v190)
    const medley = x.tipo === 'medley', ids = (medley ? x.canciones || [] : [x]).map(c => c.id).filter(id => songs[id]); if (!ids.length) return;
    const it = itemAlDia_(x, songs), s = songs[ids[0]];
    const tonos = tonosTocados_(it, songs)[0].tonos.filter(Boolean), t0 = tonos[0] || s.tono, deW = titulo(s);
    let sh = ((tonoPc_(t0) || { pc: 0 }).pc - (tonoPc_(s.tono) || { pc: 0 }).pc + 12) % 12; if (sh > 6) sh -= 12;
    const tt = sh ? secuenciaTitulo_(deW).map(t => pdfEscrito_(s, tonoMas_(t, sh))).join('-') : deW.replace(/[A-G][#b]?m?/g, t => pdfEscrito_(s, t));
    if (cantante || pdfPropio_(it, s)) {
      const base = medley ? String(x.nombre || '') || ids.map(id => songs[id].titulo).join(' + ') : nombre(s);
      // La reunión le cambió los tonos a las partes: los que se tocan.
      const propios = (it.modulante != null && !!it.modulante !== !!s.modulante) || (it.arr || []).some(p => p.tono);
      const a = pdfArmar_(base + ' [' + (medley ? t0 : propios ? (tonos.length ? tonos : [t0]).map(t => pdfEscrito_(s, t)).join('-') : tt) + ']', it, songs, !cantante);
      out.push({ blob: docxDe_(a.texto, base + '.docx', a.negrita), original: false, extra: x.extra, extras: a.extras }); return;
    }
    const base = nombre(s), quiere = tt.replace(/\s/g, '');
    // Otro Word con el mismo nombre en ese tono: solo si es del mismo intérprete, que sale de la planilla (hay dos
    // "Agnus Dei", con otra letra).
    const w = W.find(y => y.id === s.id && (sh ? pdfTonoNombre_(y.nombre) === quiere : tt === deW)) ||
      W.find(y => songs[y.id] && norm_(partesNombreWord_(y.nombre).base) === norm_(base) && pdfTonoNombre_(y.nombre) === quiere && interp(y.id) === interp(s.id));
    if (w) { try { const f = DriveApp.getFileById(w.fid); if (!f.isTrashed()) { out.push({ blob: f.getBlob(), original: true, extra: x.extra, hay: titulosDe_(songs[w.id] && songs[w.id].lineas) }); return; } } catch (e) {} }
    const key = pdfEscrito_(s, sh ? tonoMas_(s.tono, sh) : s.tono), tw = textoWordDeLineas_(pdfLineasEn_(s.lineas, sh, key, s.tono), false, true);
    out.push({ blob: docxDe_(base + ' [' + tt + ']\n' + tw.texto, base + '.docx', new Set(tw.negrita.map(i => i + 1))), original: false, extra: x.extra });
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
  const todo = Z.map((f, k) => { const h = pdfEnUnaHoja_(conExtra(pdfLimpiar_(pdfExtras_(pdfEquiv_(cuerpo(xmlDe(f)), docs[k].hay), docs[k].extras), estilos(f)), docs[k].extra), res); hojas += h.hojas; return k ? hojaNueva(h.cuerpo) : h.cuerpo; }).join('');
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
// Todo sobre la copia que va al PDF: el Word no se toca. Primero se sacan los espacios de más (pdfLimpiar_) y se escriben los
// títulos como en la app (pdfTitulos_); después, la letra más grande con la que esa canción entra en la hoja, de 8 a 14 pt
// (pdfEnUnaHoja_); si ni a 8 entra, sigue en otra hoja.
const PDF_HOJA_ = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="567" w:right="720" w:bottom="720" w:left="720" w:header="283" w:footer="283" w:gutter="0"/></w:sectPr>';
const PDF_ALTO_ = (16838 - 567 - 720) / 20, PDF_ANCHO_ = (11906 - 1440) / 20;   // pt útiles
const PDF_HUECO_ = 120, PDF_MIN_ = 16, PDF_MAX_ = 28;   // entre partes: 6 pt; letra: de 8 a 14 pt (en medios puntos)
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
// ---- Títulos como en la app (27-12-2026, el Dueño) ----
const pdfSoloAc_ = t => { const x = sinNotas_(t).replace(/\(?\s*(?:[x×]\s*\d+|\d+\s*[x×])\s*\)?/gi, ' '); return !!x.trim() && chordy_(x); };
/** Título de parte: { fin: dónde cierra el corchete, nom }. "[C7] F" es un renglón de acordes, no un título. */
const pdfTit_ = tx => { const m = /^\s*\[(?!\s*\()([^\]]+)\]/.exec(tx); return m && !chordy_(m[1]) && !melodia_(tx) ? { fin: m[0].length, nom: m[1] } : null; };
/** Cambia por `nuevo` el texto de un párrafo entre las letras a y b, conservando el formato de cada pedazo. */
function pdfCambiar_(p, a, b, nuevo) {
  let i = 0, puesto = false;
  return p.replace(/<w:t(?: [^>]*)?>([^<]*)(?=<\/w:t>)/g, (m, x) => {
    const de = i, z = i += x.length; if (z < a || de > b || (puesto && de >= b)) return m;
    const n = puesto ? '' : nuevo; puesto = true;
    return '<w:t xml:space="preserve">' + x.slice(0, Math.max(0, a - de)) + n + x.slice(Math.max(0, b - de)); });
}
/** v365 (el Dueño): los títulos del Word original con su equivalencia, como en la pantalla (el Word no se toca). hay: los títulos de la canción. */
function pdfEquiv_(cuerpo, hay) {
  let n = -1; if (!hay) return cuerpo;
  return cuerpo.replace(PDF_P_, p => {
    const tx = pdfTexto_(p); if (!tx.trim() || !++n) return p;   // el primero es el nombre de la canción
    const cambia = (q, a, v) => { const o = tituloVisto_(v, hay); return o === v ? q : pdfCambiar_(q, a, a + v.length, o); };
    if (pdfTit_(tx.replace(/^\s*\((?:sube|baja|subida|bajada)\)\s*/i, ''))) return [...tx.matchAll(/\[([^\]]+)\]/g)].filter(m => !chordy_(m[1])).reverse().reduce((q, m) => cambia(q, m.index + 1, m[1].trimEnd()), p);
    const s = tx.trim(), m = tituloLibre_(s) ? LIBRE_RE.exec(s) : tituloSuelto_(s, null) && /^\((\s*[^()]*?)\s*\)$/.exec(s);
    return m ? cambia(p, tx.indexOf(s) + s.indexOf(m[1]), m[1]) : p;
  });
}
/** "[Coro x2]", "[Coro (x2)]", "[Coro] (x2)" y "[Coro] [x2]" → "[Coro] x2". */
function pdfVeces_(p) {
  const tx = pdfTexto_(p), v = '\\(?\\s*(?:[x×]\\s*(\\d+)|(\\d+)\\s*[x×])\\s*\\)?';
  const m = new RegExp('^(\\s*\\[[^\\]]*?[^\\]\\s])(?:\\s+' + v + '\\s*\\]|\\]:?\\s*\\[?\\s*' + v + '\\s*\\]?)(?![\\wÀ-ÿ])', 'i').exec(tx);
  if (!m) return p;
  const n = m[2] || m[3] || m[4] || m[5];
  return pdfCambiar_(p, m[1].length, m[0].length, '] x' + n);
}
// ---- La melodía como en la app (v362, el Dueño): "[Melodía]" con el formato de los títulos y sus notas con el de los acordes ----
const pdfEsMel_ = p => melodia_(pdfTexto_(p).replace(/&\w+;/g, e => PDF_ENT_[e] || 'a')), pdfRpr_ = r => (/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(r || '') || [''])[0];
/** Un párrafo por letras: { t: texto, X: dónde empieza cada letra (en Times, sin el tamaño, como el conversor), Z: con su tamaño, fin: el ancho, R: su pedazo }. */
function pdfMedir_(p) {
  const R = p.match(PDF_R_) || [], o = { t: '', X: [], Z: [], R: [], fin: 0 }; let x = 0;
  pdfRenglones_(p).forEach(l => l.R.forEach((r, k) => { const n = /<w:b(?: w:val="(?:1|true|on)")?\/>/.test(R[k]); for (const c of r.x.normalize('NFC')) { o.t += c; o.X.push(x); o.Z.push(o.fin); o.R.push(R[k]); x += ancho_(c, n); o.fin += ancho_(c, n) * r.sz; } }));
  return o;
}
/** Los renglones de una parte con melodía: los de melodía, con sus acordes de arriba (los del título o los del renglón anterior) y la nota que tiene debajo cada uno. */
function pdfLeerMel_(tit, L, crudo) {   // crudo: el título antes de pdfVeces_, que le saca espacios y corre los acordes
  const out = [], toks = (m, de) => [...m.t.slice(de).matchAll(/\S+/g)].map(x => ({ c: x[0], x: m.X[de + x.index], r: m.R[de + x.index] }));
  const mt = tit && pdfMedir_(tit), fin = mt ? /^\s*\[[^\]]+\](?: x\d+)?/.exec(mt.t)[0].length : 0, alLado = mt && pdfSoloAc_(mt.t.slice(fin)) ? toks(mt, fin) : null;
  if (alLado) toks(pdfMedir_(crudo), 0).slice(-alLado.length).forEach((c, k) => { alLado[k].x = c.x; });
  L.forEach((p, k) => {
    if (!pdfEsMel_(p)) { out.push({ p }); return; }
    const m = pdfMedir_(p), N = notasMel_(m.t), de = MEL_RE_.exec(m.t)[0].length, u = N[N.length - 1], z = u ? u.i + u.t.length : de, sep = s => s.replace(/\s+/g, ' ').trim();
    const o = { p, rot: '[Melodía]' + (u && sep(m.t.slice(de, N[0].i)) ? ' ' + sep(m.t.slice(de, N[0].i)) : ''), notas: N.map((n, i) => sep(m.t.slice(n.i, N[i + 1] ? N[i + 1].i : z))), resto: m.t.slice(z).trim(), rResto: m.R[z] || m.R[0], ac: [] };
    const a = out[out.length - 1];
    if (u && a && a.p && !a.notas && pdfSoloAc_(pdfTexto_(a.p))) { o.ac = toks(pdfMedir_(a.p), 0); o.pAc = a.p; out.pop(); o.lado = !out.length && !!mt && !mt.t.slice(fin).trim(); }
    else if (u && !k && alLado) { o.ac = alLado; o.lado = true; }
    if (o.ac.length) { const X = N.map(n => m.X[n.i]); o.cols = o.ac.map(c => cercana_(X, c.x)); }
    out.push(o);
  });
  return out;
}
/** Los escribe debajo del título: cada acorde sobre su nota, con espacios. F: el formato de un título y el de un acorde, si la parte no los tiene. */
function pdfEscribirMel_(tit, F0, filas) {
  const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), run = (rp, t) => '<w:r>' + rp + '<w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  const con = (p, rs) => '<w:p>' + (/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(p) || [''])[0] + rs + '</w:p>';
  const out = tit ? [tit] : [];
  filas.forEach(o => {
    if (!o.notas) { out.push(o.p); return; }
    const rT = pdfRpr_(tit && (tit.match(PDF_R_) || [])[0]) || F0.tit || pdfRpr_(o.rResto), rA = pdfRpr_(o.ac.length && o.ac[0].r) || F0.ac || pdfRpr_(o.rResto);
    const ancho = (rp, t) => pdfMedir_(con('', run(rp, t))).fin, ESP = ancho(rA, ' ');
    let base = '', cx = 0;
    if (o.lado) { const m = pdfMedir_(tit), fin = /^\s*\[[^\]]+\](?: x\d+)?/.exec(m.t)[0].length; base = pdfCambiar_(tit, fin, pdfTexto_(tit).length, ''); cx = pdfMedir_(base).fin; }
    let mx = ancho(rT, o.rot), q = 0, fila = '', notas = '';
    o.notas.forEach((n, i) => {
      let e = 1; if (o.ac[q] && o.cols[q] === i) while (mx + e * ESP < cx + (cx ? ESP : 0)) e++;   // el acorde no entra: la nota se corre
      mx += e * ESP; notas += ' '.repeat(e) + n;
      for (let uno = true; o.ac[q] && o.cols[q] === i; q++, uno = false) {
        const s = Math.max(cx ? 1 : 0, uno ? Math.round((mx - cx) / ESP) : 1);
        fila += ' '.repeat(s) + o.ac[q].c; cx += s * ESP + ancho(rA, o.ac[q].c); }
      mx += ancho(rA, n);
    });
    if (o.lado) out[0] = base.replace(/<\/w:p>$/, () => run(rA, fila) + '</w:p>'); else if (fila) out.push(con(o.pAc, run(rA, fila)));
    out.push(con(o.p, run(rT, o.rot) + (notas ? run(rA, notas) : '') + (o.resto ? run(pdfRpr_(o.rResto), '  ' + o.resto) : '')));
  });
  return out;
}
const pdfRun_ = (rp, t) => '<w:r>' + rp + '<w:t xml:space="preserve">' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</w:t></w:r>';
/**
 * v363 (el Dueño): la letra nunca se parte. Los "_" con que el Word la estira (acá ya son U+2002, de pdfLimpiar_) se sacan, como en la pantalla, y los
 * acordes de arriba (y los de abajo, si no son de otra letra) quedan sobre la misma letra que antes; si uno no entra, se corre él.
 */
function pdfSinEstirar_(P) {
  const ac = p => !!p && pdfSoloAc_(pdfTexto_(p)), letra = p => !!p && !!pdfTexto_(p).trim() && !ac(p) && !pdfTit_(pdfTexto_(p)) && !pdfEsMel_(p), out = P.slice();
  P.forEach((p, i) => {
    if (!i || !/\u2002/.test(pdfTexto_(p)) || !letra(p)) return;
    const m = pdfMedir_(p), nuevo = []; let x = 0;   // nuevo: dónde queda cada letra; la que viene después de un "_" sacado, en su lugar
    Array.from(m.t).forEach((c, k) => { nuevo.push(x); if (c !== '\u2002') x += (k + 1 < m.Z.length ? m.Z[k + 1] : m.fin) - m.Z[k]; });
    const lugar = z => { if (z >= m.fin) return x + z - m.fin; let k = 0; while (k + 1 < m.Z.length && m.Z[k + 1] <= z) k++; return nuevo[k] + (m.t[k] === '\u2002' ? 0 : z - m.Z[k]); };
    [ac(out[i - 1]) ? i - 1 : -1, ac(P[i + 1]) && !letra(P[i + 2]) ? i + 1 : -1].filter(k => k >= 0).forEach(k => {
      const a = pdfMedir_(out[k]), ESP = pdfMedir_('<w:p>' + pdfRun_(pdfRpr_(a.R[a.t.search(/\S/)]), ' ') + '</w:p>').fin; let cx = 0, rs = '', rp = null, s = '';
      [...a.t.matchAll(/\S+/g)].forEach((t, n) => {
        const e = Math.max(n ? 1 : 0, Math.round((lugar(a.Z[t.index]) - cx) / ESP)); s += ' '.repeat(e);
        for (let q = t.index; q < t.index + t[0].length; q++) { const r = pdfRpr_(a.R[q]); if (rp != null && r !== rp) { rs += pdfRun_(rp, s); s = ''; } rp = r; s += a.t[q]; }
        const f = t.index + t[0].length; cx += e * ESP + (f < a.Z.length ? a.Z[f] : a.fin) - a.Z[t.index]; });
      out[k] = '<w:p>' + (/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(out[k]) || [''])[0] + rs + pdfRun_(rp, s) + '</w:p>';
    });
    out[i] = p.replace(/(<w:t(?: [^>]*)?>)([^<]*)/g, (q, t, v) => t + v.replace(/\u2002/g, ''));
  });
  return out;
}
/**
 * Títulos como en la app: las veces afuera del corchete, y una parte que es un solo renglón de acordes (Intro, Inter, Final…) los lleva
 * al lado del título. Una Intro o Inter repetida sin nada escrito lleva los de la primera vez con ese nombre (v205), también si en el Word están al lado
 * de su título o con otras cosas (v363, como la pantalla). Con dos renglones de acordes o más, abajo, salvo el que ya estaba al lado.
 */
function pdfTitulos_(P) {
  const out = [], vistos = {};
  const F0 = { tit: '', ac: '' }; if (P.some(pdfEsMel_)) P.slice(1).forEach(p => { const tx = pdfTexto_(p); if (!F0.tit && pdfTit_(tx)) F0.tit = pdfRpr_((p.match(PDF_R_) || [])[0]); if (!F0.ac && pdfSoloAc_(tx)) F0.ac = pdfRpr_((p.match(PDF_R_) || [])[0]); });
  const sinPpr = p => p.replace(/^<w:p(?: [^>]*)?>(?:<w:pPr>[\s\S]*?<\/w:pPr>)?/, '').replace(/<\/w:p>$/, '');
  const acordes = t => pdfSoloAc_(t) || chordy_(t);   // también "( Bm - A - D )"
  const guardar = (nom, v) => { if (!vistos[nom]) vistos[nom] = v; };
  // v363: una vacía que en el Word comparte renglón con otros títulos ("[Coro] [Inter] [Coro]") o está sin corchetes ("Intro"): sus acordes, ahí mismo.
  const meter = (p, en, v) => pdfCambiar_(p, en, 1e6, '').replace(/<\/w:p>$/, () => v.L.map(a => pdfRun_('', ' ') + sinPpr(pdfCambiar_(a, 0, pdfTexto_(a).search(/\S/), ''))).join('') + pdfRun_('', ' ') + sinPpr(pdfCambiar_(p, 0, en, '')) + '</w:p>');
  const enRenglon = (p, sig) => {
    const tx = pdfTexto_(p), l = /^\s*([a-zó]+(?: \d+)?)\s*(:?)\s*/i.exec(tx);
    if (l && PDF_INSTR_.test(l[1])) {
      const nom = l[1].toLowerCase(), r = tx.slice(l[0].length);
      if (r ? l[2] && acordes(r) : vistos[nom] && vistos[nom].L && (!sig || pdfTit_(pdfTexto_(sig)) || tituloLibre_(pdfTexto_(sig).trim()) || /w:before="[1-9]/.test(sig))) { if (r) guardar(nom, { L: [pdfCambiar_(p, 0, l[0].length, '')], lado: true }); else return meter(p, tx.length, vistos[nom]); }
      return p;
    }
    if (!/^\s*\[[^\]]+\][^\[]*\[/.test(tx)) return p;
    [...tx.matchAll(/\[([^\]]+)\](?:\s*x\s*\d+)?(?=\s*(?:\[|$))/gi)].reverse().forEach(m => { const v = PDF_INSTR_.test(m[1]) && vistos[m[1].trim().toLowerCase()]; if (v && v.L) p = meter(p, m.index + m[0].length, v); });
    return p;
  };
  const pegar = (t, ac) => { const x = pdfTexto_(ac), n = x.length - x.replace(/^\s+/, '').length, q = n ? pdfCambiar_(ac, 0, n, '') : ac;
    const rp = (/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(t.replace(/<w:pPr>[\s\S]*?<\/w:pPr>/, '')) || [''])[0];
    return t.replace(/<\/w:p>$/, () => '<w:r>' + rp + '<w:t xml:space="preserve"> </w:t></w:r>' + sinPpr(q).replace(/<w:tab\/>/g, '') + '</w:p>'); };
  for (let i = 0; i < P.length; i++) {
    const t = i ? pdfTit_(pdfTexto_(P[i])) : null; if (!t) {
      if (i && pdfEsMel_(P[i])) { const a = out[out.length - 1]; out.push(...pdfEscribirMel_(null, F0, pdfLeerMel_(null, pdfSoloAc_(pdfTexto_(a)) ? [out.pop(), P[i]] : [P[i]]))); } else out.push(i ? enRenglon(P[i], P[i + 1]) : P[i]);
      continue; }
    const p = pdfVeces_(P[i]), tx = pdfTexto_(p), solo = /^\s*\[[^\]]+\](?: x\d+)?\s*$/.test(tx), nom = pdfTit_(tx).nom.trim().toLowerCase();
    let j = i + 1; while (j < P.length && !pdfTit_(pdfTexto_(P[j])) && !P[j].startsWith(PDF_PROPIO_)) j++;
    const instr = PDF_INSTR_.test(nom), L = P.slice(i + 1, j), v = instr && solo && !L.length ? vistos[nom] : null;
    if (L.some(pdfEsMel_)) {
      const M = pdfLeerMel_(p, L, P[i]); if (instr && !vistos[nom]) vistos[nom] = { M: M.filter(o => o.notas || pdfSoloAc_(pdfTexto_(o.p))) };
      out.push(...pdfEscribirMel_(p, F0, M)); i = j - 1; continue;
    }
    if (v && v.M) { out.push(...pdfEscribirMel_(p, F0, v.M)); continue; }
    if (v) { if (v.lado || v.L.length === 1) out.push(pegar(p, v.L[0]), ...v.L.slice(1)); else out.push(p, ...v.L); continue; }
    if (instr && !vistos[nom]) {   // los renglones de solo acordes (los que están sobre una letra, no) y los de al lado del título
      const fin = /^\s*\[[^\]]+\](?: x\d+)?/.exec(tx)[0].length, lado = acordes(tx.slice(fin));
      const R = L.filter((x, k) => pdfSoloAc_(pdfTexto_(x)) && (!L[k + 1] || pdfSoloAc_(pdfTexto_(L[k + 1]))));
      if (lado) R.unshift(pdfCambiar_(p, 0, fin, '')); if (R.length) guardar(nom, { L: R, lado });
    }
    if (solo && L.length === 1 && pdfSoloAc_(pdfTexto_(L[0]))) out.push(pegar(p, L[0])); else out.push(enRenglon(p), ...L.map((x, k) => enRenglon(x, L[k + 1] || P[j])));
    i = j - 1;
  }
  return out;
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
  let L = c.replace(PDF_P_, p => {
    const tx = pdfTexto_(p), vacio = !tx.trim() && !/<w:(?:drawing|pict|object)[ >]/.test(p);
    if (vacio && !raro) { hueco = true; return ''; }
    const titulo = !!pdfTit_(tx) || p.startsWith(PDF_PROPIO_), arriba = antes === 'nombre' || (antes !== 'inicio' && titulo) || (hueco && antes === 'texto') ? PDF_HUECO_ : 0;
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
  if (!raro) L = pdfTitulos_(pdfSinEstirar_(L.match(PDF_P_) || [])).join('');   // sin tablas, el cuerpo son solo párrafos
  // El último renglón no puede quedar "con el siguiente": lo que sigue es otra canción, y Google lo pasaría a la hoja de ella.
  const u = L.lastIndexOf('<w:p>') > L.lastIndexOf('<w:p ') ? L.lastIndexOf('<w:p>') : L.lastIndexOf('<w:p ');
  return u < 0 ? L : L.slice(0, u) + L.slice(u).replace(/<w:keepNext(?: [^>]*)?\/>/, '<w:keepNext w:val="0"/>');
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
/** Letra de una canción a otro tamaño (medios puntos): todo en proporción, nada por debajo de 8 pt ni por encima de 14 (salvo lo que ya lo estaba, como el nombre). */
const pdfEscala_ = (n, de, a) => a === de ? n : Math.min(Math.max(n, PDF_MAX_), Math.max(Math.min(n, PDF_MIN_), Math.round(n * a / de)));
/** { alto (pt), partidos } con la letra pasada de `de` a `a`: renglón de 1,15 × la letra más grande, partiendo por palabras los que no entran. */
function pdfAlto_(L, de, a) {
  let partidos = 0;
  const alto = L.reduce((alto, l) => {
    const mayor = Math.max(...l.R.map(r => pdfEscala_(r.sz, de, a)), 0) || a; let n = 1, x = 0, pal = 0;
    l.R.forEach(r => { const k = pdfEscala_(r.sz, de, a) / 2000 * (r.n ? 1.06 : 1);
      for (const ch of r.x.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
        if (ch === '\n') { n++; x = pal = 0; continue; }
        const w = ch === ' ' ? 500 : PDF_ANCHOS_[ch.charCodeAt(0) - 32] || 500;
        x += w * k; if (/\s/.test(ch)) { pal = 0; continue; }
        pal += w * k; if (x > PDF_ANCHO_ && x > pal) { n++; partidos++; x = pal; }
      } });
    return alto + l.arriba + n * mayor / 2 * 1.15;
  }, 0);
  return { alto, partidos };
}
/** { cuerpo, hojas, letra (pt) }: la letra más grande, de 8 a 14 pt, con la que entra en una hoja sin partir renglones que en el Word no
 *  se partían (los acordes quedarían corridos). El tamaño de una canción es el que más se usa en ella. res: qué parte de la hoja se usa. */
function pdfEnUnaHoja_(cuerpo, res) {
  const L = pdfRenglones_(cuerpo), usa = {}, alto = PDF_ALTO_ * (res || 0.98);
  L.slice(1).forEach(l => l.R.forEach(r => { usa[r.sz] = (usa[r.sz] || 0) + r.x.trim().length; }));
  const de = +Object.keys(usa).sort((a, b) => usa[b] - usa[a])[0] || 18, partidos = pdfAlto_(L, de, de).partidos; let a = PDF_MAX_, h;
  while ((h = pdfAlto_(L, de, a)) && a > PDF_MIN_ && (h.alto > alto || (a > de && h.partidos > partidos))) a--;
  return { cuerpo: a === de ? cuerpo : cuerpo.replace(/(<w:sz(?:Cs)? w:val=")(\d+)"/g, (m, b, n) => b + pdfEscala_(+n, de, a) + '"'),
    hojas: Math.max(1, Math.ceil(h.alto / alto)), letra: a / 2 };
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
  finally { try { Drive.Files.remove(g.id, { supportsAllDrives: true }); } catch (e) { try { DriveApp.getFileById(g.id).setTrashed(true); } catch (x) { console.warn('tmp pdf', x && x.message); } } }   // si tampoco se pudo, pdfBorrarTemporales_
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
 * vuelve en base64. b = { canciones: [ítems como los de una reunión, con extra "+½" opcional], fecha?, nombre, modo: 'c' = Cantante, solo letra }.
 * Con fecha, el nombre es el de la reunión ("Domingo 04-10-2026"); sin fecha, el que manda la app ("Nombre [Tono]").
 */
function pdfAPedido_(ig, b) {
  const canciones = (Array.isArray(b.canciones) ? b.canciones : []).slice(0, 40);
  if (!canciones.length) throw apiError_('No hay canciones para imprimir.', 'datos');
  const docs = pdfDocxs_(ig, { id: 'imprimir', canciones }, b.modo === 'c');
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
