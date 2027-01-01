// "Pegar todo" (Cargar canción, SPEC §13.2, fase 5): la canción entera pegada → partes del armador.
// Los títulos de parte se reconocen con LAS MISMAS reglas que el conversor de Word (motor/Convertir.js, SPEC §6):
// "[Coro] x2", "[Coro][Repite final]", "Coro:", "CORO", "PRE-CORO", "Inter: G D Em", "INTERLUDIO(2x): G - D",
// "Intro F# - C# x2", "(Coro)", "I)", "II)". pruebas/conversor.test.mjs compara estas funciones con las del motor.
// El texto de cada parte queda tal cual (acordes arriba de la letra); lo convierte textoALineas (js/texto.js).
import { chordy, limpiarPegado, indicacion, melodia, vecesBorde, vecesDeParte, separarVeces } from './texto.js';

// Además de las del motor: los nombres que traen las páginas de acordes (Parte, Estribillo, Ponte, Refrão, "Primera
// parte"…); al armar las partes se pasan a los nuestros (tipoDe, 01-12-2026).
const ORDINAL = 'primera|primeira|primer|primero|segunda|segundo|tercera|terceira|tercer|tercero|cuarta|cuarto|quinta|quinto|sexta|sexto';
const PARTES = '(?:' + ORDINAL + ')\\s+(?:parte|estrofa|verso)|pre[- ]?estribillo|pre[- ]?coro|precoro|post[- ]?coro|interludio|instrumental|estrofa|verso|estribillo|coro|' +
  'pr[eé][- ]?refr[aã]o|interlude|solo|riff|refr[aã]o|refrain|puente|ponte|introducci[oó]n|introdu[cç][aã]o|intro|inter|final|parte|tag|chorus|verse|bridge|outro';
const LIBRE_RE = new RegExp('^((?:' + PARTES + ')(?:\\s*(?:\\d+|[IVX]+)\\b)?)\\b\\s*(.*)$', 'i');
const VECES_RE = /^(?:[xX×]\s*\d+|\(\s*(?:\d+\s*[xX×]|[xX×]\s*\d+)\s*\)|\d+\s*[xX×](?![^\s:]))\s*/, nVeces = v => /\d+/.exec(v[0])[0];
const LAB_RE = /^\s*((?:\[(?!\s*(?:\(|[Mm][Ee][Ll][Oo][Dd](?:[IiÍí][Aa]|[Yy])\s*\]))[^\]]+\]:?\s*(?:[xX×]\d+)?\s*)+)/;
const ROMANOS = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };

/** "[Coro] x2 [Puente 2a] [x2]" → ["Coro x2", "Puente 2a x2"] (labels_ del motor). */
export function etiquetas(s) {
  const out = [], re = /\[([^\]]+)\]:?\s*(?:[xX×](\d+))?/g; let m;
  while ((m = re.exec(s))) {
    const v = (m[1] + (m[2] ? ' x' + m[2] : '')).trim(), n = /^[xX×]\s*(\d+)$/.exec(v);
    if (n && out.length) out[out.length - 1] += ' x' + n[1]; else out.push(v);
  }
  return out;
}
function acordesSueltos(t) {
  const x = t.replace(/(^|[\s\-–])\/+/g, '$1 ').replace(/\/+(?=$|[\s\-–])/g, ' ');
  return /\S/.test(x) && chordy(x);
}
/** Título con acordes y las veces al final: "Intro F# - C# x2" → { v: "Intro", ch: "F# - C# x2" } (titAcordes_ del motor). */
export function tituloConAcordes(v) {
  const m = LIBRE_RE.exec(v.trim()); if (!m) return null;
  let head = m[1].replace(/\s+/g, ' '); const r = m[2].trim().replace(/^:\s*/, ''), dos = /^:/.test(m[2]);
  const vf = vecesBorde(r), ch = vf && vf.resto.trim(); if (!vf) return null;
  if (!acordesSueltos(ch) || !dos && ch.replace(/[()[\]{}]/g, '').split(/[\s\-–|/]+/).filter(Boolean).length < 2) return null;
  if (head === head.toUpperCase()) head = head.charAt(0) + head.slice(1).toLowerCase();
  return { v: head, ch: r };
}
/** Título sin corchetes ("Coro:", "CORO", "Inter: G D"): { v, ch? } o null (tituloLibre_ del motor). */
export function tituloLibre(s) {
  const m = LIBRE_RE.exec(s.trim()); if (!m) return null;
  let head = m[1].replace(/\s+/g, ' '), r = m[2].trim(), veces = '';
  const v0 = VECES_RE.exec(r); if (v0) { veces = nVeces(v0); r = r.slice(v0[0].length).trim(); }
  const dos = r.startsWith(':'); if (dos) r = r.slice(1).trim();
  const v1 = VECES_RE.exec(r); if (v1) { veces = nVeces(v1); r = r.slice(v1[0].length).trim(); }
  if (head === head.toUpperCase()) head = head.charAt(0) + head.slice(1).toLowerCase();
  const nombre = head + (veces ? ' x' + veces : '');
  if (!r) return { v: nombre };
  if (acordesSueltos(r)) return { v: nombre, ch: r };
  const ta = !veces && tituloConAcordes(s.trim()); if (ta) return ta;
  if (dos || /^\(.*\)$/.test(r)) return { v: nombre + ' ' + r };
  return null;
}
// v352: solo en lo pegado (el motor, igual que antes): el título, veces, ":" o "-", los acordes y veces al final.
const VECES = '(?:[xX×]\\s*\\d+|\\(\\s*(?:\\d+\\s*[xX×]|[xX×]\\s*\\d+)\\s*\\)|\\d+\\s*[xX×](?![^\\s:]))';
const PEGADO_RE = new RegExp('^((?:pr[eé][- ]?chorus|' + PARTES + ')(?:\\s*(?:\\d+|[IVX]+)\\b)?)\\b\\s*(' + VECES + ')?[\\s:–—-]*(' + VECES + ')?\\s*(.*?)\\s*(' + VECES + ')?$', 'i');
/** tituloLibre, y además "Intro - C F", "Inter: C F (x2)", "Solo Am x2" y "Pre-Chorus C F": título solo si lo demás son todos acordes. */
export function tituloPegado(s) {
  const m = PEGADO_RE.exec(s.trim()), v = m ? [m[2], m[3], m[5]].filter(Boolean) : [];
  if (!m || v.length > 1 || !acordesSueltos(m[4])) return tituloLibre(s);
  let head = m[1].replace(/\s+/g, ' ');
  if (head === head.toUpperCase()) head = head.charAt(0) + head.slice(1).toLowerCase();
  return { v: head + (v.length && !m[5] ? ' x' + /\d+/.exec(v[0])[0] : ''), ch: m[4] + (m[5] ? ' ' + m[5] : '') };   // v359: las del final, al título solo si es el único renglón
}
/** "(Coro)" solo en un renglón, o "I)", "II)" (tituloSuelto_ del motor). prevTitulo: el renglón anterior era un título. */
export function tituloSuelto(s, prevTitulo) {
  const r = /^([IVX]+)\)$/.exec(s.trim());
  if (r && ROMANOS[r[1]]) return { v: 'Estrofa ' + ROMANOS[r[1]] };
  const m = new RegExp('^\\(\\s*((?:' + PARTES + ')(?:\\s*\\d+)?)\\s*\\)$', 'i').exec(s.trim());
  if (!m || prevTitulo) return null;
  const h = m[1].replace(/\s+/g, ' ');
  return { v: h.charAt(0).toUpperCase() + h.slice(1).toLowerCase() };
}

// Equivalencias de títulos (v330, lista aprobada por el Dueño el 26-12-2026; SPEC §0). Cambia SOLO la palabra, y los números
// romanos pasan siempre a comunes; lo que sigue (número, paréntesis) queda tal cual y nunca se renumera. La palabra cambia si
// después no hay nada, o hay un número o un paréntesis ("Parte Final" y "Parte D" no). Instrumental, Solo, Riff, Tag… no cambian.
const EQUIV = [['pr[eé][- ]?(?:coro|estribillo|chorus|refr[aã]o)', 'PreCoro'], ['coro|estribillo|chorus|refr[aã]o|refrain', 'Coro'],
  ['estrofa|verso|verse|parte', 'Estrofa'], ['puente|ponte|bridge', 'Puente'], ['inter|interludio|interlude', 'Inter'],
  ['intro|introducci[oó]n|introdu[cç][aã]o', 'Intro'], ['final|outro', 'Final']].map(([p, n]) => [new RegExp('^(?:' + p + ')(?=\\s*(?:$|\\d|\\())', 'i'), n]);
const ORD_RE = new RegExp('^(' + ORDINAL + ')\\s+(?:parte|estrofa|verso)(?=\\s*(?:$|\\())', 'i');
const ORDEN = ['prim', 'segu', 'terc', 'cuar', 'quin', 'sext'];
const ROMANO_RE = new RegExp('^((?:' + PARTES + ')\\s+)([ivx]+)(?=\\s*(?:$|\\())', 'i');
/** "Verso I" → "Estrofa 1"; "Coro II" → "Coro 2"; "Segunda Parte" → "Estrofa 2"; "Coro 1 (y 2)", igual. */
export function equivalente(t) {
  // Romanos: en mayúsculas, en cualquier lugar antes del paréntesis; en minúsculas ("VERSO II" llega como "Verso ii"), solo detrás de la palabra.
  const k = t.indexOf('('), fin = k < 0 ? t.length : k, num = r => ROMANOS[r.toUpperCase()] || r;
  let v = t.slice(0, fin).replace(/([\s-])([IVX]+)(?=[\s-]|$)/g, (m, a, r) => a + num(r)) + t.slice(fin);
  v = v.replace(ROMANO_RE, (m, a, r) => a + num(r)).replace(ORD_RE, (m, o) => 'Estrofa ' + (ORDEN.indexOf(o.slice(0, 4).toLowerCase()) + 1));
  const e = EQUIV.find(([re]) => re.test(v));
  return e ? v.replace(e[0], e[1]) : v;
}
/** v331: títulos escritos distinto que con la equivalencia quedarían iguales ("Coro" y "Refrain") en partes distintas: conservan su
 *  palabra. partes: [{ label, texto }] → Set de títulos, en minúsculas. Son la misma parte si todas tienen la misma letra y acordes. */
function queChocan(partes) {
  const G = new Map(), out = new Set();
  partes.forEach(({ label, texto }) => { const n = sinVeces(label), e = equivalente(n).toLowerCase(), k = n.toLowerCase(), f = firma(texto);
    if (!G.has(e)) G.set(e, new Map());
    const g = G.get(e); if (!g.has(k)) g.set(k, new Set()); if (f) g.get(k).add(f); });
  G.forEach(g => { const F = [...g.values()].map(x => [...x].sort().join('\n')); if (g.size > 1 && F.some(f => !f || f !== F[0])) g.forEach((x, k) => out.add(k)); });
  return out;
}
const VECES_FIN = /\s*[xX×]\s*(\d+)\s*$/, sinVeces = l => l.replace(VECES_FIN, '').trim();
// Tipo del armador según el título: solo para la numeración de las partes agregadas a mano.
const TIPOS = [...EQUIV.map(x => x[1]), 'Instrumental', 'Solo', 'Riff'];
/** "Estribillo 2 x3" → { tipo: 'Coro', nombre: 'Coro 2', rep: 3 }. choca: ver queChocan. */
function tipoDe(label, choca) {
  const mv = VECES_FIN.exec(label), rep = mv ? Math.max(1, Math.min(99, +mv[1])) : 1;
  const escrito = sinVeces(label), nombre = equivalente(escrito);
  const w = nombre.replace(/\s*\d+[a-z]?$/i, '').toLowerCase(), t = TIPOS.find(x => x.toLowerCase() === w);
  return { tipo: !t ? 'Otro' : /^(Instrumental|Solo|Riff)$/.test(t) ? 'Inter' : t, nombre: choca.has(escrito.toLowerCase()) && escrito.toLowerCase() !== nombre.toLowerCase() ? escrito : nombre, rep };
}
/** Veces escritas después del corchete: "(x2)", "(2x)", "x2" → { n, par: con paréntesis, largo }, o null. */
function vecesFuera(t) {
  const m = /^\s*(?:\(\s*(?:[xX×]\s*\d+|\d+\s*[xX×])\s*\)|[xX×]\s*\d+|\d+\s*[xX×])(?=\s|$)/.exec(t);
  return m && { n: Math.max(1, Math.min(99, +nVeces(m))), par: m[0].includes('('), largo: m[0].length };
}
// Dos partes son la misma si tienen la misma letra Y los mismos acordes, en orden. No cuentan los espacios, las
// mayúsculas ni los signos ("Día"/"día"). Misma letra con otros acordes es otra parte (Coro 1, Coro 2) (08-12-2026).
const firma = t => t.split('\n').filter(l => l.trim()).map(l => chordy(l) ? l.trim().split(/\s+/).join(' ') + '|'
  : l.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '') + '/').join('');
/**
 * Texto pegado → { titulo, tono, partes: [{ tipo, nombre, texto, rep, de? }] } para el armador (sin ids: los pone la app).
 * - Primer renglón "Título [Tono]" (como en los Word): nombre y tono.
 * - nombre: el título, con su equivalencia (equivalente). "(x2)" o "x2" después del corchete son las veces (px: iba entre paréntesis, y así se vuelve a escribir).
 * - Una parte con título y sin contenido, o con el mismo título y el mismo texto que una anterior, es una repetición de esa
 *   (de): conserva su propio título y sus veces.
 * - Lo que va antes del primer título queda en una parte sin título (sin: true, nombre vacío), y así se guarda (v331).
 */
export function partirCancion(texto) {
  const R = limpiarPegado(texto).replace(/\r/g, '').replace(/\t/g, '    ').replace(/♭/g, 'b').replace(/♯/g, '#').split('\n');
  let titulo = '', tono = '', i = 0;
  while (i < R.length && !R[i].trim()) i++;
  const m0 = i < R.length && /^\s*([^[\]]*?[^\s[\]][^[\]]*?)\s*\[\s*([A-G][#b]?m?(?:\s*[-–/]\s*[A-G][#b]?m?)*)\s*\]\s*(?:\([+-]?\d+\)\s*)?$/.exec(R[i]);   // "[F#] (-1)" (v364)
  if (m0 && !LAB_RE.test(R[i])) { titulo = m0[1].trim(); tono = m0[2].replace(/\s+/g, ''); i++; }
  const crudas = []; let cur = null;
  // v246: "(SUBE) [Coro]" / "(Baja) Inter": la indicación va al título que sigue, como en el conversor de Word (sec.mod).
  let mod = null;
  const nueva = (label, ch) => { cur = { label, lineas: ch ? [ch] : [] }; if (mod) { cur.mod = mod; mod = null; } crudas.push(cur); };
  let prevTitulo = false, arriba = null;   // arriba (v364): acordes escritos arriba de "[Coro] letra": van con esa letra, como en el conversor
  for (; i < R.length; i++) {
    let t = separarVeces(R[i].replace(/\s+$/, ''));
    const mm = /^\s*\((sube|baja|subida|bajada)\)\s*/i.exec(t), sinMod = mm && t.slice(mm[0].length);
    if (mm && (LAB_RE.test(sinMod) || tituloPegado(sinMod.trim()) || tituloSuelto(sinMod.trim(), true))) { mod = mm[1].toUpperCase(); t = sinMod; }
    const s = t.trim();
    if (!s) { if (cur) cur.lineas.push(''); prevTitulo = false; continue; }
    const m = LAB_RE.exec(t);
    if (m) {
      const labs = etiquetas(m[1]), vf = !/[xX×]\s*\d+\s*$/.test(labs[labs.length - 1] || '') && vecesFuera(t.slice(m[0].length));
      const ini = m[0].length + (vf ? vf.largo : 0), rest = t.slice(ini);
      labs.forEach((l, k) => { const ta = tituloConAcordes(l); nueva(ta ? ta.v : l, ta ? ta.ch : null); if (k < labs.length - 1) cur.vacia = true; });
      if (vf) cur.vf = vf;
      if (arriba != null) { cur.lineas.push(arriba); arriba = null; }
      if (rest.trim()) cur.lineas.push(' '.repeat(ini) + rest);
      prevTitulo = true; continue;
    }
    const tl = tituloPegado(s) || tituloSuelto(s, prevTitulo);
    // v352: con letra abajo, los acordes conservan su columna (como con corchetes), para caer en su sílaba.
    const sig = R[i + 1] || '', letra = sig.trim() && !chordy(sig) && !melodia(sig) &&!LAB_RE.test(sig) && !tituloPegado(sig) && !tituloSuelto(sig, true);
    if (tl) { nueva(tl.v, tl.ch ? (letra ? ' '.repeat(t.lastIndexOf(tl.ch)) : '') + tl.ch : null); prevTitulo = true; continue; }
    // "(x2)" solo, justo debajo del título: así queda en los Word que escribe la app.
    const vb = prevTitulo && cur && !cur.vf && !cur.lineas.length && !/[xX×]\s*\d+\s*$/.test(cur.label) && vecesFuera(s);
    if (vb && vb.par && vb.largo === s.length) { cur.vf = vb; continue; }
    const ms = chordy(s) && LAB_RE.exec(sig), rs = ms ? sig.slice(ms[0].length).trim() : '';
    if (rs && !vecesFuera(rs) && !chordy(rs) && !indicacion(rs)) { arriba = t; continue; }
    if (!cur) { nueva('', null); cur.sin = true; }
    cur.lineas.push(t); prevTitulo = false;
  }
  const partes = [];
  // v245: los renglones vacíos del principio de la parte se conservan (como en lo pegado); los del final, no.
  crudas.forEach(c => { while (c.lineas.length && !c.lineas[c.lineas.length - 1].trim()) c.lineas.pop(); });
  // v359: "x2" al borde del único renglón de acordes de la parte: al título.
  crudas.forEach(c => { const v = !c.sin && !c.vf && !/[xX×]\s*\d+\s*$/.test(c.label) && vecesDeParte(c.lineas.join('\n')); if (v) { c.label += ' x' + v.n; c.lineas = v.texto.split('\n'); } });
  const choca = queChocan(crudas.map(c => ({ label: c.label, texto: c.lineas.join('\n') })));
  crudas.forEach(c => {
    const tx = c.lineas.join('\n'), td = tipoDe(c.label, choca);
    const p = { tipo: td.tipo, nombre: td.nombre, texto: tx, rep: c.vf ? c.vf.n : td.rep, ...(c.vf && c.vf.par ? { px: true } : {}), ...(c.mod ? { mod: c.mod } : {}), ...(c.sin ? { sin: true } : {}) };
    // Repetición: sin contenido → la primera anterior con ese título o, si no hay, con la misma primera palabra (como
    // blocksOf de js/songs.js); con contenido → solo si el título y el texto son los mismos.
    const n = p.nombre.toLowerCase(), con = partes.filter(x => !x.de && x.texto.trim());
    const igual = tx.trim() ? con.find(x => x.nombre.toLowerCase() === n && firma(x.texto) && firma(x.texto) === firma(tx))
      : con.find(x => x.nombre.toLowerCase() === n) || con.find(x => x.nombre.toLowerCase().split(' ')[0] === n.split(' ')[0]);
    if (igual) { p.de = igual; p.texto = ''; }
    partes.push(p);
  });
  return { titulo, tono, partes };
}
