// Invitaciones a la app (v281, SPEC §0). Link ?inv=<token> que dura 7 días y sirve hasta 20 veces; con reunión (desde la
// banda) o sin reunión (desde Ajustes). Datos/invitaciones.json = [{ id, h, de, reunion, rnombre, creada, vence, anulada?,
// usos: [{ email, cuando }] }]: del token se guarda solo su hash (h);
// desde v304 sale del id con un secreto (tokenInv_), así el Dueño lo puede volver a compartir desde la lista (k: 1). El email sale siempre de la cuenta verificada.
// Quien entra por el link con una cuenta NUEVA queda con la invitación pendiente en su perfil (inv); al completar Mi perfil
// (nombre + un instrumento) se suma a la banda (si la reunión no pasó ni se borró) y se avisa. Una cuenta que ya existía
// no se suma a nada: "Ya tenés cuenta".

const INV_DIAS_ = 7, INV_USOS_ = 20, INV_VIVOS_ = 10, INV_DIA_ = 20, INV_GUARDA_DIAS_ = 30;

// v304: las recién creadas esperan en las Propiedades del script (se guardan en el acto; escribir en el Drive es ~1 s, a veces 2,5)
// y pasan a invitaciones.json con la próxima escritura o, si no hay otra, con el activador calentarCache (v305, cada 4 h). Las
// Propiedades no vencen: mientras tanto nada se pierde. Quien lee ve siempre las dos juntas.
const INV_NUEVAS_ = 15, invNuevasK_ = ig => 'invNuevas:' + ig.rootId;   // tope: una propiedad admite 9 KB
const invNuevas_ = ig => JSON.parse(PropertiesService.getScriptProperties().getProperty(invNuevasK_(ig)) || '[]');
// Primero las Propiedades y después el archivo: si justo pasan de un lado al otro, en alguno de los dos está.
function invitaciones_(ig) { const N = invNuevas_(ig), L = leerJson_(datos_(ig), 'invitaciones.json', []); return L.concat(N.filter(x => !L.some(y => y.id === x.id))); }
function guardarInvitaciones_(ig, L) { escribirJson_(datos_(ig), 'invitaciones.json', L); PropertiesService.getScriptProperties().deleteProperty(invNuevasK_(ig)); }
function agregarInvitacion_(ig, x, L) {
  const N = invNuevas_(ig).concat(x);
  if (N.length <= INV_NUEVAS_) try { PropertiesService.getScriptProperties().setProperty(invNuevasK_(ig), JSON.stringify(N)); return; } catch (e) { console.error('agregarInvitacion_: ' + (e && e.message)); }
  guardarInvitaciones_(ig, L.concat(x));
}
/** Las que esperan pasan al archivo (calentarCache). Si escribir falla, siguen en las Propiedades. */
function pasarInvitaciones_(ig) { if (invNuevas_(ig).length) conLock_(() => { if (invNuevas_(ig).length) guardarInvitaciones_(ig, invitaciones_(ig)); }); }
const hashInv_ = t => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'inv:' + String(t), Utilities.Charset.UTF_8)
  .map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
/** v304: el token de una invitación, siempre el mismo para su id. El secreto vive en las Propiedades del script; se crea solo. */
function tokenInv_(id) {
  const P = PropertiesService.getScriptProperties(); let s = P.getProperty('invSecreto');
  if (!s) conLock_(() => { s = P.getProperty('invSecreto'); if (!s) P.setProperty('invSecreto', s = Utilities.getUuid() + Utilities.getUuid()); });
  return Utilities.computeHmacSha256Signature(String(id), s).map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 24);
}
const hoyInv_ = () => Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
/** Nombre para mostrar: el del perfil, o el de Google (pestaña Cuentas), o el principio del email. */
function nombreInv_(ig, email) { if (!String(email || '').includes('@')) return String(email || '');   // v295: cuenta eliminada: ya es el nombre
  email = String(email).toLowerCase(); const p = perfiles_(ig)[email] || {};
  return p.nombre || ((filasCuentas_(ig).find(x => x.email === email) || {}).nombre) || email.split('@')[0]; }
const invViva_ = (x, ahora) => !x.anulada && Date.parse(x.vence) > ahora;
/** La reunión de la invitación, si todavía sirve para sumarse (existe, no se borró, no pasó). */
function reunionInv_(ig, x) {
  if (!x || !x.reunion) return null;
  const r = reunionesTodas_(ig).find(y => y.id === x.reunion && !y.borrada);
  return r && r.fecha >= hoyInv_() ? r : null;
}

/** Crea un link. reunion: id o ''. Devuelve { token, vence, reunion: { id, nombre } | null }. */
function crearInvitacion_(ig, email, reunion) {
  email = String(email).toLowerCase();
  const ahora = Date.now(), L = invitaciones_(ig).filter(x => Date.parse(x.vence) > ahora - INV_GUARDA_DIAS_ * 864e5);   // limpia las vencidas hace más de 30 días
  const mias = L.filter(x => x.de === email);
  if (mias.filter(x => invViva_(x, ahora)).length >= INV_VIVOS_) throw apiError_('Ya tenés ' + INV_VIVOS_ + ' invitaciones activas. Esperá a que venzan o pedile al Dueño que anule alguna.', 'limite');
  if (mias.filter(x => ahora - Date.parse(x.creada) < 864e5).length >= INV_DIA_) throw apiError_('Llegaste al límite de invitaciones por hoy.', 'limite');
  let r = null;
  if (reunion) { r = reuniones_(ig).find(y => y.id === String(reunion));   // v304: la lista ya armada (sin las borradas), sin abrir la planilla
    if (!r) throw apiError_('La reunión ya no existe.', 'no-existe');
    if (r.fecha < hoyInv_()) throw apiError_('Esa reunión ya pasó.', 'formato'); }
  const id = 'i' + ahora.toString(36) + Math.random().toString(36).slice(2, 5), token = tokenInv_(id);
  const x = { id, k: 1, h: hashInv_(token), de: email, reunion: r ? r.id : null,
    rnombre: r ? r.nombre : '', creada: new Date(ahora).toISOString(), vence: new Date(ahora + INV_DIAS_ * 864e5).toISOString(), usos: [] };
  agregarInvitacion_(ig, x, L);
  return { token, vence: x.vence, reunion: r ? { id: r.id, nombre: r.nombre } : null };
}
/** La invitación de un token que todavía sirve, o error (el mismo para inválido, vencido, anulado o sin usos). */
function invDeToken_(ig, token, L) {
  const h = /^[0-9a-f]{24}$/.test(String(token || '')) ? hashInv_(token) : '', ahora = Date.now();
  const x = h && (L || invitaciones_(ig)).find(y => y.h === h);
  if (!x || !invViva_(x, ahora) || (x.usos || []).length >= INV_USOS_) throw apiError_('Esta invitación ya no sirve.', 'invitacion');
  return x;
}
/** Lo que ve quien abre el link, sin cuenta: quién invita y a qué reunión (si todavía sirve). */
function verInvitacion_(ig, token) {
  const x = invDeToken_(ig, token), r = reunionInv_(ig, x);
  return { de: nombreInv_(ig, x.de), reunion: r ? { id: r.id, nombre: r.nombre, fecha: r.fecha } : null };
}
/** Al entrar con Google con el link. nueva: la cuenta no existía. → { inv: 'pendiente' } | { inv: 'ya', reunion? }. */
function entrarConInvitacion_(ig, email, token, nueva) {
  email = String(email).toLowerCase();
  const L = invitaciones_(ig), x = invDeToken_(ig, token, L);
  if (!nueva && !(perfiles_(ig)[email] || {}).inv) { const r = reunionInv_(ig, x) || (x.reunion && reunionesTodas_(ig).find(y => y.id === x.reunion && !y.borrada));
    return Object.assign({ inv: 'ya' }, r ? { reunion: r.id } : {}); }
  if ((perfiles_(ig)[email] || {}).inv) return { inv: 'pendiente' };
  x.usos = (x.usos || []).concat([{ email, cuando: new Date().toISOString() }]); guardarInvitaciones_(ig, L);
  cambiarPerfil_(ig, email, p => { p.inv = x.id; p.nueva = 1; });
  return { inv: 'pendiente' };
}
/** Con la sesión ya abierta y el link: si es la pendiente de esta cuenta, 'pendiente'; si no, 'ya'. */
function usarInvitacion_(ig, email, token) { return entrarConInvitacion_(ig, email, token, false); }

/** Al quedar completo el perfil de una cuenta nueva (una sola vez). Invitación con reunión vigente: con UN instrumento en el
 *  perfil entra a la banda con ese; con varios, todavía no: devuelve elegir y la app pregunta qué toca (elegirBanda_).
 *  El perfil no cambia: lo elegido es su rol en esa reunión. Devuelve { reunion } | { elegir } | { paso } | {}. */
function alUnirse_(ig, email, p) {
  const nombre = quienAviso_(ig, email, p.nombre), out = {}; let invitador = '', r = null;
  if (p.inv) { const x = invitaciones_(ig).find(y => y.id === p.inv);
    if (x && !x.anulada) { invitador = x.de; r = reunionInv_(ig, x); if (x.reunion && !r) out.paso = 1; } }   // paso: la reunión ya pasó o se borró
  const varios = r && p.instrumentos.length > 1;
  if (r && !varios) { sumarBanda_(ig, r, email, p.nombre, p.instrumentos); out.reunion = { id: r.id, nombre: r.nombre }; }
  if (varios) out.elegir = { reunion: { id: r.id, nombre: r.nombre, fecha: r.fecha }, opciones: p.instrumentos.slice() };
  avisar_(ig, avisosUnion_(ig, email, nombre, invitador, r, p.instrumentos, varios ? 'pendiente' : ''));
  return out;
}
function enBanda_(ig, r, email) { const c = cuentaId_(ig, email); return (r.banda || []).some(b => b.e === email || (c && b.c === c)); }
function sumarBanda_(ig, r, email, nombre, inst) {
  r.banda = r.banda || [];
  if (!r.banda.some(b => b.e === email)) { r.banda.push({ n: nombre, c: cuentaId_(ig, email), e: email, i: INSTRUMENTOS_.filter(x => inst.includes(x)) }); guardarReunion_(ig, r); }
}
/** La pregunta pendiente ("¿Qué vas a tocar en R?") de la cuenta, si la invitación sigue vigente y la reunión no pasó. */
function elegirPendiente_(ig, email) {
  const p = perfiles_(ig)[String(email || '').toLowerCase()] || {}; if (!p.invElegir) return null;
  const x = invitaciones_(ig).find(y => y.id === p.invElegir), r = x && invViva_(x, Date.now()) ? reunionInv_(ig, x) : null;
  return r && !enBanda_(ig, r, email) ? { reunion: { id: r.id, nombre: r.nombre, fecha: r.fecha }, opciones: (p.instrumentos || []).slice(), de: x.de } : null;   // v283: si el director ya lo sumó, no pregunta
}
/** Contesta la pregunta: entra a la banda con lo tildado (uno o varios de su perfil) y se avisa a quien invitó. */
function elegirBanda_(ig, email, inst) {
  email = String(email).toLowerCase();
  const e = elegirPendiente_(ig, email);
  if (!e) { const x = invitaciones_(ig).find(y => y.id === (perfiles_(ig)[email] || {}).invElegir), r = x && reunionInv_(ig, x);   // v284: el director ya lo sumó
    if (r && enBanda_(ig, r, email)) { cambiarPerfil_(ig, email, y => { delete y.invElegir; }); return { reunion: { id: r.id, nombre: r.nombre }, ya: 1 }; } }
  if (!e) { cambiarPerfil_(ig, email, y => { delete y.invElegir; }); throw apiError_('Esta invitación ya no sirve.', 'invitacion'); }
  const L = Array.isArray(inst) ? e.opciones.filter(x => inst.map(String).includes(x)) : [];
  if (!L.length) throw apiError_('Elegí al menos uno.', 'formato');
  const r = reunionesTodas_(ig).find(y => y.id === e.reunion.id), nombre = nombreInv_(ig, email);
  sumarBanda_(ig, r, email, nombre, L);
  cambiarPerfil_(ig, email, y => { delete y.invElegir; });
  avisar_(ig, avisosUnion_(ig, email, quienAviso_(ig, email, nombre), e.de, r, L, 'eligio').filter(m => m.email === String(e.de).toLowerCase()));
  return { reunion: { id: r.id, nombre: r.nombre } };
}
const listaY_ = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : (L[0] || '');
/** A quién y qué: Dueño y Admins "X se unió"; quien invitó, "X se unió y quedó en la banda de R con I" (abre la banda: rid).
 *  v283 estado 'pendiente' (tiene que elegir): "X se unió. Falta que elija qué va a tocar en R."; 'eligio': "X quedó en la banda
 *  de R con I." con el mismo tag, así reemplaza a la anterior en el celular. Nunca a la persona. */
function avisosUnion_(ig, email, nombre, invitador, r, inst, estado) {
  email = String(email).toLowerCase(); invitador = String(invitador || '').toLowerCase();
  const suyo = invitador && invitador !== email, I = r ? listaY_(INSTRUMENTOS_.filter(x => inst.includes(x))) : '', R = r ? (r.nombre || 'la reunión') : '';
  const M = destinosRevision_(ig, email).filter(e => !suyo || e !== invitador).map(e => ({ email: e, tipo: 'union', title: 'Cuenta nueva', body: nombre + ' se unió' }));
  if (suyo) M.push({ email: invitador, tipo: 'union', rid: r ? r.id : '', title: 'Tu invitación', tag: r ? 'inv-' + cuentaId_(ig, email) + '-' + r.id : '',
    body: !r ? nombre + ' se unió' : estado === 'pendiente' ? nombre + ' se unió. Falta que elija qué va a tocar en ' + R + '.'
      : estado === 'eligio' ? nombre + ' quedó en la banda de ' + R + ' con ' + I + '.' : nombre + ' se unió y quedó en la banda de ' + R + ' con ' + I });
  return M;
}
function avisar_(ig, M) {
  try { if (M.length) enviarPush_(ig, M); } catch (e) { console.log('avisos unión: ' + e.message); }
}

/** Solo el Dueño: todas, con quién la creó, la reunión, el vencimiento y quién entró (con el nombre de su perfil). */
// v289: vigentes primero (más nuevas arriba), después anuladas y vencidas. La anulada lleva su fecha (anulada).
// v304 conToken: las vigentes llevan su token y la reunión, para volver a compartirlas (solo las respuestas al Dueño).
// v305 de: solo las que creó esa cuenta ("Mis invitaciones"), sin las que sacó de su lista (v311, oculta).
function invitacionesLista_(ig, conToken, de) {
  const nom = e => nombreInv_(ig, e), ahora = Date.now();
  return invitaciones_(ig).filter(x => !de || (x.de === String(de).toLowerCase() && !x.oculta)).sort((a, b) => invViva_(b, ahora) - invViva_(a, ahora) || b.creada.localeCompare(a.creada)).map(x => ({ id: x.id, de: nom(x.de), reunion: x.rnombre || '',
    creada: x.creada, vence: x.vence, estado: x.anulada ? 'anulada' : invViva_(x, ahora) ? 'activa' : 'vencida', ...(x.anulada ? { anulada: x.anulada } : {}), ...(conToken && x.k && invViva_(x, ahora) ? { token: tokenInv_(x.id), rid: x.reunion || '' } : {}),
    usos: (x.usos || []).map(u => ({ nombre: nom(u.email), cuando: u.cuando })) }));
}
/** Anular: quien la creó o el Dueño. */
function anularInvitacion_(ig, email, rol, id) {
  const L = invitaciones_(ig), x = L.find(y => y.id === String(id || ''));
  if (!x) throw apiError_('Esa invitación no existe.', 'no-existe');
  if (rol !== 'duenio' && x.de !== String(email).toLowerCase()) throw apiError_('Solo quien la creó o el Dueño pueden anularla.', 'permiso');
  x.anulada = new Date().toISOString(); guardarInvitaciones_(ig, L);
  return true;
}

/** v289: sacar del registro (solo el Dueño) una anulada o vencida (id), o todas las anuladas y vencidas (id = '*').
 *  Una vigente no se borra: primero se anula. v311 mia (email): desde "Mis invitaciones" sale solo de la lista de quien la creó;
 *  el registro del Dueño la sigue teniendo. */
function borrarInvitacion_(ig, id, mia) {
  const ahora = Date.now(), L = invitaciones_(ig);
  if (id === '*' && !mia) { guardarInvitaciones_(ig, L.filter(x => invViva_(x, ahora))); return; }
  const x = L.find(y => y.id === String(id || ''));
  if (!x) throw apiError_('Esa invitación ya no está.', 'no-existe');
  if (mia && x.de !== String(mia).toLowerCase()) throw apiError_('Esa invitación no es tuya.', 'permiso');
  if (invViva_(x, ahora)) throw apiError_('Esa invitación sigue vigente: primero anulala.', 'vigente');
  if (mia) { x.oculta = 1; guardarInvitaciones_(ig, L); return; }
  guardarInvitaciones_(ig, L.filter(y => y !== x));
}
/** v289: las vencidas hace más de 30 días se borran solas (al ver la lista, crear, anular o borrar). */
function limpiarInvitaciones_(ig) {
  const L = invitaciones_(ig), lim = Date.now() - INV_GUARDA_DIAS_ * 864e5, M = L.filter(x => Date.parse(x.vence) > lim);
  if (M.length !== L.length) guardarInvitaciones_(ig, M);
}

// ---------- Mi perfil completo (v281) ----------
// Completo = nombre + al menos un instrumento. Sin eso, las acciones con cuenta que escriben responden 'perfil'.
function perfilCompleto_(ig, email, nombreGoogle) {
  const p = perfiles_(ig)[String(email || '').toLowerCase()];
  return !!p && !!(p.nombre || nombreGoogle) && (p.instrumentos || []).length > 0;
}
const ESCRIBE_CON_CUENTA_ = new Set(['crearReunion', 'editarReunion', 'borrarReunion', 'adminReunion', 'registrarUso', 'publicar', 'guardarBorrador',
  'publicarBorrador', 'editarCancion', 'renombrarCancion', 'pedirBorrar', 'pedirCambioLink', 'editarDatos', 'borrarCancion', 'corregir', 'crearInvitacion']);
/** Si la acción escribe con la cuenta (idToken) y el perfil no está completo: error 'perfil'. Con la clave sola no se mira. */
function exigirPerfil_(ig, b) {
  if (!ESCRIBE_CON_CUENTA_.has(b.a) || !b.idToken) return;
  const t = cuentaSinPerfil_(b.idToken);
  if (!perfilCompleto_(ig, t.email, t.nombre)) throw apiError_('Primero completá tu perfil.', 'perfil');
}
