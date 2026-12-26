// Pruebas del PDF de la reunión (motor/PdfReunion.js): carpeta y nombre por fecha, y transporte de acordes.
// Correr:  node pruebas/pdfreunion.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {}; vm.createContext(ctx);
const m = f => fs.readFileSync(path.join(__dirname, '../motor', f), 'utf8');
vm.runInContext("const DIAS_ = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];" + m('Tonos.js') +
  "\nconst CH_RE = " + /const CH_RE = (.*);\r?\n/.exec(m('Convertir.js'))[1] + ";\n" + m('PdfReunion.js') +
  ';this.cn = pdfCarpetaYNombre_; this.tr = pdfAcordes_; this.hoja = pdfEnUnaHoja_; this.limpiar = pdfLimpiar_; this.hojas = pdfHojas_;', ctx);
let f = 0; const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { f++; console.log('✗', msg, '\n  esperado', y, '\n  obtenido', x); } };
eq(ctx.cn('2026-12-12', 'Sábado 12-12-2026'), { carpeta: 'Sábados', nombre: 'Sábado 12-12-2026' }, 'sábado');
eq(ctx.cn('2026-12-13', 'Domingo 13-12-2026'), { carpeta: 'Domingos', nombre: 'Domingo 13-12-2026' }, 'domingo');
eq(ctx.cn('2026-10-04', 'Domingo'), { carpeta: 'Domingos', nombre: 'Domingo 04-10-2026' }, 'día y mes con cero');
eq(ctx.cn('2026-12-13', 'Bautismo'), { carpeta: 'Domingos', nombre: 'Bautismo - 13-12-2026' }, 'Bautismo en domingo');
eq(ctx.cn('2026-12-16', 'Miércoles'), { carpeta: 'Otros días', nombre: 'Miércoles 16-12-2026' }, 'miércoles');
eq(ctx.cn('2026-12-16', 'Vigilia'), { carpeta: 'Otros días', nombre: 'Vigilia - 16-12-2026' }, 'miércoles con nombre');
eq(ctx.cn('2026-12-13', 'Bautismo 13/12/2026').nombre, 'Bautismo 13-12-2026', 'la fecha entera en el nombre no se repite');
eq([ctx.cn('2026-10-04', 'Domingo 4-10').nombre, ctx.cn('2026-10-04', 'Domingo 4-10-2026').nombre, ctx.cn('2026-10-04', '').nombre], Array(3).fill('Domingo 04-10-2026'), 'fecha a medias, sin ceros o sin nombre');
eq(ctx.tr('G D/F# Em7 (C)', 1, 'Ab'), 'Ab Eb/G Fm7 (Db)', 'transporte G→Ab');
eq(ctx.tr('A (la 4ta vez se mutea)', 2, 'B'), 'B (la 4ta vez se mutea)', 'palabras quedan');
eq(ctx.tr('/B-E-F#/', -2, 'A'), '/A-D-E/', 'barras');
// v26-12-2026: una hoja por canción. Se sacan los espacios de más; si no entra, baja la letra hasta 8 pt; si no, otra hoja.
const run = (x, sz) => `<w:r><w:rPr>${sz ? `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` : ''}<w:lang w:val="es-AR"/></w:rPr><w:t xml:space="preserve">${x}</w:t></w:r>`;
const par = (x, sz = 18) => `<w:p><w:pPr><w:keepNext/><w:spacing w:after="160" w:line="240" w:lineRule="atLeast"/><w:jc w:val="left"/></w:pPr>${x ? run(x, sz) : ''}</w:p>`;
const P = c => (c.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map(p => [(p.match(/<w:t[^>]*>([^<]*)/) || [])[1], +/w:before="(\d+)"/.exec(p)[1]]);
const cuerpo = ['', 'Canción [C]', '', '', '[Intro]', '', '', '[Coro]', ' ', 'C      G', 'Le__tra_', '', ' ', 'Otra', '', '[Coro]', '', '[Final]', '', 'C'].map(x => par(x)).join('');
const lim = ctx.limpiar(cuerpo + '<w:p/><w:p><w:r><w:br w:type="page"/></w:r></w:p>', '');
eq(P(lim), [['Canción [C]', 0], ['[Intro]', 120], ['[Coro]', 120], ['C      G', 0], ['Le  tra ', 0], ['Otra', 120], ['[Coro]', 120], ['[Final]', 120], ['C', 0]], 'el mismo hueco antes de cada título y "_"');
eq(/w:after="160"|atLeast|w:type="page"/.test(lim), false, 'espacio después, renglón con alto fijo y salto de página');
eq(/<w:keepNext\/><w:spacing [^>]*\/><w:jc /.test(lim), true, 'el espaciado va en su lugar');
// Sin tamaño escrito: sale del estilo del Word (con lo que hereda), antes de lang.
const est = '<w:docDefaults><w:rPrDefault><w:rPr><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"/><w:style w:type="paragraph" w:styleId="A"><w:rPr><w:sz w:val="20"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="B"><w:basedOn w:val="A"/></w:style>';
eq(/<w:rPr><w:sz w:val="20"\/><w:szCs w:val="20"\/><w:lang/.test(ctx.limpiar('<w:p><w:pPr><w:pStyle w:val="B"/></w:pPr>' + run('x') + '</w:p>', est)), true, 'tamaño heredado del estilo');
eq(/<w:sz w:val="22"\/>/.test(ctx.limpiar('<w:p>' + run('x') + '</w:p>', est)), true, 'tamaño normal del Word');
const tabla = '<w:tbl><w:tr><w:tc>' + par('') + '</w:tc></w:tr></w:tbl>';
eq(ctx.limpiar(tabla, '').includes('</w:p>'), true, 'una celda vacía conserva su renglón');
const cancion = n => ctx.limpiar(par('Larga [G]', 32) + Array.from({ length: n }, (_, i) => par(i % 2 ? 'Cristo es mi roca firme, anclado estoy en Él' : 'G      D/F#     Em')).join(''), '');
const tam = c => [...new Set((c.match(/<w:sz w:val="\d+"/g) || []).map(x => +/\d+/.exec(x)[0]))];
{ const c = cancion(60), h = ctx.hoja(c); eq([h.hojas, h.letra, h.cuerpo === c], [1, 9, true], 'la que entra no cambia'); }
{ const h = ctx.hoja(cancion(75)); eq([h.hojas, h.letra, tam(h.cuerpo)], [1, 8.5, [30, 17]], 'baja a 8,5'); }
{ const h = ctx.hoja(cancion(120)); eq([h.hojas, h.letra, tam(h.cuerpo)], [2, 8, [28, 16]], 'nunca menos de 8: sigue en otra hoja'); }
eq(ctx.hoja(ctx.limpiar(par('T', 32) + par('x'.repeat(9) + ' '.repeat(3), 18).repeat(3), '')).hojas, 1, 'corta');
{ const h = ctx.hoja(ctx.limpiar(par('T', 32) + par('Una letra larguísima que no entra en un solo renglón de la hoja. '.repeat(4)).repeat(50), '')); eq(h.hojas, 2, 'cuenta los renglones que se parten'); }
const pdf = x => ({ getDataAsString: () => x });
eq([ctx.hojas(pdf('<</Type /Pages\n/Count 7\n/Kids [1 0 R]>> <</Type /Page>> <</Type /Outlines /Count 9>>')), ctx.hojas(pdf('nada'))], [7, 0], 'cuenta las hojas del PDF');
console.log(f ? f + ' fallas' : 'ok');
process.exit(f ? 1 : 0);
