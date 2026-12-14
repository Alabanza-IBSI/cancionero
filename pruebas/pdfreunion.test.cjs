// Pruebas del PDF de la reunión (motor/PdfReunion.js): carpeta y nombre por fecha, y transporte de acordes.
// Correr:  node pruebas/pdfreunion.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {}; vm.createContext(ctx);
const m = f => fs.readFileSync(path.join(__dirname, '../motor', f), 'utf8');
vm.runInContext("const DIAS_ = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];" + m('Tonos.js') +
  "\nconst CH_RE = " + /const CH_RE = (.*);\r?\n/.exec(m('Convertir.js'))[1] + ";\n" + m('PdfReunion.js') +
  ';this.cn = pdfCarpetaYNombre_; this.tr = pdfAcordes_;', ctx);
let f = 0; const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { f++; console.log('✗', msg, '\n  esperado', y, '\n  obtenido', x); } };
eq(ctx.cn('2026-12-12', 'Sábado 12-12-2026'), { carpeta: 'Sábados', nombre: 'Sábado 12-12' }, 'sábado');
eq(ctx.cn('2026-12-13', 'Domingo 13-12-2026'), { carpeta: 'Domingos', nombre: 'Domingo 13-12' }, 'domingo');
eq(ctx.cn('2026-10-04', 'Domingo'), { carpeta: 'Domingos', nombre: 'Domingo 4-10' }, 'día sin cero');
eq(ctx.cn('2026-12-13', 'Bautismo'), { carpeta: 'Domingos', nombre: 'Domingo 13-12 - Bautismo' }, 'Bautismo en domingo');
eq(ctx.cn('2026-12-16', 'Miércoles'), { carpeta: 'Otros días', nombre: 'Miércoles 16-12' }, 'miércoles');
eq(ctx.cn('2026-12-16', 'Vigilia'), { carpeta: 'Otros días', nombre: 'Miércoles 16-12 - Vigilia' }, 'miércoles con nombre');
eq(ctx.tr('G D/F# Em7 (C)', 1, 'Ab'), 'Ab Eb/G Fm7 (Db)', 'transporte G→Ab');
eq(ctx.tr('A (la 4ta vez se mutea)', 2, 'B'), 'B (la 4ta vez se mutea)', 'palabras quedan');
eq(ctx.tr('/B-E-F#/', -2, 'A'), '/A-D-E/', 'barras');
console.log(f ? f + ' fallas' : 'ok');
process.exit(f ? 1 : 0);
