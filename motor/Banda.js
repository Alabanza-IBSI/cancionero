// Banda de cada reunión (PLAN-usuarios.md, fase 4, 10-12-2026): quién toca y qué.
// Se guarda dentro de la reunión: r.banda = [{ n: nombre, c: id de cuenta | '', e: email (solo en el motor), i: [instrumentos] }].
// La app nunca ve emails: cada cuenta va con un id opaco (c), igual en todas las reuniones de la iglesia.
// Campo opcional: las reuniones viejas no tienen banda. "Como la última vez" (canciones) no la toca.
// Fase 5 (avisos): cuentasEnReunion_ da los emails de los que tienen cuenta. Fase 7: instrumentosEn_.

const BANDA_MAX_ = 40;

/** Id opaco y estable de una cuenta en esta iglesia (no deja adivinar el email). */
// v366: sale en la lectura sin cuenta, así que lleva el secreto del motor: con el email y la carpeta no se puede averiguar de quién es. La app recibe el suyo
// en a=cuenta. Los de antes (12 hex, sin la "k") siguen en la planilla y en tonos.json: se pasan al leer (cuentaNueva_).
let SECRETO_ = '', CUENTA_ID_ = {}, CUENTA_VIEJA_ = {};
/** El secreto del motor, en las Propiedades del script; se crea solo. */
function secreto_() {
  if (SECRETO_) return SECRETO_;
  const P = PropertiesService.getScriptProperties(); let s = P.getProperty('invSecreto');
  if (!s) {   // sin conLock_: también lo usan las lecturas, que no pasan por el freno de versiones (revisarPase_)
    const L = LockService.getScriptLock(), tenia = L.hasLock();
    if (!tenia && !L.tryLock(20000)) throw apiError_('El servidor está ocupado. Probá de nuevo en unos segundos.', 'ocupado');
    try { s = P.getProperty('invSecreto'); if (!s) P.setProperty('invSecreto', s = Utilities.getUuid() + Utilities.getUuid()); } finally { if (!tenia) L.releaseLock(); }
  }
  return SECRETO_ = s;
}
const hex12_ = t => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8).map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 12);
const cuentaVieja_ = (ig, email) => { const t = ig.rootId + ':' + String(email).toLowerCase(); return CUENTA_VIEJA_[t] || (CUENTA_VIEJA_[t] = hex12_(t)); };
function cuentaId_(ig, email) {
  const t = ig.rootId + ':' + String(email).toLowerCase();
  return CUENTA_ID_[t] || (CUENTA_ID_[t] = 'k' + hex12_(secreto_() + ':' + t));
}
/** El id de hoy de uno de antes ('' si no es de ninguna cuenta); los de hoy quedan igual. */
function cuentaNueva_(ig, c) {
  if (!/^[0-9a-f]{12}$/.test(String(c || ''))) return String(c || '');
  const x = filasCuentas_(ig).map(y => y.email).concat(duenioDe_(ig), ig.admins || []).find(e => e && cuentaVieja_(ig, e) === c);
  return x ? cuentaId_(ig, x) : '';
}
/** La banda guardada o la foto, con los ids de hoy. */
const bandaAlDia_ = (ig, L) => (L || []).map(x => x && x.c ? Object.assign({}, x, { c: x.e ? cuentaId_(ig, x.e) : cuentaNueva_(ig, x.c) }) : x);

/** Cuentas para elegir en la banda: [{ c, nombre, instrumentos, fuera? }] (sin emails). Las que entraron, más Dueño y Admins.
 *  v269: fuera = no disponible (lo apagó en Mi perfil) u oculta (Dueño): no se puede elegir; la app avisa si ya estaba. */
function opcionesBanda_(ig, conEmail) {
  return cuentasElegibles_(ig, conEmail).map(x => Object.assign({ c: x.c, nombre: x.nombre, instrumentos: x.instrumentos }, x.fuera ? { fuera: 1 } : {}, x.email ? { email: x.email } : {}));
}
/** v292: las que se pueden ofrecer (banda y Directores → Vincular), por nombre: solo con el perfil completo (al menos un
 *  instrumento). conEmail (Dueño y Admins): si dos se llaman igual, cada una va con su email para distinguirlas. */
function cuentasElegibles_(ig, conEmail) {
  const L = cuentasBanda_(ig).filter(x => x.instrumentos.length), k = x => sinAcentos_(x.nombre), n = {};
  L.forEach(x => { n[k(x)] = (n[k(x)] || 0) + 1; });
  return L.map(x => conEmail && n[k(x)] > 1 ? Object.assign({ email: x.e }, x) : x).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
function cuentasBanda_(ig) {
  const vistos = {}, out = [];
  const sumar = (email, nombre) => { email = String(email || '').trim().toLowerCase(); if (!email || vistos[email]) return; vistos[email] = 1;
    const p = perfilDe_(ig, email, nombre || email.split('@')[0]), oc = !!(perfiles_(ig)[email] || {}).oculto;
    out.push(Object.assign({ c: cuentaId_(ig, email), e: email, nombre: p.nombre, instrumentos: p.instrumentos }, !p.disponible || oc ? { fuera: 1 } : {})); };
  filasCuentas_(ig).forEach(x => sumar(x.email, x.nombre));
  [duenioDe_(ig)].concat(ig.admins || []).forEach(a => sumar(a, ''));
  return out;
}

/** Valida la banda que manda la app. prev: la banda guardada (conserva el email de quien ya estaba). */
function limpiarBanda_(ig, lista, prev) {
  if (!Array.isArray(lista)) throw apiError_('Banda inválida.', 'formato');
  if (lista.length > BANDA_MAX_) throw apiError_('La banda puede tener hasta ' + BANDA_MAX_ + ' personas.', 'formato');
  let cuentas = null; const porId = id => { if (!cuentas) { cuentas = {}; cuentasBanda_(ig).forEach(x => { cuentas[x.c] = x; }); } return cuentas[id]; };
  const antes = {}; (prev || []).forEach(x => { if (x.c && x.e) antes[x.c] = x; });
  return unirBanda_(lista).map(x => {
    x = x || {};
    const i = Array.isArray(x.i) ? INSTRUMENTOS_.filter(o => x.i.map(String).includes(o)) : [];
    const c = String(x.c || '');
    if (c) {
      const cta = antes[c] || porId(c);
      if (!cta) throw apiError_('Esa cuenta no existe.', 'formato');
      if (!antes[c] && cta.fuera) throw apiError_((cta.nombre || 'Esa persona') + ' no está disponible para bandas.', 'formato');   // v269: sigue donde ya estaba
      const n = String((porId(c) || {}).nombre || x.n || cta.n || '').replace(/\s+/g, ' ').trim().slice(0, 40);   // v291: el del perfil, tal como lo escribió
      return { n, c, e: cta.e, i };
    }
    const n = String(x.n || '').replace(/\s+/g, ' ').trim();
    if (!n) throw apiError_('Escribí el nombre.', 'formato');
    if (n.length > 40) throw apiError_('El nombre puede tener hasta 40 letras.', 'formato');
    return { n, c: '', i };
  }).filter(Boolean);
}

// v290: la app manda la banda entera y además la base (la que tenía al editar). Se aplican solo SUS cambios (sumó, sacó,
// cambió instrumentos o nombre) sobre la banda guardada: dos personas editando casi juntas no se pisan.
const claveBanda_ = x => x && x.c ? 'c:' + x.c : 'n:' + String((x && x.n) || '').trim().toLowerCase();
// v291: la misma cuenta dos veces es UNA persona: se juntan los instrumentos, sin repetir.
function unirBanda_(L) {
  const por = {}, out = [];
  (L || []).forEach(x => { if (!x || !x.c) { out.push(x); return; }
    if (por[x.c]) por[x.c].i = INSTRUMENTOS_.filter(o => por[x.c].i.concat(x.i || []).includes(o));
    else out.push(por[x.c] = Object.assign({}, x, { i: (x.i || []).slice() })); });
  return out;
}
function juntarBanda_(actual, base, nueva) {
  nueva = unirBanda_(nueva);
  const K = L => { const m = {}; (L || []).forEach(x => { if (x) m[claveBanda_(x)] = x; }); return m; };
  const B = K(base), N = K(nueva), out = unirBanda_(actual).map(x => ({ n: x.n, c: x.c || '', i: (x.i || []).slice() }));
  const A = K(out);
  Object.keys(B).forEach(k => { if (!N[k] && A[k]) out.splice(out.indexOf(A[k]), 1); });   // sacó
  (nueva || []).forEach(x => { if (!x) return; const k = claveBanda_(x);
    if (!B[k]) { if (!A[k]) out.push({ n: x.n, c: x.c || '', i: (x.i || []).slice() }); else A[k].i = INSTRUMENTOS_.filter(o => A[k].i.concat(x.i || []).includes(o)); return; }   // sumó (si otro ya lo sumó, se unen)
    if (A[k] && JSON.stringify([B[k].n, B[k].i]) !== JSON.stringify([x.n, x.i])) { A[k].n = x.n; A[k].i = (x.i || []).slice(); } });   // cambió
  return out;
}
/** "sumó Marisa Medina (Voz); sacó Juan" para el historial. '' si no cambió nada. */
function difBanda_(antes, despues) {
  const K = L => { const m = {}; (L || []).forEach(x => { m[claveBanda_(x)] = x; }); return m; }, A = K(antes), D = K(despues), Q = [];
  (despues || []).forEach(x => { const k = claveBanda_(x); if (!A[k]) Q.push('sumó ' + x.n + (x.i.length ? ' (' + x.i.join(', ') + ')' : ''));
    else if (JSON.stringify(A[k].i) !== JSON.stringify(x.i)) Q.push(x.n + ': ' + (x.i.join(', ') || 'sin instrumento')); });
  (antes || []).forEach(x => { if (!D[claveBanda_(x)]) Q.push('sacó ' + x.n); });
  return Q.join('; ').slice(0, 300);
}

// ---------- Dos editando la misma reunión (v353) ----------
// La app manda c.base = { ver, playlist }: lo que tenía al abrir Editar (ver: versiones_, Store.js). Si nadie tocó lo mismo, se juntan los dos
// cambios; si los dos cambiaron el mismo campo (o a la misma persona de la banda), no se guarda y la app pregunta. Al sobrescribir manda la base
// que se le devolvió: si en el medio cambia otra vez, vuelve a preguntar. Las canciones son un solo campo.
/** Anota en lo último del historial (recién agregado por quien edita) qué campos cambió y cuándo. */
function marcarCambios_(r, campos) {
  const h = (r.historial || [])[0]; if (!h || !campos.length) return;
  const f = new Date().toISOString(); h.c = h.c || {}; campos.forEach(k => { h.c[k] = f; });
}
// Los acordes de cada parte los editan los músicos en la hoja y se conservan aparte (limpiarItem_): no cuentan como cambio de la lista.
const textoCanciones_ = L => JSON.stringify(L || [], (k, v) => ['pid', 'lineas', 'cambios', 'editado', 'variante', 'v'].indexOf(k) >= 0 ? undefined : v);
const textoEnsayo0_ = e => e ? JSON.stringify(ensayoPublico_(e)) : '';
function camposCambiados_(a, r) {
  const pa = a.playlist || {}, pr = r.playlist || {}, Q = ['nombre', 'fecha', 'director'].filter(k => (a[k] || '') !== (r[k] || ''));
  if (textoEnsayo0_(a.ensayo) !== textoEnsayo0_(r.ensayo)) Q.push('ensayo');
  ['yt', 'sp'].forEach(k => { if ((pa[k] || '') !== (pr[k] || '')) Q.push(k); });
  if (textoCanciones_(conPrivadas_(a.canciones, null)) !== textoCanciones_(conPrivadas_(r.canciones, null))) Q.push('canciones');
  return Q;
}
/** YouTube y Spotify por separado: el que no tocó quien guarda queda como está hoy. */
function juntarPlaylist_(actual, base, nueva) {
  const a = actual || {}, b = base || {}, n = nueva || {}, p = {};
  ['yt', 'sp'].forEach(k => { const v = (n[k] || '') !== (b[k] || '') ? n[k] : a[k]; if (v) p[k] = v; });
  return Object.keys(p).length ? p : null;
}
/** Personas de la banda que cambiaron los dos, y de distinta forma: [{ k, n }]. */
function choquesBanda_(actual, base, nueva) {
  const K = L => { const m = {}; unirBanda_(L).forEach(x => { if (x) m[claveBanda_(x)] = x; }); return m; }, A = K(actual), B = K(base), N = K(nueva);
  const t = x => x ? JSON.stringify((x.i || []).slice().sort()) : '';
  return Object.keys(B).filter(k => t(A[k]) !== t(B[k]) && t(N[k]) !== t(B[k]) && t(A[k]) !== t(N[k])).map(k => ({ k, n: (A[k] || B[k]).n }));
}
/** null si se puede guardar; si no, { choque: [{ campo, quien, yo, personas? }], base, bandaBase? } sin haber guardado nada. */
function choqueReunion_(ig, r, c, pl, en, actor) {
  const V = versiones_(r), base = c.base || {}, BV = base.ver || {}, bp = base.playlist || {}, H = r.historial || [], S = [];
  const otro = k => !!V[k] && V[k] !== BV[k];
  const quien = h => { const q = h && h.quien || ''; return { quien: /@/.test(q) ? quienAviso_(ig, q, 'Alguien') : '', yo: !!actor && q === actor }; };
  const de = k => quien(H.find(h => (h.c || {})[k] === V[k]));
  ['nombre', 'fecha', 'director'].forEach(k => { if (c[k] != null && String(c[k]).trim() !== r[k] && otro(k)) S.push(Object.assign({ campo: k }, de(k))); });
  if (en !== undefined && textoEnsayo0_(en) !== textoEnsayo0_(r.ensayo) && otro('ensayo')) S.push(Object.assign({ campo: 'ensayo' }, de('ensayo')));
  if (pl !== undefined) ['yt', 'sp'].forEach(k => { const n = (pl || {})[k] || ''; if (n !== (bp[k] || '') && n !== ((r.playlist || {})[k] || '') && otro(k)) S.push(Object.assign({ campo: k }, de(k))); });
  if (Array.isArray(c.canciones) && otro('canciones')) {
    const prev = partesPorPid_(r), pids = {};   // la misma lista otra vez (se cortó la respuesta y volvió a tocar Guardar) no es un choque
    if (textoCanciones_(c.canciones.map(x => limpiarItem_(x, prev, pids))) !== textoCanciones_(conPrivadas_(r.canciones, actor))) S.push(Object.assign({ campo: 'canciones' }, de('canciones')));
  }
  const P = Array.isArray(c.banda) && Array.isArray(c.bandaBase) ? choquesBanda_(r.banda, c.bandaBase, c.banda) : [];
  if (P.length) { const B = H.filter(h => /^banda: /.test(h.que)); S.push(Object.assign({ campo: 'banda', personas: P.map(p => p.k) }, quien(B.find(h => P.some(p => h.que.indexOf(p.n) >= 0)) || B[0]))); }
  if (!S.length) return null;
  const ver = Object.assign({}, BV); S.forEach(x => { if (V[x.campo]) ver[x.campo] = V[x.campo]; else delete ver[x.campo]; });
  const ks = P.map(p => p.k), x = { choque: S, base: Object.assign({}, base, { ver }) };
  if (P.length) x.bandaBase = c.bandaBase.filter(y => ks.indexOf(claveBanda_(y)) < 0).concat(bandaPublica_(unirBanda_(r.banda).filter(y => ks.indexOf(claveBanda_(y)) >= 0)));
  return x;
}

/** Lo que ve la app de la banda (sin emails). */
const bandaPublica_ = b => (b || []).map(x => ({ n: x.n, c: x.c || '', i: x.i || [] }));

/** Fase 5: emails de los que están en la reunión con su cuenta. */
function cuentasEnReunion_(r) { return (r.banda || []).filter(x => x.e).map(x => x.e); }

/** Fase 7: instrumentos de una persona en la reunión (por email o, sin cuenta, por nombre). null si no está. */
function instrumentosEn_(r, quien) {
  const q = String(quien || '').trim().toLowerCase();
  const x = (r.banda || []).find(b => (b.e && b.e === q) || (!b.e && b.n.toLowerCase() === q));
  return x ? x.i.slice() : null;
}
