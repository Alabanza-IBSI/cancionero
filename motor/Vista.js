// Pestaña "Reuniones (vista)" (v364, el Dueño, 01-01-2027): las reuniones para leer en la planilla, una por fila, la más reciente arriba y sin las
// borradas. Solo en PRUEBA. La arma el motor entera cada vez que se guarda o se borra una reunión; la app y el motor nunca la leen.
// Si falla, la reunión ya quedó guardada: se anota en el registro del motor y se vuelve a armar con la próxima.
const VISTA_ = 'Reuniones (vista)', VISTA_COLS_ = [['Fecha', 110], ['Reunión', 180], ['Director', 130], ['Canciones', 340], ['Voces', 160], ['Instrumentos', 230], ['Ensayo', 120]];

function filasVista_(ig) {
  const t = {}; cancionero_(ig).forEach(s => { t[s.id] = s; });
  const titulo = id => t[id] ? t[id].titulo : 'Canción borrada', corto = f => DIAS_[new Date(f + 'T00:00:00Z').getUTCDay()].slice(0, 3) + ' ' + f.split('-').reverse().join('-');
  return reunionesTodas_(ig).filter(r => !r.borrada).sort((a, b) => b.fecha.localeCompare(a.fecha) || b._row - a._row).map(r => {
    const C = (r.canciones || []).filter(x => x.nota == null).map((x, n) => {
      const tono = x.tono || (t[x.id] || {}).tono || '';
      return (n + 1) + '. ' + (x.tipo === 'medley' ? (x.canciones || []).map(c => titulo(c.id)).join(' + ') : titulo(x.id)) + (tono ? ' (' + tono + ')' : ''); });
    const B = r.registrada && r.bandaFoto || fotoBanda_(ig, r), inst = INSTRUMENTOS_.filter(i => i !== 'Voz');
    const I = [].concat(...inst.map(i => B.filter(x => (x.i || []).includes(i)).map(x => i + ': ' + x.n)), B.filter(x => !(x.i || []).length).map(x => x.n));
    return [corto(r.fecha), r.nombre, r.director, C.join('\n'), B.filter(x => (x.i || []).includes('Voz')).map(x => x.n).join('\n'), I.join('\n'), r.ensayo ? corto(r.ensayo.f) + '\n' + r.ensayo.h : '']
      .map(v => String(v == null ? '' : v).replace(/^(?=[=+])/, "'"));   // un nombre que empieza con "=" no es una fórmula
  });
}
function vistaReuniones_(ig) {
  if (!ig.prueba) return;
  try { medir_('vista', () => {
    const ss = planilla_(ig), F = filasVista_(ig), n = VISTA_COLS_.length; let sh = ss.getSheetByName(VISTA_);
    if (!sh) {
      sh = ss.insertSheet(VISTA_, ss.getNumSheets());
      sh.getRange(1, 1, sh.getMaxRows(), n).setNumberFormat('@').setWrap(true).setVerticalAlignment('top');
      sh.getRange(1, 1, 1, n).setValues([VISTA_COLS_.map(c => c[0])]).setFontWeight('bold'); sh.setFrozenRows(1);
      VISTA_COLS_.forEach((c, k) => sh.setColumnWidth(k + 1, c[1]));
      if (sh.getMaxColumns() > n) sh.deleteColumns(n + 1, sh.getMaxColumns() - n);
      sh.protect().setDescription('La arma el motor: es solo para leer').setWarningOnly(true);
    }
    const falta = F.length + 1 - sh.getMaxRows(); if (falta > 0) sh.insertRowsAfter(sh.getMaxRows(), falta);
    while (F.length < sh.getLastRow() - 1) F.push(new Array(n).fill(''));   // las que sobran quedan vacías
    if (F.length) sh.getRange(2, 1, F.length, n).setValues(F);
    SpreadsheetApp.flush();
  }); } catch (e) { console.error('vistaReuniones_: ' + (e && e.message)); }
}
