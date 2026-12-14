// Pruebas del PDF de la reunión (motor/PdfReunion.js): carpeta y nombre por fecha, y transporte de acordes.
// Correr:  node pruebas/pdfreunion.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {}; vm.createContext(ctx);
const m = f => fs.readFileSync(path.join(__dirname, '../motor', f), 'utf8');
vm.runInContext("const DIAS_ = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];" + m('Tonos.js') +
  "\nconst CH_RE = " + /const CH_RE = (.*);\r?\n/.exec(m('Convertir.js'))[1] + ";\n" + m('PdfReunion.js') +
  ';this.cn = pdfCarpetaYNombre_; this.tr = pdfAcordes_; this.hoja = pdfEnUnaHoja_; this.alto = pdfAlto_; this.MAX = PDF_ALTO_;', ctx);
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
// Canción larga (120 renglones a 9 pt, como los Word): queda en una hoja; una corta no se toca.
const par = t => '<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="atLeast"/></w:pPr><w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t>' + t + '</w:t></w:r></w:p>';
const larga = Array.from({ length: 120 }, (_, i) => par(i % 2 ? 'Cristo es mi roca firme, anclado estoy en Él' : 'G      D/F#     Em')).join('');
eq(ctx.alto(larga, 1) > ctx.MAX, true, 'la larga no entraba');
const ach = ctx.hoja(larga);
eq(ctx.alto(ach, 1) <= ctx.MAX, true, 'la larga entra en una hoja');
eq(/w:sz w:val="(\d+)"/.exec(ach)[1] < 18, true, 'achicó la letra');
const corta = larga.slice(0, 20 * par('x').length);
eq(ctx.hoja(corta) === corta, true, 'la corta no cambia');
console.log(f ? f + ' fallas' : 'ok');
process.exit(f ? 1 : 0);
