// TEMPORAL (v334): se sube a HEAD para una corrida desde el editor y se borra. Canciones inventadas; los Word van a una carpeta aparte.
const ZZ_ = 'ZZ Prueba v334', ZZ_MAIL_ = 'prueba-v334@ejemplo.invalid', ZZ_CARP_ = 'Prueba v334 (temporal)';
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
function pruebaV334() {
  const t00 = Date.now(), R = [], di = s => { R.push(s); Logger.log(s); }, ig = zzIg_(); let mal = 0;
  const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) mal++; di((ok ? 'BIEN ' : 'MAL ') + n + (ok ? '' : ' ' + JSON.stringify(a).slice(0, 200) + ' / ' + JSON.stringify(b).slice(0, 200))); };
  avisarRevision_ = function () {}; avisarCambioAdmin_ = function () {};   // solo en esta corrida: a nadie le llega nada
  const nuevoTodo = todoONada_, nuevoDes = alDeshacer_, mandar0 = mandarJuntos_, uno0 = escribirUno_, fcm0 = mandarFcm_;
  const viejo = si => { todoONada_ = si ? (g, fn) => fn() : nuevoTodo; alDeshacer_ = si ? () => {} : nuevoDes; };
  const mide = (n, fn) => { zzCero_(); const t = Date.now(), x = fn(); di(n + ': ' + zzSeg_(Date.now() - t) + ' s · candado ' + zzSeg_(T_.candado || 0) + ' · planilla ' + zzSeg_(T_.planilla || 0) + ' · Drive ' + zzSeg_(T_.drive || 0)); return x; };
  const cargar = n => { zzCero_(); const tx = ZZ_ + ' ' + n + ' [G]\n[Estrofa 1]\nG       C\nletra inventada de prueba\n[Coro]\nD       G\notro renglón inventado';
    return conLock_(() => publicarCarga_(ig, ZZ_MAIL_, 'Prueba', { datos: { titulo: ZZ_ + ' ' + n, interprete: 'Grupo Inventado', tono: 'G', bpm: 80 }, texto: tx, original: tx })).id; };
  const aprobar = id => guardarCancion_(ig, () => aprobarCarga_(ig, id, duenioDe_(ig), {})), renombrar = (id, n) => guardarCancion_(ig, () => renombrarCancion_(ig, duenioDe_(ig), 'duenio', id, ZZ_ + ' ' + n));
  const t = { email: duenioDe_(ig), nombre: 'Prueba' }, corregir = (id, v) => editarCancion_(ig, t, 'duenio', id, [{ t: 'sec', v: 'Coro' }, { t: 'ly', v }], '', null);
  try {
    let id;
    for (const [v, n] of [[false, 'A'], [true, 'B'], [false, 'C']]) {
      id = cargar(n); viejo(v); const q = v ? 'ANTES ' : 'AHORA ';
      const w = mide(q + 'aprobar', () => aprobar(id)).word; mide(q + 'renombrar', () => renombrar(id, n + n)); mide(q + 'corregir', () => corregir(id, 'letra corregida ' + n));
      viejo(false);
      if (!v) { const e = JSON.parse(zzDrive_(ig, 'import-estado.json')), s = JSON.parse(zzDrive_(ig, 'cancionero.json')).find(x => x.id === id), c = JSON.parse(zzDrive_(ig, 'cargas.json')).find(x => x.id === id);
        eq(n + ' en el Drive', [w, s.titulo, /letra corregida/.test(JSON.stringify(s.lineas)), e.canciones[id].titulo, c.estado, JSON.parse(zzDrive_(ig, 'datos-canciones.json'))[id].bpm], [ZZ_ + ' ' + n + ' [G].docx', ZZ_ + ' ' + n + n, true, ZZ_ + ' ' + n + n, 'aprobada', 80]); }
    }
    // Avisos: a una cuenta inventada sin celular (Firebase no recibe nada). ANTES: con el candado tomado.
    for (const v of [true, false]) { zzCero_(); let libre = null; mandarFcm_ = function (a, b, c) { libre = !LockService.getScriptLock().hasLock(); return fcm0(a, b, c); };
      const t1 = Date.now(); conLock_(() => { if (v) AVISOS_ = null; enviarPush_(ig, [{ email: ZZ_MAIL_, tipo: 'prueba', tag: 'zz', title: 'x', body: ZZ_ }]); });
      di((v ? 'ANTES' : 'AHORA') + ' avisar: ' + zzSeg_(Date.now() - t1) + ' s · candado ' + zzSeg_(T_.candado) + ' · avisos ' + zzSeg_(T_.avisos)); eq('el aviso sale con el candado ' + (v ? 'tomado' : 'suelto'), libre, !v); }
    mandarFcm_ = fcm0;
    // Fallas forzadas: el viaje junto manda ese archivo a un id que no existe y el de a uno tira error una vez.
    const nueva = cargar('E'), L = GUARDAR_CANCION_.filter(f => f !== 'ediciones.json');
    const doc = () => { const e = JSON.parse(zzDrive_(ig, 'import-estado.json')), f = Object.keys(e.archivos).find(k => e.archivos[k].id === id), m = Drive.Files.get(f, { fields: 'name,md5Checksum,trashed', supportsAllDrives: true }); return [m.name, m.md5Checksum, m.trashed]; };
    const vivos = () => { const it = DriveApp.getFolderById(ig.letrasId).getFiles(); let n = 0; while (it.hasNext()) { it.next(); n++; } return n; };
    for (const [que, archivo, fn] of [['aprobar', 'cancionero.json', () => aprobar(nueva)], ['renombrar', 'cancionero.json', () => renombrar(id, 'ROTA')], ['corregir', 'import-estado.json', () => corregir(id, 'esto no tiene que quedar')]]) {
      if (Date.now() - t00 > 240000) { di('SIN TIEMPO para la falla de ' + que + ': falta esa'); mal++; continue; }
      zzCero_(); const antes = [L.map(f => zzDrive_(ig, f)), doc(), vivos()]; let una = true, code = '';
      mandarJuntos_ = function (X) { X.filter(x => x.nombre === archivo).forEach(x => { idJson_(jsonK_(x.folder, x.nombre)); JSON_ID_[jsonK_(x.folder, x.nombre)] = 'f999999'; }); return mandar0(X); };
      escribirUno_ = function (f, n, s) { if (n === archivo && una) { una = false; throw new Error('falla forzada'); } return uno0(f, n, s); };
      const t1 = Date.now(); try { fn(); } catch (e) { code = e.code; } mandarJuntos_ = mandar0; escribirUno_ = uno0;
      const seg = zzSeg_(Date.now() - t1); zzCero_(); const des = [L.map(f => zzDrive_(ig, f)), doc(), vivos()];
      eq('falla forzada al ' + que + ' (' + archivo + '): avisa', [code, una], ['drive', false]); eq('  los 6 archivos iguales, letra por letra', L.filter((f, i) => antes[0][i] !== des[0][i]), []); eq('  el Word, igual (nombre y contenido)', des.slice(1), antes.slice(1)); di('  tardó ' + seg + ' s');
    }
    if (Date.now() - t00 < 280000) mide('AHORA aprobar la que había fallado', () => aprobar(nueva));
    // La medida: cuánto cuesta anotarla.
    zzCero_(); const t2 = Date.now(); for (let i = 0; i < 5; i++) anotarMedida_('zzPrueba', 5, ''); di('anotar una medida: ' + Math.round((Date.now() - t2) / 5) + ' ms');
    const M = medidas_(); eq('se leen', M.filter(m => m.a === 'zzPrueba').length, 5); di('medidas de otros pedidos: ' + M.filter(m => m.a !== 'zzPrueba').length);
  } catch (e) { mal++; di('MAL se cortó: ' + (e && e.stack || e)); }
  finally { mandarJuntos_ = mandar0; escribirUno_ = uno0; mandarFcm_ = fcm0; viejo(false); di(limpiarV334()); }
  di((mal ? mal + ' MAL' : 'TODO BIEN') + ' · ' + zzSeg_(Date.now() - t00) + ' s'); return R.join('\n');
}
/** Saca todo lo inventado (por nombre, email o id; lo demás no se toca). Se puede correr sola. */
function limpiarV334() {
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
