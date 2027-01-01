// Directores (v264): la lista de la pestaña Personas se administra desde Ajustes (Dueño y Administradores).
// - Borrar marca la columna B "borrada" (fecha): sale del selector, la fila queda y agregarPersonas_ no la vuelve a sumar.
//   Opcional: también borra sus filas del Registro (con respaldo antes).
// - Renombrar cambia el nombre en Personas, Reuniones (director y "quién" de cada canción) y Registro, con respaldo antes.
//   Si el nombre nuevo ya existe hace falta unir: true (las dos personas quedan en una).
// Los nombres se comparan sin mayúsculas ni espacios de más.

const clavePer_ = n => String(n || '').trim().toLowerCase();

/** Todas las filas de Personas: [{ n, fila, borrada, cuenta }] (fila: número en la hoja; cuenta: email vinculado, v269). */
function personasFilas_(ig) {
  const t = tabla_(planilla_(ig), 'Personas');
  return t.rows.map((r, i) => ({ n: String(r[0] || '').trim(), fila: i + 2, borrada: !!r[1], cuenta: String(r[2] || '').trim().toLowerCase() })).filter(x => x.n);
}
/** Las mismas filas desde la caché, solo para mostrar (al escribir hay que leer la pestaña: usa el número de fila). */
function personasVista_(ig) {
  const k = ck_(ig, 'personas-filas'), c = cacheGet_(k); if (c) return c;
  const L = personasFilas_(ig); cachePut_(k, L); return L;
}
function hojaPersonas_(ig) {
  const sh = planilla_(ig).getSheetByName('Personas');
  if (!sh) throw apiError_('La planilla no tiene la pestaña Personas.', 'planilla');
  if (String(sh.getRange(1, 2).getValue() || '').trim() === '') sh.getRange(1, 2).setValue('borrada');
  return sh;
}

/** Copia de la planilla en Datos/Respaldos antes de un cambio grande (siempre, no solo la primera vez). */
function respaldoAhora_(ig, motivo) {
  const f = DriveApp.getFileById(ig.planillaId);
  const fecha = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'dd-MM-yyyy HH.mm');
  f.makeCopy('Respaldo ' + f.getName() + ' ' + fecha + ' (' + motivo + ')', subcarpeta_(datos_(ig), 'Respaldos'));
}

// ---------- Usos: dónde aparece cada nombre ----------
/** Cambia (o cuenta) los "quién" de los ítems de una reunión. fn(nombre) → nombre nuevo o null. */
function quienesItems_(items, fn) {
  let n = 0;
  (items || []).forEach(x => {
    if (!x) return;
    if (x.quien != null) { const v = fn(x.quien); if (v != null) { x.quien = v; n++; } }
    if (x.tipo === 'medley') n += quienesItems_(x.canciones, fn);
  });
  return n;
}
function colQuienRegistro_(t) { return col_(t.headers, /quien|dirig/); }

/** Lista para la pantalla: [{ n, reuniones, registro }] (sin las borradas), en el orden de la planilla. */
function directores_(ig) {
  const vistos = {}, L = [];
  personasFilas_(ig).forEach(p => { const k = clavePer_(p.n); if (p.borrada || vistos[k]) return; vistos[k] = 1; L.push({ n: p.n, reuniones: 0, registro: 0 }); });
  const por = {}; L.forEach(x => { por[clavePer_(x.n)] = x; });
  reunionesTodas_(ig).filter(r => !r.borrada).forEach(r => {
    const ks = {}; ks[clavePer_(r.director)] = 1;
    quienesItems_(r.canciones, q => { ks[clavePer_(q)] = 1; return null; });
    Object.keys(ks).forEach(k => { if (por[k]) por[k].reuniones++; });
  });
  const t = tabla_(planilla_(ig), 'Registro'), cQ = colQuienRegistro_(t);
  if (cQ >= 0) t.rows.forEach(r => { const x = por[clavePer_(r[cQ])]; if (x) x.registro++; });
  // v269: con qué cuenta está vinculado (nombre de la cuenta; sin email).
  const vinc = {}; personasFilas_(ig).forEach(p => { if (p.cuenta && !p.borrada) vinc[clavePer_(p.n)] = p.cuenta; });
  if (Object.keys(vinc).length) { const C = {}; cuentasBanda_(ig).forEach(x => { C[x.e] = x.nombre; });
    L.forEach(x => { const e = vinc[clavePer_(x.n)]; if (e) x.cuenta = C[e] || e.split('@')[0]; }); }
  return L;
}

function agregarDirector_(ig, nombre) {
  nombre = String(nombre || '').trim();
  if (!nombre) throw apiError_('Escribí un nombre.', 'formato');
  if (nombre.length > 40) throw apiError_('El nombre es muy largo (hasta 40 letras).', 'formato');
  const k = clavePer_(nombre), filas = personasFilas_(ig).filter(p => clavePer_(p.n) === k);
  if (filas.some(p => !p.borrada)) throw apiError_('Ya está en la lista.', 'existe');
  respaldar_(ig);
  const sh = hojaPersonas_(ig);
  if (filas.length) filas.forEach(p => sh.getRange(p.fila, 2).setValue(''));   // estaba borrada: vuelve
  else sh.getRange(sh.getLastRow() + 1, 1).setNumberFormat('@').setValue(nombre);
  cacheDel_(ck_(ig, 'personas'));
  return directores_(ig);
}

/** registro: true borra también sus filas del Registro (con respaldo antes). */
function borrarDirector_(ig, nombre, registro) {
  const k = clavePer_(nombre), filas = personasFilas_(ig).filter(p => clavePer_(p.n) === k && !p.borrada);
  if (!filas.length) throw apiError_('Ese nombre no está en la lista.', 'no-existe');
  if (registro) {
    respaldoAhora_(ig, 'antes de borrar ' + filas[0].n + ' del Registro');
    const t = tabla_(planilla_(ig), 'Registro'), cQ = colQuienRegistro_(t);
    // De abajo hacia arriba, así los números de fila no se corren.
    if (cQ >= 0) for (let i = t.rows.length - 1; i >= 0; i--) if (clavePer_(t.rows[i][cQ]) === k) t.sh.deleteRow(i + 2);
    cacheDel_(ck_(ig, 'registro'));
  } else respaldar_(ig);
  const sh = hojaPersonas_(ig);
  filas.forEach(p => sh.getRange(p.fila, 2).setValue(new Date()));
  cacheDel_(ck_(ig, 'personas'));
  return directores_(ig);
}

/** Renombra en Personas, Reuniones y Registro. Si `nuevo` ya está en la lista, solo con unir. */
function renombrarDirector_(ig, nombre, nuevo, unir) {
  nuevo = String(nuevo || '').trim();
  if (!nuevo) throw apiError_('Escribí el nombre nuevo.', 'formato');
  if (nuevo.length > 40) throw apiError_('El nombre es muy largo (hasta 40 letras).', 'formato');
  const k = clavePer_(nombre), kn = clavePer_(nuevo), P = personasFilas_(ig);
  const filas = P.filter(p => clavePer_(p.n) === k && !p.borrada);
  if (!filas.length) throw apiError_('Ese nombre no está en la lista.', 'no-existe');
  const dest = kn !== k ? P.find(p => clavePer_(p.n) === kn && !p.borrada) : null, otro = !!dest;
  if (otro && !unir) throw apiError_('“' + nuevo + '” ya está en la lista.', 'existe');
  // v269: cada nombre vinculado a una cuenta (columna C) queda con una sola cuenta.
  const cta = (filas.find(p => p.cuenta) || {}).cuenta || '';
  if (otro && cta && dest.cuenta && dest.cuenta !== cta) throw apiError_('“' + filas[0].n + '” y “' + dest.n + '” están vinculados a cuentas distintas: desvinculá uno antes de unir.', 'existe');
  if (filas[0].n === nuevo) return directores_(ig);
  respaldoAhora_(ig, 'antes de renombrar ' + filas[0].n + ' a ' + nuevo);
  const fn = q => clavePer_(q) === k ? nuevo : null;
  // Reuniones: director, canciones y (v269) los de la banda escritos por nombre, sin cuenta. La fecha de "actualizada"
  // y el resto de la fila no cambian.
  const shR = hojaReuniones_(planilla_(ig), false);
  if (shR) reunionesTodas_(ig).forEach(r => {
    const d = fn(r.director), n = quienesItems_(r.canciones, fn);
    let b = 0; (r.banda || []).forEach(x => { if (x && !x.c && fn(x.n) != null) { x.n = nuevo; b++; } });
    if (d != null) shR.getRange(r._row, 4).setNumberFormat('@').setValue(d);
    if (n) shR.getRange(r._row, 6).setValue(JSON.stringify(r.canciones));
    if (b) shR.getRange(r._row, 11).setValue(JSON.stringify(r.banda));
  });
  const t = tabla_(planilla_(ig), 'Registro'), cQ = colQuienRegistro_(t);
  if (cQ >= 0 && t.rows.length) {
    const col = t.rows.map(r => [fn(r[cQ]) != null ? nuevo : r[cQ]]);
    t.sh.getRange(2, cQ + 1, col.length, 1).setValues(col);
  }
  const sh = hojaPersonas_(ig);
  if (otro) { filas.forEach(p => sh.getRange(p.fila, 2).setValue(new Date()));   // unir: queda solo el que ya estaba
    if (cta && !dest.cuenta) ponerCuenta_(sh, dest.fila, cta); }   // v269: la cuenta pasa al que queda
  else filas.forEach((p, i) => i ? sh.getRange(p.fila, 2).setValue(new Date()) : sh.getRange(p.fila, 1).setNumberFormat('@').setValue(nuevo));
  ['personas', 'reuniones', 'registro'].forEach(x => cacheDel_(ck_(ig, x)));
  vistaReuniones_(ig);
  return directores_(ig);
}
