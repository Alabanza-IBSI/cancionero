// Conversión Word (.docx) → canción JSON. Port de referencia/convert.py.
// El .docx se lee como ZIP (word/document.xml): no se crean archivos temporales en Drive.
//
// Posición de los acordes: métricas de Times New Roman ≈ Liberation Serif (anchos AFM de
// Times-Roman / Times-Bold, en milésimas de em), también para los espacios (hasta CONV 20 llevaban un factor 0,94 que corría los acordes a la izquierda).

const W_REG = mkW_({ ' ': 250, '!': 333, '"': 408, '#': 500, '$': 500, '%': 833, '&': 778, "'": 180, '(': 333, ')': 333, '*': 500, '+': 564, ',': 250, '-': 333, '.': 250, '/': 278,
  ':': 278, ';': 278, '<': 564, '=': 564, '>': 564, '?': 444, '@': 921, A: 722, B: 667, C: 667, D: 722, E: 611, F: 556, G: 722, H: 722, I: 333, J: 389, K: 722, L: 611, M: 889, N: 722, O: 722,
  P: 556, Q: 722, R: 667, S: 556, T: 611, U: 722, V: 722, W: 944, X: 722, Y: 722, Z: 611, '[': 333, '\\': 278, ']': 333, '^': 469, _: 500, '`': 333, a: 444, b: 500, c: 444, d: 500, e: 444,
  f: 333, g: 500, h: 500, i: 278, j: 278, k: 500, l: 278, m: 778, n: 500, o: 500, p: 500, q: 500, r: 333, s: 389, t: 278, u: 500, v: 500, w: 722, x: 500, y: 500, z: 444, '{': 480, '|': 200,
  '}': 480, '~': 541, '¿': 444, '¡': 333, '–': 500, '—': 1000, '“': 444, '”': 444, '‘': 333, '’': 333, '…': 1000, '×': 564 });
const W_BOLD = mkW_({ ' ': 250, '!': 333, '"': 555, '#': 500, '$': 500, '%': 1000, '&': 833, "'": 278, '(': 333, ')': 333, '*': 500, '+': 570, ',': 250, '-': 333, '.': 250, '/': 278,
  ':': 333, ';': 333, '<': 570, '=': 570, '>': 570, '?': 500, '@': 930, A: 722, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 778, I: 389, J: 500, K: 778, L: 667, M: 944, N: 722, O: 778,
  P: 611, Q: 778, R: 722, S: 556, T: 667, U: 722, V: 722, W: 1000, X: 722, Y: 722, Z: 667, '[': 333, '\\': 278, ']': 333, '^': 581, _: 500, '`': 333, a: 500, b: 556, c: 444, d: 556, e: 444,
  f: 333, g: 500, h: 556, i: 278, j: 333, k: 556, l: 278, m: 833, n: 556, o: 500, p: 556, q: 556, r: 444, s: 389, t: 333, u: 556, v: 500, w: 722, x: 500, y: 500, z: 444, '{': 394, '|': 220,
  '}': 394, '~': 520, '¿': 500, '¡': 333, '–': 500, '—': 1000, '“': 500, '”': 500, '‘': 333, '’': 333, '…': 1000, '×': 570 });
/** Agrega las vocales acentuadas, ñ y ü con el ancho de su letra base. */
function mkW_(w) {
  const acc = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u', 'ñ': 'n', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U', 'Ñ': 'N' };
  Object.keys(acc).forEach(k => { w[k] = w[acc[k]]; });
  return w;
}
W_REG[' '] = W_BOLD[' '] = 250; W_REG['​'] = W_BOLD['​'] = 0; // espacio duro y espacio de ancho cero
const ancho_ = (ch, bold) => (bold ? W_BOLD : W_REG)[ch] ?? 500;

// Acordes (28-11-2026): además de lo de antes, "7M" (A7M/C#, C7M), "7dim" (G7dim), "7aug5" (Eb7aug5/C#) y alteraciones
// entre paréntesis (E7(#9)). Un bajo con calidad ("E/C#m", "D/Bm7") o dos acordes pegados no son acordes: quedan como texto.
const CH_RE = /^\(?[A-G][#b]?(m|maj|min|sus|add|dim|aug|M|º|°)?\d*(sus\d*|add\d*|maj\d*|dim\d*|aug\d*|M\d*|b\d+|#\d+|\((?:[#b]?\d+[+-]?,?)+\))*(\/[A-G][#b]?)?\)?[,.]?$/;
// Paréntesis (regla cerrada, SPEC §0, 29-11-2026): un acorde entre ( ) es opcional ("a veces se hace") y se transporta como
// cualquiera. Si un paréntesis encierra varios, es un grupo (voz del piano) y queda tal cual: "(F# B C# F#)", "(B-F#-B)" (10-12-2026).
// Los pegados se separan: "D(F#m)" = "D (F#m)".
const ALT_RE_ = /\((?:[#b]?\d+[+-]?,?)+\)/g;                       // alteraciones: E7(#9), C(9)
/** Separa los acordes pegados por un paréntesis: "D(F#m)" → "D (F#m)", "(F#m)A9" → "(F#m) A9", "(Am-)G" → "(Am)-G". Un bajo entre paréntesis ("A9/(C#)") no se toca. */
const despegar_ = t => String(t).replace(/([-–])\)/g, ')$1').replace(/([^\s(\[{\-–|/])\((?=[A-G])/g, '$1 (').replace(/\)(?=[A-G])/g, ') ');
/** Un acorde con un paréntesis sin cerrar o sin abrir: "(Gm" → "(Gm)", "F)" → "F". */
function parenSolo_(c) {
  const x = String(c).replace(ALT_RE_, ''), a = (x.match(/\(/g) || []).length, b = (x.match(/\)/g) || []).length;
  if (a > b) return c.replace(/([\]},.]*)$/, ')$1');
  if (b > a) { const k = c.lastIndexOf(')'); return c.slice(0, k) + c.slice(k + 1); }
  return c;
}
/** Grupo de notas en un paréntesis, separadas por espacios o guiones: "(F# B C# F#)", "(B-F#-B)". */
function esGrupo_(g) {
  const m = /^\(([^()]+)\)$/.exec(g); if (!m) return false;
  const p = m[1].trim().split(/\s*[-–]\s*|\s+/);
  return p.length > 1 && p.every(x => CH_RE.test(x));
}
/**
 * La regla de los paréntesis sobre los acordes de un renglón, en orden (cada elemento puede traer varios: "D (F#m)").
 * Un paréntesis que abarca varios acordes o notas es UN grupo (una voz del piano, 10-12-2026): queda tal cual, con su separador:
 * "(F# B C# F#)", "(B-F#-B)". Un paréntesis de un solo acorde sigue siendo opcional.
 * Si no se cierra en el renglón, solo el primero queda opcional ("(Gm7  F  A# D#" → "(Gm7)  F  A# D#"); se corrige en el Word.
 */
function parenLista_(arr) {
  const P = arr.map(t => despegar_(t).split(/(\s+|[-–|])/)), ch = [];
  P.forEach((ps, e) => ps.forEach((p, k) => { if (/^[(\[{]*[A-G]/.test(p)) ch.push([e, k]); }));
  const dif = ([e, k]) => { const x = P[e][k].replace(ALT_RE_, ''); return (x.match(/\(/g) || []).length - (x.match(/\)/g) || []).length; };
  const solo = ([e, k]) => { P[e][k] = parenSolo_(P[e][k]); };
  let ini = -1;
  ch.forEach((q, n) => {
    const d = dif(q);
    if (ini < 0) { if (d > 0) ini = n; else if (d < 0) solo(q); return; }
    if (d < 0) { ini = -1; return; }   // grupo: queda como está
    else if (d > 0) { solo(ch[ini]); ini = n; }
  });
  if (ini >= 0) solo(ch[ini]);
  return P.map(ps => ps.join(''));
}
/** Un renglón de acordes (o un acorde) con la regla de los paréntesis; respeta los espacios y los "-" / "|". */
const parentesis_ = t => parenLista_([t])[0];
// "[(2da vez A/B – B)]" es una indicación, no un título (v356).
const LAB_RE = /^\s*((?:\[(?!\s*(?:\(|[Mm][Ee][Ll][Oo][Dd](?:[IiÍí][Aa]|[Yy])\s*\]))[^\]]+\]:?\s*(?:[xX×]\d+)?\s*)+)/;
// Renglón con notas de melodía (v358, el Dueño): "[Melodía] E.., Eb" o "Melody: E.., Eb". No es título ni letra: queda en su parte; la app lo muestra como "[Melodía]" (v361).
// v359: también "Melodía - E, Eb" y "Melodía E, Eb"; sin dos puntos ni corchetes, solo si lo demás son todas notas.
const MEL_RE_ = /^\s*(?:[<>]{2,}\s*)?(?:(\[\s*(?:melod[ií]a|melody)\s*\]\s*[:\-–—]?)|(?:melod[ií]a|melody)(\s*:|\s*[\-–—]|(?=\s)))/i;
const melodia_ = t => { t = String(t).normalize('NFC'); const m = MEL_RE_.exec(t), r = m && t.slice(m[0].length); if (!m || m[1]) return !!m;
  return m[2].includes(':') ? /(?:^|[\s,.\-–|(])[A-G][#b]?(?=[\s,.\-–|)]|$)/.test(r) : /^(?:[\s,.\-–|()/]*[A-G][#b]?(?=[\s,.\-–|()/]|$))+[\s,.\-–|()/]*$/.test(r); };
/** v361: las notas de un renglón de melodía, en orden: [{ i: dónde empieza, t }]. "cols" de ese renglón dice sobre qué nota (número) va cada acorde de arriba. */
const notasMel_ = v => { v = String(v).normalize('NFC'); const m = MEL_RE_.exec(v), d = m ? m[0].length : 0;
  return [...v.slice(d).matchAll(/\S+/g)].map(x => ({ i: d + x.index, t: x[0] }))
    .filter(x => /^[([{\/\-–|.,]*[A-G][#b]?(?![A-Za-zÀ-ÿ#])/.test(x.t) && !(/^[AE]$/.test(x.t) && /^\s+(?![yeo]\s)[a-zà-ÿ]/.test(v.slice(x.i + 1)))); };
/** La nota más cercana a la posición x; X: dónde empieza cada nota. */
const cercana_ = (X, x) => X.reduce((a, q, n) => Math.abs(q - x) < Math.abs(X[a] - x) ? n : a, 0);

// ---------- Lectura del .docx ----------
/** Devuelve [{ runs: [{ text, bold }] }] por párrafo del cuerpo. */
function leerDocx_(blob) {
  const files = Utilities.unzip(blob.setContentType('application/zip'));
  const doc = files.find(f => f.getName() === 'word/document.xml');
  if (!doc) throw new Error('No es un .docx válido.');
  const xml = XmlService.parse(doc.getDataAsString('UTF-8'));
  const w = XmlService.getNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');
  const body = xml.getRootElement().getChild('body', w);
  const out = [];
  const bold = r => {
    const pr = r.getChild('rPr', w), b = pr && pr.getChild('b', w);
    if (!b) return false;
    const v = b.getAttribute('val', w); return !v || ['0', 'false', 'off'].indexOf(v.getValue()) < 0;
  };
  // Un Shift+Enter (<w:br>) es un renglón nuevo, como se ve en el Word (LECTOR 2); un salto de página, un espacio.
  const salto = x => { const v = x.getAttribute('type', w); return x.getName() === 'cr' || !v || v.getValue() === 'textWrapping'; };
  const runsDe = (el, rs) => {
    el.getChildren().forEach(ch => {
      const n = ch.getName();
      if (n === 'r') {
        let t = ''; const b = bold(ch), va = () => { if (t) rs[rs.length - 1].push({ text: t.replace(/\t/g, '    '), bold: b }); t = ''; };
        ch.getChildren().forEach(x => { const k = x.getName(); if (k === 't') t += x.getText(); else if (k === 'tab') t += '    '; else if (k === 'br' || k === 'cr') { if (salto(x)) { va(); rs.push([]); } else t += ' '; } });
        va();
      } else if (n === 'hyperlink' || n === 'smartTag' || n === 'ins' || n === 'fldSimple') runsDe(ch, rs);
    });
    return rs;
  };
  const visitar = el => el.getChildren().forEach(ch => {
    const n = ch.getName();
    if (n === 'p') runsDe(ch, [[]]).forEach(runs => out.push({ runs }));
    else if (n === 'tbl' || n === 'tr' || n === 'tc' || n === 'sdt' || n === 'sdtContent') visitar(ch);
  });
  visitar(body);
  return out;
}
const texto_ = p => p.runs.map(r => r.text).join('');
/** Párrafo sin sus primeros n caracteres (conserva negrita y posiciones del resto). */
function cortarRuns_(p, n) {
  const runs = [];
  p.runs.forEach(r => { const ch = Array.from(r.text); if (n >= ch.length) { n -= ch.length; return; } runs.push({ text: ch.slice(n).join(''), bold: r.bold }); n = 0; });
  return { runs };
}
function xs_(p) {
  const o = []; let x = 0;
  p.runs.forEach(r => { for (const ch of r.text) { o.push(x); x += ancho_(ch, r.bold); } });
  o.push(x); return o;
}

// ---------- Reglas (idénticas a convert.py) ----------
function chordy_(t) {
  // [ ] = puente para modular, { } = cierre para repetir en el mismo tono: también son acordes (SPEC §6).
  // "/" sueltas = barras de tiempo ("| C / G/B / | F / / / |"): no son acordes, pero no impiden que la línea lo sea.
  // "/B-E-F#-B/" (Dios de promesas, 08-12-2026): las barras pegadas al principio o al final de un acorde tampoco.
  const toks = despegar_(t).replace(/[()[\]{}]/g, '').replace(/\/\//g, '').split(/[\s\-–|]+/).map(x => x.replace(/^\/+|\/+$/g, '')).filter(Boolean);
  return toks.length > 0 && toks.every(x => CH_RE.test(x));
}
// Marcas que no son acordes ni letra y no impiden que el renglón sea de acordes (v356): las veces ("x2", "(2x)") y las flechas ("{>>>}").
const REP_ = '\\(?\\s*(?:[xX×]\\s*\\d{1,2}|\\d{1,2}\\s*[xX×])\\s*\\)?';   // v359: "x2", "(x2)", "2x", "(2x)", "(x 2)"
const MARCA_RE = new RegExp('(^|\\s)(?:' + REP_ + '|[({[]?[<>]{2,}[)}\\]]?)(?=\\s|$)', 'g');
// Nota entre paréntesis con palabras dentro de una línea de acordes: "(Para repetir coro: C#/F)", "(bajada cromática)",
// "(BAJO: Eb G Bb E F)", "(Intro)", "[(2da vez A/B – B)]". No es un acorde, pero no impide que la línea sea de acordes:
// se guarda entera, en su lugar, como un acorde más (la app transporta los acordes que tenga adentro).
// "(Sube a X)" no es una nota: es la indicación de cambio de tono.
const NOTA_RE = /[\[{]?\([^()]*\)[\]}]?/g;
function esNota_(m) {
  const x = m.replace(/^[\[{]?\(|\)[\]}]?$/g, '').trim();
  if (/^(sube|baja|subida|bajada|pasa|modula)\s+(a|al)\s/i.test(x) || /^(add|sus|maj|min|dim|aug)\d*$/.test(x)) return false;   // "Faug(add11)" es un acorde
  return x.split(/[\s:,;.]+/).some(w => /[A-Za-zÀ-ÿ]{3,}/.test(w) && !CH_RE.test(w));
}
/** La línea con cada nota reemplazada por espacios (mismo largo). */
const sinNotas_ = t => String(t).replace(NOTA_RE, m => esNota_(m) ? ' '.repeat(Array.from(m).length) : m);
/** Línea de acordes, aunque tenga notas entre paréntesis (necesita al menos un acorde fuera de las notas). */
function chordyNota_(t) {
  if (chordy_(t)) return true;
  const s = sinNotas_(t).replace(MARCA_RE, '$1'); return s !== t && /\S/.test(s) && chordy_(s);
}
/** Lo mismo, y además puede decir "(Sube a X)" / "(Baja a X)": "Bb/G – F/A (Baja a F)" (v356). */
const SUBE_A_RE = /\(\s*(?:sube|baja|subida|bajada|pasa|modula)\s+(?:a|al)\s+[A-G][#b]?m?\s*\)/gi;
const soloAcordes_ = t => { const s = String(t).replace(SUBE_A_RE, ' '); return chordyNota_(s); };
/** v359: las veces al final (o al principio) de un renglón de acordes ("C Am F x2", "(2x) C Am") → { n, resto }, o null. El resto conserva sus columnas. */
function vecesBorde_(t) {
  const f = new RegExp('^(.*\\S)\\s+' + REP_ + '\\s*$').exec(t), i = !f && new RegExp('^\\s*' + REP_ + '(?=\\s)').exec(t); if (!f && !i) return null;
  const resto = f ? f[1] : ' '.repeat(i[0].length) + t.slice(i[0].length), n = +/\d+/.exec(f ? t.slice(f[1].length) : i[0])[0];
  return n > 1 && soloAcordes_(resto) ? { n, resto } : null;
}
/** Renglón que es solo una indicación para los músicos, entre paréntesis (v356): "(1ra vez Intro) (2da vez F – Eb – F e Inter)",
 *  "[(2da vez A/B – B)]", "(Repite completa)". Letra entre paréntesis ("(Este es mi testimonio)") no: tiene que nombrar acordes o dar una orden. */
const INDICA_RE = /\b\d+\s?(?:ra|da|ta|era|°|ª)\b|\b(?:primer|segund|tercer|cuart|[uú]ltim)[ao]? (?:vez|vuelta)\b|\bveces\b|\brepit|\brepet|\bacordes?\b|\b(?:intro|inter|interludio|estrofa|puente)\b|^\(\s*(?:sub|baj)\S*\s+(?:de tono|medio tono|un tono|½|\+)|\b(?:mutea|empalma)/i;
/** v364: indicación con palabras y dos acordes o más, no toda entre paréntesis: "Subida a F: (Bb/C C)", "(para volver a empezar) : C - G".
 *  "A" y "E" no cuentan: también son palabras. */
const sueltas_ = t => String(t).split(/[\s–\-,:;()|]+/).filter(Boolean), dosAcordes_ = t => sueltas_(t).filter(x => CH_RE.test(x) && !/^[AE]$/.test(x)).length >= 2;
const indAcordes_ = t => !!String(t).replace(NOTA_RE, '').trim() && !soloAcordes_(t) && dosAcordes_(t) && sueltas_(t).some(x => /[A-Za-zÀ-ÿ]{3,}/.test(x) && !CH_RE.test(x));
function indicacion_(t) {
  if (melodia_(t) || indAcordes_(t)) return true;
  const s = String(t).trim(), g = s.match(NOTA_RE);
  if (!g || s.replace(NOTA_RE, '').trim() || !g.some(esNota_)) return false;
  return INDICA_RE.test(s) || s.split(/[\s–\-,:;()[\]|]+/).some(x => /^[A-G]/.test(x) && !/^[AE]$/.test(x) && CH_RE.test(x));
}
// Renglón con solo una flecha ("↓"): es una marca del Word, no se muestra (el indicador de tono lo pone la app).
const FLECHA_RE = /^[↓↑⇩⇧⬇⬆]+$/;
function labels_(s) {
  // Acepta ":" y x2/X2/×2 después del corchete (SPEC §6): "[Parte 1]: x2" → "Parte 1 x2"
  const out = [], re = /\[([^\]]+)\]:?\s*(?:[xX×](\d+))?/g; let m;
  // "[Puente 2a] [x2]": un corchete que solo dice las veces es parte del título anterior, no una parte nueva.
  while ((m = re.exec(s))) {
    const v = (m[1] + (m[2] ? ' x' + m[2] : '')).trim(), n = /^[xX×]\s*(\d+)$/.exec(v);
    if (n && out.length) out[out.length - 1] += ' x' + n[1]; else out.push(v);
  }
  return out;
}
const SEC_RE = /^(Verso|Coro|Puente|Estrofa|Pre ?[Cc]oro|Intro|Final|Parte)\b[\wÀ-ÿ ]*$/;

// Títulos de parte escritos sin corchetes (SPEC §6): "Coro:", "Estrofa 1:", "CORO", "PRE-CORO",
// "PUENTE (Repite …)", "CORO (Dm)", "Inter: Bb F C - Gm Dm C", "INTERLUDIO(2x): G - D", "FINAL /B-E-F#/".
const PARTES_ = 'pre[- ]?coro|precoro|post[- ]?coro|interludio|instrumental|estrofa|verso|coro|puente|intro|inter|final|parte|tag|chorus|verse|bridge|outro';
const LIBRE_RE = new RegExp('^((?:' + PARTES_ + ')(?:\\s*(?:\\d+|[IVX]+)\\b)?)\\b\\s*(.*)$', 'i');
const VECES_RE = /^(?:[xX×]\s*\d+|\(\s*(?:\d+\s*[xX×]|[xX×]\s*\d+)\s*\)|\d+\s*[xX×](?![^\s:]))\s*/, nVeces_ = v => /\d+/.exec(v[0])[0];
/** Título entre corchetes al principio del renglón → [con qué empieza, el título con sus veces]. Las veces de al lado ("[Coro] 2x", "[Inter] (x2) C F") son
 *  del título (v359); "(x2)" solo, también (v365); con otra cosa detrás que no son acordes, queda como está. */
function lab_(t) {
  const m = LAB_RE.exec(t); if (!m) return null;
  const r = t.slice(m[0].length), v = !/[xX×]\s*\d+\s*\]?\s*$/.test(m[1]) && VECES_RE.exec(r);
  return v && (v[0][0] !== '(' || !r.slice(v[0].length).trim() || soloAcordes_(r.slice(v[0].length))) ? [m[0] + v[0], m[1].trimEnd() + ' x' + nVeces_(v)] : [m[0], m[1]];
}
/** Acordes con barras de compás sueltas ("/B-E-F#/", "B / / /", "//A - D//"). */
function acordesSueltos_(t) {
  const x = t.replace(/(^|[\s\-–])\/+/g, '$1 ').replace(/\/+(?=$|[\s\-–])/g, ' ');
  return /\S/.test(x) && chordy_(x);
}
/** Si la línea es un título de parte sin corchetes, devuelve { v, ch? }; si no, null. */
function tituloLibre_(s) {
  const m = LIBRE_RE.exec(s.trim()); if (!m) return null;
  let head = m[1].replace(/\s+/g, ' '), r = m[2].trim(), veces = '';
  const v0 = VECES_RE.exec(r); if (v0) { veces = nVeces_(v0); r = r.slice(v0[0].length).trim(); }
  const dos = r.startsWith(':'); if (dos) r = r.slice(1).trim();
  const v1 = VECES_RE.exec(r); if (v1) { veces = nVeces_(v1); r = r.slice(v1[0].length).trim(); }
  if (head === head.toUpperCase()) head = head.charAt(0) + head.slice(1).toLowerCase();
  const nombre = head + (veces ? ' x' + veces : '');
  if (!r) return { v: nombre };
  if (acordesSueltos_(r)) return { v: nombre, ch: r };
  const ta = !veces && titAcordes_(s.trim()); if (ta) return ta;
  // Nota entre paréntesis, o cualquier aclaración después de ":" → queda en el título.
  if (dos || /^\(.*\)$/.test(r)) return { v: nombre + ' ' + r };
  return null;                                                  // es una línea de letra que empieza con esa palabra
}

/**
 * Título con acordes y las veces al final, con o sin corchetes: "Intro F# - C# - D#m-B – F#-C# x2"
 * → { v: "Intro", ch: "F# - C# - D#m-B – F#-C# x2" }; si es el único renglón, las veces pasan al título (vecesTitulo_, v359).
 * Pide 2 acordes o más, para no partir "Parte D x2", salvo con ":" ("Inter: C x2").
 */
function titAcordes_(v) {
  const m = LIBRE_RE.exec(v.trim()); if (!m) return null;
  let head = m[1].replace(/\s+/g, ' '); const r = m[2].trim().replace(/^:\s*/, ''), dos = /^:/.test(m[2]);
  const vf = vecesBorde_(r), ch = vf && vf.resto.trim(); if (!vf) return null;
  if (!acordesSueltos_(ch) || !dos && ch.replace(/[()[\]{}]/g, '').split(/[\s\-–|/]+/).filter(Boolean).length < 2) return null;
  if (head === head.toUpperCase()) head = head.charAt(0) + head.slice(1).toLowerCase();
  return { v: head, ch: r };
}

// "(Estrofa)" solo en una línea, e "I)", "II)", "III)"… como Estrofa 1, 2, 3 (SPEC §6).
// "(Chorus)" o "(final)" justo debajo de un título es una aclaración de ese título: no es una parte nueva.
const ROMANOS_ = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
function tituloSuelto_(s, prev) {
  const r = /^([IVX]+)\)$/.exec(s.trim());
  if (r && ROMANOS_[r[1]]) return { v: 'Estrofa ' + ROMANOS_[r[1]] };
  const m = new RegExp('^\\(\\s*((?:' + PARTES_ + ')(?:\\s*\\d+)?)\\s*\\)$', 'i').exec(s.trim());
  if (!m || (prev && prev.t === 'sec')) return null;
  const h = m[1].replace(/\s+/g, ' ');
  return { v: h.charAt(0).toUpperCase() + h.slice(1).toLowerCase() };
}
/** v359 (el Dueño): las veces de un renglón de acordes van al título si la parte tiene ese renglón solo (el de melodía es una indicación: no cuenta); con varios, quedan en su renglón. */
function vecesTitulo_(L) {
  L.forEach((s, k) => {
    if (s.t !== 'sec' || /[xX×]\s*\d+\s*$/.test(s.v)) return;
    let z = k + 1; const R = []; for (; z < L.length && L[z].t !== 'sec'; z++) if (L[z].t !== 'blank' && !melodia_(L[z].v || '')) R.push(z);
    if (R.length !== 1) return;
    const l = L[R[0]], g = l.t === 'pair' ? l.segs.map(x => x[0]).reduce((a, c, i) => c ? i : a, -1) : -1;
    const v = l.t === 'pair' ? g >= 0 && vecesBorde_(l.segs[g][0]) : (l.t === 'ch' || l.t === 'mix') && !melodia_(l.v) && vecesBorde_(l.v); if (!v) return;
    s.v += ' x' + v.n;
    const me = L[R[0] + 1], nt = t => t.trim().split(/\s+/).length;   // v361: las veces que se van dejan de contar como acorde sobre la melodía
    if (l.t === 'ch' || l.t === 'mix') if (me && me.cols && me.cols.length === nt(l.v)) { const q = nt(v.resto); me.cols = /^\s/.test(v.resto) ? me.cols.slice(-q) : me.cols.slice(0, q); }
    if (l.t === 'pair') l.segs[g][0] = v.resto; else { l.v = v.resto.trim(); l.t = chordy_(l.v) ? 'ch' : 'mix'; }
  });
  return L;
}
// ---- Equivalencias de títulos (v330; v365: también en lo que viene de los Word). Las mismas que equivalente y queChocan de js/pegar.js ----
const ORDINAL_ = 'primera|primeira|primer|primero|segunda|segundo|tercera|terceira|tercer|tercero|cuarta|cuarto|quinta|quinto|sexta|sexto';
const PARTES_EQ_ = '(?:' + ORDINAL_ + ')\\s+(?:parte|estrofa|verso)|pre[- ]?estribillo|pre[- ]?coro|precoro|post[- ]?coro|interludio|instrumental|estrofa|verso|estribillo|coro|' +
  'pr[eé][- ]?refr[aã]o|interlude|solo|riff|refr[aã]o|refrain|puente|ponte|introducci[oó]n|introdu[cç][aã]o|intro|inter|final|parte|tag|chorus|verse|bridge|outro';
const EQUIV_ = [['pr[eé][- ]?(?:coro|estribillo|chorus|refr[aã]o)', 'PreCoro'], ['coro|estribillo|chorus|refr[aã]o|refrain', 'Coro'],
  ['estrofa|verso|verse|parte', 'Estrofa'], ['puente|ponte|bridge', 'Puente'], ['inter|interludio|interlude', 'Inter'],
  ['intro|introducci[oó]n|introdu[cç][aã]o', 'Intro'], ['final|outro', 'Final']].map(([p, n]) => [new RegExp('^(?:' + p + ')(?=\\s*(?:$|\\d|\\())', 'i'), n]);
const ORD_RE_ = new RegExp('^(' + ORDINAL_ + ')\\s+(?:parte|estrofa|verso)(?=\\s*(?:$|\\())', 'i'), ORDEN_ = ['prim', 'segu', 'terc', 'cuar', 'quin', 'sext'];
const ROMANO_RE_ = new RegExp('^((?:' + PARTES_EQ_ + ')\\s+)([ivx]+)(?=\\s*(?:$|\\())', 'i');
/** "Verso I" → "Estrofa 1"; "Interludio" → "Inter"; "Segunda Parte" → "Estrofa 2"; "Parte Final", igual. Sin las veces. */
function equivalente_(t) {
  const k = t.indexOf('('), fin = k < 0 ? t.length : k, num = r => ROMANOS_[r.toUpperCase()] || r;
  let v = t.slice(0, fin).replace(/([\s-])([IVX]+)(?=[\s-]|$)/g, (m, a, r) => a + num(r)) + t.slice(fin);
  v = v.replace(ROMANO_RE_, (m, a, r) => a + num(r)).replace(ORD_RE_, (m, o) => 'Estrofa ' + (ORDEN_.indexOf(o.slice(0, 4).toLowerCase()) + 1));
  const e = EQUIV_.find(([re]) => re.test(v));
  return e ? v.replace(e[0], e[1]) : v;
}
/** Un título escrito como se ve: con su equivalencia, salvo que la canción lo tenga tal cual (chocaba con otra parte). hay: Set de sus títulos, sin veces. */
function tituloVisto_(label, hay) {
  const m = /^([\s\S]*?)(\s*[xX×]\s*\d+\s*)?$/.exec(String(label || '')), n = m[1].trim();
  return !n || hay && hay.has(n) ? label : equivalente_(n) + (m[2] || '');
}
const titulosDe_ = L => new Set((L || []).filter(l => l.t === 'sec').map(l => String(l.v).replace(/\s*[xX×]\s*\d+\s*$/, '').trim()));
/** Los títulos de las líneas, con su equivalencia. Si dos partes distintas quedarían con el mismo, las dos conservan lo escrito (v331). */
function titulosEquiv_(L) {
  const sin = v => String(v).replace(/\s*[xX×]\s*\d+\s*$/, '').trim(), G = {}, P = []; let p = null;
  L.forEach(l => { if (l.t === 'sec') P.push(p = { n: sin(l.v), L: [] }); else if (p) p.L.push(l); });
  const ac = t => String(t).trim().split(/\s+/).join(' ') + '|', le = t => String(t).toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '') + '/';
  const firma = L => L.filter(l => l.t !== 'blank').map(l => l.t === 'pair' ? ac(l.segs.map(x => x[0]).filter(Boolean).join(' ')) + le(l.segs.map(x => x[1]).join('')) : chordy_(l.v) ? ac(l.v) : le(l.v)).join('');
  P.forEach(x => { const e = equivalente_(x.n).toLowerCase(), g = G[e] || (G[e] = {}), k = x.n.toLowerCase(), f = firma(x.L); g[k] = g[k] || {}; if (f) g[k][f] = 1; });
  const choca = new Set();
  Object.keys(G).forEach(e => { const g = G[e], K = Object.keys(g), F = K.map(k => Object.keys(g[k]).sort().join('\n')); if (K.length > 1 && F.some(f => !f || f !== F[0])) K.forEach(k => choca.add(k)); });
  L.forEach(l => { if (l.t !== 'sec') return; const n = sin(l.v), e = equivalente_(n); if (!(choca.has(n.toLowerCase()) && n.toLowerCase() !== e.toLowerCase())) l.v = e + String(l.v).trim().slice(n.length).replace(/[X×]/, 'x'); });
  return L;
}
const ultima_ = L => { for (let k = L.length - 1; k >= 0; k--) if (L[k].t !== 'blank') return L[k]; return null; };

/**
 * Convierte los párrafos de un .docx a {tono, lineas}. Las posiciones son índices de caracteres
 * (como en Python); se trabaja con Array.from para no partir caracteres.
 */
function convertirParrafos_(ps) {
  // ♭/♯ se aceptan como b/# (mismo largo: no cambia la posición de los acordes).
  ps.forEach(p => p.runs.forEach(r => { r.text = r.text.replace(/♭/g, 'b').replace(/♯/g, '#'); }));
  const m0 = /\[([^\]]+)\]/.exec(texto_(ps[0] || { runs: [] }));
  if (!m0) throw new Error('El primer párrafo no tiene el tono entre corchetes: "Título [Tono]".');
  // "(SUBE) [Coro]" / "(Baja) [Inter] (acordes)": la indicación marca el título que sigue (SPEC §6, tono por parte).
  let mod = null;
  const tono = m0[1].trim(), L = [], secs = lab => labels_(lab).forEach(v => { const ta = titAcordes_(v), o = { t: 'sec', v: ta ? ta.v : v }; if (mod) { o.mod = mod; mod = null; } L.push(o); if (ta) L.push({ t: 'mix', v: ta.ch, lado: true }); });
  let i = 1;
  const suelto = lab => { const u = ultima_(L); return !lab && !!u && u.t !== 'sec'; };   // no va debajo de un título
  while (i < ps.length) {
    let p = ps[i], t = texto_(p).replace(/\s+$/, '');
    const mm = new RegExp('^\\s*\\((sube|baja|subida|bajada)\\)\\s*(?=\\[|(?:' + PARTES_ + ')\\b)', 'i').exec(t);
    if (mm) { mod = mm[1].toUpperCase(); p = cortarRuns_(p, Array.from(mm[0]).length); ps[i] = p; t = texto_(p).replace(/\s+$/, ''); }
    const s = t.trim();
    if (!s) { L.push({ t: 'blank' }); i++; continue; }
    if (FLECHA_RE.test(s.replace(/\s+/g, ''))) { i++; continue; }
    // "Fsus2(x2)": las veces pegadas al último acorde se separan (v359).
    const pg = /\S(?=\(\s*(?:[xX×]\s*\d+|\d+\s*[xX×])\s*\)$)/.exec(t);
    if (pg && !chordyNota_(t.replace(LAB_RE, '')) && chordyNota_((t.slice(0, pg.index + 1) + ' ' + t.slice(pg.index + 1)).replace(LAB_RE, ''))) {
      let n = pg.index + 1; p = { runs: p.runs.map(r => { const a = n, z = r.text.length; n -= z; return a > 0 && a <= z ? { text: r.text.slice(0, a) + ' ' + r.text.slice(a), bold: r.bold } : r; }) }; ps[i] = p; t = texto_(p).replace(/\s+$/, '');
    }
    const m = lab_(t), lab = m ? m[1] : '';
    // m[0]: el título con los espacios de adelante ("  [Estrofa 1]"); lab no los tiene (CONV 14).
    const rest = m ? t.slice(m[0].length) : t;
    if (m && !rest.trim()) { secs(lab); i++; continue; }
    if (melodia_(rest)) {
      const o = { t: 'mix', v: rest.normalize('NFC').trim() }, a = L[L.length - 1];
      // v361: los acordes de arriba, cada uno sobre la nota que tiene debajo en el Word (cols: número de nota).
      if (!lab && a && (a.t === 'ch' || a.t === 'mix') && !melodia_(a.v)) {
        const at = texto_(ps[i - 1]).replace(/\s+$/, ''), ax = xs_(ps[i - 1]), mx = xs_(p), X = notasMel_(t).map(q => mx[q.i]);
        const st = [...at.matchAll(/\S+/g)].map(q => ax[q.index]), n = a.v.trim().split(/\s+/).length;
        if (X.length && st.length >= n) o.cols = st.slice(-n).map(x => cercana_(X, x));
      }
      if (lab) secs(lab); L.push(o); i++; continue;
    }
    if (!m) {
      const tl = tituloLibre_(s) || tituloSuelto_(s, ultima_(L));
      if (tl) { secs('[' + tl.v + ']'); if (tl.ch) L.push({ t: chordy_(tl.ch) ? 'ch' : 'mix', v: tl.ch, lado: true }); i++; continue; }
    }
    // Una línea de acordes con nota entre paréntesis solo cambia si tiene letra abajo para emparejar;
    // si no, queda como antes (letra o mixta).
    const conNota = !chordy_(rest) && chordyNota_(rest);
    if (chordy_(rest) || conNota) {
      const nxt = i + 1 < ps.length ? ps[i + 1] : null;
      const nt = nxt ? texto_(nxt).replace(/\s+$/, '') : '';
      const nm = lab_(nt), nlab = nm ? nm[1] : '', nlen = nm ? nm[0].length : 0;
      // "[Intro 1] C – G/B – …" seguido de "[Intro 2] Coro": título con acordes y otro título abajo. Son dos partes;
      // los acordes no van sobre el texto del título siguiente (CONV 14, 28-11-2026).
      if (nxt && nt.trim() && !(lab && nlab) && !soloAcordes_(nt.slice(nlen)) && !indicacion_(nt.slice(nlen)) && nt.slice(nlen).trim() && !(!nlab && (tituloLibre_(nt) || tituloSuelto_(nt, null)))) {
        if (lab) secs(lab);
        if (nlab) secs(nlab);
        const cx = xs_(p), lx = xs_(nxt);
        let lyr = nt.slice(nlen);
        const off = Array.from(nt.slice(0, nlen)).length + (Array.from(lyr).length - Array.from(lyr.replace(/^\s+/, '')).length);
        lyr = lyr.trim();
        // "_" estira la letra para que entren los acordes (Word escritos por la app; se borran al final). Al ubicar un acorde
        // no cuentan: el lugar se mide con ellos y la sílaba se busca en la letra sin ellos (02-12-2026, editar canción).
        const conG = Array.from(lyr), limpioDe = j => conG.slice(0, j).filter(ch => ch !== '_').length;
        if (conG.includes('_')) lyr = lyr.replace(/_+/g, '');
        const lyrC = Array.from(lyr), ntC = Array.from(nt), pos = [], tc = Array.from(t), labLen = Array.from(t.slice(0, m ? m[0].length : 0)).length;
        // tokens \S+ con su índice de carácter; cada nota entre paréntesis es un solo token
        const notas = [];
        if (!chordy_(rest)) for (const mn of t.matchAll(NOTA_RE)) if (esNota_(mn[0])) { const a = Array.from(t.slice(0, mn.index)).length; notas.push([a, a + Array.from(mn[0]).length]); }
        // Las veces ("x2") van con el acorde de su izquierda, nunca sobre una letra; al principio, con el último (v359).
        let k = 0, v0 = ''; const VEZ = new RegExp('^' + REP_ + '(?=\\s|$)');
        while (k < tc.length) {
          if (/\s/.test(tc[k])) { k++; continue; }
          const vz = k >= labLen && VEZ.exec(tc.slice(k).join(''));
          if (vz) { if (pos.length) pos[pos.length - 1][3] = (pos[pos.length - 1][3] || '') + ' ' + vz[0].trim(); else v0 += ' ' + vz[0].trim(); k += vz[0].length; continue; }
          const st = k, nn = notas.find(n => n[0] === st);
          if (nn) k = nn[1]; else while (k < tc.length && !/\s/.test(tc[k])) k++;
          let gr = esGrupo_(tc.slice(st, k).join(''));
          if (!nn && !gr && tc[st] === '(' && !tc.slice(st, k).includes(')')) { const z = tc.indexOf(')', k); if (z > 0 && esGrupo_(tc.slice(st, z + 1).join(''))) { k = z + 1; gr = true; } }
          if (st < labLen) continue;
          const tok = tc.slice(st, k).join(''), x = cx[st];
          let j = 0; for (let q = 1; q < lx.length; q++) if (Math.abs(lx[q] - x) < Math.abs(lx[j] - x)) j = q;
          // v365 (el Dueño): casi en el medio entre la primera consonante de una palabra y la letra que sigue, va al comienzo de la palabra.
          if (j > 0 && /\p{L}/u.test(ntC[j] || '') && /[b-df-hj-np-tv-zñ]/i.test(ntC[j - 1]) && !/\p{L}/u.test(ntC[j - 2] || ' ') && Math.abs(lx[j - 1] - x) - Math.abs(lx[j] - x) < 20) j--;
          j = limpioDe(Math.max(0, Math.min(conG.length, j - off)));
          // Los acordes unidos con guion ("{F#-G}", "D#m-B") quedan como están en el Word, con su guion (v356).
          pos.push([j, nn || gr ? tok : despegar_(tok), !nn && !gr]);
        }
        // Un paréntesis puede abarcar varios acordes del renglón: la regla se aplica al renglón entero (las notas no cuentan).
        { const q = pos.filter(x => x[2]), v = parenLista_(q.map(x => x[1])); q.forEach((x, n) => { x[1] = v[n]; }); }
        if (v0 && pos.length) pos[pos.length - 1][3] = (pos[pos.length - 1][3] || '') + v0;
        pos.forEach(x => { if (x[3]) x[1] += x[3]; });
        pos.sort((a, b) => a[0] - b[0]); // estable, como sorted() de Python
        const segs = [];
        if (!pos.length || pos[0][0] > 0) segs.push(['', pos.length ? lyrC.slice(0, pos[0][0]).join('') : lyr]);
        pos.forEach(([a, c], n) => { const e = n + 1 < pos.length ? pos[n + 1][0] : lyrC.length; segs.push([c, lyrC.slice(a, e).join('')]); });
        L.push({ t: 'pair', segs: segs.map(([c, w]) => [c, w.replace(/_+/g, '')]) });
        i += 2; continue;
      }
      if (!conNota) {
        if (lab) secs(lab);
        L.push({ t: 'ch', v: rest.trim(), ...(lab ? { lado: true } : {}) }); i++; continue;
      }
    }
    const nota = soloAcordes_(rest) || (suelto(lab) && indicacion_(rest)) || indAcordes_(rest);
    if (lab) secs(lab);
    // CONV 20: empieza con un acorde y sigue texto ("(Eb) (la 4ta vez se mutea)") → mixto; con espacios adelante,
    // anclado a la letra del renglón de arriba en esa posición (at), como se ve en el Word.
    const ini = /^\S+/.exec(rest.trim()), conAc = ini && CH_RE.test(ini[0].replace(/[{}[\]]/g, '')) && /\s\S/.test(rest.trim()) && (!lab || dosAcordes_(rest));   // al lado del título (v364): "[Coro] A Dios…" es letra
    if (nota || conAc || (/\(?[A-G][#b]?\d/.test(rest) && /\b[A-G][#b]?(m|\d|\/)/.test(rest))) {
      const o = { t: 'mix', v: rest.trim(), ...(lab ? { lado: true } : {}) }, lead = rest.length - rest.replace(/^\s+/, '').length, pp = ps[i - 1], pt = pp ? texto_(pp).replace(/\s+$/, '') : '';
      if (!lab && lead && pt.trim() && !chordyNota_(pt) && !LAB_RE.test(pt)) {
        const cx = xs_(p), lx = xs_(pp), x = cx[lead];
        let j = 0; for (let q = 1; q < lx.length; q++) if (Math.abs(lx[q] - x) < Math.abs(lx[j] - x)) j = q;
        const at = Array.from(pt).slice(j).join('').replace(/_+/g, '').trim();
        if (at && x != null) o.at = at;
      }
      L.push(o);
    }
    else L.push({ t: 'ly', v: rest.replace(/_+/g, '').trim() });
    i++;
  }
  while (L.length && L[L.length - 1].t === 'blank') L.pop();
  titulosEquiv_(vecesTitulo_(L));
  L.forEach(l => { if (l.t === 'ch') l.v = parentesis_(l.v); });
  // lado (v356): los acordes van al lado del título en el Word. Solo se guarda si la parte sigue con otro renglón de acordes debajo.
  const esAc = l => !!l && (l.t === 'ch' || (l.t === 'mix' && l.at == null));
  L.forEach((l, n) => { if (l.lado && !esAc(L[n + 1])) delete l.lado; });
  // La letra queda exactamente como está en el Word, también los espacios de más (v356); solo no van los "_" de estiramiento.
  return { tono, lineas: L };
}

function convertirDocx_(blob) { return convertirParrafos_(leerDocx_(blob)); }
