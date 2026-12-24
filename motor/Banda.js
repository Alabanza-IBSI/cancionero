// Banda de cada reunión (PLAN-usuarios.md, fase 4, 10-12-2026): quién toca y qué.
// Se guarda dentro de la reunión: r.banda = [{ n: nombre, c: id de cuenta | '', e: email (solo en el motor), i: [instrumentos] }].
// La app nunca ve emails: cada cuenta va con un id opaco (c), igual en todas las reuniones de la iglesia.
// Campo opcional: las reuniones viejas no tienen banda. "Como la última vez" (canciones) no la toca.
// Fase 5 (avisos): cuentasEnReunion_ da los emails de los que tienen cuenta. Fase 7: instrumentosEn_.

const BANDA_MAX_ = 40;

/** Id opaco y estable de una cuenta en esta iglesia (no deja adivinar el email). */
function cuentaId_(ig, email) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ig.rootId + ':' + String(email).toLowerCase(), Utilities.Charset.UTF_8)
    .map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 12);
}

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
/** "sumó Magali Miranda (Voz); sacó Juan" para el historial. '' si no cambió nada. */
function difBanda_(antes, despues) {
  const K = L => { const m = {}; (L || []).forEach(x => { m[claveBanda_(x)] = x; }); return m; }, A = K(antes), D = K(despues), Q = [];
  (despues || []).forEach(x => { const k = claveBanda_(x); if (!A[k]) Q.push('sumó ' + x.n + (x.i.length ? ' (' + x.i.join(', ') + ')' : ''));
    else if (JSON.stringify(A[k].i) !== JSON.stringify(x.i)) Q.push(x.n + ': ' + (x.i.join(', ') || 'sin instrumento')); });
  (antes || []).forEach(x => { if (!D[claveBanda_(x)]) Q.push('sacó ' + x.n); });
  return Q.join('; ').slice(0, 300);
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
