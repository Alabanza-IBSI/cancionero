// Teoría musical: transposición, cifrado americano / latino / grados.
// Funciones puras: no tocan el DOM ni el estado global.
import { blocksOf, defArr } from './songs.js';

export const SH = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const FL = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export const LAT = { C:'Do', D:'Re', E:'Mi', F:'Fa', G:'Sol', A:'La', B:'Si' };
export const KEYS = ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const DEG = {0:'I',1:'bII',2:'II',3:'bIII',4:'III',5:'IV',6:'#IV',7:'V',8:'bVI',9:'VI',10:'bVII',11:'VII'};

// E#, B#, Fb y Cb se leen y se escriben siempre F, C, E y B (el Dueño, 31-12-2026).
const SIMPLE = { 'E#': 'F', 'B#': 'C', Fb: 'E', Cb: 'B' };
export const simple = n => String(n || '').replace(/^(?:E#|B#|Fb|Cb)/, x => SIMPLE[x]);
export const idx = n => { n = simple(n); const i = SH.indexOf(n); return i < 0 ? FL.indexOf(n) : i; };

/** Tono base de una canción ("Ab", "Dm"). */
export const baseKey = song => simple(((song.tono || '').match(/^[A-G][#b]?m?/) || ['C'])[0]);

// Nombres de tono: F# (nunca Gb), Db, Eb, Ab, Bb; en menor, C#m, F#m, G#m, Ebm, Bbm.
const TONO_MAY = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const TONO_MEN = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

/** Tono resultante de transponer `song` `sh` semitonos. Sin transporte, tal como está escrito. */
export function keyAt(song, sh) {
  const k = baseKey(song), m = k.endsWith('m'), r = k.replace(/m$/, '');
  if ((sh % 12 + 12) % 12 === 0 && idx(r) >= 0) return k;
  const i = (idx(r) + sh + 120) % 12;
  return (m ? TONO_MEN : TONO_MAY)[i];
}

// Nombre de una nota según el grado en el tono: los grados de la escala con su letra, y los prestados
// como bII, bIII, #IV, bVI y bVII (en A: Bb, C, D#, F, G). Así se elige # o b según el tono de destino.
const LETRAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], LETRA_PC = [0, 2, 4, 5, 7, 9, 11];
const PASO = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];      // semitonos desde la tónica → letras desde la tónica
function nombreEnTono(pc, key) {
  const r = key.replace(/m$/, ''), L0 = LETRAS.indexOf(r[0]), t = idx(r);
  if (L0 < 0 || t < 0) return SH[pc];
  const L = (L0 + PASO[(pc - t + 12) % 12]) % 7, acc = ((pc - LETRA_PC[L]) % 12 + 18) % 12 - 6;
  const n = acc === 0 ? LETRAS[L] : acc === 1 ? LETRAS[L] + '#' : acc === -1 ? LETRAS[L] + 'b' : null;
  // E#, B#, Cb, Fb o dobles alteraciones: se escribe la nota más simple.
  return !n || /^(E#|B#|Cb|Fb)$/.test(n) ? (TONO_MAY[pc].length === 1 ? TONO_MAY[pc] : (acc > 0 ? SH[pc] : FL[pc])) : n;
}

/** El bajo de un acorde, con el nombre que le toca según la raíz (v365, el Dueño): "E/Gb" → "E/F#", "C#/Eb" → "C#/D#". Sin cambio (null) si es el
 *  semitono de arriba, la quinta de un aumentado o si quedaría E#, B#, Cb, Fb o una doble alteración. Igual en pdfBajo_ de motor/PdfReunion.js. */
function bajoDe(raiz, pc, resto) {
  const t = idx(raiz), d = (pc - t + 12) % 12, L = (LETRAS.indexOf(raiz[0]) + (d === 6 && /dim|º|°|b5/.test(resto) ? 4 : PASO[d])) % 7, a = ((pc - LETRA_PC[L]) % 12 + 18) % 12 - 6, n = LETRAS[L] + (a === 1 ? '#' : a === -1 ? 'b' : '');
  return t < 0 || d === 1 || (d === 8 && /aug|\+|#5/.test(resto)) || Math.abs(a) > 1 || /^(E#|B#|Cb|Fb)$/.test(n) ? null : n;
}

/** Semitonos (−5…+6) para llevar la canción al tono `target`. */
export function shiftTo(song, target) {
  const sh = (idx(target.replace(/m$/, '')) - idx(baseKey(song).replace(/m$/, '')) + 12) % 12;
  return sh > 6 ? sh - 12 : sh;
}

/** Equivalente en KEYS (lista de tonos elegibles) del tono original. */
export function keyOption(song) {
  const t = baseKey(song);
  return KEYS.includes(t) ? t : (KEYS.find(k => idx(k) === idx(t.replace(/m$/, ''))) || 'C');
}

/** Nombre de tono para mostrar según cifrado (0 = C, 1 = Do, 2 = I usa americano). */
export const showKey = (k, not) => not === 1 ? k.replace(/^[A-G]/, c => LAT[c]) : k;

const degOf = (n, tonic) => { const i = idx(n); return i < 0 ? n : DEG[(i - tonic + 12) % 12]; };

/**
 * Crea un transpositor para un contexto (canción, desplazamiento, cifrado).
 * Devuelve { chord(c), line(text, strict) }.
 * Sin transporte, los acordes quedan tal como están escritos; con transporte, # o b según el tono de destino.
 * nom(tono): su nombre según la ficha (v358, "C#" y no "Db"); si no es el escrito, los acordes también se nombran con él.
 */
export function transposer(song, sh, not, nom = k => k) {
  const key = nom(keyAt(song, sh)), igual = (sh % 12 + 12) % 12 === 0 && key === baseKey(song), tonic = idx(key.replace(/m$/, ''));
  const nombre = n => { const i = idx(n); return i < 0 ? n : igual ? simple(n) : nombreEnTono((i + sh + 120) % 12, key); }, cif = o => not === 1 && idx(o) >= 0 ? LAT[o[0]] + o.slice(1) : o;
  const uno = c => {
    if (not === 2) {
      return c.replace(/^([(\[{]*)([A-G][#b]?)([^/\])}]*)/, (m, p, r, q) => {
        let d = degOf(FL[(idx(r) + sh + 120) % 12], tonic);
        if (/^m(?!aj)/.test(q)) { d = d.replace(/[IV]+/, x => x.toLowerCase()); q = q.slice(1); }
        return p + d + q;
      }).replace(/\/(\(?)([A-G][#b]?)/, (m, p, r) => '/' + p + degOf(FL[(idx(r) + sh + 120) % 12], tonic));
    }
    let raiz = '';
    return c.replace(/^([(\[{]*)([A-G][#b]?)/, (m, p, r) => p + cif(raiz = nombre(r))).replace(/\/(\(?)([A-G][#b]?)/, (m, p, r) => '/' + p + cif(raiz && bajoDe(raiz, (idx(r) + sh + 120) % 12, c) || nombre(r)));
  };
  // Mismo criterio que pdfAcordes_ de motor/PdfReunion.js (v323): se separa por guiones y barras, y de cada pieza se transporta lo que
  // es un acorde, con sus paréntesis, corchetes o barras alrededor ("(G-A)", "C/A-D7/Ab", "|F", "A9/(C#)"). Lo demás ("(FIGURA)") queda.
  const partir = p => { const m = /^([(\[{\/]*)(.*?)([)\]}\/,.]*)$/.exec(p); return CHORD.test(m[2]) || CHORD.test(m[2].replace(/\/?\([^()]*\)?$/, '')) ? m : null; };
  const pza = p => { const m = partir(p); return m ? m[1] + uno(m[2]) + m[3] : p; };
  const chord = c => c.split(/([-–|\s])/).map(pza).join('');
  const line = (text, strict) => {
    let out = '', pend = 0;
    text.replace(/(\s+)|(\S+)/g, (m, sp, tok) => {
      if (sp) { out += ' '.repeat(Math.max(1, sp.length - pend)); pend = 0; return; }
      let n = tok;
      // strict (renglón con palabras): solo si todas las piezas son acordes, para no tocar "A-mén".
      if (!strict || tok.split(/[-–|]/).every(p => !p || partir(p))) n = chord(tok);
      pend = Math.max(0, n.length - tok.length); out += n;
    });
    return out;
  };
  return { key, chord, line };
}

// Mismos acordes que CH_RE de motor/Convertir.js (28-11-2026: también A7M/C#, G7dim, Eb7aug5/C#, E7(#9)).
export const CHORD = /^[(\[]*[A-G][#b]?(m|maj|min|sus|add|dim|aug|M|º|°)?\d*(sus\d*|add\d*|maj\d*|dim\d*|aug\d*|M\d*|b\d+|#\d+|\((?:[#b]?\d+[+-]?,?)+\))*(\/[A-G][#b]?)?[)\],.]*$/;

// ---------- Tono por parte, Modulante y Medley (SPEC §5 y §7) ----------
// Mismo cálculo que tonosTocados_ de motor/Tonos.js (Registro), más lo que necesita la vista:
// tono de cada parte, transporte de sus líneas, puentes y transiciones, [ ] / { } e indicador.
const NOM_MAY = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOM_MEN = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];
const TONO = /^([A-G][#b]?)(m?)$/;
/** Tono transportado n semitonos ("A" + 1 → "Bb"). */
export function tonoMas(t, n) {
  const m = TONO.exec(String(t || '').trim()); if (!m || idx(m[1]) < 0) return t;
  const pc = ((idx(m[1]) + n) % 12 + 12) % 12;
  return m[2] ? NOM_MEN[pc] : NOM_MAY[pc];
}
/** Semitonos de a → b, en −6…+5 (la subida o bajada más corta). */
export function intervalo(a, b) {
  const x = TONO.exec(String(a || '').trim()), y = TONO.exec(String(b || '').trim());
  if (!x || !y || idx(x[1]) < 0 || idx(y[1]) < 0) return 0;
  let d = ((idx(y[1]) - idx(x[1])) % 12 + 12) % 12; if (d > 5) d -= 12; return d;
}
// ---------- Tono sugerido por los acordes (Cargar canción, SPEC §13.2) ----------
// Mismo puntaje que el motor al importar (puntaje_ en motor/Tonos.js): cada acorde suma si es de la escala del tono
// (los menores se miden por su relativo mayor). Como acá no hay tono en el título, se prueba contra los 24 tonos y se
// desempata con la tónica (último y primer acorde, cuántas veces aparece) y con la dominante mayor (V).
const ACORDE_T = /^\(?([A-G])([#b]?)((?:maj|min|m|sus|add|dim|aug|M|º|°)?)[^/()]*?(?:\/[A-G][#b]?)?\)?[,.]?$/;
const PC_NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Acordes de un texto ("G  D/F#  (Em)  C"): [{ pc, cal: 'M'|'m'|'dim' }]. Los opcionales entre paréntesis no cuentan. */
export function acordesDeTexto(t) {
  const out = [];
  String(t || '').replace(/\[[^\]]*\]|\{[^}]*\}/g, ' ').split(/[\s\-–|]+/).filter(Boolean).forEach(c => {
    if (/^\(.*\)$/.test(c)) return;
    const m = ACORDE_T.exec(c); if (!m) return;
    out.push({ pc: (PC_NOTA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12,
               cal: /dim|º|°/.test(m[3]) ? 'dim' : (m[3] === 'm' || m[3] === 'min') ? 'm' : 'M' });
  });
  return out;
}
const DIAT = { 0: 'M', 2: 'm', 4: 'm', 5: 'M', 7: 'M', 9: 'm', 11: 'dim' };
function puntajeTono(ac, pc, menor) {
  const t = menor ? (pc + 3) % 12 : pc;
  let p = 0;
  ac.forEach(a => {
    const g = ((a.pc - t) % 12 + 12) % 12;
    if (DIAT[g] === a.cal) p += 1;
    else if (g in DIAT) p += 0.5;
    else if (g === 10 || (g === 2 && a.cal === 'M') || (g === 4 && a.cal === 'M') || (g === 9 && a.cal === 'M')) p += 0.25;
    else p -= 1;
  });
  return p;
}
function mejorTono(ac) {
  if (!ac.length) return null;
  const C = [];
  for (let pc = 0; pc < 12; pc++) for (const menor of [false, true]) {
    const cal = menor ? 'm' : 'M', esT = a => a.pc === pc && a.cal === cal;
    let p = puntajeTono(ac, pc, menor);
    if (esT(ac[ac.length - 1])) p += 2;
    if (esT(ac[0])) p += 1;
    p += 0.3 * ac.filter(esT).length;
    const V = ac.filter(a => a.pc === (pc + 7) % 12 && a.cal === 'M').length;  // dominante mayor (V)
    if (V) p += 1 + 0.2 * V;
    // El IV del tono (en menor, el iv): si nunca aparece, probablemente el tono es otro (I y IV comparten casi todo).
    if (!ac.some(a => a.pc === (pc + 5) % 12)) p -= 1;
    if (!menor) p += 0.25;                                                  // empate exacto: mayor
    C.push({ t: menor ? NOM_MEN[pc] : NOM_MAY[pc], p, fit: puntajeTono(ac, pc, menor) });
  }
  return C.sort((a, b) => b.p - a.p);
}
/**
 * Tono sugerido para una canción nueva, a partir de los acordes de cada parte (partes: [string con sus acordes]).
 * Devuelve { tono, secuencia: ['G', 'A'] } o null. Una parte con 3 acordes o más que encaja claramente en otro tono
 * (2 puntos más y 60 % de acordes de la escala, como en el motor) cambia el tono desde ahí: canción que modula.
 */
const INICIO_AC = 30;
export function sugerirTono(partes) {
  const P = partes.map(acordesDeTexto), todos = [].concat(...P);
  const R = mejorTono(todos); if (!R) return null;
  // Tono de inicio: el de las primeras partes (hasta juntar INICIO_AC acordes), no el de todos juntos. En una canción
  // que modula (D y después Eb), todos juntos dan un tono que no es ninguno de los dos (G); se ve con "Cara a cara".
  const ini = []; for (const ac of P) { if (ini.length >= INICIO_AC) break; ini.push(...ac); }
  const tono = (ini.length >= 4 ? mejorTono(ini) : R)[0].t, sec = [];
  let prev = tono;
  const porParte = [];
  P.forEach(ac => {
    if (ac.length >= 3) {
      const r = mejorTono(ac), m = r[0], pPrev = (r.find(x => x.t === prev) || { p: -Infinity }).p;
      // Solo como modulación de verdad: mismo modo y un salto chico (½ a 1½ tono, arriba o abajo), no a la cuarta o quinta.
      const salto = Math.abs(intervalo(prev, m.t)), mismoModo = /m$/.test(prev) === /m$/.test(m.t);
      if (m.t !== prev && mismoModo && salto >= 1 && salto <= 3 && m.p - pPrev >= 2 && m.fit >= ac.length * 0.6) prev = m.t;
    }
    if (ac.length && sec[sec.length - 1] !== prev) sec.push(prev);
    porParte.push(prev);
  });
  // porParte: el tono de cada parte, en el orden recibido (para la flecha "↑ Eb (+½)" en el título que cambia).
  return { tono: sec[0] || tono, secuencia: sec.length ? sec : [tono], porParte };
}

/** Semitonos en tonos para el indicador: 3 → "+1½", −1 → "−½", 2 → "+1". */
export function enTonos(n) {
  const a = Math.abs(n), e = Math.floor(a / 2), h = a % 2 ? '½' : '';
  return (n < 0 ? '−' : '+') + (e ? e : '') + h;
}
/**
 * Título de parte que nombra un tono ("Inter para subir a A", "Coro (Sube a A)", "BAJA AL F#"): ese tono se
 * transporta sh semitonos, igual que los acordes de la parte. fmt da el nombre a mostrar (cifrado elegido).
 */
const TONO_EN_TITULO = /((?:[Ss]u[bv]|SU[BV]|[Bb]aj|BAJ)[A-Za-zÁÉÍÓÚáéíóú]*\s+(?:(?:a|al|A|AL)\s+)?)([A-G][#b]?m?)(?![A-Za-z0-9#])/g;
export function tituloTransportado(label, sh, fmt = k => k) {
  if (!label) return label || '';
  return String(label).replace(TONO_EN_TITULO, (_, pre, k) => pre + fmt(sh ? tonoMas(k, sh) : k));
}
const sinRep = a => a.filter((t, i) => t && (i === 0 || t !== a[i - 1]));
/** Mismo tono aunque esté escrito distinto (F# = Gb). */
const mismo = (a, b) => intervalo(a, b) === 0 && /m$/.test(a || '') === /m$/.test(b || '');

/**
 * Tonos de un ítem de reunión (canción o medley), parte por parte.
 * songs: { id → canción }. Devuelve:
 *  - partes: una por entrada del arreglo (mismo orden), con
 *      { i, cancion, src, escrito, tono, sh, transicion, ver, cambia, indicador,
 *        puente: { ver, sh, tono, escrito }, modula: { ver, sh, tono, escrito }, repite: { ver } }
 *    tono = tono en que se toca; sh = semitonos para llevar sus líneas del tono escrito al tocado;
 *    ver = false solo en transiciones ocultas; puente/modula/repite = acordes ( ), [ ] y { } del final de la parte
 *    (los ( ) se ven siempre y van con su parte; modula se transporta sh desde el tono escrito de la parte siguiente);
 *  - modulante; arr (el arreglo usado: el del ítem o el base); secuencias: [{ id, quien, tonos }] (igual que tonosTocados_ del motor, para el Registro).
 */
export function tonosDelItem(item, songs) {
  const medley = item.tipo === 'medley';
  const ids = medley ? (item.canciones || []).map(c => c.id) : [item.id];
  const s0 = songs[ids[0]];
  const modul = medley || (item.modulante != null ? !!item.modulante : !!(s0 && s0.modulante));
  let arr = item.arr && item.arr.length ? item.arr : [];
  if (!arr.length) arr = medley ? [].concat(...ids.filter(id => songs[id]).map(id => defArr(songs[id]).map(e => ({ ...e, cancion: id }))))
                                : (s0 ? defArr(s0) : []);
  const unTono = item.tono || (s0 && s0.tono) || '';

  // 1) Tono escrito y tocado de cada parte (las transiciones toman el de la parte siguiente).
  let tocado = null, escrito = null, ant = null;
  const P = arr.map((p, i) => {
    const id = medley ? p.cancion : item.id, s = songs[id];
    const b = s && p.src != null ? blocksOf(s)[p.src] : null;
    const esc = (b && b.sec && b.sec.tono) || (s && s.tono) || null;
    const o = { i, cancion: id, src: p.src, escrito: esc, transicion: !!(b && b.sec && b.sec.transicion), mostrar: !!p.mostrar, b };
    if (o.transicion) { o.destino = b.sec.destino || esc; return o; }
    let t;
    if (!modul) t = unTono;
    else if (p.tono) t = p.tono;
    else if (tocado == null) t = item.tono || esc;
    else if (id === ant && esc && escrito) t = tonoMas(tocado, intervalo(escrito, esc));
    else t = tocado;                                     // parte nueva o cambio de canción del medley
    tocado = t; if (esc) escrito = esc; ant = id;
    o.tono = t;
    return o;
  });

  // 2) Lo que depende de la parte siguiente: puentes, transiciones, [ ] / { } e indicador.
  const sig = k => { for (let j = k + 1; j < P.length; j++) if (!P[j].transicion) return P[j]; return null; };
  let prev = null;
  P.forEach((o, k) => {
    const n = sig(k);
    if (o.transicion) {
      // Se transporta según el tono de destino; se ve solo si cambia el tono (o con "Mostrar igual").
      const cambia = !!(n && prev && !mismo(n.tono, prev.tono));
      o.tono = n ? n.tono : (prev ? prev.tono : unTono);
      o.sh = n ? intervalo(o.destino, n.tono) : 0;
      o.cambia = cambia; o.ver = cambia || o.mostrar;
      o.puente = { ver: false, sh: 0 }; o.modula = { ver: false, sh: 0 }; o.repite = { ver: false };
      return;
    }
    o.sh = intervalo(o.escrito, o.tono);
    o.ver = true;
    o.cambia = !!(n && !mismo(n.tono, o.tono));
    const shSig = n ? intervalo(n.escrito, n.tono) : o.sh;  // escritos para ir al tono escrito de la siguiente
    const dest = n ? { tono: n.tono, escrito: n.escrito, cancion: n.cancion } : { tono: o.tono, escrito: o.escrito, cancion: o.cancion };
    // Acordes entre ( ) al final de la parte: se ven siempre, tal cual, transportados con su parte (no son puente).
    o.puente = { ver: true, sh: o.sh, tono: o.tono, escrito: o.escrito, cancion: o.cancion };
    // [ ] = modular: solo si la siguiente cambia de tono; en la última parte, siempre (tag o cierre final).
    // Con Modulante apagado se ocultan siempre, también en la última parte.
    o.modula = { ver: modul && (n ? (o.cambia || o.mostrar) : true), sh: n ? shSig : o.sh, ...dest };
    // { } = repetir en el mismo tono: solo si la siguiente queda igual.
    o.repite = { ver: !n || !o.cambia };
    o.indicador = null;
    if (prev && !mismo(prev.tono, o.tono)) {
      const d = intervalo(prev.tono, o.tono);
      o.indicador = { dir: d < 0 ? '↓' : '↑', tono: o.tono, dif: d, texto: `${d < 0 ? '↓' : '↑'} ${o.tono} (${enTonos(d)})` };
    }
    prev = o;
  });
  P.forEach(o => { delete o.b; delete o.mostrar; });

  // 3) Secuencia de tonos tocados por canción (sin repetidos consecutivos), como el Registro.
  const quienDe = id => medley ? ((item.canciones.find(c => c.id === id) || {}).quien || item.quien) : item.quien;
  const secuencias = modul
    ? ids.map(id => ({ id, quien: quienDe(id), tonos: sinRep(P.filter(o => !o.transicion && o.cancion === id).map(o => o.tono)) }))
         .map(x => x.tonos.length ? x : Object.assign(x, { tonos: [item.tono || ''] }))
    : [{ id: item.id, quien: item.quien, tonos: [unTono] }];
  return { modulante: modul, arr, partes: P, secuencias };
}
