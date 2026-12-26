// Pruebas del PDF de la reunión (motor/PdfReunion.js): carpeta y nombre por fecha, y transporte de acordes.
// Correr:  node pruebas/pdfreunion.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {}; vm.createContext(ctx);
const m = f => fs.readFileSync(path.join(__dirname, '../motor', f), 'utf8');
vm.runInContext("const DIAS_ = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];" + m('Tonos.js') +
  "\n" + m('Convertir.js') + "\n" + m('Editar.js') + "\n" + m('PdfReunion.js') +
  ';this.cn = pdfCarpetaYNombre_; this.tr = pdfAcordes_; this.hoja = pdfEnUnaHoja_; this.limpiar = pdfLimpiar_; this.hojas = pdfHojas_; this.armar = pdfArmar_; this.propio = pdfPropio_; this.extras = pdfExtras_;', ctx);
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
// v322: lo que la reunión cambia y el modo Cantante. Canción inventada: Intro, Estrofa, Coro, Instrumental, Coro en D.
const pr = (...x) => ({ t: 'pair', segs: x }), se = (v, tono = 'C') => ({ t: 'sec', v, tono }), bl = { t: 'blank' };
const SG = { x: { id: 'x', titulo: 'Canción', tono: 'C', lineas: [se('Intro'), { t: 'ch', v: 'C - F' }, bl, se('Estrofa'), pr(['C', 'Letra '], ['F', 'uno']), pr(['G', 'Letra dos']), bl, se('Coro'), { t: 'ly', v: '(más fuerte)' }, pr(['F', 'Coro '], ['C', 'uno'], ['[D7]', '']), bl, se('Instrumental'), { t: 'ch', v: 'G F' }, { t: 'ch', v: 'C G' }, bl, se('Coro'), se('Final'), { t: 'ly', v: 'Amén' }] },
  y: { id: 'y', titulo: 'Otra', tono: 'G', lineas: [se('Coro', 'G'), pr(['G', 'Otra letra'])] } };
SG.x.lineas[9].modula = true;
const arm = (it, mus) => { const a = ctx.armar('T [C]', Object.assign({ id: 'x', tono: 'C' }, it), SG, mus); const L = a.texto.split('\n').map((l, i) => l + (a.extras[i] ? '{' + a.extras[i].t + '}' : '')); return L.filter(l => l.trim()).map(l => l.replace(/\s+/g, ' ').trim()); };
eq(arm({}, false), ['T [C]', '[Estrofa]', 'Letra uno', 'Letra dos', '[Coro] (más fuerte)', 'Coro uno', '[Coro] (más fuerte)', 'Coro uno', '[Final]', 'Amén'], 'Cantante: solo letra, el coro repetido completo');
const A0 = [{ src: 0, label: 'Intro', rep: 1 }, { src: 1, label: 'Estrofa', rep: 1 }, { src: 2, label: 'Coro', rep: 1 }, { src: 3, label: 'Instrumental', rep: 1 }, { src: 2, label: 'Coro', rep: 1 }, { src: 5, label: 'Final', rep: 1 }];
const con = (...c) => { const A = A0.map(p => Object.assign({}, p)); c.forEach(([k, o]) => Object.assign(A[k], o)); return A; };
eq(arm({ arr: con([3, { din: 'Solo piano' }], [1, { din: 'Suave' }], [2, { dinAntes: ['Entra', 'Todos'] }]), dinFin: ['Cortar'] }, false),
  ['T [C]', '[Estrofa]{ ▸ Suave}', 'Letra uno', 'Letra dos', '{▸ Entra}', '{▸ Todos}', '[Coro] (más fuerte)', 'Coro uno', '[Instrumental]{ ▸ Solo piano}', '[Coro] (más fuerte)', 'Coro uno', '[Final]', 'Amén', '{▸ Cortar}'], 'Cantante con dinámicas');
eq(arm({ ordenPropio: true, arr: [A0[2], A0[0], A0[1], Object.assign({}, A0[2], { rep: 2 }), Object.assign({}, A0[0], { din: 'Bajo' })] }, true),
  ['T [C]', '[Coro] (más fuerte)', 'F C', 'Coro uno', '[Intro] C - F', '[Estrofa]', 'C F', 'Letra uno', 'G', 'Letra dos', '[Coro x2]', '[Intro] C - F{ ▸ Bajo}'], 'Músico: orden de la reunión, repetidas con su título');
eq(arm({ modulante: true, arr: con([3, { tono: 'D' }]).slice(2) }, true), ['T [C]', '[Coro] (más fuerte)', 'F C [E7]', 'Coro uno', '[Instrumental] (Sube a D)', 'A G', 'D A', '[Coro] (más fuerte)', 'G D', 'Coro uno', '[Final]', 'Amén'], 'cambio de tono: la parte repetida completa en su tono, y los acordes [ ] solo antes de cambiar');
eq(arm({ tipo: 'medley', tono: 'C', canciones: [{ id: 'x' }, { id: 'y' }], arr: [{ cancion: 'x', src: 1, label: 'Estrofa', rep: 1 }, { cancion: 'y', src: 0, label: 'Coro', rep: 1 }] }, false), ['T [C]', '{Canción}', '[Estrofa]', 'Letra uno', 'Letra dos', '{Otra}', '[Coro]', 'Otra letra'], 'medley: el nombre de cada canción');
eq([{}, { arr: A0 }, { arr: con([1, { din: 'x' }]) }, { arr: [A0[1], A0[0]] }, { arr: [A0[1], A0[0]], ordenPropio: false }, { arr: con([1, { lineas: [bl] }]) }, { dinFin: ['x'] }].map(x => ctx.propio(Object.assign({ id: 'x' }, x), SG.x)), [false, false, true, true, false, true, true], 'cuándo se arma con las partes de la reunión');
{ const c = ctx.limpiar(ctx.extras(par('T', 32) .replace(/<w:p>/, '<w:p>') + par('[Coro]') + '<w:p><w:pPr></w:pPr></w:p>' + par('[Final]'), { 1: { t: ' ▸ a & b', din: true }, 2: { t: '▸ Entra', din: true, propio: true } }), '');
  eq(P(c).map(x => x[1]), [0, 120, 120, 120], 'hueco parejo con dinámicas'); eq([/<w:i\/><w:iCs\/><w:color w:val="666666"\/>/.test(c), c.includes('▸ a &amp; b')], [true, true], 'dinámica en cursiva gris'); }
{ const k = '<w:p><w:pPr><w:keepNext/></w:pPr><w:r><w:t>x</w:t></w:r></w:p>', c = ctx.limpiar(par('T', 32) + k + k + '<w:p></w:p>', '');
  eq((c.match(/<w:keepNext[^>]*>/g) || []).slice(-2), ['<w:keepNext/>', '<w:keepNext w:val="0"/>'], 'el último renglón no se va a la hoja de la canción siguiente'); }
eq([vm.runInContext("pdfAcordes_('Amaj(add2)', 8, 'F')", ctx), vm.runInContext("pdfAcordes_('A9/(C#)', 3, 'C')", ctx)], ['Fmaj(add2)', 'C9/(E)'], 'acordes con paréntesis');
console.log(f ? f + ' fallas' : 'ok');
process.exit(f ? 1 : 0);
