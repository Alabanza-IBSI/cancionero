// Links de "▶ Escuchar" con dueño (v127, motor @70; pedido por el Dueño, 01-12-2026; SPEC §0):
// - Para cargar un link (YouTube o Spotify) hay que iniciar sesión con Google: queda a nombre de esa cuenta.
// - Solo esa cuenta, el Dueño o un Administrador lo cambian o lo borran. Un link que vino de la planilla (sin dueño): solo admins.
// - Los demás piden el cambio: va a Datos/pedidos.json (tipo 'link'); lo ven quien cargó el link (Ajustes) y los admins
//   (Revisiones pendientes). Al aceptarlo, el link nuevo queda a nombre de quien lo pidió.
// En datos-canciones.json: x.duenos = { link: { e: email, n: nombre }, spotify: {…} }. A la app solo va un hash corto
// del email (no el email): x.linkDe = { link: { h, n } }.

const CAMPOS_LINK_ = ['link', 'spotify'];
const esCampoLink_ = c => CAMPOS_LINK_.indexOf(c) >= 0;

/** Hash corto del email (12 hex de SHA-256 del email en minúsculas): la app compara con el suyo para saber si el link es propio. */
function hashCuenta_(email) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(email || '').trim().toLowerCase(), Utilities.Charset.UTF_8);
  return b.slice(0, 6).map(x => ('0' + ((x + 256) % 256).toString(16)).slice(-2)).join('');
}

/** Link válido para ese campo, '' si viene vacío. Si no es válido, error. */
function linkValido_(c, v) {
  const t = String(v == null ? '' : v).trim(); if (!t) return '';
  const l = c === 'link' ? linkYoutube_(t) : linkSpotify_(t);
  if (!l) throw apiError_(c === 'link' ? 'No es un link de YouTube.' : 'No es un link de Spotify.', 'formato');
  return l;
}

/** Pedir que cambien (o quiten, valor '') el link de otra persona. Un pedido abierto por canción, campo y cuenta. */
function pedirCambioLink_(ig, id, campo, valor, t, motivo) {
  id = String(id || ''); campo = String(campo || '');
  if (!esCampoLink_(campo)) throw apiError_('Pedido inválido.', 'formato');
  const v = linkValido_(campo, valor);
  const s = cancionero_(ig).find(x => x.id === id);
  if (!s) throw apiError_('No existe esa canción.', 'no-existe');
  const due = ((datosCanciones_(ig)[id] || {}).duenos || {})[campo];
  if (due && due.e === t.email) throw apiError_('Ese link es tuyo: lo podés cambiar directamente.', 'propio');
  const P = pedidos_(ig);
  if (P.some(p => p.tipo === 'link' && p.cancion === id && p.campo === campo && p.quien === t.email && !p.resuelto)) return { ya: true };
  if (P.filter(p => p.quien === t.email && !p.resuelto).length >= 20) throw apiError_('Ya tenés muchos pedidos esperando.', 'limite');
  P.unshift({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tipo: 'link', campo, valor: v, duenio: due ? due.e : '',
              duenioNombre: due ? due.n || '' : '', cancion: id, titulo: s.titulo, interprete: s.interprete || '',
              quien: t.email, nombre: t.nombre || '', motivo: String(motivo || '').trim().slice(0, 300), fecha: new Date().toISOString() });
  if (P.length > 300) P.length = 300;
  escribirJson_(datos_(ig), 'pedidos.json', P);
  avisarRevision_(ig, t.email, quienAviso_(ig, t.email, t.nombre) + ' sugirió el link de ' + (campo === 'spotify' ? 'Spotify' : 'YouTube') + ' de ' + s.titulo);   // v260
  return { ok: true, aDuenio: !!due };
}

/** Pedidos abiertos sobre los links de esta cuenta (para Ajustes). Sin el email de quien pide. */
function misPedidosLink_(ig, email) {
  return pedidos_(ig).filter(p => p.tipo === 'link' && !p.resuelto && p.duenio === email)
    .map(p => ({ id: p.id, campo: p.campo, valor: p.valor, cancion: p.cancion, titulo: p.titulo, interprete: p.interprete, nombre: p.nombre || 'Alguien', motivo: p.motivo, fecha: p.fecha }));
}

/** Aceptar o descartar un pedido de link: quien cargó el link, el Dueño o un Administrador. */
function resolverPedidoLink_(ig, pid, t, acepta) {
  const P = pedidos_(ig), p = P.find(x => x.id === pid && x.tipo === 'link' && !x.resuelto);
  if (!p) throw apiError_('Ese pedido ya no está.', 'no-existe');
  const rol = rolDe_(ig, t.email), adm = rol === 'duenio' || rol === 'admin';
  if (!adm && p.duenio !== t.email) throw apiError_('Solo quien cargó el link o un administrador puede responder este pedido.', 'admin');
  let cancion = null;
  if (acepta) {
    const due = ((datosCanciones_(ig)[p.cancion] || {}).duenos || {})[p.campo];
    if ((due ? due.e : '') !== p.duenio) throw apiError_('Ese link cambió desde que se hizo el pedido.', 'cambio');
    cancion = editarDatos_(ig, p.cancion, { [p.campo]: p.valor }, adm ? t.email : null, t, { duenio: { e: p.quien, n: p.nombre || '' }, permitido: true });
  }
  p.resuelto = acepta ? 'aceptado' : 'descartado'; p.por = t.email;
  escribirJson_(datos_(ig), 'pedidos.json', P);
  if (!acepta) avisarRechazada_(ig, p.quien, 'dt-' + p.id, DE_CAMPO_[p.campo], p.titulo, t.email);   // v353
  return { cancion };
}
