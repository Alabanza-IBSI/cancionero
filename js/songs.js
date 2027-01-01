import { chordy } from './texto.js';
// Lógica de canciones: bloques, arreglos, búsqueda e historial. Sin DOM.

export const norm = t => String(t || '').toLowerCase().normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

const lineText = l => l.t === 'pair' ? l.segs.map(x => x[1]).join('') : (l.t === 'ly' ? l.v : '');

/** Agrega índices de búsqueda a cada canción (no modifica la estructura original). */
export function prepare(songs) {
  songs.forEach(s => {
    // Renglón de acordes entre barras ("/B-E-F#-G#m-F#-B/", Dios de promesas, 08-12-2026): el motor de antes lo manda
    // como letra; se lee como acordes (misma regla que el conversor nuevo, motor/Convertir.js chordy_).
    s.lineas = (s.lineas || []).map(l => l.t === 'ly' && String(l.v).includes('/') && chordy(l.v) ? { t: 'ch', v: l.v } : l);
    s._lines = s.lineas.map(lineText).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    s._idx = norm(s.titulo + ' ' + (s.interprete || ''));
    s._ly = norm(s._lines.join(' '));
    s._lt = s._lines.map(l => norm(l).split(' ').filter(Boolean));
  });
  return songs;
}

export const base = l => String(l || '').replace(/\s*[x×]\s*\d+\s*$/i, '').trim();
export const repOf = l => { const m = /[x×]\s*(\d+)\s*$/i.exec(l || ''); return m ? +m[1] : 1; };
export const rOf = e => e.rep ?? repOf(e.label);
export const labOf = e => e.label == null ? '' : (base(e.label) + (rOf(e) > 1 ? ' x' + rOf(e) : ''));

/** Bloques: desde un [Título] hasta el siguiente. Los títulos vacíos referencian al primero con igual nombre base. */
export function blocksOf(s) {
  if (s._b) return s._b;
  const B = []; let cur = { label: '', lines: [] };
  s.lineas.forEach(l => {
    if (l.t === 'sec') { if (cur.label || cur.lines.some(x => x.t !== 'blank')) B.push(cur); cur = { label: l.v, sec: l, lines: [] }; }
    else cur.lines.push(l);
  });
  B.push(cur);
  B.forEach((b, i) => { b.id = i; b.has = b.lines.some(x => x.t !== 'blank'); b.base = base(b.label).toLowerCase(); });
  B.forEach(b => {
    if (b.has) return;
    const m = B.find(o => o.has && o.id < b.id && o.base === b.base)
      || B.find(o => o.has && o.id < b.id && o.base.split(' ')[0] === b.base.split(' ')[0]);
    b.ref = m ? m.id : null;
  });
  return (s._b = B);
}

/**
 * Variantes de una parte: bloques de la canción con la misma letra y distintos acordes (ej. Coro, Coro 1, Coro 2).
 * Devuelve los bloques (uno por cada juego de acordes distinto, empezando por el de `src`); [] si no tiene variantes.
 */
export function variantesDe(s, src) {
  // Acordes de una línea para comparar: sin los grupos [ ] / { } ni el puente final "(Eb)" o "(C) (G)" (dependen del tono
  // de la parte siguiente), sin paréntesis de paso "(C - G)" ni separadores.
  const acordes = (txt, puente) => {
    let t = String(txt).replace(/\[[^\]]*\]|\{[^}]*\}/g, ' ');
    if (puente) t = t.replace(/(?:\([^()]*\)?\s*)+$/, ' ');
    return t.replace(/[()|/]\s*(?=\s|$)|[()]/g, ' ').split(/[\s\-–]+/).filter(x => /^[A-G]/.test(x)).join(' ');
  };
  const B = blocksOf(s), huella = b => {
    let ly = '', ch = '';
    b.lines.forEach(l => {
      if (l.t === 'pair') { ly += l.segs.map(x => x[1]).join(''); ch += ' ' + acordes(l.segs.map(x => x[0]).filter(Boolean).join(' '), l.puente); }
      else if (l.t === 'ly') { if (!SUBA.test(l.v.trim())) ly += ' ' + l.v; }
      else if (l.t === 'ch' || l.t === 'mix') ch += ' ' + acordes(l.v, l.puente);
    });
    return { ly: norm(ly).replace(/[^a-z]/g, ''), ch: ch.replace(/\s+/g, ' ').trim() };
  };
  if (!s._var) s._var = B.map(b => b.has ? huella(b) : null);
  const H = s._var, h = H[src];
  if (!h || !h.ly) return [];
  // Los mismos acordes en otro tono no son una variante: es la parte repetida después de modular.
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const ac = t => { const m = /^([A-G])([#b]?)(.*)$/.exec(t); return m ? [(PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, m[3].replace(/\/([A-G])([#b]?)/, '/')] : null; };
  const transporte = (a, b) => {
    const A = a.split(' ').map(ac), Z = b.split(' ').map(ac);
    if (!a || A.length !== Z.length || A.some(x => !x) || Z.some(x => !x)) return false;
    const d = (Z[0][0] - A[0][0] + 12) % 12;
    return d !== 0 && A.every((x, i) => x[1] === Z[i][1] && (Z[i][0] - x[0] + 12) % 12 === d);
  };
  const out = [B[src]], vistos = new Set([h.ch]);
  B.forEach((b, k) => { const x = H[k]; if (x && x.ly === h.ly && !vistos.has(x.ch) && !out.some(o => transporte(H[o.id].ch, x.ch))) { vistos.add(x.ch); out.push(b); } });
  return out.length > 1 ? out : [];
}

// "(Sube a A)" / "(Baja a F#)": indicación de cambio de tono (la vista la reemplaza por el indicador).
export const SUBA = /^\(?\s*(sube|baja|subida|bajada)\s+(?:a|al)\s+([A-G][#b]?m?)\s*\)?\.?$/i;
// En Cantante (v339): "(Sube)" a secas, que sobra al lado del "(Sube a X)" de la misma parte.
export const SUBE_SOLO = /^\(\s*(sube|baja)\s*\)$/i;
/** Indicación con acordes escrita entre la letra ("Subida a F: (Bb/C C)", "(Solo D)"): en Cantante no va. "A" y "E" también son palabras:
 *  un renglón con letra nunca se oculta. Misma regla que pdfConAcordes_ (motor/PdfReunion.js). */
export const conAcordes = v => {
  const T = v.split(/[\s–\-,:()|]+|\/\//).filter(Boolean), ac = T.filter(x => /^[A-G][#b]?(?:m|maj|sus|add|dim)?\d*(?:\/[A-G][#b]?)?\.*$/.test(x));
  if (ac.every(x => /^[AE]\.*$/.test(x)) && T.some(x => !ac.includes(x) && /[a-zà-ÿ]{2}/i.test(x))) return false;
  return ac.length >= (/^\(.*\)$/.test(v) ? 1 : 2);
};
const soloIndicacion = b => { const r = b.lines.filter(l => l.t !== 'blank'); return r.length > 0 && r.every(l => l.t === 'ly' && SUBA.test(l.v.trim())); };
/**
 * Bloque cuya letra y acordes se muestran para el bloque `id`. Un bloque que solo trae "(Sube/Baja a X)"
 * repite el bloque anterior con el mismo nombre (en el tono nuevo); los demás se muestran a sí mismos.
 */
export function contenidoDe(s, id) {
  const B = blocksOf(s), b = B[id];
  if (!b || !soloIndicacion(b)) return b;
  for (let k = b.id - 1; k >= 0; k--) if (B[k].base === b.base && B[k].has && !soloIndicacion(B[k])) return B[k];
  return b;
}

export const defArr = s => blocksOf(s).map(b => ({ src: b.has ? b.id : b.ref, label: b.label, rep: repOf(b.label) }));
/** Mismas partes, en el mismo orden y con las mismas repeticiones que el Word (sin mirar tonos ni acordes editados). */
export const mismoOrden = (s, arr) => JSON.stringify((arr || []).map(e => ({ src: e.nueva ? null : e.src, label: e.label, rep: e.rep }))) === JSON.stringify(defArr(s));
// v206: misma estructura (qué parte y cuántas veces) que el Word, sin mirar nombres ni formato.
// Una parte que en el Word es solo el título ("[Inter 1]" repetido) cuenta como la parte a la que remite.
const firmaArr = (a, B) => (a || []).map(p => (p.nueva ? 'n' : B[p.src] && !B[p.src].has && B[p.src].ref != null ? B[p.src].ref : p.src) + 'x' + (p.rep || 1)).join(',');
export const mismaEstructura = (s, arr) => firmaArr(arr, blocksOf(s)) === firmaArr(defArr(s), blocksOf(s));
/** "orden modificado": solo si en la reunión se cambió el orden a propósito (ordenPropio); en reuniones de antes, si la estructura no es la del Word. */
export const ordenCambiado = (s, c) => c.tipo !== 'medley' && (c.arr || []).length > 0 && (c.ordenPropio === true || (c.ordenPropio == null && !!s && !mismaEstructura(s, c.arr)));
export const isDefArr = (s, arr) => mismoOrden(s, arr) && !(arr || []).some(e => e.tono || e.nueva || e.lineas);

/** Líneas a mostrar según el arreglo. En modo músico los bloques repetidos se muestran solo con su título. */
export function arrLines(s, arr, musician) {
  const B = blocksOf(s), seen = new Set(), out = [];
  arr.forEach(e => {
    const L = labOf(e), sec = B[e.src] && B[e.src].sec;
    if (L) out.push({ t: 'sec', v: L, mod: sec && sec.mod, tono: sec && sec.tono });
    if (e.src == null || !B[e.src]) return;
    if (musician && seen.has(e.src)) return;
    seen.add(e.src); B[e.src].lines.forEach(l => out.push(l));
  });
  return out;
}

export const blockText = b => b ? b.lines.map(lineText).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean) : [];

// ---------- Historial ----------

export const todayISO = () => { const t = new Date(); return isoOf(t); };
export const isoOf = t => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
/** ISO (AAAA-MM-DD) → DD-MM-AAAA */
export const fmt = f => f ? f.split('-').reverse().join('-') : '';

// ---------- Tonos tocados (igual que tonosTocados_ de motor/Tonos.js) ----------
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAY = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], MEN = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];
const tpc = t => { const m = /^([A-G])([#b]?)(m?)$/.exec(String(t || '').trim()); return m ? { pc: (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, m: !!m[3] } : null; };
const tmas = (t, n) => { const k = tpc(t); if (!k) return t; const pc = ((k.pc + n) % 12 + 12) % 12; return k.m ? MEN[pc] : MAY[pc]; };
const tint = (a, b) => { const x = tpc(a), y = tpc(b); if (!x || !y) return 0; let d = ((y.pc - x.pc) % 12 + 12) % 12; return d > 5 ? d - 12 : d; };
const sinRep = a => a.filter((t, i) => t && (i === 0 || t !== a[i - 1]));

/** Secuencia de tonos por canción de un ítem de reunión (canción o medley). songById: id → canción. */
export function tonosTocados(item, songById) {
  const medley = item.tipo === 'medley';
  const ids = medley ? (item.canciones || []).map(c => c.id) : [item.id];
  const quienDe = id => medley ? (((item.canciones || []).find(c => c.id === id) || {}).quien || item.quien) : item.quien;
  const s0 = songById(ids[0]);
  const modul = medley || (item.modulante != null ? !!item.modulante : !!(s0 && s0.modulante));
  if (!modul) return [{ id: item.id, quien: item.quien, tonos: [item.tono || (s0 && s0.tono) || ''] }];
  const B = {}; ids.forEach(id => { const s = songById(id); if (s) B[id] = blocksOf(s); });
  let arr = item.arr && item.arr.length ? item.arr : [];
  if (!arr.length) arr = medley ? [].concat(...ids.filter(id => B[id]).map(id => defArr(songById(id)).map(e => ({ ...e, cancion: id })))) : (B[item.id] ? defArr(songById(item.id)) : []);
  const por = {}; ids.forEach(id => { por[id] = []; });
  let toc = null, esc = null, ant = null;
  arr.forEach(p => {
    const id = medley ? p.cancion : item.id, b = p.src != null && B[id] ? B[id][p.src] : null;
    const sec = b && b.sec, e = sec && sec.tono || (songById(id) || {}).tono || null;
    if (sec && sec.transicion) return;
    const t = p.tono ? p.tono : toc == null ? (item.tono || e) : (id === ant && e && esc) ? tmas(toc, tint(esc, e)) : toc;
    toc = t; if (e) esc = e; ant = id; if (por[id]) por[id].push(t);
  });
  return ids.map(id => ({ id, quien: quienDe(id), tonos: sinRep(por[id] || []).length ? sinRep(por[id]) : [item.tono || ''] }));
}

/** Los tonos de una canción en una reunión, como van al Registro: los del título del Word en el tono de la reunión ("F# - A"); en un medley, o
 *  con tonos propios, los que se tocaron ("G→Ab"). Igual que tonoRegistro_ de motor/Tonos.js (v365). */
export function tonoRegistro(item, t, songById) {
  const T = t.tonos.filter(Boolean), s = songById(t.id), real = T.join('→');
  if (T.length < 2 || !s || item.tipo === 'medley' || (item.arr || []).some(p => p.tono)) return real;
  const w = ((/\[([^\]]+)\]\s*(?:\([^()]*\)\s*)?(?:\.docx)?$/i.exec(s.fuente || '') || [])[1] || '').split(/\s*[-–,→/]\s*|\s+/).filter(Boolean);
  if (w.length < 2 || !w.every(tpc)) return real;
  const n = tint(w[0], T[0]), S = n ? w.map(k => tmas(k, n)) : w, pcs = L => [...new Set(L.map(k => (tpc(k) || {}).pc))].sort().join();
  return pcs(S) === pcs(T) ? S.join(' - ') : real;
}

/** Ítems de una reunión como lista plana { id, tono: 'G - Ab - A', quien }: cada canción de un medley por separado. */
// v258: memoria por reunión: el Inicio y la lista de Canciones calculan el historial de cada canción recorriendo todas las
// reuniones, y esto se repetía por cada fila. Se recalcula si cambia la reunión (se edita en el lugar) o sus canciones.
// shortcut: la firma de cada canción es tono + modulante + cantidad de renglones; un cambio de tono de una parte que no
// cambie eso no se ve hasta recargar los datos. Si pasa, sumar a la firma lo que falte.
const PLANOS = new WeakMap();
export function itemsPlanos(r, songById = () => null) {
  const ids = []; (r.canciones || []).forEach(x => x.tipo === 'medley' ? (x.canciones || []).forEach(c => ids.push(c.id)) : ids.push(x.id));
  const firma = JSON.stringify(r.canciones || []) + ids.map(id => { const s = songById(id); return s ? `|${s.tono}${s.modulante ? 'm' : ''}${(s.lineas || []).length}` : '|-'; }).join('');
  const c = PLANOS.get(r); if (c && c.f === songById && c.firma === firma) return c.out;
  const out = itemsPlanos0(r, songById); PLANOS.set(r, { f: songById, firma, out }); return out;
}
function itemsPlanos0(r, songById) {
  const out = [];
  (r.canciones || []).forEach(x => tonosTocados(x, songById).forEach(t => out.push({ id: t.id, tono: tonoRegistro(x, t, songById), quien: t.quien })));
  return out;
}

/** Registros de una canción (id o lista de ids: versiones del mismo título en otros tonos)
 *  = registro histórico + canciones de reuniones. */
export function historyOf(id, registro, reuniones, songById) {
  const ids = new Set([].concat(id)), has = x => ids.has(x);
  const a = registro.filter(x => has(x.id)).map(x => ({ ...x }));
  // Las reuniones ya volcadas a Registro no se cuentan dos veces (si Registro todavía no
  // trae esa fecha, p. ej. porque se anotó durante esta misma carga, se cuenta la reunión).
  reuniones.filter(r => !r.registrada || !registro.some(x => x.f === r.fecha)).forEach(r => itemsPlanos(r, songById).forEach(c => { if (has(c.id)) a.push({ f: r.fecha, id: c.id, t: c.tono, q: c.quien }); }));
  return a.sort((x, y) => (x.f || '').localeCompare(y.f || ''));
}

/** Última vez y tono por persona. Solo cuentan fechas hasta hoy (o sin fecha). */
export function summary(id, registro, reuniones, songById) {
  const T = todayISO();
  const a = historyOf(id, registro, reuniones, songById).filter(x => !x.f || x.f <= T);
  const last = [...a].reverse().find(x => x.f), per = {};
  a.forEach(x => { if (x.q) per[x.q] = { t: x.t, f: x.f || (per[x.q] || {}).f, n: ((per[x.q] || {}).n || 0) + 1 }; });
  return { last, per };
}

/** ¿Están las palabras w en T, en ese orden (puede haber otras en el medio)? Enteras, y la última como comienzo de palabra (v358). */
const enOrden = (T, w) => { let i = 0; for (const t of T) if (i < w.length && (i === w.length - 1 ? t.startsWith(w[i]) : t === w[i])) i++; return i === w.length; };
/** Búsqueda por título/intérprete (rank 0) o por letra (rank 1): en un renglón, o seguida si cruza al siguiente. Ignora acentos y mayúsculas. */
export function search(songs, q) {
  const w = norm(q).split(' ').filter(Boolean);
  if (!w.length) return songs.map(s => ({ s }));
  const out = [];
  songs.forEach(s => {
    const inT = enOrden(s._idx.split(' '), w);
    let snip = '';
    if (!inT) {
      let n = s._lt.findIndex(T => enOrden(T, w));
      if (n < 0) {   // la frase cruza renglones: se muestra el renglón donde empieza
        let p = (' ' + s._ly).indexOf(' ' + w.join(' ')); if (p < 0) return;
        n = s._lt.findIndex(T => { const largo = T.length ? T.join(' ').length + 1 : 0; if (p < largo) return true; p -= largo; return false; });
      }
      snip = s._lines[n] || '';
    }
    out.push({ s, snip, rank: inT ? 0 : 1 });
  });
  return out.sort((a, b) => a.rank - b.rank);
}

