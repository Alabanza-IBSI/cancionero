// TEMPORAL (tiempos): se sube a HEAD para correr antesYDespues y fallasForzadas desde el editor, y se borra. Canciones inventadas; los Word van a una carpeta aparte.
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
/** Las funciones de Store.js como están publicadas (@205, desarrollo): el "antes". */
const VIEJO_ = {
  cacheGet_: function cacheGet_(key) {
  if (key in MEM_ && !FRESCO_) return JSON.parse(MEM_[key]);
  const c = CacheService.getScriptCache(), head = FRESCO_ ? null : c.get(key);
  if (!head) { GEN_LEIDA_[key] = genDe_(c, key); return null; }
  if (head.indexOf('chunks:') !== 0) return JSON.parse(MEM_[key] = head);
  const n = +head.slice(7), keys = []; for (let i = 0; i < n; i++) keys.push(key + ':' + i);
  const parts = c.getAll(keys), out = [];
  for (const k of keys) { if (parts[k] == null) return null; out.push(parts[k]); }
  return JSON.parse(MEM_[key] = out.join(''));
},
  cachePut_: function cachePut_(key, val) {
  const c = CacheService.getScriptCache(), s = JSON.stringify(val), size = 90000;
  const g = GEN_LEIDA_[key]; delete GEN_LEIDA_[key];
  if (genDe_(c, key) !== (g || '0')) return;   // alguien guardó mientras se leía: no se pone la copia vieja
  MEM_[key] = s;
  if (s.length < size) { c.put(key, s, CACHE_TTL); return; }
  const m = {}; let n = 0;
  for (let i = 0; i < s.length; i += size) m[key + ':' + (n++)] = s.slice(i, i + size);
  c.putAll(m, CACHE_TTL); c.put(key, 'chunks:' + n, CACHE_TTL);
},
  cacheDel_: function cacheDel_(key) { delete MEM_[key]; const q = key.lastIndexOf(':') + 1; (ARRASTRA_[key.slice(q)] || []).forEach(x => cacheDel_(key.slice(0, q) + x));
  const c = CacheService.getScriptCache(); c.put(key + ':gen', String(Date.now()) + Math.random().toString(36).slice(2, 6), CACHE_TTL); c.remove(key); },
  subcarpeta_: function subcarpeta_(parent, nombre) { return buscarSubcarpeta_(parent, nombre) || parent.createFolder(nombre); },
  strPut_: function strPut_(key, s, ttl) {   // en trozos con marca propia: una lectura nunca mezcla trozos de dos escrituras
  const c = CacheService.getScriptCache(), size = 90000;
  if (s.length < size) { c.put(key, s, ttl); return; }
  const m = {}, n0 = Math.random().toString(36).slice(2, 8); let n = 0;
  for (let i = 0; i < s.length; i += size) m[key + ':' + n0 + ':' + (n++)] = s.slice(i, i + size);
  c.putAll(m, ttl); c.put(key, 'trozos:' + n0 + ':' + n, ttl);
},
  strGet_: function strGet_(key) {
  const c = CacheService.getScriptCache(), h = c.get(key);
  if (h == null || h.indexOf('trozos:') !== 0) return h;
  const [, n0, n] = h.split(':'), keys = []; for (let i = 0; i < +n; i++) keys.push(key + ':' + n0 + ':' + i);
  const parts = c.getAll(keys); return keys.every(k => parts[k] != null) ? keys.map(k => parts[k]).join('') : null;
},
  precargarJson_: function precargarJson_(folder, nombres, conIds, modDe) {
  try {
    const faltan = nombres.filter(f => { const k = jsonK_(folder, f); return !(k in JSON_PRE_) && strGet_(k) == null; });
    if (!faltan.length && !conIds && !modDe) return;
    const ids = {}; if (faltan.length || conIds) Drive.Files.list({ q: "'" + folder.getId() + "' in parents and trashed = false and (" + (conIds ? nombres : faltan).map(f => "name = '" + f + "'").join(' or ') + ')', fields: 'files(id,name)', pageSize: 100, supportsAllDrives: true, includeItemsFromAllDrives: true })
      .files.forEach(x => { if (!ids[x.name]) { ids[x.name] = x.id; JSON_ID_[jsonK_(folder, x.name)] = x.id; } });
    if (conIds) { const m = {}; Object.keys(ids).forEach(f => { m['id:' + jsonK_(folder, f)] = ids[f]; }); if (Object.keys(m).length) CacheService.getScriptCache().putAll(m, CACHE_TTL); }
    const hay = faltan.filter(f => ids[f]), Q = hay.map(f => driveReq_(ids[f])).concat(modDe ? driveReq_('', { url: 'https://www.googleapis.com/drive/v3/files/' + modDe + '?fields=modifiedTime&supportsAllDrives=true' }) : []), R = Q.length ? UrlFetchApp.fetchAll(Q) : [];
    faltan.filter(f => !ids[f]).forEach(f => { JSON_PRE_[jsonK_(folder, f)] = null; });
    hay.forEach((f, i) => { const k = jsonK_(folder, f); if (R[i].getResponseCode() !== 200) return; JSON_PRE_[k] = R[i].getContentText('UTF-8'); });
    if (modDe && R[hay.length].getResponseCode() === 200) MOD_[modDe] = String(Date.parse(JSON.parse(R[hay.length].getContentText()).modifiedTime));
  } catch (e) { console.error('precargarJson_: ' + (e && e.message)); }
},
  idJson_: function idJson_(k) { return JSON_ID_[k] || (JSON_ID_[k] = CacheService.getScriptCache().get('id:' + k)); },
  escribirJuntos_: function escribirJuntos_(folder, D) {
  const L = Object.keys(D), con = L.filter(f => idJson_(jsonK_(folder, f))); let R = [];
  if (con.length) try { R = UrlFetchApp.fetchAll(con.map(f => driveReq_('', { url: 'https://www.googleapis.com/upload/drive/v3/files/' + JSON_ID_[jsonK_(folder, f)] + '?uploadType=media&fields=trashed&supportsAllDrives=true', method: 'patch', contentType: 'application/json', payload: JSON.stringify(D[f]) }))); }
    catch (e) { console.error('escribirJuntos_: ' + (e && e.message)); }
  L.forEach(f => { const i = con.indexOf(f); if (i >= 0 && R[i] && R[i].getResponseCode() === 200 && !/"trashed":\s*true/.test(R[i].getContentText())) enCache_(folder, f, JSON.stringify(D[f])); else escribirUno_(folder, f, D[f]); });
},
  leerJson_: function leerJson_(folder, nombre, def) {
  if (JSON_DIF_ && nombre in JSON_DIF_.D && JSON_DIF_.id === folder.getId()) return JSON.parse(JSON.stringify(JSON_DIF_.D[nombre]));
  try { const s = strGet_(jsonK_(folder, nombre)); if (s != null) return JSON.parse(s); } catch (e) {}
  const pre = JSON_PRE_[jsonK_(folder, nombre)]; if (pre === null) return def;
  if (pre !== undefined) try { return JSON.parse(pre); } catch (e) { return def; }
  const it = folder.getFilesByName(nombre);
  if (!it.hasNext()) return def;
  try { return JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (e) { return def; }
},
  escribirJson_: function escribirJson_(folder, nombre, data) {
  if (JSON_DIF_ && JSON_DIF_.id === folder.getId()) { JSON_DIF_.D[nombre] = JSON.parse(JSON.stringify(data)); return; }
  escribirJuntos_(folder, { [nombre]: data });
},
  escribirUno_: function escribirUno_(folder, nombre, data) {
  const s = JSON.stringify(data), it = folder.getFilesByName(nombre); let f;
  if (it.hasNext()) { f = it.next(); f.setContent(s); }
  else f = folder.createFile(nombre, s, 'application/json');
  enCache_(folder, nombre, s);
  const k = jsonK_(folder, nombre); delete JSON_ID_[k];
  try { CacheService.getScriptCache().put('id:' + k, f.getId(), CACHE_TTL); } catch (e) { CacheService.getScriptCache().remove('id:' + k); }
},
  enCache_: function enCache_(folder, nombre, s) {
  // shortcut: los JSON de más de 1,5 MB (import-parrafos) no van a la caché; se releen del Drive.
  const k = jsonK_(folder, nombre); delete JSON_PRE_[k]; try { if (s.length > 1.5e6) throw 0; strPut_(k, s, JSON_TTL_); } catch (e) { CacheService.getScriptCache().remove(k); }
},
  modPlanilla_: function modPlanilla_(ig) { return MOD_[ig.planillaId] || (MOD_[ig.planillaId] = String(DriveApp.getFileById(ig.planillaId).getLastUpdated().getTime())); },
  todoONada_: (ig, fn) => fn(), alDeshacer_: () => {} };
/** Aprobar, renombrar y corregir, con lo publicado y con lo nuevo, intercalados en la misma corrida. */
function antesYDespues() {
  const t00 = Date.now(), R = [], di = s => { R.push(s); Logger.log(s); }, ig = zzIg_(), A = zzArmado_(ig), g = globalThis, S = {}, nuevo = {}; let mal = 0;
  Object.keys(VIEJO_).forEach(n => { nuevo[n] = g[n]; }); const poner = v => Object.keys(VIEJO_).forEach(n => { g[n] = (v ? VIEJO_ : nuevo)[n]; });
  const mide = (v, que, fn) => { zzCero_(); poner(v); const t = Date.now(); let x; try { x = fn(); } finally { poner(false); } const ms = Date.now() - t, k = (v ? 'ANTES ' : 'AHORA ') + que, T = T_; (S[k] = S[k] || []).push([ms, T.candado || 0]);
    di(k + ': ' + zzSeg_(ms) + ' s · candado ' + zzSeg_(T.candado || 0) + ' · planilla ' + zzSeg_(T.planilla || 0) + ' · releer Canciones ' + zzSeg_(T['planilla-leer'] || 0) + ' · Drive ' + zzSeg_(T.drive || 0) + (v ? '' : ' · caché ' + zzSeg_(T.cache || 0))); return x; };
  // Lo que ve la app (por la caché) contra lo que quedó en el Drive.
  const revisar = (que, id, re) => { zzCero_(); const v = cancioneroConDatos_(ig).find(s => s.id === id), d = JSON.parse(zzDrive_(ig, 'cancionero.json')).find(s => s.id === id), e = JSON.parse(zzDrive_(ig, 'import-estado.json')).canciones[id];
    const ok = v && d && e && re.test(JSON.stringify([v.titulo, v.lineas])) && JSON.stringify([d.titulo, d.lineas]) === JSON.stringify([e.titulo, e.lineas]) && JSON.stringify(v.lineas) === JSON.stringify(d.lineas) && v.interprete === 'Grupo Inventado' && v.bpm === 80; if (!ok) mal++; di((ok ? 'BIEN ' : 'MAL ') + que + ': la app y el Drive dicen lo mismo'); };
  try {
    [true, false, false, true].forEach((v, i) => { if (Date.now() - t00 > 230000) { di('SIN TIEMPO: falta la vuelta ' + (i + 1)); return; }
      const n = 'ABCD'[i], id = A.cargar(n); mide(v, 'aprobar', () => A.aprobar(id)); if (!v) revisar('aprobar ' + n, id, /inventada de prueba/);
      mide(v, 'renombrar', () => A.renombrar(id, n + n)); if (!v) revisar('renombrar ' + n, id, new RegExp(ZZ_ + ' ' + n + n));
      mide(v, 'corregir', () => A.corregir(id, 'letra corregida ' + n)); if (!v) revisar('corregir ' + n, id, new RegExp('letra corregida ' + n)); });
    ['aprobar', 'renombrar', 'corregir'].forEach(q => { const p = (k, i) => { const L = S[k + ' ' + q] || []; return L.length ? zzSeg_(L.reduce((a, x) => a + x[i], 0) / L.length) : '?'; };
      di('PROMEDIO ' + q + ': ' + p('ANTES', 0) + ' → ' + p('AHORA', 0) + ' s · candado ' + p('ANTES', 1) + ' → ' + p('AHORA', 1) + ' s'); });
  } catch (e) { mal++; di('MAL se cortó: ' + (e && e.stack || e)); }
  finally { poner(false); di(limpiarTiempos()); }
  di((mal ? mal + ' MAL' : 'TODO BIEN') + ' · ' + zzSeg_(Date.now() - t00) + ' s'); return R.join('\n');
}
/** Fallas forzadas: el viaje junto manda ese archivo a un id que no existe y el de a uno tira error una vez. */
function fallasForzadas() {
  const t00 = Date.now(), R = [], di = s => { R.push(s); Logger.log(s); }, ig = zzIg_(), A = zzArmado_(ig), mandar0 = mandarJuntos_, uno0 = escribirUno_; let mal = 0;
  const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) mal++; di((ok ? 'BIEN ' : 'MAL ') + n + (ok ? '' : ' ' + JSON.stringify(a).slice(0, 200) + ' / ' + JSON.stringify(b).slice(0, 200))); };
  try {
    const id = A.cargar('F'); zzCero_(); A.aprobar(id); const nueva = A.cargar('N');
    const words = () => { const it = DriveApp.getFolderById(ig.letrasId).getFiles(), L = []; while (it.hasNext()) { const f = it.next(); L.push([f.getName(), Drive.Files.get(f.getId(), { fields: 'md5Checksum', supportsAllDrives: true }).md5Checksum]); } return L.sort(); };
    const foto = () => { zzCero_(); const c = subcarpeta_(datos_(ig), 'canciones'), suyo = i => { const it = c.getFilesByName(i + '.json'); return it.hasNext() ? it.next().getBlob().getDataAsString('UTF-8') : null; };
      const L = GUARDAR_CANCION_.map(f => zzDrive_(ig, f)), W = words(); zzCero_(); const v = cancioneroConDatos_(ig).filter(s => s.id === id || s.id === nueva).map(s => [s.id, s.titulo, s.lineas, s.interprete, s.bpm]); return { L, suyos: [suyo(id), suyo(nueva)], W, v }; };
    const casos = [['corregir', () => A.corregir(id, 'esto no tiene que quedar')], ['renombrar', () => A.renombrar(id, 'ROTA')], ['aprobar', () => A.aprobar(nueva)]];
    let a = foto();
    for (const archivo of ['import-estado.json', 'cancionero.json']) for (const [que, fn] of casos) {
      if (Date.now() - t00 > 270000) { mal++; di('SIN TIEMPO para la falla de ' + que + ' (' + archivo + ')'); continue; }
      let una = true, code = ''; zzCero_();
      mandarJuntos_ = function (X) { X.filter(x => x.nombre === archivo).forEach(x => { JSON_ID_[jsonK_(x.folder, x.nombre)] = 'f999999'; }); return mandar0(X); };
      escribirUno_ = function (f, n, s) { if (n === archivo && una) { una = false; throw new Error('falla forzada'); } return uno0(f, n, s); };
      const t = Date.now(); try { fn(); } catch (e) { code = e.code || String(e); } finally { mandarJuntos_ = mandar0; escribirUno_ = uno0; }
      const seg = zzSeg_(Date.now() - t), b = foto();
      eq('falla al ' + que + ' (' + archivo + '): avisa', [code, una], ['drive', false]); eq('  los ' + GUARDAR_CANCION_.length + ' archivos iguales, letra por letra', GUARDAR_CANCION_.filter((f, i) => a.L[i] !== b.L[i]), []);
      eq('  el archivo propio de cada canción, igual', b.suyos, a.suyos); eq('  los Word, iguales (cuáles, nombre y contenido)', b.W, a.W); eq('  lo que ve la app, igual', b.v, a.v); di('  tardó ' + seg + ' s'); a = b; }
    zzCero_(); A.corregir(id, 'ahora sí'); zzCero_(); eq('después de las fallas se puede corregir', /ahora sí/.test(JSON.stringify(cancioneroConDatos_(ig).find(s => s.id === id).lineas)), true);
    zzCero_(); A.aprobar(nueva); zzCero_(); eq('y aprobar la que había fallado', JSON.parse(zzDrive_(ig, 'cargas.json')).find(c => c.id === nueva).estado, 'aprobada');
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
