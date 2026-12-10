// Diagrama del acorde (fase 7, v197): notas, voicing de piano a dos manos, mástil de bajo y posiciones de guitarra.
// Funciones puras (sin DOM ni estado). Significados y reglas: referencia/acordes-inventario.md §0 (Lautaro, 10-12-2026).
import { GUITARRA } from './acordes-guitarra.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOM = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];   // nombre de las 12 notas (y tonos de chords-db)
const LAT = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' };
const pcDe = n => (PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? 11 : 0)) % 12;

// Tipo (como se escribe en los Word) → [nombre interno, intervalos desde la raíz]. "2" = add2, "4" = add4 (con 3.ª),
// "9" = add9 (sin 7.ª), "7dim" = dim7; m711 = m11, m79 = m9, 74 = 7sus4.
const T = {};
const def = (claves, id, iv) => claves.forEach(k => { T[k] = [id, iv]; });
def(['', 'M', 'maj'], 'major', [0, 4, 7]);
def(['m', 'min', 'mi'], 'minor', [0, 3, 7]);
def(['m7', 'min7', 'mi7'], 'm7', [0, 3, 7, 10]);
def(['4', 'add4', 'add11'], 'add4', [0, 4, 5, 7]);
def(['2', 'add2'], 'add2', [0, 2, 4, 7]);
def(['9', 'add9', '(9)'], 'add9', [0, 4, 7, 14]);
def(['7'], '7', [0, 4, 7, 10]);
def(['sus', 'sus4'], 'sus4', [0, 5, 7]);
def(['sus2'], 'sus2', [0, 2, 7]);
def(['maj7', '7M', 'M7', 'Maj7'], 'maj7', [0, 4, 7, 11]);
def(['5'], '5', [0, 7]);
def(['dim', 'º', '°', 'o'], 'dim', [0, 3, 6]);
def(['dim7', '7dim', 'º7', '°7', 'o7'], 'dim7', [0, 3, 6, 9]);
def(['maj9', '7M9', 'M9'], 'maj9', [0, 4, 7, 11, 14]);
def(['6', 'add6'], '6', [0, 4, 7, 9]);
def(['11'], '11', [0, 7, 10, 14, 17]);
def(['aug', '+'], 'aug', [0, 4, 8]);
def(['m9', 'm79', 'm7(9)'], 'm9', [0, 3, 7, 10, 14]);
def(['m11', 'm711', 'm7(11)'], 'm11', [0, 3, 7, 10, 14, 17]);
def(['7#9', '7(#9)'], '7#9', [0, 4, 7, 10, 15]);
def(['7aug5', '7#5', 'aug7', '7+'], 'aug7', [0, 4, 8, 10]);
def(['7sus4', '7sus', '74'], '7sus4', [0, 5, 7, 10]);
def(['m2', 'madd2', 'madd9', 'm(9)', 'm9add'], 'madd2', [0, 2, 3, 7]);
def(['m7b5', 'm7(b5)', 'ø'], 'm7b5', [0, 3, 6, 10]);
def(['mmaj7', 'm7M', 'mM7', 'm(maj7)'], 'mmaj7', [0, 3, 7, 11]);
def(['maj11'], 'maj11', [0, 4, 7, 11, 14, 17]);
def(['m6'], 'm6', [0, 3, 7, 9]);
def(['7b9'], '7b9', [0, 4, 7, 10, 13]);
def(['9sus4', '9sus'], '9sus4', [0, 5, 7, 10, 14]);
def(['13'], '13', [0, 4, 7, 10, 14, 21]);

/** "C#m7/G#", "(Do7)", "{Am}" → { raiz, tipo, id, iv, bajo } (pc 0–11). null si no es un acorde que se sepa leer. */
export function leerAcorde(txt) {
  let t = String(txt || '').trim().replace(/^[([{]+|[)\]},.;:]+$/g, '').replace(/^[([{]+/, '');
  t = t.replace(/^(Do|Re|Mi|Fa(?!dd|ug)|Sol|La|Si)/, m => LAT[m]);   // cifrado latino (Fadd9 y Faug son americanos)
  const m = t.match(/^([A-G])([#b]?)(.*?)(?:\/([A-G][#b]?))?$/);
  if (!m) return null;
  const tipo = m[3], d = T[tipo];
  if (!d) return null;
  const raiz = pcDe(m[1] + m[2]), bajo = m[4] ? pcDe(m[4]) : null;
  return { nombre: t, raiz, tipo, id: d[0], iv: d[1], bajo: bajo === raiz ? null : bajo, raizTxt: m[1] + m[2], bajoTxt: m[4] || '' };
}

/** Nombres de las notas del acorde, de la raíz para arriba (el bajo, si es otra nota, primero). */
// v200: cada nota con # o b según el acorde (F# → A#, Bb → D F, B7dim → Ab): letra por grado desde la raíz;
// si saldría E#, B#, Cb, Fb o doble alteración, el nombre simple con la alteración de la raíz.
const LETRAS = 'CDEFGAB', NAT = [0, 2, 4, 5, 7, 9, 11];
const SOST = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], BEM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export function nombreNota(a, p) {
  p = ((p % 12) + 12) % 12;
  if (a.bajo != null && p === a.bajo && a.bajoTxt) return a.bajoTxt;
  const r = a.raizTxt || NOM[a.raiz], i = (p - a.raiz + 12) % 12;
  let g = [0, 1, 1, 2, 2, 3, 4, 4, 4, 5, 6, 6][i];
  if (i === 9 && a.id === 'dim7') g = 6;
  if (i === 3 && a.iv.some(x => x % 12 === 4)) g = 1;      // #9
  if (i === 6 && a.id === 'maj11') g = 3;                   // #11
  const L = LETRAS[(LETRAS.indexOf(r[0]) + g) % 7], d = (p - NAT[LETRAS.indexOf(L)] + 12) % 12;
  const n = d === 0 ? L : d === 1 ? L + '#' : d === 11 ? L + 'b' : '';
  if (n && !['E#', 'B#', 'Cb', 'Fb'].includes(n)) return n;
  return (r.includes('b') || r === 'F' ? BEM : SOST)[p];
}
export function notasDe(a) {
  const ps = [...new Set(a.iv.map(i => (a.raiz + i) % 12))];
  return (a.bajo != null ? [a.bajo, ...ps.filter(p => p !== a.bajo)] : ps).map(p => nombreNota(a, p));
}

// Mano derecha (intervalos desde la raíz). El resto: el acorde entero (tríada o tétrada) en la MD.
const MD = { maj7: [4, 7, 11], m7: [3, 7, 10], m7b5: [3, 6, 10], 7: [4, 7, 10], m9: [3, 7, 10, 14], maj11: [14, 18, 21],
  11: [10, 14, 17], m11: [3, 10, 14, 17] };
const ONCE = new Set(['11', 'm11', 'maj11']);

/** Piano a dos manos (0 = el C de la izquierda; 2 octavas, 3 si la MD llega más arriba): { mi: [tecla], md: [teclas] }. Reglas de Lautaro:
 * 0–9 en la octava base; 10 y 11 pasan a la siguiente si raíz + intervalo ≥ 12; 12 o más (9.ª, 11.ª) toman la octava
 * más alta de las notas de abajo, agrupadas; en las de 11.ª se comparan con la raíz de la estructura de arriba. */
export function piano(a) {
  const mi = a.bajo != null ? a.bajo : a.raiz;
  // v199: con bajo (X/Y), la MD es el acorde X entero (tríada con sus agregados), aunque repita la nota del bajo.
  const ivs = (a.bajo != null ? a.iv : MD[a.id] || a.iv).slice().sort((x, y) => x - y);
  const md = []; let arriba = null;
  ivs.forEach(i => {
    let p;
    if (i <= 9) p = (a.raiz + i) % 12;
    else if (i <= 11) p = a.raiz + i;
    else {
      const oct = Math.floor(Math.max(mi, ...md) / 12);
      p = (a.raiz + i) % 12 + 12 * oct;
      if (ONCE.has(a.id) && i % 12 === 5 && arriba != null && p < arriba) p += 12;
    }
    if (arriba == null) arriba = p;
    md.push(p);
  });
  // v198: la MI va en la octava de abajo y la MD siempre arriba de ella: lo que quedó en o debajo de la MI sube una octava.
  let D = md.map(p => p <= mi ? p + 12 : p);
  // Con bajo, el acorde X desde su raíz (A/C# = A C# E arriba del C#): lo que quedó debajo de su raíz sube una octava.
  // v200: con o sin bajo, el acorde desde su raíz (posición fundamental): lo que quedó debajo de la primera nota sube.
  D = D.map(p => p < D[0] ? p + 12 : p);
  return { mi: [mi], md: [...new Set(D)].sort((x, y) => x - y) };
}

/** Bajo de 4 cuerdas (E A D G), trastes 0–7: dónde está el bajo (fuerte) y las otras notas (suaves). */
export function bajo(a) {
  const cu = [4, 9, 2, 7], b = a.bajo != null ? a.bajo : a.raiz, otras = new Set(a.iv.map(i => (a.raiz + i) % 12));
  const fuerte = [], suave = [];
  cu.forEach((c, s) => { for (let f = 0; f <= 7; f++) { const p = (c + f) % 12; if (p === b) fuerte.push([s, f]); else if (otras.has(p)) suave.push([s, f]); } });
  return { fuerte, suave };
}

// Nombre interno → sufijo de chords-db. add4 = add11 y add2 = add9 (mismas notas).
const SUF = { major: 'major', minor: 'minor', add4: 'add11', add2: 'add9', madd2: 'madd9' };
/** Posiciones de guitarra: { pos: [[trastes, base, cejillas]], bajoAparte: nombre del bajo si la tabla no lo tiene } o null. */
export function guitarra(a) {
  const k = GUITARRA[NOM[a.raiz]]; if (!k) return null;
  const s = SUF[a.id] || a.id;
  if (a.bajo != null && (a.id === 'major' || a.id === 'minor')) {
    const con = k[(a.id === 'minor' ? 'm/' : '/') + NOM[a.bajo]];
    if (con) return { pos: con, bajoAparte: '' };
  }
  const pos = k[s]; if (!pos) return null;
  return { pos, bajoAparte: a.bajo != null ? nombreNota(a, a.bajo) : '' };
}

// ---------- Dibujos (SVG, colores por variables de css/app.css) ----------
const NEGRA = [1, 3, 6, 8, 10];
/** Teclado de 2 octavas con las teclas de la mano izquierda (MI) y la derecha (MD) marcadas. */
export function svgPiano(a) {
  const { mi, md } = piano(a), W = 20, H = 96, blancas = [], N = Math.max(...md) > 23 ? 36 : 24;
  for (let p = 0; p < N; p++) if (!NEGRA.includes(p % 12)) blancas.push(p);
  const x = p => { const i = blancas.filter(b => b < p).length; return NEGRA.includes(p % 12) ? i * W - 6 : i * W; };
  const marca = p => mi.includes(p) ? 'mi' : md.includes(p) ? 'md' : '';
  const punto = (p, cx, cy) => { const m = marca(p); return m ? `<circle class="acd-${m}" cx="${cx}" cy="${cy}" r="6"/><text class="acd-t" x="${cx}" y="${cy + 3.5}">${m === 'mi' ? 'I' : 'D'}</text>` : ''; };
  let s = `<svg class="acd-piano" viewBox="-1 -1 ${blancas.length * W + 2} ${H + 2}" role="img" aria-label="Piano: mano izquierda ${mi.map(p => nombreNota(a, p)).join(', ')}; mano derecha ${md.map(p => nombreNota(a, p)).join(', ')}">`;
  blancas.forEach(p => { s += `<rect class="acd-bl${marca(p) ? ' on' : ''}" x="${x(p)}" y="0" width="${W}" height="${H}" rx="3"/>`; });
  for (let p = 0; p < N; p++) if (NEGRA.includes(p % 12)) s += `<rect class="acd-ne" x="${x(p)}" y="0" width="12" height="58" rx="2"/>`;
  blancas.forEach(p => { s += punto(p, x(p) + W / 2, H - 14); });
  for (let p = 0; p < N; p++) if (NEGRA.includes(p % 12)) s += punto(p, x(p) + 6, 44);
  return s + '</svg>';
}
/** Mástil de bajo horizontal (cuerda G arriba), trastes 0–7. */
export function svgBajo(a) {
  const { fuerte, suave } = bajo(a), F = 38, S = 20, X0 = 36, Y0 = 12, nombres = ['E', 'A', 'D', 'G'];
  const y = s => Y0 + (3 - s) * S, cx = f => f === 0 ? X0 - 12 : X0 + (f - .5) * F;
  let o = `<svg class="acd-bajo" viewBox="0 0 ${X0 + 7 * F + 6} ${Y0 * 2 + 3 * S + 12}" role="img" aria-label="Bajo: nota ${nombreNota(a, a.bajo != null ? a.bajo : a.raiz)}">`;
  for (let f = 0; f <= 7; f++) o += `<line class="acd-tr${f === 0 ? ' cejuela' : ''}" x1="${X0 + f * F}" x2="${X0 + f * F}" y1="${Y0}" y2="${Y0 + 3 * S}"/>`;
  [3, 5, 7].forEach(f => { o += `<circle class="acd-ref" cx="${X0 + (f - .5) * F}" cy="${Y0 + 3 * S + 9}" r="2.5"/>`; });
  for (let s = 0; s < 4; s++) o += `<line class="acd-cu" x1="${X0}" x2="${X0 + 7 * F}" y1="${y(s)}" y2="${y(s)}"/><text class="acd-cn" x="3" y="${y(s) + 4}">${nombres[s]}</text>`;
  suave.forEach(([s, f]) => { o += `<circle class="acd-suave" cx="${cx(f)}" cy="${y(s)}" r="5"/>`; });
  fuerte.forEach(([s, f]) => { o += `<circle class="acd-fuerte" cx="${cx(f)}" cy="${y(s)}" r="8"/>`; });
  return o + '</svg>';
}
/** Diagrama de guitarra vertical (cuerda 6 a la izquierda), 5 trastes desde el traste base. */
export function svgGuitarra(p) {
  const [tr, base, cej] = p, fr = [...tr].map(c => c === 'x' ? -1 : parseInt(c, 36)), C = 22, F = 30, X0 = 26, Y0 = 26;
  const xx = s => X0 + s * C, yy = f => Y0 + (f - .5) * F;
  let o = `<svg class="acd-guit" viewBox="0 0 ${X0 + 5 * C + 22} ${Y0 + 5 * F + 8}" role="img" aria-label="Guitarra">`;
  for (let f = 0; f <= 5; f++) o += `<line class="acd-tr${f === 0 && base === 1 ? ' cejuela' : ''}" x1="${X0}" x2="${X0 + 5 * C}" y1="${Y0 + f * F}" y2="${Y0 + f * F}"/>`;
  for (let s = 0; s < 6; s++) o += `<line class="acd-cu" x1="${xx(s)}" x2="${xx(s)}" y1="${Y0}" y2="${Y0 + 5 * F}"/>`;
  if (base > 1) o += `<text class="acd-cn" x="${X0 + 5 * C + 6}" y="${Y0 + F / 2 + 4}">${base}</text>`;
  (cej || []).forEach(b => { const ss = fr.map((f, i) => f === b ? i : -1).filter(i => i >= 0); if (ss.length > 1) o += `<rect class="acd-cej" x="${xx(ss[0]) - 7}" y="${yy(b) - 7}" width="${xx(ss[ss.length - 1]) - xx(ss[0]) + 14}" height="14" rx="7"/>`; });
  fr.forEach((f, s) => {
    if (f < 0) o += `<text class="acd-x" x="${xx(s)}" y="${Y0 - 8}">×</text>`;
    else if (f === 0) o += `<circle class="acd-aire" cx="${xx(s)}" cy="${Y0 - 12}" r="5"/>`;
    else if (!(cej || []).includes(f) || fr.filter(x => x === f).length < 2) o += `<circle class="acd-fuerte" cx="${xx(s)}" cy="${yy(f)}" r="8"/>`;
  });
  return o + '</svg>';
}

/** Instrumento del diagrama según lo que toca la persona ("Bajo", "Guitarra acústica", "Piano"…): piano, guitarra o bajo. */
export const instrumentoDe = i => /bajo/i.test(i || '') ? 'bajo' : /guitarra/i.test(i || '') ? 'guitarra' : /piano|teclad/i.test(i || '') ? 'piano' : '';
