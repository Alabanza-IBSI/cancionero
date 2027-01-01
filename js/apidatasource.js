// DataSource contra el motor de Apps Script. Misma interfaz que LocalDataSource.
// Lecturas: red primero y copia en localStorage para usar sin conexión. Al abrir, la app muestra primero esa copia
// (guardado()) y pide lo nuevo por detrás; `cambio` dice si algo llegó distinto de lo guardado (29-11-2026).
// Escrituras: requieren conexión; la clave se verifica en el servidor.
import { ClaveError } from './datasource.js';

// v362: el formato de datos que esta app entiende (motor: FORMATO_, en Api.js). Si llega uno más nuevo, sigue con su copia guardada hasta actualizarse:
// no muestra nada mal, pero tampoco lo nuevo. Sin copia guardada, muestra lo que llega.
const FORMATO = 1;
const CLAVE_CODES = ['clave', 'bloqueo', 'formato', 'no-existe'];

// Pedidos POST que no cambian canciones, reuniones, historial ni personas (v188): no cuentan como "escritura", así los
// datos nuevos que llegan por detrás no se descartan (antes, a=cuenta al abrir con sesión hacía descartarlos siempre).
const SIN_CAMBIO = new Set(['cuenta', 'miRol', 'perfil', 'guardarPerfil', 'sesiones', 'cerrarSesion', 'entrar', 'salir', 'verificarClave',
  'revisiones', 'misCargas', 'cuentas', 'cuentaDetalle', 'mediciones', 'nombrarAdmin', 'directores', 'avisos', 'avisosLeidos', 'pedidos', 'misPedidosLink', 'bandaOpciones', 'push', 'pushPrueba', 'avisosPreguntado', 'misNotas', 'misTonos', 'pdfImprimir', 'guardarBorrador', 'misBorradores', 'borrarBorrador', 'pedirSoy', 'cuentasVincular', 'ocultarCuenta', 'miRegistro',
  'crearInvitacion', 'verInvitacion', 'usarInvitacion', 'invitaciones', 'misInvitaciones', 'anularInvitacion', 'borrarInvitacion']);   // v281
const auth = c => c && typeof c === 'object' ? { idToken: c.idToken } : { clave: c };

export class ApiDataSource {
  constructor({ url, iglesia }) {
    this.url = url; this.c = iglesia; this.P = 'cancionero:api:' + iglesia + ':';
    this.songs = null; this.updatedAt = this._read('at', null); this.online = navigator.onLine;
    this.corregidas = new Map();   // v359: id → { t, c } de cada canción recién guardada
    this.guardadas = new Map();   // v291 (la banda), v305 (toda la reunión): id → { t, r } de lo último guardado
    this.cambio = false; this.escrituras = 0;   // escrituras: guardados pedidos desde que se abrió la app
  }

  /** Lo que quedó guardado en el teléfono de la última vez, o null si falta algo. */
  guardado() {
    const g = {}; for (const a of ['canciones', 'historial', 'reuniones', 'personas']) { g[a] = this._read(a, undefined); if (g[a] === undefined) return null; }
    return g;
  }

  _read(k, def) { try { const v = localStorage.getItem(this.P + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  _write(k, v) { try { localStorage.setItem(this.P + k, JSON.stringify(v)); } catch (e) { /* lleno o bloqueado */ } }

  async _get(a, extra = {}) {
    if (this.vP) await this.vP;
    const q = new URLSearchParams({ iglesia: this.c, a, ...extra, ...(this.v ? { v: this.v } : {}) });   // v247: versión de la app
    try {
      const r = await fetch(this.url + '?' + q, { redirect: 'follow' });
      const j = await r.json();
      if (!j.ok) throw Object.assign(new Error(j.error), { code: j.code, server: true });
      this.online = true;
      const s = JSON.stringify(j.data);
      try { if (localStorage.getItem(this.P + a) !== s) { this.cambio = true; localStorage.setItem(this.P + a, s); } } catch (x) { this.cambio = true; }
      return j.data;
    } catch (e) {
      if (e.server) throw e;
      this.online = false;
      const cached = this._read(a, undefined);
      if (cached === undefined) throw new Error(/*1r E*/'Sin conexión ni datos guardados');
      return cached;
    }
  }

  // v248: escrituras en vuelo (ds.vuelo): la recarga por versión nueva las espera y cerrar la pestaña pide confirmación.
  async _post(a, body) {
    const w = !SIN_CAMBIO.has(a); if (w) this.vuelo = (this.vuelo || 0) + 1;
    try { return await this._post1(a, body, 0); } finally { if (w && !--this.vuelo) dispatchEvent(new Event('sin-vuelo')); }
  }
  async _post1(a, body, intento) {
    if (!intento && !SIN_CAMBIO.has(a)) this.escrituras++;
    if (!navigator.onLine) throw new ClaveError('Para guardar cambios hace falta conexión.', 'offline');
    if (this.vP) await this.vP;
    let j;
    try {
      // text/plain evita el preflight de CORS (Apps Script no responde OPTIONS)
      const r = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ iglesia: this.c, a, ...body, ...(this.v ? { v: this.v } : {}) }), redirect: 'follow' });
      j = await r.json();
    } catch (e) { throw new ClaveError(/*1r E*/'Sin respuesta. Probá de nuevo.', 'red'); }
    // La llave de sesión ya no vale (vencida o cerrada por el Dueño): la app cierra la sesión (js/app.js, 'sesion-cerrada').
    // v248: lo que no es una respuesta del motor (vacía, una página de Google) nunca cuenta como hecho.
    if (!j || typeof j !== 'object' || typeof j.ok !== 'boolean') throw new ClaveError(/*1r E*/'No se guardó nada. Probá de nuevo.', 'red');
    if (!j.ok && j.code === 'sesion') dispatchEvent(new Event('sesion-cerrada'));
    if (!j.ok && j.code === 'perfil') dispatchEvent(new Event('perfil-falta'));   // v281: sin Mi perfil completo (js/app.js lleva a completarlo)
    // v203: "ocupado" = el motor no consiguió el lock y no escribió nada; se reintenta solo (2 veces) antes de mostrarlo.
    if (!j.ok && j.code === 'ocupado' && intento < 2) { await new Promise(ok => setTimeout(ok, 2000 + intento * 3000)); return this._post1(a, body, intento + 1); }
    if (j.ms != null) dispatchEvent(new CustomEvent('motor-ms', { detail: { a, ms: j.ms, t: j.t } }));   // para el medidor TEMPORAL
    if (!j.ok) throw CLAVE_CODES.includes(j.code) ? new ClaveError(j.error, j.code) : Object.assign(new Error(j.error), { code: j.code });
    return j.data;
  }

  // fresco: el motor vuelve a leer la planilla en ese momento, sin su caché de 10 minutos ("Actualizar").
  async getSongs(fresco) {
    if (this.songs) return this.songs;
    this.songs = await this._pieza('canciones', fresco);
    if (this.online && !(this.viejo && this.guardado())) { this.updatedAt = Date.now(); this._write('at', this.updatedAt); }
    return this.songs;
  }
  getRegistro() { return this._pieza('historial'); }
  getPersonas() { return this._pieza('personas'); }
  listReuniones() { return this._pieza('reuniones'); }

  // Un solo pedido para todas las lecturas (v181, a=todo). Cada vuelta (abrir, por detrás, Actualizar) pide cada parte
  // una vez: si una parte ya se usó de este pedido, sale uno nuevo. Motor viejo sin a=todo: una por una, como antes.
  // v302: fresco también comparte, si el pedido que hay ya salió fresco (al recargar salían dos: el del nombre de la iglesia y este).
  async _pieza(k, fresco) {
    if (!this._L || (fresco && !this._L.fresco) || this._L.usado.has(k)) this._L = { p: this._todo(fresco), usado: new Set(), fresco: !!fresco };
    this._L.usado.add(k);
    const d = await this._L.p;
    if (d === null) return this._get(k, fresco ? { fresco: 1 } : {});
    if (d === 'sin-red') {
      const cached = this._read(k, undefined);
      if (cached === undefined) throw new Error(/*1r E*/'Sin conexión ni datos guardados');
      return cached;
    }
    return d[k];
  }
  async _todo(fresco) {
    if (this.vP) await this.vP;
    const q = new URLSearchParams({ iglesia: this.c, a: 'todo', ...(fresco ? { fresco: 1 } : {}), ...(this.v ? { v: this.v } : {}) });
    let j; const t0 = Date.now();
    try { const r = await fetch(this.url + '?' + q, { redirect: 'follow' }); j = await r.json(); }
    catch (e) { this.online = false; return 'sin-red'; }
    if (!j.ok) { if (j.code === 'accion') return null; throw Object.assign(new Error(j.error), { code: j.code, server: true }); }
    this.online = true;
    const g0 = (this.viejo = j.data.formato > FORMATO) && this.guardado(); if (g0) return { info: this._read('info', j.data.info), ...g0 };
    (j.data.reuniones || []).forEach(r => { const g = this.guardadas.get(r.id); if (g && g.t >= t0) this._poner(r, g.r); });
    j.data.canciones = (j.data.canciones || []).map(s => { const g = this.corregidas.get(s.id); return g && g.t >= t0 ? g.c : s; });   // v359: una lectura que salió antes no trae de vuelta la canción sin corregir
    for (const k of ['info', 'canciones', 'historial', 'reuniones', 'personas']) {
      const s = JSON.stringify(j.data[k]);
      try { if (localStorage.getItem(this.P + k) !== s) { this.cambio = true; localStorage.setItem(this.P + k, s); } } catch (x) { this.cambio = true; }
    }
    return j.data;
  }

  // Los nombres nuevos se agregan en el servidor al guardar la reunión.
  async addPersona(n) { return String(n || '').trim(); }

  createReunion({ nombre, fecha, director, clave }) { return this._post('crearReunion', { nombre, fecha, director, clave }); }
  // `clave`: los 4 números del director, o { idToken } con la sesión de admin (sin clave).
  async checkClave(id, clave) { await this._post('verificarClave', { id, ...auth(clave) }); }
  updateReunion(id, cambios, clave) {
    const { nombre, fecha, director, canciones, banda, bandaBase, playlist, ensayo, privOk, base, clave: nueva } = cambios;   // clave: la nueva (admin)
    return this._post('editarReunion', { id, ...auth(clave), yo: this.yo?.() || undefined, cambios: { nombre, fecha, director, canciones, banda, bandaBase, playlist, ensayo, privOk, base, clave: nueva } })
      .then(s => { if (s && s.canciones) this._reunionDe(id, s); return s; });
  }
  // v291: lo recién guardado entra también en la copia del celular (lo primero que se ve al abrir), y una lectura que
  // salió antes de ese guardado no la pisa, ni en la pantalla ni en la copia.
  _reunionDe(id, s) {
    const g = { ...s, canciones: s.canciones.filter(x => !x.priv) };   // las notas "Solo para mí" no van a la copia común
    this.guardadas.set(id, { t: Date.now(), r: g });
    const L = this._read('reuniones', null), r = L && L.find(x => x.id === id);
    if (r) { this._poner(r, g); this._write('reuniones', L); }
  }
  /** v359: canción recién guardada, y las reuniones que la usan, en la copia del celular. */
  cancionDe(c, R) {
    this.corregidas.set(c.id, { t: Date.now(), c: structuredClone(c) });
    const L = this._read('canciones', null); if (L) this._write('canciones', L.map(s => s.id === c.id ? c : s));
    (R || []).forEach(r => this._reunionDe(r.id, r));
  }
  _poner(r, g) { Object.assign(r, structuredClone(g)); if (!g.playlist) delete r.playlist; if (!g.ensayo) delete r.ensayo; if (!g.banda) delete r.banda; }
  /** Mis notas "Solo para mí" (v209) → { rid: [{ pid, nota, priv, tras }] }. */
  misNotas(idToken) { return this._post('misNotas', { idToken }); }
  /** Tono personal de la cuenta (v326): manda lo pendiente y trae todos → { clave: [d, t, movil] }. */
  misTonos(idToken, b) { return this._post('misTonos', { idToken, ...b }); }
  /** PDF en A4 para imprimir desde el celular (v233): { nombre, pdf (base64) }. */
  pdfImprimir(b) { return this._post('pdfImprimir', b); }
  /** Banda (fase 4): cuentas para elegir, sin emails → [{ c, nombre, instrumentos }]. Con la clave o sesión de admin. */
  bandaOpciones(id, clave) { return this._post('bandaOpciones', { id, ...auth(clave), yo: this.yo?.() || undefined });
  }
  async deleteReunion(id, clave) { await this._post('borrarReunion', { id, ...auth(clave) }); }
  /** Admin: nueva clave y/o otro director; sin cambios devuelve solo el historial. → { reunion, historial } */
  adminReunion(id, idToken, { clave, director } = {}) { return this._post('adminReunion', { id, idToken, clave, director }); }
  /** Músicos, sin clave: otra variante de una parte del arreglo. Devuelve la parte guardada. */
  elegirVariante({ id, item, parte, src, label, ver }) { return this._post('elegirVariante', { id, item, parte, src, label, base: ver }); }
  /** Músicos, sin clave: acordes de una parte (lineas null = volver a la base). Devuelve la parte guardada. */
  editarAcordes({ id, item, parte, lineas, ver }) { return this._post('editarAcordes', { id, item, parte, lineas, base: ver }); }
  /** Intérprete, tono original y BPM: completar un vacío, cualquiera; cambiar uno con valor, con idToken de admin. Devuelve la canción. */
  editarDatos({ cancion, campos, idToken, version, autor }) { return this._post('editarDatos', { cancion, campos, idToken, version, autor }); }
  /** Rol de la cuenta de Google en esta iglesia (SPEC §13.1). → { email, rol: 'duenio' | 'admin' | 'usuario' } */
  miRol(idToken) { return this._post('miRol', { idToken }); }
  /** Todo lo de la cuenta en un pedido (v180): { email, rol, sid?, perfil, revisiones?, avisos?, sesiones? }. */
  cuenta(idToken, que) { return this._post('cuenta', { idToken, que }); }
  /** Sesión de 60 días (PLAN-usuarios.md, fase 1): ID token de Google → { llave, email, nombre, rol }. */
  entrar(idToken, disp, inv) { return this._post('entrar', inv ? { idToken, disp, inv } : { idToken, disp }); }   // v281: inv = token del link de invitación
  /** v281: invitaciones (motor/Invitaciones.js). */
  crearInvitacion(idToken, reunion) { return this._post('crearInvitacion', reunion ? { idToken, reunion } : { idToken }); }
  verInvitacion(token) { return this._post('verInvitacion', { token }); }
  elegirBanda(idToken, instrumentos) { return this._post('elegirBanda', { idToken, instrumentos }); }   // v282
  usarInvitacion(idToken, token) { return this._post('usarInvitacion', { idToken, token }); }
  invitaciones(idToken) { return this._post('invitaciones', { idToken }); }
  misInvitaciones(idToken) { return this._post('misInvitaciones', { idToken }); }   // v305: las que creó la cuenta
  anularInvitacion(idToken, id, mias) { return this._post('anularInvitacion', { idToken, id, ...(mias ? { mias } : {}) }); }
  borrarInvitacion(idToken, id, mias) { return this._post('borrarInvitacion', { idToken, id, ...(mias ? { mias } : {}) }); }
  salir(llave) { return this._post('salir', { idToken: llave }); }
  /** Solo Dueño: sesiones abiertas → [{ sid, email, nombre, creada, uso, disp }]; cerrar una por su sid. */
  sesiones(idToken) { return this._post('sesiones', { idToken }); }
  cerrarSesion(idToken, sid) { return this._post('cerrarSesion', { idToken, sid }); }
  /** Perfil de la cuenta (fase 3): { nombre, instrumentos, opciones, google }. */
  /** Notificaciones (fase 5): guarda o saca el token de este celular. */
  push(idToken, token, quitar) { return this._post('push', { idToken, token, quitar: !!quitar }); }
  avisosPreguntado(idToken) { return this._post('avisosPreguntado', { idToken }); }   // v293
  pushPrueba(idToken, token) { return this._post('pushPrueba', { idToken, token }); }
  perfil(idToken) { return this._post('perfil', { idToken }); }
  guardarPerfil(idToken, p) { return this._post('guardarPerfil', { idToken, nombre: p.nombre, instrumentos: p.instrumentos, base: p.base, disponible: p.disponible }); }   // v332: { disponible } solo, o nombre e instrumentos con base (lo que se veía)
  /** v269: director ↔ cuenta (motor/Vinculos.js). Devuelven el perfil (contestar, pedir) o la lista de directores. */
  miRegistro(idToken, persona) { return this._post('miRegistro', persona ? { idToken, persona } : { idToken }); }   // v278
  contestarParecido(idToken, n, si) { return this._post('contestarParecido', { idToken, n, si: !!si }); }
  pedirSoy(idToken, n) { return this._post('pedirSoy', { idToken, n }); }
  resolverPedidoSoy(idToken, pid, acepta) { return this._post('resolverPedidoSoy', { idToken, pid, acepta: !!acepta }); }
  cuentasVincular(idToken) { return this._post('cuentasVincular', { idToken }); }
  vincularDirector(idToken, n, c) { return this._post('vincularDirector', { idToken, n, c }); }
  desvincularDirector(idToken, n) { return this._post('desvincularDirector', { idToken, n }); }
  /** Solo Dueño: ocultar una cuenta de las bandas nuevas. */
  ocultarCuenta(idToken, email, oculto) { return this._post('ocultarCuenta', { idToken, email, oculto: !!oculto }); }
  // v295: detalle de una cuenta (Dueño y Administradores); editar su perfil y eliminar la cuenta, solo el Dueño.
  mediciones(idToken) { return this._post('mediciones', { idToken }); }   // v335: cuánto tardó cada pedido en el motor (js/medidor.js, solo Dueño)
  cuentaDetalle(idToken, c) { return this._post('cuentaDetalle', { idToken, c }); }
  editarPerfil(idToken, c, p) { return this._post('editarPerfil', { idToken, c, nombre: p.nombre, instrumentos: p.instrumentos, base: p.base }); }   // v332
  eliminarCuenta(idToken, c) { return this._post('eliminarCuenta', { idToken, c }); }
  /** Dueño y Administradores: cuentas que iniciaron sesión, con su rol, instrumentos y resumen. */
  cuentas(idToken) { return this._post('cuentas', { idToken }); }
  /** Solo Dueño: avisos (por ejemplo, un Administrador cambió un dato con valor). */
  avisos(idToken) { return this._post('avisos', { idToken }); }
  misCargas(idToken) { return this._post('misCargas', { idToken }); }
  borrarCancion(idToken, id) { return this._post('borrarCancion', { idToken, id }); }
  pedirBorrar(idToken, id, motivo) { return this._post('pedirBorrar', { idToken, id, motivo }); }
  pedidos(idToken) { return this._post('pedidos', { idToken }); }
  descartarPedido(idToken, pid) { return this._post('descartarPedido', { idToken, pid }); }
  /** Links con dueño (v127): pedir el cambio de un link ajeno, ver los pedidos sobre los propios y aceptarlos o descartarlos. */
  pedirCambioLink(idToken, cancion, campo, valor, motivo) { return this._post('pedirCambioLink', { idToken, cancion, campo, valor, motivo }); }
  misPedidosLink(idToken) { return this._post('misPedidosLink', { idToken }); }
  resolverPedidoDato(idToken, pid, acepta) { return this._post('resolverPedidoDato', { idToken, pid, acepta }); }
  resolverPedidoLink(idToken, pid, acepta) { return this._post('resolverPedidoLink', { idToken, pid, acepta }); }
  revisiones(idToken) { return this._post('revisiones', { idToken }); }
  /** Letra y acordes de la canción entera (en el tono del Word). Dueño/Admin: se guarda en el Word; Usuario: queda como sugerencia. */
  editarCancion(idToken, cancion, lineas, nota, pegado) { return this._post('editarCancion', { idToken, cancion, lineas, nota, ...(pegado !== undefined ? { pegado } : {}) }); }
  renombrarCancion(idToken, cancion, nombre) { return this._post('renombrarCancion', { idToken, cancion, nombre }); }
  resolverSugerencia(idToken, sid, acepta, motivo) { return this._post('resolverSugerencia', { idToken, sid, acepta, motivo }); }
  aprobarCarga(idToken, id, cambio) { return this._post('aprobarCarga', { idToken, id, ...(cambio || {}) }); }
  rechazarCarga(idToken, id, motivo) { return this._post('rechazarCarga', { idToken, id, motivo }); }
  misCargasDetalle(idToken) { return this._post('misCargas', { idToken, detalle: true }); }
  avisosLeidos(idToken) { return this._post('avisosLeidos', { idToken }); }
  /** Solo Dueño: marca o saca Administrador. Devuelve las cuentas. */
  nombrarAdmin(idToken, email, admin) { return this._post('nombrarAdmin', { idToken, email, admin }); }
  // v264: Directores (Dueño y Administradores). Todos devuelven la lista [{ n, reuniones, registro }].
  directores(idToken) { return this._post('directores', { idToken }); }
  agregarDirector(idToken, nombre) { return this._post('agregarDirector', { idToken, nombre }); }
  renombrarDirector(idToken, nombre, nuevo, unir) { return this._post('renombrarDirector', { idToken, nombre, nuevo, unir }); }
  borrarDirector(idToken, nombre, registro) { return this._post('borrarDirector', { idToken, nombre, registro }); }
  publicar(idToken, carga) { return this._post('publicar', { idToken, ...carga }); }
  // Borradores (v243): solo los de esta cuenta (el motor responde "no existe" a cualquier otra).
  guardarBorrador(idToken, carga) { return this._post('guardarBorrador', { idToken, ...carga }); }
  misBorradores(idToken, id) { return this._post('misBorradores', { idToken, ...(id ? { id } : {}) }); }
  borrarBorrador(idToken, id) { return this._post('borrarBorrador', { idToken, id }); }
  publicarBorrador(idToken, carga) { return this._post('publicarBorrador', { idToken, ...carga }); }
  registrarUso(id, clave) { return this._post('registrarUso', { id, clave }); }

  info(fresco) { return this._pieza('info', fresco); }
  /** Admin: convierte los Word de Drive (por tandas de ~4,5 min; repetir hasta completo). */
  async importar(idToken) {
    this.escrituras++;
    const r = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ iglesia: this.c, a: 'importar', idToken, ...(this.v ? { v: this.v } : {}) }), redirect: 'follow' });
    const j = await r.json(); if (!j.ok) throw Object.assign(new Error(j.error), { code: j.code }); return j.data;
  }

  status() { return { online: this.online && navigator.onLine, updatedAt: this.updatedAt, source: 'motor' }; }
  async refresh() { this.songs = null; await this.getSongs(true); }
}
