// Una parte como texto, igual que en los Word: el renglón de acordes arriba del de letra (letra monoespaciada).
// textoALineas lo vuelve a convertir con las mismas reglas del conversor (motor/Convertir.js, SPEC §6):
// líneas de acordes, notas entre paréntesis, ( ), [ ] y { }. En monoespaciada la columna es exacta.

// Acordes (28-11-2026): además de lo de antes, "7M" (A7M/C#, C7M), "7dim" (G7dim), "7aug5" (Eb7aug5/C#) y alteraciones
// entre paréntesis (E7(#9)). Un bajo con calidad ("E/C#m", "D/Bm7") o dos acordes pegados no son acordes: quedan como texto.
const CH_RE = /^\(?[A-G][#b]?(m|maj|min|sus|add|dim|aug|M|º|°)?\d*(sus\d*|add\d*|maj\d*|dim\d*|aug\d*|M\d*|b\d+|#\d+|\((?:[#b]?\d+[+-]?,?)+\))*(\/[A-G][#b]?)?\)?[,.]?$/;
// Paréntesis (regla cerrada, SPEC §0, 29-11-2026): un acorde entre ( ) es opcional ("a veces se hace") y se transporta como
// cualquiera. Si un paréntesis encierra varios, es un grupo (voz del piano) y queda tal cual: "(F# B C# F#)", "(B-F#-B)" (10-12-2026).
// Los pegados se separan: "D(F#m)" = "D (F#m)".
const ALT_RE = /\((?:[#b]?\d+[+-]?,?)+\)/g;                       // alteraciones: E7(#9), C(9)
/** Separa los acordes pegados por un paréntesis: "D(F#m)" → "D (F#m)", "(F#m)A9" → "(F#m) A9", "(Am-)G" → "(Am)-G". Un bajo entre paréntesis ("A9/(C#)") no se toca. */
const despegar = t => String(t).replace(/([-–])\)/g, ')$1').replace(/([^\s(\[{\-–|/])\((?=[A-G])/g, '$1 (').replace(/\)(?=[A-G])/g, ') ');
/** Un acorde con un paréntesis sin cerrar o sin abrir: "(Gm" → "(Gm)", "F)" → "F". */
function parenSolo(c) {
  const x = String(c).replace(ALT_RE, ''), a = (x.match(/\(/g) || []).length, b = (x.match(/\)/g) || []).length;
  if (a > b) return c.replace(/([\]},.]*)$/, ')$1');
  if (b > a) { const k = c.lastIndexOf(')'); return c.slice(0, k) + c.slice(k + 1); }
  return c;
}
/** Grupo de notas en un paréntesis, separadas por espacios o guiones: "(F# B C# F#)", "(B-F#-B)". */
function esGrupo(g) {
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
function parenLista(arr) {
  const P = arr.map(t => despegar(t).split(/(\s+|[-–|])/)), ch = [];
  P.forEach((ps, e) => ps.forEach((p, k) => { if (/^[(\[{]*[A-G]/.test(p)) ch.push([e, k]); }));
  const dif = ([e, k]) => { const x = P[e][k].replace(ALT_RE, ''); return (x.match(/\(/g) || []).length - (x.match(/\)/g) || []).length; };
  const solo = ([e, k]) => { P[e][k] = parenSolo(P[e][k]); };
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
const parentesis = t => parenLista([t])[0];
const tokens = t => despegar(t).replace(/[()[\]{}]/g, '').replace(/\/\//g, '').split(/[\s\-–|]+/).map(x => x.replace(/^\/+|\/+$/g, '')).filter(Boolean);
export const chordy = t => { const k = tokens(t); return k.length > 0 && k.every(x => CH_RE.test(x)); };
// Renglones que el Word no puede guardar tal cual (SPEC §0, 04-12-2026): al volver a leerlo, el conversor los lee distinto.
// En PRUEBA: Al que es digno, Dios de promesas y Tu proveerás. → lista de textos para avisar antes de guardar.
const PARTE = /^(intro|estrofa|verso|pre-?coro|coro|puente|inter|interludio|final|outro|tag|instrumental)\b[\s\d]*$/i;
export const cambiosAlGuardar = L => (L || []).flatMap((l, i) =>
  l.t === 'ly' && PARTE.test(String(l.v).trim()) ? [`«${l.v}» pasaría a ser el nombre de una parte.`]
  : l.t === 'ch' && !chordy(l.v) ? [`«${l.v}» se leería como letra, no como acordes.`]
  : l.t === 'ch' && L[i + 1] && L[i + 1].t === 'ly' ? [`«${String(l.v).replace(/\s+/g, ' ')}» quedaría como acordes de «${L[i + 1].v}».`] : []);
// Marcas que no son acordes ni letra y no impiden que el renglón sea de acordes (v356): las veces ("x2", "(2x)") y las flechas ("{>>>}").
const REP = '\\(?\\s*(?:[xX×]\\s*\\d{1,2}|\\d{1,2}\\s*[xX×])\\s*\\)?';   // v359: "x2", "(x2)", "2x", "(2x)", "(x 2)"
const MARCA_RE = new RegExp('(^|\\s)(?:' + REP + '|[({[]?[<>]{2,}[)}\\]]?)(?=\\s|$)', 'g');
const NOTA_RE = /[[{]?\([^()]*\)[\]}]?/g;
function esNota(m) {
  const x = m.replace(/^[[{]?\(|\)[\]}]?$/g, '').trim();
  if (/^(sube|baja|subida|bajada|pasa|modula)\s+(a|al)\s/i.test(x) || /^(add|sus|maj|min|dim|aug)\d*$/.test(x)) return false;   // "Faug(add11)" es un acorde
  return x.split(/[\s:,;.]+/).some(w => /[A-Za-zÀ-ÿ]{3,}/.test(w) && !CH_RE.test(w));
}
const sinNotas = t => String(t).replace(NOTA_RE, m => esNota(m) ? ' '.repeat(m.length) : m);
const chordyNota = t => { if (chordy(t)) return true; const s = sinNotas(t).replace(MARCA_RE, '$1'); return s !== t && /\S/.test(s) && chordy(s); };
// v356, como en el motor: acordes con "(Baja a F)", y renglones que son solo una indicación para los músicos.
const SUBE_A_RE = /\(\s*(?:sube|baja|subida|bajada|pasa|modula)\s+(?:a|al)\s+[A-G][#b]?m?\s*\)/gi;
const soloAcordes = t => chordyNota(String(t).replace(SUBE_A_RE, ' '));
/** v359: las veces al final (o al principio) de un renglón de acordes ("C Am F x2", "(2x) C Am") → { n, resto }, o null. El resto conserva sus columnas. */
export function vecesBorde(t) {
  const f = new RegExp('^(.*\\S)\\s+' + REP + '\\s*$').exec(t), i = !f && new RegExp('^\\s*' + REP + '(?=\\s)').exec(t); if (!f && !i) return null;
  const resto = f ? f[1] : ' '.repeat(i[0].length) + t.slice(i[0].length), n = +/\d+/.exec(f ? t.slice(f[1].length) : i[0])[0];
  return n > 1 && soloAcordes(resto) ? { n, resto } : null;
}
/** Las veces pegadas al último acorde se separan: "Fsus2(x2)" → "Fsus2 (x2)". */
export const separarVeces = t => { const s = String(t).replace(/(\S)(\(\s*(?:[xX×]\s*\d+|\d+\s*[xX×])\s*\)\s*)$/, '$1 $2'); return s !== t && !chordyNota(t) && chordyNota(s.replace(/^\s*\[[^\]]*\]/, '')) ? s : t; };
/** v359 (el Dueño): texto de una parte con un solo renglón de acordes (con o sin su letra; el de melodía no cuenta) y veces al borde → { n, texto } sin ellas, para el título; si no, null. */
export function vecesDeParte(texto) {
  const R = String(texto || '').split('\n').map(separarVeces), K = R.map((l, i) => l.trim() && !melodia(l) ? i : -1).filter(i => i >= 0), [a, b] = K;
  if (!K.length || K.length > 2 || (K.length === 2 && (b !== a + 1 || soloAcordes(R[b]) || indicacion(R[b])))) return null;
  const v = vecesBorde(R[a]); if (!v) return null;
  R[a] = v.resto; return { n: v.n, texto: R.join('\n') };
}
const INDICA_RE = /\b\d+\s?(?:ra|da|ta|era|°|ª)\b|\b(?:primer|segund|tercer|cuart|[uú]ltim)[ao]? (?:vez|vuelta)\b|\bveces\b|\brepit|\brepet|\bacordes?\b|\b(?:intro|inter|interludio|estrofa|puente)\b|^\(\s*(?:sub|baj)\S*\s+(?:de tono|medio tono|un tono|½|\+)|\b(?:mutea|empalma)/i;
// v358: renglón con notas de melodía ("[Melodía] E.., Eb", "Melody: E.., Eb"): no es título ni letra; sus notas se transponen. Como melodia_ del motor.
// v359: también "Melodía - E, Eb" y "Melodía E, Eb"; sin dos puntos ni corchetes, solo si lo demás son todas notas.
const MEL_RE = /^\s*(?:[<>]{2,}\s*)?(?:(\[\s*(?:melod[ií]a|melody)\s*\]\s*[:\-–—]?)|(?:melod[ií]a|melody)(\s*:|\s*[\-–—]|(?=\s)))/i;
export const melodia = t => { t = String(t).normalize('NFC'); const m = MEL_RE.exec(t), r = m && t.slice(m[0].length); if (!m || m[1]) return !!m;
  return m[2].includes(':') ? /(?:^|[\s,.\-–|(])[A-G][#b]?(?=[\s,.\-–|)]|$)/.test(r) : /^(?:[\s,.\-–|()/]*[A-G][#b]?(?=[\s,.\-–|()/]|$))+[\s,.\-–|()/]*$/.test(r); };
/** v361: las notas de un renglón de melodía, en orden: [{ i: dónde empieza, t }]. "cols" de ese renglón dice sobre qué nota (número) va cada acorde de arriba. */
export const notasMel = v => { v = String(v).normalize('NFC'); const m = MEL_RE.exec(v), d = m ? m[0].length : 0;
  return [...v.slice(d).matchAll(/\S+/g)].map(x => ({ i: d + x.index, t: x[0] }))
    .filter(x => /^[([{\/\-–|.,]*[A-G][#b]?(?![A-Za-zÀ-ÿ#])/.test(x.t) && !(/^[AE]$/.test(x.t) && /^\s+(?![yeo]\s)[a-zà-ÿ]/.test(v.slice(x.i + 1)))); };
/** La nota más cercana a la posición x; X: dónde empieza cada nota. */
const cercana = (X, x) => X.reduce((a, q, n) => Math.abs(q - x) < Math.abs(X[a] - x) ? n : a, 0);
export const rotuloMel = v => (MEL_RE.exec(String(v).normalize('NFC')) || [''])[0];
/** v364: indicación con palabras y dos acordes o más, no toda entre paréntesis: "Subida a F: (Bb/C C)", "(para volver a empezar) : C - G".
 *  "A" y "E" no cuentan: también son palabras. */
const sueltas = t => String(t).split(/[\s–\-,:;()|]+/).filter(Boolean);
const indAcordes = t => !!String(t).replace(NOTA_RE, '').trim() && !soloAcordes(t) && sueltas(t).filter(x => CH_RE.test(x) && !/^[AE]$/.test(x)).length >= 2 && sueltas(t).some(x => /[A-Za-zÀ-ÿ]{3,}/.test(x) && !CH_RE.test(x));
export function indicacion(t) {
  if (melodia(t) || indAcordes(t)) return true;
  const s = String(t).trim(), g = s.match(NOTA_RE);
  if (!g || s.replace(NOTA_RE, '').trim() || !g.some(esNota)) return false;
  return INDICA_RE.test(s) || s.split(/[\s–\-,:;()[\]|]+/).some(x => /^[A-G]/.test(x) && !/^[AE]$/.test(x) && CH_RE.test(x));
}
/** Cambia cada nota con palabras de un texto de acordes ("(2da vez A/B – B)") por f(nota); lo demás queda. */
export const conNotas = (t, f) => String(t).replace(NOTA_RE, m => esNota(m) ? f(m) : m);
const textoAcordes = l => l.t === 'pair' ? l.segs.map(x => x[0]).filter(Boolean).join(' ') : l.t === 'ch' || (l.t === 'mix' && !melodia(l.v)) ? l.v : '';

/**
 * Líneas de una parte → texto. chord(c) transporta un acorde (o una nota con acordes adentro); line(v, mix) una línea.
 */
export function lineasATexto(L, chord, line) {
  const out = [];
  let mapa = null;   // v250: columna de cada letra del último par (para los acordes anclados abajo)
  let ult = '';   // último renglón de letra, tal como queda escrito (para ubicar un mixto anclado: v220)
  const columna = at => { // columna de "at" en ult, salteando "_"
    const pos = []; let pl = '';
    for (let k = 0; k < ult.length; k++) { const c = ult[k]; if (c === '_') continue; pos.push(k); pl += c; }
    const j = pl.lastIndexOf(at); return j >= 0 ? pos[j] : 0;
  };
  let melEsp = null;   // v361: el renglón de melodía ya ubicado con sus acordes
  (L || []).forEach((l, n, A) => {
    const m = mapa; mapa = null;
    if (melEsp != null) { out.push(melEsp); melEsp = null; return; }
    const sig = A[n + 1];
    if ((l.t === 'ch' || (l.t === 'mix' && l.at == null && !indicacion(l.v))) && sig && sig.t === 'mix' && Array.isArray(sig.cols) && melodia(sig.v)) {   // cada acorde, en la columna de su nota
      const tk = line(l.v, l.t === 'mix').split(/\s+/).filter(Boolean); let v = line(String(sig.v).normalize('NFC'), true), f = '';
      if (tk.length === sig.cols.length && sig.cols.every(c => c < notasMel(v).length)) {
        tk.forEach((c, k) => { const x = notasMel(v)[sig.cols[k]].i, min = f ? f.length + 1 : 0;
          if (x < min && sig.cols[k] !== sig.cols[k - 1]) v = v.slice(0, x) + ' '.repeat(min - x) + v.slice(x);   // no entra: la melodía se estira
          f = f.padEnd(Math.max(x, min)); const N = notasMel(v), s = N[sig.cols[k] + 1], a = N[sig.cols[k]].i;
          if (s && s.i - f.length <= f.length - a) v = v.slice(0, s.i) + ' '.repeat(2 * f.length - a - s.i + 1) + v.slice(s.i);   // dos acordes en una nota: la siguiente, más lejos
          f += c; });
        out.push(f); melEsp = v; return;
      }
    }
    if (l.t === 'ch' && m && Array.isArray(l.cols)) {
      const tk = line(l.v, false).split(/\s+/).filter(Boolean);
      if (tk.length === l.cols.length) { let f = ''; tk.forEach((x, n) => { const c = m[Math.min(m.length - 1, l.cols[n])]; f = (f ? f.padEnd(Math.max(c, f.length + 1)) : ' '.repeat(c)) + x; }); out.push(f); return; }
    }
    if (l.t === 'blank') out.push('');
    else if (l.t === 'sec') out.push((l.mod ? '(' + l.mod + ') ' : '') + '[' + l.v + ']');   // v328: "(SUBE) [Inter]", como en el Word
    else if (l.t === 'ly') { out.push(l.v); ult = l.v; }
    else if (l.t === 'ch' || l.t === 'mix') out.push(' '.repeat(l.t === 'mix' && l.at ? columna(l.at) : 0) + line(l.v, l.t === 'mix'));
    else if (l.t === 'pair') {
      // Si un acorde no entra sobre su sílaba (acordes juntos), la letra se estira como en el Word, con "_" ("de_rro_ta"):
      // al convertir se borran, y la letra queda igual (v356: antes, entre palabras, con espacios).
      let fila = '', letra = '';
      const cols = [];
      l.segs.forEach(([c, t], n) => {
        if (c) {
          const min = fila.length ? fila.length + 1 : 0;
          if (min > letra.length) {
            letra = letra.padEnd(min, l.segs.slice(n).some(x => x[1]) ? '_' : ' ');
          }
          fila = fila.padEnd(letra.length) + chord(c);
        }
        for (let q = 0; q < t.length; q++) cols.push(letra.length + q);
        letra += t;
      });
      cols.push(letra.length); out.push(fila, letra); ult = letra; mapa = cols;
    }
  });
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.join('\n');
}

/**
 * Texto → líneas, en el tono en que se escribió. chord(c) / line(v, mix) pasan al tono escrito.
 * conPuente: la parte original tenía acordes puente (( ) al final). Devuelve { lineas, avisos }.
 */
/**
 * Texto copiado de páginas de acordes: saca los caracteres invisibles (espacio de ancho cero, guion suave, BOM) y pasa
 * los espacios raros (espacio duro, espacios tipográficos) a espacios comunes. Sin esto, renglones que se ven bien no
 * se reconocen: ni títulos ni acordes.
 */
export const limpiarPegado = t => String(t || '').replace(/[​-‍⁠﻿­]/g, '').replace(/[   -   　]/g, ' ')
  // "Dm7(5-)" / "C(5+)" → "Dm7(b5)" / "C(#5)": mismo acorde, en la forma que entienden las reglas de guiones y paréntesis.
  .replace(/([A-G][#b]?[^\s()]*)\((\d+)([+-])\)/g, (m, a, n, s) => a + '(' + (s === '-' ? 'b' : '#') + n + ')');

/**
 * Cargar canción: renglones seguidos de solo acordes (intro, interludio, final copiados en varios renglones) van en
 * uno, separados con " | ". Si el último de la tanda tiene letra abajo, queda aparte: son los acordes de esa letra.
 * Al mostrarse, un renglón largo pasa abajo cortando en los "|".
 */
export function juntarAcordes(texto) {
  const R = limpiarPegado(texto).replace(/\r/g, '').split('\n'), out = [];
  const esAc = l => l.trim() && chordy(l), letra = l => l != null && l.trim() && !chordy(l) && !/^\s*\[/.test(l) && !melodia(l);
  for (let i = 0; i < R.length;) {
    if (!esAc(R[i])) { out.push(R[i]); i++; continue; }
    let j = i; while (j < R.length && esAc(R[j])) j++;
    const fin = letra(R[j]) && j - i > 1 ? j - 1 : j;
    if (fin - i > 1) out.push(R.slice(i, fin).map(l => l.trim()).join('  |  ')); else if (fin > i) out.push(R[i]);
    for (let k = fin; k < j; k++) out.push(R[k]);
    i = j;
  }
  return out.join('\n');
}

// exacto (v246, cargadas desde la app): cada acorde en su columna aunque esté después de la última letra (la letra se
// completa con espacios). Sin exacto (Word), va al final de la letra. La letra queda como está escrita, menos los "_" (v356).
export function textoALineas(texto, chord, line, conPuente, exacto) {
  const R = limpiarPegado(texto).replace(/\r/g, '').replace(/♭/g, 'b').replace(/♯/g, '#').replace(/\t/g, '    ').split('\n').map(x => separarVeces(x.replace(/\s+$/, '')));
  const L = [], avisos = [];
  let ultPar = null;   // v250: último par acordes/letra (para anclar a su letra un renglón de solo acordes de abajo)
  const ac = c => /\s|^\([^()]*[-–]/.test(c) ? c.split(/([-–|\s])/).map(p => CH_RE.test(p.replace(/[{}()[\]]/g, '')) ? chord(p) : p).join('') : chord(c);
  const casi = (t, n) => {                            // casi todo acordes: avisa qué no se pudo leer
    const k = tokens(sinNotas(t).replace(MARCA_RE, '$1')), malos = k.filter(x => !CH_RE.test(x));
    if (k.length >= 2 && malos.length && malos.length * 2 <= k.length)
      avisos.push(`Renglón ${n}: no reconozco “${malos.join(' ')}” como acorde; quedó como letra.`);
  };
  for (let i = 0; i < R.length; i++) {
    const t = R[i], s = t.trim(), n = i + 1;
    if (!s) { L.push({ t: 'blank' }); continue; }
    if (melodia(s)) {
      const o = { t: 'mix', v: line(s.normalize('NFC'), true) }, a = L[L.length - 1], X = notasMel(t).map(q => q.i), st = [...(R[i - 1] || '').matchAll(/\S+/g)].map(q => q.index);
      if (a && (a.t === 'ch' || a.t === 'mix') && !melodia(a.v) && X.length && st.length === a.v.split(/\s+/).filter(Boolean).length) o.cols = st.map(x => cercana(X, x));
      L.push(o); continue;
    }
    if (/^\[(?!\s*\()[^\]]+\]$/.test(s) && !chordy(s)) { avisos.push(`Renglón ${n}: “${s}” parece un título de parte; acá no se cambian los títulos, quedó como letra.`); L.push({ t: 'ly', v: s }); continue; }
    const conNota = !chordy(t) && chordyNota(t);
    if (chordy(t) || conNota) {
      const nt = i + 1 < R.length ? R[i + 1] : '';
      if (nt.trim() && !soloAcordes(nt) && !indicacion(nt) && !/^\[[^\]]+\]$/.test(nt.trim())) {
        // Par acordes / letra: cada acorde se ancla a la letra en su columna.
        const lead = nt.length - nt.replace(/^\s+/, '').length, pos = [];
        let lyr = nt.trim();
        const notas = conNota ? [...t.matchAll(NOTA_RE)].filter(m => esNota(m[0])).map(m => [m.index, m.index + m[0].length]) : [];
        // Las veces ("x2") van con el acorde de su izquierda, nunca sobre una letra; al principio, con el último (v359).
        let k = 0, v0 = ''; const VEZ = new RegExp('^' + REP + '(?=\\s|$)');
        while (k < t.length) {
          if (/\s/.test(t[k])) { k++; continue; }
          const vz = VEZ.exec(t.slice(k));
          if (vz) { if (pos.length) pos[pos.length - 1][3] = (pos[pos.length - 1][3] || '') + ' ' + vz[0].trim(); else v0 += ' ' + vz[0].trim(); k += vz[0].length; continue; }
          const st = k, nn = notas.find(x => x[0] === st);
          if (nn) k = nn[1]; else while (k < t.length && !/\s/.test(t[k])) k++;
          let gr = esGrupo(t.slice(st, k));
          if (!nn && !gr && t[st] === '(' && !t.slice(st, k).includes(')')) { const z = t.indexOf(')', k); if (z > 0 && esGrupo(t.slice(st, z + 1))) { k = z + 1; gr = true; } }
          const tok = t.slice(st, k), j = Math.max(0, exacto ? st - lead : Math.min(lyr.length, st - lead));
          pos.push([j, nn || gr ? tok : despegar(tok), !nn && !gr]);   // los guiones quedan ("{F#-G}"), v356
        }
        // Un paréntesis puede abarcar varios acordes del renglón: la regla se aplica al renglón entero (las notas no cuentan).
        { const q = pos.filter(x => x[2]), v = parenLista(q.map(x => x[1])); q.forEach((x, n) => { x[1] = v[n]; }); }
        if (v0 && pos.length) pos[pos.length - 1][3] = (pos[pos.length - 1][3] || '') + v0;
        pos.forEach(x => { if (x[3]) x[1] += x[3]; });
        const segs = [];
        if (exacto && pos.length) lyr = lyr.padEnd(pos[pos.length - 1][0]);
        if (!pos.length || pos[0][0] > 0) segs.push(['', pos.length ? lyr.slice(0, pos[0][0]) : lyr]);
        pos.forEach(([a, c], q) => segs.push([ac(c), lyr.slice(a, q + 1 < pos.length ? pos[q + 1][0] : lyr.length)]));
        L.push({ t: 'pair', segs: segs.map(([c, w]) => [c, w.replace(/_+/g, '')]) });
        i++; ultPar = { r: i, n: L.length - 1, lead, lyr }; continue;
      }
      if (!conNota) {
        const o = { t: 'ch', v: line(parentesis(s), false) };
        // v250: debajo de una letra, cada acorde queda en su letra (cols: lugar en el texto de la letra, sin acordes).
        if (ultPar && ultPar.r === i - 1 && ultPar.n === L.length - 1) {
          const largo = L[ultPar.n].segs.map(x => x[1]).join('').length, st = [...t.matchAll(/\S+/g)].map(m => m.index - ultPar.lead);
          const lugar = j => { j = Math.max(0, Math.min(ultPar.lyr.length, j)); return Math.min(largo, ultPar.lyr.slice(0, j).replace(/_+/g, '').length); };
          if (st.length && st.length === o.v.split(/\s+/).filter(Boolean).length) o.cols = st.map(lugar);
        }
        L.push(o); continue;
      }
    }
    const nota = soloAcordes(t) || (L.some(l => l.t !== 'blank') && indicacion(t)) || indAcordes(t);
    if (!nota) casi(t, n);
    // v220: "      (Eb) (la 4ta vez se mutea)": empieza con un acorde y sigue texto → mixto (el acorde se transporta). Con
    // espacios adelante, queda anclado a la letra de arriba en esa columna (at: la letra desde ahí).
    const ini = /^\S+/.exec(s), conAc = ini && CH_RE.test(ini[0].replace(/[{}[\]]/g, '')) && /\s\S/.test(s);
    if (nota || conAc || (/\(?[A-G][#b]?\d/.test(s) && /\b[A-G][#b]?(m|\d|\/)/.test(s))) {
      const o = { t: 'mix', v: line(s, true) }, lead = t.length - t.replace(/^\s+/, '').length, pr = i > 0 ? R[i - 1] : '';
      const at = lead && pr.trim() && !chordyNota(pr) && pr.length > lead ? pr.slice(lead).replace(/_+/g, '').trim() : '';
      if (at) o.at = at;
      L.push(o);
    }
    else L.push({ t: 'ly', v: s.replace(/_+/g, '') });
  }
  while (L.length && L[L.length - 1].t === 'blank') L.pop();
  while (L.length && L[0].t === 'blank') L.shift();
  // [ ] = para modular, { } = para repetir; ( ) al final de la parte = puente (solo si la parte original lo tenía).
  L.forEach(l => { const x = sinNotas(textoAcordes(l)); if (/\[[^\]]*\]/.test(x)) l.modula = true; if (/\{[^}]*\}/.test(x)) l.repite = true; });
  if (conPuente) {
    const u = [...L].reverse().find(l => l.t === 'pair' || l.t === 'ch');
    if (u && /\)\s*$/.test(textoAcordes(u).replace(/\[[^\]]*\]|\{[^}]*\}/g, '').trim())) u.puente = true;
  }
  if (!L.length) avisos.push('La parte quedó vacía.');
  return { lineas: L, avisos };
}
