// La app alimenta la planilla (05-12-2026, SPEC §0; desde el pase a estable, en todas las iglesias): la pestaña Canciones fue la base inicial;
// de ahora en más, lo que guarda el Dueño o un Administrador (intérprete, tono original, BPM, links) y lo que aprueban
// se escribe en la fila de la canción, aunque la celda tenga valor. Lo de un Usuario sin aprobar no toca la planilla.
// Las columnas se buscan por el encabezado. Solo se escribe en la fila que corresponde (filas 1 y 2, fórmulas y demás, igual).
// Si escribir falla, el dato queda guardado en la app igual y el Dueño recibe un aviso.

const COL_PLANILLA_ = { interprete: /interprete|artista|autor/, tonoOriginal: /tono original/, bpm: /bpm/ };
const COL_LINK_ = /^link$|^enlace$/;

/** La pestaña Canciones: { sh, h (índice 0 de la fila de encabezados), H, v (valores) }. */
function hojaCanciones_(ig) {
  const sh = planilla_(ig).getSheetByName('Canciones');
  if (!sh) throw new Error('la planilla no tiene la pestaña Canciones');
  const v = sh.getDataRange().getValues();
  const h = v.slice(0, 10).findIndex(r => r.some(x => /^(cancion|titulo)$/.test(norm_(x))));
  if (h < 0) throw new Error('no se encontraron los encabezados de la pestaña Canciones');
  return { sh, h, H: v[h].map(String), v };
}

/**
 * Fila (1 = primera de la hoja) de la canción, con las mismas reglas que unirPlanilla_ (v251): la fila con el link "Abrir" a
 * su Word, o a un Word de su grupo (mismo nombre sin tono y misma letra); si no hay, por título. version = intérprete de esa fila.
 */
function filaDe_(t, s, version, ig) {
  if (ig) {
    const P = datosPlanilla_(ig, true), cl = x => norm_(x || '').replace(/ /g, '');
    if (P && P.f) {
      const todas = cancionero_(ig).filter(x => x.fuente && !x.deTexto), GL = gruposLetra_(todas), mio = todas.filter(x => x.id === s.id || (GL[s.id] && GL[x.id] === GL[s.id])).map(x => x.id);
      for (const ids of [[s.id], mio]) {
        const fs = P.f.filter(r => r.sid && ids.indexOf(r.sid) >= 0 && (!version || cl(r.x.i) === cl(version)));
        if (fs.length) return fs[0].r;
      }
    }
  }
  const cT = col_(t.H, /cancion|titulo|nombre/), cI = col_(t.H, COL_PLANILLA_.interprete);
  const w = String(s.fuente || '').replace(/\.docx$/i, '');
  const ks = [norm_(w), norm_(w.replace(/\[[^\]]*\]/g, ' ').replace(/\s+v\d+\s*$/i, ''))];
  let filas = [];
  for (const k of ks) { filas = t.v.map((r, i) => i > t.h && k && norm_(r[cT]) === k ? i : -1).filter(i => i >= 0); if (filas.length) break; }
  const cl = x => norm_(x || '').replace(/ /g, '');
  const i = version ? filas.find(i => cI >= 0 && cl(t.v[i][cI]) === cl(version)) : filas[0];
  return i == null ? 0 : i + 1;
}

/** Celda de links: YouTube y Spotify separados por un espacio (como los lee datosPlanilla_). */
function celdaLinks_(actual, valores) {
  const ls = String(actual || '').split(/\s+/);
  const yt = 'link' in valores ? valores.link || '' : ls.map(linkYoutube_).find(Boolean) || '';
  const sp = 'spotify' in valores ? valores.spotify || '' : ls.map(linkSpotify_).find(Boolean) || '';
  return [yt, sp].filter(Boolean).join(' ');
}

/** Escribe los datos en la fila de la canción (o de su versión). Error si no puede. */
function escribirEnPlanilla_(ig, s, valores, version) {
  const t = hojaCanciones_(ig), f = filaDe_(t, s, version, ig);
  if (!f) throw new Error('no tiene fila en la pestaña Canciones' + (version ? ' para la versión de ' + version : ''));
  Object.keys(COL_PLANILLA_).forEach(c => {
    if (!(c in valores)) return;
    const j = col_(t.H, COL_PLANILLA_[c]); if (j < 0) throw new Error('falta la columna ' + c);
    const v = valores[c]; t.sh.getRange(f, j + 1).setValue(v == null || v === '' ? '-' : v);
  });
  if ('link' in valores || 'spotify' in valores) {
    const j = col_(t.H, COL_LINK_); if (j < 0) throw new Error('falta la columna Link');
    t.sh.getRange(f, j + 1).setValue(celdaLinks_(t.v[f - 1][j], valores));
  }
  cacheDel_(ck_(ig, 'planilla-filas'));
  return f;
}

/** Igual, pero si falla no corta: aviso al Dueño (el dato ya quedó en la app). */
function alimentarPlanilla_(ig, s, valores, quien, version) {
  if (!Object.keys(valores).length) return;
  try { escribirEnPlanilla_(ig, s, valores, version); }
  catch (e) { agregarAviso_(ig, { que: 'planilla', quien, cancion: s.id, titulo: s.titulo, campos: Object.keys(valores), error: String(e && e.message || e).slice(0, 200) }); }
}

/** Canción aprobada (carga con Word nuevo): fila al final con sus datos, las fórmulas de la fila de arriba y "Abrir" a su Word. */
function agregarFilaPlanilla_(ig, s, word) {
  const t = hojaCanciones_(ig), sh = t.sh, n = t.H.length, ult = sh.getLastRow(), f = ult + 1;
  if (ult > t.h + 1) {
    // Formato y fórmulas de la última fila (E–G se ajustan a la fila nueva); los valores se reemplazan abajo.
    sh.getRange(ult, 1, 1, n).copyTo(sh.getRange(f, 1, 1, n));
    const F = sh.getRange(ult, 1, 1, n).getFormulas()[0];
    F.forEach((x, j) => { if (!x) sh.getRange(f, j + 1).setValue(''); });
  }
  const set = (re, v) => { const j = col_(t.H, re); if (j >= 0) sh.getRange(f, j + 1).setValue(v == null || v === '' ? '-' : v); };
  const nombre = String(word.nombre || '').replace(/\.docx$/i, '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  set(/cancion|titulo|nombre/, nombre);
  set(COL_PLANILLA_.interprete, s.interprete); set(COL_PLANILLA_.tonoOriginal, s.tonoOriginal); set(COL_PLANILLA_.bpm, s.bpm);
  const jL = col_(t.H, COL_LINK_); if (jL >= 0) sh.getRange(f, jL + 1).setValue(celdaLinks_('', { link: s.link || '', spotify: s.spotify || '' }));
  const jH = col_(t.H, /letra y acordes|abrir/);
  if (jH >= 0) sh.getRange(f, jH + 1).setFormula('=HYPERLINK("https://drive.google.com/file/d/' + word.id + '/view","Abrir")');
  cacheDel_(ck_(ig, 'planilla-filas'));
  return f;
}

/**
 * v251: pone en la fila f el link "Abrir" al Word fid (=HYPERLINK, como al aprobar una carga). Queda en el historial de la
 * canción de ese Word (campo "word") y en el de la que lo tenía antes. Solo la celda de "Letra y acordes".
 */
function ponerAbrir_(ig, f, fid, quien, nombreAntes) {   // nombreAntes: el del Word que ya se borró (v343)
  const t = hojaCanciones_(ig), jH = col_(t.H, /letra y acordes|abrir/); if (jH < 0) throw new Error('falta la columna Letra y acordes');
  const cel = t.sh.getRange(f, jH + 1), antes = idDeAbrir_(cel.getFormula() || ''), est = leerJson_(datos_(ig), 'import-estado.json', { archivos: {} });
  const de = x => (est.archivos[x] || {}), fecha = new Date().toISOString();
  cel.setFormula('=HYPERLINK("https://drive.google.com/file/d/' + fid + '/view","Abrir")');
  const d = leerJson_(datos_(ig), 'datos-canciones.json', {});
  [de(fid).id, de(antes).id].filter((x, i, a) => x && a.indexOf(x) === i).forEach(id => {
    const x = d[id] || { cambios: [] };
    x.cambios = [{ campo: 'word', antes: 'fila ' + f + ': ' + (de(antes).nombre || nombreAntes || antes || '—'), despues: 'fila ' + f + ': ' + (de(fid).nombre || fid), fecha, admin: quien }].concat(x.cambios || []).slice(0, LIM_ACORDES_.cambios);
    d[id] = x;
  });
  escribirJson_(datos_(ig), 'datos-canciones.json', d); cacheDel_(ck_(ig, 'datos-canciones'));
  cacheDel_(ck_(ig, 'planilla-filas'));
  return { fila: f, antes: de(antes).nombre || antes, ahora: de(fid).nombre };
}

/**
 * v343, al borrar una canción: qué hacer con las filas cuyo "Abrir" va a su Word (fid). Si otro Word de la misma canción (otro
 * tono, misma letra) se queda sin ninguna fila, hereda: la fila se conserva y su "Abrir" pasa a ese Word; si no, se borra.
 * Se calcula antes de borrar (después el Word ya no está en el cancionero). Las filas sin link no se tocan. → { filas, hereda: fid | '' }
 */
function filasAlBorrar_(ig, s, fid) {
  const P = datosPlanilla_(ig, true); if (!P.f) throw new Error('no se pudo leer la pestaña Canciones');
  const filas = P.f.filter(r => r.w === fid).map(r => r.r); if (!filas.length) return { filas, hereda: '' };
  const de = cancionero_(ig).filter(x => x.fuente && !x.deTexto), GL = gruposLetra_(de);
  const otros = de.filter(x => x.id !== s.id && GL[s.id] && GL[x.id] === GL[s.id]).map(x => x.id);
  if (!otros.length || P.f.some(r => r.sid && otros.indexOf(r.sid) >= 0)) return { filas, hereda: '' };
  const W = wordIds_(ig);
  return { filas, hereda: Object.keys(W).find(w => W[w] === otros[0]) || '' };
}
function aplicarFilasAlBorrar_(ig, x, fid, quien, nombre) {
  const t = hojaCanciones_(ig), jH = col_(t.H, /letra y acordes|abrir/);
  // De abajo hacia arriba, y solo si la fila sigue siendo la de ese Word: alguien pudo mover filas a mano.
  x.filas.slice().sort((a, b) => b - a).forEach(f => {
    const c = t.sh.getRange(f, jH + 1);
    if (idDeAbrir_(c.getFormula() || (c.getRichTextValue && c.getRichTextValue() || { getLinkUrl() {} }).getLinkUrl()) !== fid) throw new Error('la fila ' + f + ' cambió de lugar: no se tocó');
    if (x.hereda) ponerAbrir_(ig, f, x.hereda, quien, nombre); else t.sh.deleteRow(f);
  });
  cacheDel_(ck_(ig, 'planilla-filas'));
}

// ---------- Datos que carga un Usuario: se ven al instante y quedan en revisión (05-12-2026, SPEC §0) ----------
// Van a Datos/pedidos.json (tipo 'dato'), en Revisiones pendientes. Aprobar: se escriben en la planilla (prueba).
// Rechazar: se borran de la app (vuelve lo que había). Si el dato cambió después (otro lo editó), no se pisa.
function datoARevisar_(ig, s, L, cuenta, autor) {
  const P = pedidos_(ig), fecha = new Date().toISOString();
  L.forEach(r => {
    const ya = P.find(p => p.tipo === 'dato' && !p.resuelto && p.cancion === s.id && p.campo === r.campo);
    if (ya) { ya.valor = r.valor; ya.fecha = fecha; ya.quien = cuenta ? cuenta.email : ''; ya.nombre = cuenta ? cuenta.nombre || '' : ''; ya.autor = autor || ''; return; }   // conserva lo de antes
    P.unshift({ id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tipo: 'dato', campo: r.campo, valor: r.valor, antes: r.antes,
      habia: r.habia, previo: r.previo === undefined ? null : r.previo, duenoPrevio: r.duenoPrevio, cancion: s.id, titulo: s.titulo, interprete: s.interprete || '',
      quien: cuenta ? cuenta.email : '', nombre: cuenta ? cuenta.nombre || '' : '', autor: autor || '', fecha });
  });
  if (P.length > 300) P.length = 300;
  escribirJson_(datos_(ig), 'pedidos.json', P); cacheDel_(ck_(ig, 'datos-pend'));
  // v260: "Juan sugirió BPM y tono original de Lavado"
  const NOM = { interprete: 'intérprete', tonoOriginal: 'tono original', bpm: 'BPM' }, cs = L.map(r => NOM[r.campo] || r.campo);
  avisarRevision_(ig, cuenta ? cuenta.email : '', (cuenta ? quienAviso_(ig, cuenta.email, cuenta.nombre) : (autor || 'Alguien')) + ' sugirió '
    + (cs.length > 1 ? cs.slice(0, -1).join(', ') + ' y ' + cs[cs.length - 1] : cs[0]) + ' de ' + s.titulo);
}

/** Aprobar o rechazar un dato cargado por un Usuario (Dueño o Administrador). */
function resolverPedidoDato_(ig, pid, email, acepta) {
  const P = pedidos_(ig), p = P.find(x => x.id === pid && x.tipo === 'dato' && !x.resuelto);
  if (!p) throw apiError_('Ese pedido ya no está.', 'no-existe');
  const d = leerJson_(datos_(ig), 'datos-canciones.json', {}), x = d[p.cancion] || { cambios: [] };
  const sigue = String(x[p.campo] == null ? '' : x[p.campo]) === String(p.valor == null ? '' : p.valor);
  const base = cancionero_(ig).find(s => s.id === p.cancion);
  if (acepta) { if (sigue && base) alimentarPlanilla_(ig, base, { [p.campo]: p.valor }, email); }
  else if (sigue) {
    if (p.habia) x[p.campo] = p.previo; else delete x[p.campo];
    if (esCampoLink_(p.campo)) { x.duenos = x.duenos || {}; if (p.duenoPrevio) x.duenos[p.campo] = p.duenoPrevio; else delete x.duenos[p.campo]; }
    x.cambios = [{ campo: p.campo, antes: p.valor, despues: p.habia ? p.previo : null, fecha: new Date().toISOString(), admin: email, quien: 'Rechazado' }].concat(x.cambios || []).slice(0, LIM_ACORDES_.cambios);
    d[p.cancion] = x; escribirJson_(datos_(ig), 'datos-canciones.json', d); cacheDel_(ck_(ig, 'datos-canciones'));
  }
  p.resuelto = acepta ? 'aceptado' : 'rechazado'; p.por = email;
  escribirJson_(datos_(ig), 'pedidos.json', P); cacheDel_(ck_(ig, 'datos-pend'));
  if (!acepta) avisarRechazada_(ig, p.quien, 'dt-' + p.id, DE_CAMPO_[p.campo], p.titulo, email);   // v353
  const vista = base && conPlanilla_(cancionero_(ig).map(s => conDatos_(s, d)), datosPlanilla_(ig, true)).find(s => s.id === p.cancion);
  return { cancion: vista || null };
}
