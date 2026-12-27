// TEMPORAL (tiempos): se sube a HEAD para correr perfilTiempos y fallaCorregir desde el editor, y se borra. Canciones inventadas; los Word van a una carpeta aparte.
const ZZ_ = 'ZZ Prueba tiempos', ZZ_MAIL_ = 'prueba-tiempos@ejemplo.invalid', ZZ_CARP_ = 'Prueba tiempos (temporal)';
function zzIg_() {
  const id = Object.keys(iglesias_()).find(x => iglesias_()[x].prueba), ig = iglesia_(id);
  if (!ig.prueba) throw new Error('no es PRUEBA');
  const d = datos_(ig), real = ig.letrasId; ig.letrasId = subcarpeta_(d, ZZ_CARP_).getId();
  if (ig.letrasId === real) throw new Error('carpeta real');
  return ig;
}
function zzDrive_(ig, nombre) { const it = datos_(ig).getFilesByName(nombre); return it.hasNext() ? it.next().getBlob().getDataAsString('UTF-8') : null; }
const zzCero_ = () => { T_ = {}; EN_ = {}; MEM_ = {}; JSON_PRE_ = {}; JSON_ID_ = {}; JSON_DIF_ = null; GEN_LEIDA_ = {}; PLAN_ = {}; DATOS_ = {}; AVISOS_ = null; TODO_ = null; };
const zzSeg_ = x => (x / 1000).toFixed(1);
const zzUna_ = 'Prueba [G]\n\n[Estrofa 1]\nG       C\nletra inventada de prueba\n\n[Coro]\nD       G\notro renglón inventado';
function zzArmado_(ig) {
  avisarRevision_ = function () {}; avisarCambioAdmin_ = function () {};   // solo en esta corrida: a nadie le llega nada
  const t = { email: duenioDe_(ig), nombre: 'Prueba' };
  return {
    cargar: n => { zzCero_(); return conLock_(() => publicarCarga_(ig, ZZ_MAIL_, 'Prueba', { datos: { titulo: ZZ_ + ' ' + n, interprete: 'Grupo Inventado', tono: 'G', bpm: 80 }, texto: zzUna_, original: zzUna_ })).id; },
    aprobar: id => guardarCancion_(ig, () => aprobarCarga_(ig, id, t.email, {})),
    renombrar: (id, n) => guardarCancion_(ig, () => renombrarCancion_(ig, t.email, 'duenio', id, ZZ_ + ' ' + n)),
    corregir: (id, v) => editarCancion_(ig, t, 'duenio', id, [{ t: 'sec', v: 'Coro' }, { t: 'ly', v }], '', null) };
}
/** Dónde se va el tiempo: envuelve todas las funciones del motor y suma lo que tarda cada una por su cuenta (sin lo que llama). */
function zzPerfil_() {
  const N = {}, pila = [], g = globalThis, orig = {};
  const en = (n, fn) => { const m = { n, h: 0, t: Date.now(), c: pila.some(x => x.c) || n === '[candado]' }; pila.push(m);
    try { return fn(); } finally { pila.pop(); const d = Date.now() - m.t, p = pila[pila.length - 1]; if (p) p.h += d;
      const k = (m.c ? '' : 'FUERA ') + (n[0] === '[' && p ? p.n + ' ' : '') + n, x = N[k] = N[k] || { ms: 0, v: 0 }; x.ms += d - m.h; x.v++; } };
  const medir0 = medir_, no = { medir_: 1, zzPerfil_: 1, zzCero_: 1, norm_: 1, ancho_: 1, responder_: 1 };
  Object.getOwnPropertyNames(g).filter(n => /_$/.test(n) && !no[n] && n.indexOf('zz') !== 0 && typeof g[n] === 'function').forEach(n => { const f = orig[n] = g[n]; let v = 0;
    g[n] = function () { return ++v > 3000 ? f.apply(this, arguments) : en(n, () => f.apply(this, arguments)); }; });   // las chiquitas dejan de contarse
  medir_ = (k, fn) => en('[' + k + ']', () => medir0(k, fn));
  return { envueltas: Object.keys(orig).length, tomar: () => { const L = Object.keys(N).map(k => [k, N[k].ms, N[k].v]).sort((a, b) => b[1] - a[1]); Object.keys(N).forEach(k => delete N[k]); return L; },
    sacar: () => { Object.keys(orig).forEach(n => { g[n] = orig[n]; }); medir_ = medir0; } };
}
function perfilTiempos() {
  const t00 = Date.now(), R = [], di = s => { R.push(s); Logger.log(s); }, ig = zzIg_(), A = zzArmado_(ig); let P = null;
  const mide = (n, fn) => { zzCero_(); P.tomar(); const t = Date.now(), x = fn(), ms = Date.now() - t, L = P.tomar(), T = T_;
    const suma = re => L.filter(y => re.test(y[0])).reduce((a, y) => a + y[1], 0);
    di('== ' + n + ': ' + zzSeg_(ms) + ' s · espera ' + zzSeg_(T['candado-espera'] || 0) + ' · candado ' + zzSeg_(T.candado || 0) + ' · planilla ' + zzSeg_(T.planilla || 0) + ' · planilla-leer ' + zzSeg_(T['planilla-leer'] || 0) + ' · Drive ' + zzSeg_(T.drive || 0) + ' · fuera del candado ' + zzSeg_(suma(/^FUERA /)));
    di(L.filter(y => y[1] >= 60).slice(0, 25).map(y => '   ' + y[1] + ' ms ×' + y[2] + '  ' + y[0]).join('\n') + '\n   el resto: ' + L.filter(y => y[1] < 60).reduce((a, y) => a + y[1], 0) + ' ms'); return x; };
  try {
    // Lo que cuesta cada cosa suelta (solo lee; la caché, con una clave propia).
    const c = CacheService.getScriptCache(), d = datos_(ig), s90 = 'x'.repeat(90000), diez = {}; for (let i = 0; i < 10; i++) diez['zz' + i] = s90;
    const sh = planilla_(ig).getSheetByName('Canciones');
    [['caché: guardar 1 chico', () => c.put('zz', '1', 60)], ['caché: borrar 1', () => c.remove('zz')], ['caché: guardar 900 KB', () => c.putAll(diez, 60)], ['caché: leer 900 KB', () => c.getAll(Object.keys(diez))],
      ['Drive: buscar carpeta por nombre', () => d.getFoldersByName('canciones').hasNext()], ['Drive: buscar archivo por nombre', () => d.getFilesByName('cancionero.json').hasNext()], ['Drive: fecha de un archivo', () => DriveApp.getFileById(ig.planillaId).getLastUpdated()],
      ['planilla: valores de Canciones', () => sh.getDataRange().getValues()], ['planilla: fórmulas de una columna', () => sh.getRange(1, 1, sh.getLastRow(), 1).getFormulas()], ['planilla: links de una columna', () => sh.getRange(1, 1, sh.getLastRow(), 1).getRichTextValues()],
      ['propiedades: leer', () => PropertiesService.getScriptProperties().getKeys().length]]
      .forEach(([n, fn]) => { try { const V = []; for (let i = 0; i < 3; i++) { const t = Date.now(); fn(); V.push(Date.now() - t); } di('suelto · ' + n + ': ' + V.join(' / ') + ' ms'); } catch (e) { di('suelto · ' + n + ': no se pudo'); } });
    c.removeAll(Object.keys(diez));
    di('tamaños (KB): ' + GUARDAR_CANCION_.map(f => f + ' ' + Math.round((textoJson_(d, f) || '').length / 1024)).join(' · ') + ' · filas de Canciones ' + sh.getLastRow());
    P = zzPerfil_(); di('funciones envueltas: ' + P.envueltas);
    for (const n of ['A', 'B']) { const id = A.cargar(n); mide('aprobar ' + n, () => A.aprobar(id)); mide('renombrar ' + n, () => A.renombrar(id, n + n)); mide('corregir ' + n, () => A.corregir(id, 'letra corregida ' + n)); mide('corregir ' + n + ' otra vez', () => A.corregir(id, 'letra corregida dos ' + n)); }
  } catch (e) { di('MAL se cortó: ' + (e && e.stack || e)); }
  finally { if (P) P.sacar(); di(limpiarTiempos()); }
  di('FIN · ' + zzSeg_(Date.now() - t00) + ' s'); return R.join('\n');
}
/** Falla forzada al corregir: el viaje junto manda ese archivo a un id que no existe y el de a uno tira error una vez. */
function fallaCorregir() {
  const t00 = Date.now(), R = [], di = s => { R.push(s); Logger.log(s); }, ig = zzIg_(), A = zzArmado_(ig), mandar0 = mandarJuntos_, uno0 = escribirUno_; let mal = 0;
  const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) mal++; di((ok ? 'BIEN ' : 'MAL ') + n + (ok ? '' : ' ' + JSON.stringify(a).slice(0, 200) + ' / ' + JSON.stringify(b).slice(0, 200))); };
  try {
    const id = A.cargar('F'); zzCero_(); A.aprobar(id); zzCero_(); A.corregir(id, 'letra buena');
    const foto = () => { zzCero_(); const L = GUARDAR_CANCION_.map(f => zzDrive_(ig, f)), e = JSON.parse(L[0]), f = Object.keys(e.archivos).find(k => e.archivos[k].id === id), m = Drive.Files.get(f, { fields: 'name,md5Checksum,trashed', supportsAllDrives: true });
      const it = subcarpeta_(datos_(ig), 'canciones').getFilesByName(id + '.json'); return { L, suyo: it.hasNext() ? it.next().getBlob().getDataAsString('UTF-8') : null, word: [m.name, m.md5Checksum, m.trashed] }; };
    for (const archivo of ['import-estado.json', 'cancionero.json']) {
      const a = foto(); let una = true, code = ''; zzCero_();
      mandarJuntos_ = function (X) { X.filter(x => x.nombre === archivo).forEach(x => { idJson_(jsonK_(x.folder, x.nombre)); JSON_ID_[jsonK_(x.folder, x.nombre)] = 'f999999'; }); return mandar0(X); };
      escribirUno_ = function (f, n, s) { if (n === archivo && una) { una = false; throw new Error('falla forzada'); } return uno0(f, n, s); };
      const t = Date.now(); try { A.corregir(id, 'esto no tiene que quedar'); } catch (e) { code = e.code || String(e); } finally { mandarJuntos_ = mandar0; escribirUno_ = uno0; }
      const seg = zzSeg_(Date.now() - t), b = foto();
      eq('falla al corregir (' + archivo + '): avisa', [code, una], ['drive', false]); eq('  los ' + GUARDAR_CANCION_.length + ' archivos iguales, letra por letra', GUARDAR_CANCION_.filter((f, i) => a.L[i] !== b.L[i]), []);
      eq('  el archivo propio de la canción, igual', a.suyo === b.suyo && !!a.suyo, true); eq('  el Word, igual (nombre y contenido)', b.word, a.word);
      zzCero_(); eq('  lo que ve la app sigue siendo la letra buena', /letra buena/.test(JSON.stringify(cancioneroConDatos_(ig).find(s => s.id === id).lineas)), true); di('  tardó ' + seg + ' s'); }
    zzCero_(); A.corregir(id, 'ahora sí'); zzCero_(); eq('después de la falla se puede corregir', /ahora sí/.test(JSON.stringify(cancioneroConDatos_(ig).find(s => s.id === id).lineas)), true);
  } catch (e) { mal++; di('MAL se cortó: ' + (e && e.stack || e)); }
  finally { mandarJuntos_ = mandar0; escribirUno_ = uno0; di(limpiarTiempos()); }
  di((mal ? mal + ' MAL' : 'TODO BIEN') + ' · ' + zzSeg_(Date.now() - t00) + ' s'); return R.join('\n');
}
/** Saca todo lo inventado (por nombre, email o id; lo demás no se toca). Se puede correr sola. */
function limpiarTiempos() {
  zzCero_(); const ig = zzIg_(), d = datos_(ig), Q = [];
  conLock_(() => {
    const C = leerJson_(d, 'cargas.json', []), ids = {}; C.filter(c => c.email === ZZ_MAIL_).forEach(c => { ids[c.id] = 1; });
    leerJson_(d, 'cancionero.json', []).filter(s => String(s.titulo).indexOf(ZZ_) === 0).forEach(s => { ids[s.id] = 1; });
    const N = {}, saca = (f, def, fn) => { const x = leerJson_(d, f, def), a = JSON.stringify(x), y = fn(x); if (JSON.stringify(y) !== a) { N[f] = y; Q.push(f); } };
    saca('cargas.json', [], L => L.filter(c => !ids[c.id])); saca('cancionero.json', [], L => L.filter(s => !ids[s.id])); saca('novedades.json', [], L => L.filter(x => !ids[x.id]));
    saca('ediciones.json', [], L => L.filter(x => !ids[x.cancion])); saca('avisos.json', [], L => L.filter(x => !ids[x.cancion]));
    saca('datos-canciones.json', {}, D => { Object.keys(ids).forEach(i => delete D[i]); return D; });
    saca('import-estado.json', { archivos: {}, canciones: {} }, E => { Object.keys(ids).forEach(i => delete E.canciones[i]); Object.keys(E.archivos).forEach(k => { if (ids[E.archivos[k].id]) delete E.archivos[k]; }); return E; });
    saca('pushlog.json', [], L => L.filter(x => x.a !== ZZ_MAIL_)); saca('pushpend.json', {}, P => { delete P[ZZ_MAIL_]; return P; });
    escribirJuntos_(d, N);
    const dir = subcarpeta_(d, 'canciones'); Object.keys(ids).forEach(i => { const it = dir.getFilesByName(i + '.json'); while (it.hasNext()) it.next().setTrashed(true); });
    const sh = planilla_(ig).getSheetByName('Canciones'), v = sh.getDataRange().getValues(); let n = 0;
    for (let i = v.length - 1; i >= 0; i--) if (v[i].some(x => String(x).indexOf(ZZ_) === 0)) { sh.deleteRow(i + 1); n++; }
    Q.push(n + ' filas'); ['cancionero', 'cargas', 'datos-canciones', 'novedades', 'reuniones', 'planilla-filas'].forEach(x => cacheDel_(ck_(ig, x)));
  });
  const it = d.getFoldersByName(ZZ_CARP_); while (it.hasNext()) it.next().setTrashed(true);
  const P = PropertiesService.getUserProperties(), T = P.getProperties(); Object.keys(T).filter(k => /^medL?:/.test(k) && /zzPrueba/.test(T[k])).forEach(k => P.deleteProperty(k));
  zzCero_(); const resto = ['cargas.json', 'cancionero.json', 'novedades.json', 'ediciones.json', 'avisos.json', 'datos-canciones.json', 'import-estado.json', 'pushlog.json', 'pushpend.json'].filter(f => { const s = zzDrive_(ig, f) || ''; return s.indexOf(ZZ_) >= 0 || s.indexOf(ZZ_MAIL_) >= 0; });
  return 'limpieza: ' + Q.join(', ') + ' · queda algo inventado en: ' + (resto.join(', ') || 'nada');
}
