// Tono personal de cada cuenta (v326): Datos/tonos.json = { "<id opaco de la cuenta>": { "<reunión>|<canción>": [d, t, movil] } }.
// d: medios tonos de distancia al tono de la reunión (0 = el de la reunión; se guarda, para que un cambio más viejo de otro aparato
// no lo pise). t: hora del cambio (ms; 0 = de antes de v326, sin hora). movil: 1 si se cambió en un celular o tableta.
// Es privado: solo lo devuelven a=misTonos y a=cuenta, y siempre el de la cuenta que pregunta.
const TONOS_MAX_ = 5000;   // por cuenta: quedan los más nuevos

const tonosDe_ = (T, ig, email) => T[cuentaId_(ig, email)] || T[cuentaVieja_(ig, email)] || {};   // v366: los guardados con el id de antes
function misTonos_(ig, email) { return tonosDe_(leerJson_(datos_(ig), 'tonos.json', {}), ig, email); }

/**
 * b = { cambios, subir, movil, ahora }: cambios y subir = { clave: [d, t] }. ahora: la hora del aparato al mandar.
 * cambios (con sesión): gana el último, por la hora del cambio. subir (lo que el aparato tenía sin cuenta): si la cuenta ya tiene
 * otro para la misma canción, el del móvil gana sobre el de la PC; entre dos iguales, el más nuevo. Devuelve todos los de la cuenta.
 */
function guardarTonos_(ig, email, b) {
  const ya = Date.now(), dif = ya - (+b.ahora || ya), corre = Math.abs(dif) > 60000 ? dif : 0;   // reloj del aparato mal puesto; menos de un minuto es lo que tardó el pedido
  const movil = b.movil ? 1 : 0;
  const lista = o => Object.keys(o && typeof o === 'object' ? o : {}).map(k => {
    const v = o[k], d = Array.isArray(v) ? v[0] : null, t = Array.isArray(v) ? +v[1] || 0 : 0;
    if (!/^[^|]+\|./.test(k) || k.length > 300 || !Number.isInteger(d) || d < -5 || d > 6) return null;   // lo que no es un tono se saltea: no frena a los demás
    return [k, d, t > 0 ? Math.min(ya, Math.round(t + corre)) : 0]; }).filter(Boolean);
  const S = lista(b.subir), C = lista(b.cambios);
  if (S.length + C.length > TONOS_MAX_) throw apiError_('Demasiados tonos.', 'formato');
  if (!S.length && !C.length) return misTonos_(ig, email);
  return conLock_(() => {
    const T = Object.assign({}, leerJson_(datos_(ig), 'tonos.json', {})), c = cuentaId_(ig, email), M = Object.assign({}, tonosDe_(T, ig, email));
    S.forEach(([k, d, t]) => { const e = M[k]; if (!e || (movil !== e[2] ? movil : t >= e[1])) M[k] = [d, t, movil]; });
    C.forEach(([k, d, t]) => { const e = M[k]; if (!e || t >= e[1]) M[k] = [d, t, movil]; });
    const L = Object.keys(M); if (L.length > TONOS_MAX_) L.sort((x, y) => M[y][1] - M[x][1]).slice(TONOS_MAX_).forEach(k => { delete M[k]; });
    T[c] = M; delete T[cuentaVieja_(ig, email)]; escribirJson_(datos_(ig), 'tonos.json', T); return M;
  });
}
