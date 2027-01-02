// Pruebas del PDF de la reunión (motor/PdfReunion.js): carpeta y nombre por fecha, y transporte de acordes.
// Correr:  node pruebas/pdfreunion.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {}; vm.createContext(ctx);
vm.runInContext('reemplazoDe_ = () => x => x', ctx);   // v369: se prueba en cancion-borrada
const m = f => fs.readFileSync(path.join(__dirname, '../motor', f), 'utf8');
vm.runInContext("const DIAS_ = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];" + m('Tonos.js') +
  "\n" + m('Convertir.js') + "\n" + m('Editar.js') + "\n" + m('PdfReunion.js') +
  ';this.cn = pdfCarpetaYNombre_; this.tr = pdfAcordes_; this.hoja = pdfEnUnaHoja_; this.limpiar = pdfLimpiar_; this.hojas = pdfHojas_; this.armar = pdfArmar_; this.propio = pdfPropio_; this.extras = pdfExtras_; this.ancho = ancho_; this.palabras = textoWordDeLineas_; this.equiv = (c, h) => pdfEquiv_(c, h && new Set(h)); this.lineasEn = pdfLineasEn_;', ctx);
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
eq(ctx.tr('Subida a F: (Bb/C C), Subida a F#: (C#/B C#)', 3, 'F'), 'Subida a Ab: (Db/Eb Eb), Subida a A: (E/D E)', 'v364: indicación con texto y acordes');
// v365: el bajo con el nombre que le toca según la raíz, también en el tono original; los acordes sueltos no cambian.
eq(ctx.tr('Subida a F: (Bb/C C), Subida a F#: (C#/B C#)', 6, 'Ab').split(' (')[1], 'E/F# Gb), Subida a C:', 'v365: bajo al transponer');
eq(ctx.lineasEn([{ t: 'ch', v: 'B/Eb F#/Bb Db/F A#m' }, { t: 'pair', segs: [['E/Ab', 'le'], ['', 'tra']] }], 0, 'F#', 'F#'), [{ t: 'ch', v: 'B/D# F#/A# Db/F A#m' }, { t: 'pair', segs: [['E/G#', 'le'], ['', 'tra']] }], 'v365: bajo en el tono original');
// v365: los títulos del Word original, con su equivalencia (salvo los que la canción conserva); ni el nombre ni la letra cambian.
{ const p = (...r) => '<w:p>' + r.map(t => '<w:r><w:rPr><w:b/></w:rPr><w:t>' + t + '</w:t></w:r>').join('') + '</w:p>', ren = c => c.match(/<w:p>[\s\S]*?<\/w:p>/g).map(x => (x.match(/<w:t[^>]*>[^<]*/g) || []).map(t => t.replace(/^[^>]*>/, '')).join(''));
  const W = p('Verso [G]') + p('') + p('[Ver', 'so I] x2') + p('Verso de prueba') + p('(SUBE) [Interludio] Am F') + p('[Coro][Interludio x2]') + p('INTERLUDIO(2x): G - D') + p('(Verso)') + p('[Refrain]') + p('[C7] F');
  eq(ren(ctx.equiv(W, ['Estrofa 1', 'Inter', 'Coro', 'Refrain'])), ['Verso [G]', '', '[Estrofa 1] x2', 'Verso de prueba', '(SUBE) [Inter] Am F', '[Coro][Inter x2]', 'Inter(2x): G - D', '(Estrofa)', '[Refrain]', '[C7] F'], 'v365: títulos del Word original');
  eq(ctx.equiv(W), W, 'v365: la armada por la app no se toca'); }
// v26-12-2026: una hoja por canción. Se sacan los espacios de más; si no entra, baja la letra hasta 8 pt; si no, otra hoja.
const run = (x, sz) => `<w:r><w:rPr>${sz ? `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` : ''}<w:lang w:val="es-AR"/></w:rPr><w:t xml:space="preserve">${x}</w:t></w:r>`;
const par = (x, sz = 18) => `<w:p><w:pPr><w:keepNext/><w:spacing w:after="160" w:line="240" w:lineRule="atLeast"/><w:jc w:val="left"/></w:pPr>${x ? run(x, sz) : ''}</w:p>`;
const P = c => (c.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map(p => [(p.match(/<w:t[^>]*>([^<]*)/) || [])[1], +/w:before="(\d+)"/.exec(p)[1]]);
const cuerpo = ['', 'Canción [C]', '', '', '[Intro]', '', '', '[Coro]', ' ', 'C      G', 'Le__tra_', '', ' ', 'Otra', '', '[Coro]', '', '[Final]', '', 'C'].map(x => par(x)).join('');
const lim = ctx.limpiar(cuerpo + '<w:p/><w:p><w:r><w:br w:type="page"/></w:r></w:p>', '');
eq(P(lim), [['Canción [C]', 0], ['[Intro]', 120], ['[Coro]', 120], ['C  G', 0], ['Letra', 0], ['Otra', 120], ['[Coro]', 120], ['[Final]', 120]], 'el mismo hueco antes de cada título y "_"');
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
// v334: la letra crece hasta llenar la hoja (14 pt como mucho; el nombre no crece), salvo que un renglón se parta y corra los acordes.
{ const h = ctx.hoja(cancion(20)); eq([h.hojas, h.letra, tam(h.cuerpo)], [1, 14, [32, 28]], 'corta: 14 pt'); }
{ const h = ctx.hoja(cancion(60)); eq([h.hojas, h.letra], [1, 10.5], 'media: la más grande que entra'); }
{ const largo = 'Una letra muy larga que ocupa casi todo el ancho de la hoja con la letra de nueve puntos del Word, sin pasarse', h = ctx.hoja(ctx.limpiar(par('T', 32) + par(largo).repeat(4), '')); eq(h.letra >= 9 && h.letra < 14, true, 'no parte renglones: ' + h.letra); }
{ const h = ctx.hoja(cancion(75)); eq([h.hojas, h.letra, tam(h.cuerpo)], [1, 8.5, [30, 17]], 'baja a 8,5'); }
{ const h = ctx.hoja(cancion(120)); eq([h.hojas, h.letra, tam(h.cuerpo)], [2, 8, [28, 16]], 'nunca menos de 8: sigue en otra hoja'); }
eq(ctx.hoja(ctx.limpiar(par('T', 32) + par('x'.repeat(9) + ' '.repeat(3), 18).repeat(3), '')).hojas, 1, 'corta');
{ const h = ctx.hoja(ctx.limpiar(par('T', 32) + par('Una letra larguísima que no entra en un solo renglón de la hoja. '.repeat(4)).repeat(50), '')); eq(h.hojas, 2, 'cuenta los renglones que se parten'); }
// v334: títulos como en la app. Los textos pueden venir en varios pedazos y con formato propio.
{ const ac = (x, sz = 18) => par(x, sz).replace('<w:rPr>', '<w:rPr><w:b/>'), T = (...x) => { const c = ctx.limpiar(par('T [C]', 32) + x.map(y => typeof y === 'string' ? par(y) : y.join('')).join(''), ''); return (c.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).slice(1).map(p => (p.match(/<w:t[^>]*>[^<]*/g) || []).map(t => t.replace(/^[^>]*>/, '')).join('')); };
  eq(T('[Intro]', '', [ac('  C - Bb2/D - F2')], '', '[Final]', [ac('| C | F (x2) |')]), ['[Intro] C - Bb2/D - F2', '[Final] | C | F (x2) |'], 'los acordes al lado del título');
  eq(T('[Coro x2]', 'Letra', '[Puente 2 X 3]', 'Otra', '[Coro 2 (x2)]', '[Coro] (2x)', '[Puente 2a] [x2]', '[Tag] x4', '[Coro 2]', '[Coro 1 (y 2)]'), ['[Coro] x2', 'Letra', '[Puente 2] x3', 'Otra', '[Coro 2] x2', '[Coro] x2', '[Puente 2a] x2', '[Tag] x4', '[Coro 2]', '[Coro 1 (y 2)]'], 'las veces, afuera');
  eq(T('[Inter x2]', [ac('Dm - F')], '[Coro]', 'Letra', '[Inter]', '[Final]'), ['[Inter] x2 Dm - F', '[Coro]', 'Letra', '[Inter] Dm - F', '[Final]'], 'Inter repetido');
  eq(T('[Intro]', [ac('C F')], [ac('G C')], '[Intro]', '[Coro]', [ac('[C7] F')], 'Letra', '[Inter] (suave)', [ac('C')]), ['[Intro]', 'C F', 'G C', '[Intro]', 'C F', 'G C', '[Coro]', '[C7] F', 'Letra', '[Inter] (suave)', 'C'], 'dos renglones, abajo; "[C7] F" no es título');
  const c = ctx.limpiar(par('T', 32) + '<w:p>' + run('[Co', 18) + run('ro x', 18) + run('2]', 18) + '</w:p>' + par('[Intro]') + ac('C'), '');
  eq([c.includes('>[Co<'), c.includes('>ro] x2<'), /<w:b\/>[^§]*>C</.test(c)], [true, true, true], 'conserva el formato de cada pedazo'); }
// v362: la melodía como en la app: "[Melodía]" con el formato del título y sus notas con el de los acordes, cada acorde sobre su nota; también en la Intro vacía.
{ const rn = (x, ac, sz = 20) => `<w:r><w:rPr>${ac ? '<w:b w:val="1"/><w:color w:val="ed7d31"/>' : '<w:color w:val="000000"/>'}<w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${x}</w:t></w:r>`, pp = (...r) => '<w:p>' + r.join('') + '</w:p>';
  const limpio = (...x) => (ctx.limpiar(par('T [E]', 32) + x.join(''), '').match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).slice(1);
  const rr = p => (p.match(/<w:r>[\s\S]*?<\/w:r>/g) || []).map(r => [/<w:t[^>]*>([^<]*)/.exec(r)[1], /<w:b[ \/]/.test(r)]), tx = p => rr(p).map(r => r[0]).join('');
  // La nota que queda debajo de cada acorde, midiendo lo escrito.
  const sobre = (a, m) => { const X = p => { let x = 0; const o = []; rr(p).forEach(([t, n]) => { for (const c of t) { o.push([c, x]); x += ctx.ancho(c, n); } }); return [...o.map(c => c[0]).join('').matchAll(/\S+/g)].map(k => [k[0], o[k.index][1]]); };
    const N = X(m).slice(1); return X(a).filter(c => !/[\[\]]|^x\d/.test(c[0])).map(c => { const n = N.reduce((z, y) => Math.abs(y[1] - c[1]) < Math.abs(z[1] - c[1]) ? y : z); return [c[0], n[0], Math.abs(n[1] - c[1]) <= 130]; }); };
  const M = pp(rn('Melody:   E.., Eb, Db, B, A, Ab, A, B, B'));
  const L = limpio(pp(rn('[Intro] x2   '), rn('E             B2 A2        B2', 1)), M, par(''), par('[Coro]'), par('Letra'), par('[Intro]', 20), par(''), par('[Final]'));
  const E4 = [['E', 'E..,', true], ['B2', 'B,', true], ['A2', 'A,', true], ['B2', 'A,', true]];
  eq(L.map(tx).map(t => t.replace(/\s+/g, ' ')), ['[Intro] x2 E B2 A2 B2', '[Melodía] E.., Eb, Db, B, A, Ab, A, B, B', '[Coro]', 'Letra', '[Intro] E B2 A2 B2', '[Melodía] E.., Eb, Db, B, A, Ab, A, B, B', '[Final]'], 'melodía como parte y en la Intro vacía');
  eq([sobre(L[0], L[1]), sobre(L[4], L[5])], [E4, E4], 'cada acorde sobre su nota');
  eq(rr(L[1]).map(r => r[1]), [false, true], 'el título como los títulos y las notas como los acordes');
  const S = limpio(par('[Inter]'), pp(rn('C D', 1)), pp(rn('E       B', 1)), pp(rn('Melodía: E, Eb, B, A &lt;&lt;&lt; suave')), par('[Coro]'), par('Letra'), par('[Melodía] E, D'));
  eq(S.map(tx).map(t => t.replace(/\s+/g, ' ').trim()), ['[Inter]', 'C D', 'E B', '[Melodía] E, Eb, B, A &lt;&lt;&lt; suave', '[Coro]', 'Letra', '[Melodía] E, D'], 'dos renglones, texto al final y melodía sola');
  const sg = { m: { id: 'm', titulo: 'M', tono: 'E', lineas: [{ t: 'sec', v: 'Intro x2', tono: 'E' }, { t: 'ch', v: 'E  B2', lado: true }, { t: 'mix', v: 'Melody: E, Eb, B', cols: [0, 2] }, { t: 'blank' }, { t: 'sec', v: 'Intro', tono: 'E' }, { t: 'blank' }] } };
  const a = (x, mus) => ctx.armar('M [E]', { id: 'm', tono: 'F', arr: [{ src: 0, label: 'Intro x2' }, { src: 1, label: 'Intro' }, { src: 0, label: 'Intro x2' }], ...x }, sg, mus).texto.split('\n').map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  eq(a({}, true), ['M [E]', '[Intro x2]', 'F C2', 'Melody: F, E, C', '[Intro]', 'F C2', 'Melody: F, E, C', '[Intro x2]', 'F C2', 'Melody: F, E, C'], 'armada con las partes: transportada, también al repetirse y en la vacía');
  eq(a({}, false).some(t => /Melod/.test(t)), false, 'en Cantante no va'); }
// v363: la letra nunca se parte (si un acorde no entra, se corre él) y las Intro o Inter vacías llevan lo mismo que en la pantalla.
{ const B = x => par(x, 20).replace('<w:rPr>', '<w:rPr><w:b/>'), R = (...x) => (ctx.limpiar(par('T [C]', 32) + x.map(y => y.startsWith('<') ? y : par(y, 20)).join(''), '').match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).slice(1).map(p => (p.match(/<w:t[ >][^<]*/g) || []).map(t => t.replace(/^[^>]*>/, '')).join(''));
  const ancho = (t, n) => [...t].reduce((a, c) => a + ctx.ancho(c, n), 0), xs = t => [...t.matchAll(/\S+/g)].map(m => ancho(t.slice(0, m.index), true));
  { const [a, l] = R(B('C        G             F'), 'Le____tra in_ventada __acá'); eq(l, 'Letra inventada acá', 'sin los "_" del Word');
    const q = [0, 2].map(k => ancho(l.slice(0, k), false)); eq([Math.abs(xs(a)[0] - q[0]) <= 130, Math.abs(xs(a)[1] - q[1]) <= 130], [true, true], 'los acordes, sobre la misma letra: ' + a); }
  { const [a, l] = R(B('Cmaj7    G7sus4'), 'L______etra'); eq([a, l], ['Cmaj7 G7sus4', 'Letra'], 'no entra: se corre el segundo'); }
  { const w = ctx.palabras([{ t: 'pair', segs: [['F#sus4', 'E'], ['C#sus4', 'l cen'], ['B', 'tro']] }, { t: 'pair', segs: [['C', 'Otra '], ['G', 'letra']] }], false, true).texto.split('\n');
    eq([w[1], w[3], w[0].replace(/\s+/g, ' ')], ['El centro', 'Otra letra', 'F#sus4 C#sus4 B'], 'transportada o armada: la letra, entera'); eq(ctx.palabras([{ t: 'pair', segs: [['F#sus4', 'E'], ['C#sus4', 'l cen']] }]).texto.includes('_'), true, 'en el Word se sigue estirando: el conversor lo necesita'); }
  eq(R('[Inter x2] C  G', '[Coro]', B('C'), 'Letra', '[Inter]', '[Coro]', '[Inter] x2', '[Intro]'), ['[Inter] x2 C  G', '[Coro]', 'C', 'Letra', '[Inter] C  G', '[Coro]', '[Inter] x2 C  G', '[Intro]'], 'vacía: los acordes que están al lado del título');
  eq(R('[Inter] C  G', B('F  G'), '[Coro]', 'Letra', '[Inter]', '[Coro]'), ['[Inter] C  G', 'F  G', '[Coro]', 'Letra', '[Inter] C  G', 'F  G', '[Coro]'], 'el de al lado y el de abajo');
  eq(R('[Solo]', B('A  D'), '', B('G'), 'con letra', '[Solo]'), ['[Solo]', 'A  D', 'G', 'con letra', '[Solo] A  D'], 'solo los renglones de acordes, no los de la letra');
  eq(R('[Inter] ( C - G )', '[Coro] [Inter] [Coro] [Inter]', '[Inter] (suave)').map(t => t.replace(/\s+/g, ' ').trim()), ['[Inter] ( C - G )', '[Coro] [Inter] ( C - G ) [Coro] [Inter] ( C - G )', '[Inter] (suave)'], 'varios títulos en un renglón; con una aclaración no está vacía');
  eq(R('Intro: C - G', '', 'Estrofa', 'Letra', '', 'Intro', 'Estrofa').map(t => t.trim()), ['Intro: C - G', 'Estrofa', 'Letra', 'Intro C - G', 'Estrofa'], 'títulos sin corchetes'); }
const pdf = x => ({ getDataAsString: () => x });
eq([ctx.hojas(pdf('<</Type /Pages\n/Count 7\n/Kids [1 0 R]>> <</Type /Page>> <</Type /Outlines /Count 9>>')), ctx.hojas(pdf('nada'))], [7, 0], 'cuenta las hojas del PDF');
// v322: lo que la reunión cambia y el modo Cantante. Canción inventada: Intro, Estrofa, Coro, Instrumental, Coro en D.
const pr = (...x) => ({ t: 'pair', segs: x }), se = (v, tono = 'C') => ({ t: 'sec', v, tono }), bl = { t: 'blank' };
const SG = { x: { id: 'x', titulo: 'Canción', tono: 'C', lineas: [se('Intro'), { t: 'ch', v: 'C - F' }, bl, se('Estrofa'), pr(['C', 'Letra '], ['F', 'uno']), pr(['G', 'Letra dos']), bl, se('Coro'), { t: 'ly', v: '(más fuerte)' }, pr(['F', 'Coro '], ['C', 'uno'], ['[D7]', '']), bl, se('Instrumental'), { t: 'ch', v: 'G F' }, { t: 'ch', v: 'C G' }, bl, se('Coro'), se('Final'), { t: 'ly', v: 'Amén' }] },
  y: { id: 'y', titulo: 'Otra', tono: 'G', lineas: [se('Coro', 'G'), pr(['G', 'Otra letra'])] } };
SG.x.lineas[9].modula = true;
const arm = (it, mus) => { const a = ctx.armar('T [C]', Object.assign({ id: 'x', tono: 'C' }, it), SG, mus); const L = a.texto.split('\n').map((l, i) => l + (a.extras[i] ? '{' + a.extras[i].t + '}' : '')); return L.filter(l => l.trim()).map(l => l.replace(/\s+/g, ' ').trim()); };
eq(arm({}, false), ['T [C]', '[Intro]', '[Estrofa]', 'Letra uno', 'Letra dos', '[Coro] (más fuerte)', 'Coro uno', '[Instrumental]', '[Coro] (más fuerte)', 'Coro uno', '[Final]', 'Amén'], 'Cantante: solo letra, el coro repetido completo; las partes sin letra, solo su título (v337)');
const A0 = [{ src: 0, label: 'Intro', rep: 1 }, { src: 1, label: 'Estrofa', rep: 1 }, { src: 2, label: 'Coro', rep: 1 }, { src: 3, label: 'Instrumental', rep: 1 }, { src: 2, label: 'Coro', rep: 1 }, { src: 5, label: 'Final', rep: 1 }];
const con = (...c) => { const A = A0.map(p => Object.assign({}, p)); c.forEach(([k, o]) => Object.assign(A[k], o)); return A; };
eq(arm({ arr: con([3, { din: 'Solo piano' }], [1, { din: 'Suave' }], [2, { dinAntes: ['Entra', 'Todos'] }]), dinFin: ['Cortar'] }, false),
  ['T [C]', '[Intro]', '[Estrofa]{ ▸ Suave}', 'Letra uno', 'Letra dos', '{▸ Entra}', '{▸ Todos}', '[Coro] (más fuerte)', 'Coro uno', '[Instrumental]{ ▸ Solo piano}', '[Coro] (más fuerte)', 'Coro uno', '[Final]', 'Amén', '{▸ Cortar}'], 'Cantante con dinámicas');
// v337: partes sin letra en Cantante: el título en su lugar, con su (xN) (del título o en su renglón), también repetidas; nunca los acordes.
SG.z = { id: 'z', titulo: 'Zeta', tono: 'C', lineas: [se('Intro x2'), { t: 'ch', v: 'C F' }, { t: 'ch', v: 'G' }, bl, se('Verso'), pr(['C', 'Una letra']), bl, se('Inter'), { t: 'ch', v: 'Am F' }, { t: 'ly', v: '(x4)' }, bl, se('Solo'), { t: 'ch', v: 'C' }, { t: 'ly', v: '(Solo D)' }, bl, se('Inter'), bl, se('Final'), { t: 'mix', v: 'C G' }] };
eq(arm({ id: 'z' }, false).filter(l => l !== 'T [C]'), ['[Intro x2]', '[Verso]', 'Una letra', '[Inter] (x4)', '[Solo]', '[Inter]', '[Final]'], 'Cantante: partes sin letra');
// v338: un renglón con letra nunca se borra aunque empiece con algo que parezca acorde; los de acordes o indicaciones con acordes, sí.
SG.conA = { id: 'conA', titulo: 'Con A', tono: 'C', lineas: [se('Coro'), pr(['', '//A ti '], ['Cm', 'canto hoy, A ti canto hoy']), pr(['C', 'A ti, A ti, A ti']), pr(['C', 'E invocaré, A ti y E iré']), pr(['C', '(A ti canto)']), pr(['C', 'Sol y luna//']), { t: 'ly', v: 'A - E - A' }, { t: 'ly', v: 'Melody : E.., Eb, Db, B, A' }, { t: 'ly', v: 'Subida a F: (Bb/C C)' }] };
eq(arm({ id: 'conA' }, false).filter(l => l !== 'T [C]'), ['[Coro]', '//A ti canto hoy, A ti canto hoy', 'A ti, A ti, A ti', 'E invocaré, A ti y E iré', '(A ti canto)', 'Sol y luna//'], 'Cantante: la letra que empieza con A o E queda');
// v339: en Cantante el cambio de tono va con el título, transportado y una sola vez; "(Sube +2)" queda como está.
SG.sube = { id: 'sube', titulo: 'Sube', tono: 'D', modulante: true, lineas: [Object.assign(se('Verso'), { tono: 'D' }), pr(['D', 'Una letra']), bl, Object.assign(se('Coro 1'), { tono: 'E' }), { t: 'ly', v: '(Sube a E)' }, pr(['E', 'Coro uno']), bl, Object.assign(se('Coro 2'), { tono: 'F' }), { t: 'ly', v: '(Sube)' }, pr(['F', 'Coro dos']), bl, Object.assign(se('Puente'), { tono: 'F' }), { t: 'ly', v: '(Sube +2)' }, pr(['F', 'Puente']), bl, Object.assign(se('Final'), { tono: 'D' }), pr(['D', 'Fin'])] };
eq([undefined, 'E'].map(tono => arm({ id: 'sube', tono }, false).slice(1)), [['E', 'F', 'D'], ['F#', 'G', 'E']].map(t => ['[Verso]', 'Una letra', `[Coro 1] (Sube a ${t[0]})`, 'Coro uno', `[Coro 2] (Sube a ${t[1]})`, 'Coro dos', '[Puente] (Sube +2)', 'Puente', `[Final] (Baja a ${t[2]})`, 'Fin']), 'Cantante: cambios de tono');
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
// v334: dos canciones con el mismo nombre. El Word de la otra en el tono pedido solo sirve si es del mismo intérprete, que está en la
// planilla: cancionero_ no lo trae (con él, "Agnus Dei" salía con la letra de la otra versión).
{ const C = { a: 'Uno', b: 'Dos', c: 'Uno' }, S = Object.keys(C).map(id => ({ id, titulo: 'Igual', tono: 'C', lineas: [se('Coro'), pr(['C', 'Letra ' + id])] }));
  Object.assign(ctx, { S_: S, C_: C, leidos: [] });
  vm.runInContext(`norm_ = x => String(x).toLowerCase().trim(); cancionero_ = () => S_; cancioneroConDatos_ = () => S_.map(s => Object.assign({ interprete: C_[s.id] }, s)); datos_ = () => 1; partesNombreWord_ = n => ({ base: n.replace(/ \\[.*/, '') });
    leerJson_ = () => ({ archivos: { wa: { id: 'a', nombre: 'Igual [C].docx' }, wb: { id: 'b', nombre: 'Igual [F].docx' }, wc: { id: 'c', nombre: 'Igual [G].docx' } } });
    docxDe_ = t => t; DriveApp = { getFileById: f => ({ isTrashed: () => false, getBlob: () => f }) };`, ctx);
  const de = tono => vm.runInContext(`pdfDocxs_({}, { canciones: [{ id: 'a', tono: '${tono}' }] })[0].blob`, ctx);
  eq([de('C'), de('G'), de('F').split('\n')[0], /Letra a/.test(de('F'))], ['wa', 'wc', 'Igual [F]', true], 'nunca el Word de otra canción con el mismo nombre'); }
// v358: el título como en el nombre del Word ("[F# - A]", no la secuencia de todas las partes) y el tono con el nombre de la ficha, con sus acordes.
{ const mod = { id: 'm', titulo: 'Modula', tono: 'F#', tonos: ['F#', 'A', 'F#'], modulante: true, lineas: [se('Coro', 'F#'), pr(['F#', 'Uno']), se('Puente', 'A'), pr(['A', 'Dos']), se('Final', 'F#'), pr(['F#', 'Tres'])] };
  const fi = { id: 'f', titulo: 'Ficha', tono: 'G', tonos: ['G'], lineas: [se('Intro', 'G'), { t: 'ch', v: 'G C' }, { t: 'mix', v: '[Melodía] G.., F#' }, se('Coro', 'G'), pr(['D/F#', 'Letra'])] }, cs = { id: 'c', titulo: 'Sostenida', tono: 'C#', tonos: ['C#'], lineas: [se('Coro', 'C#'), pr(['F#', 'Letra'])] };
  const O = { f: 'C#', c: 'Db' };
  Object.assign(ctx, { S_: [mod, fi, cs], O_: O });
  vm.runInContext(`cancionero_ = () => S_; cancioneroConDatos_ = () => S_.map(s => Object.assign({ tonoOriginal: O_[s.id] }, s));
    leerJson_ = () => ({ archivos: { wm: { id: 'm', nombre: 'Modula [F# - A].docx' }, wf: { id: 'f', nombre: 'Ficha [G].docx' }, wc: { id: 'c', nombre: 'Sostenida [C#].docx' } } });`, ctx);
  const de = (it, cant) => { ctx.it_ = it; return vm.runInContext(`pdfDocxs_({}, { canciones: [it_] }, ${!!cant})[0].blob`, ctx).split('\n'); };
  eq([de({ id: 'm', tono: 'F#' }), de({ id: 'm', tono: 'F#' }, true)[0], de({ id: 'm', tono: 'G' })[0], de({ id: 'm', tono: 'F#', dinFin: ['x'] })[0]], [['wm'], 'Modula [F# - A]', 'Modula [G-Bb]', 'Modula [F# - A]'], 'título como en el Word');
  eq(de({ id: 'm', tono: 'F#', modulante: true, arr: [{ src: 0, label: 'Coro', rep: 1 }, { src: 1, label: 'Puente', rep: 1, tono: 'Ab' }] })[0], 'Modula [F#-Ab]', 'con tonos propios, los que se tocan');
  eq(de({ id: 'f', tono: 'Db' }).map(l => l.replace(/\s+/g, ' ').trim()), ['Ficha [C#]', '[Intro]', 'C# F#', '[Melodía] C#.., C', '[Coro]', 'G#/C', 'Letra'], 'el tono de la ficha');
  eq(de({ id: 'f', tono: 'G' }), ['wf'], 'en su tono, su Word');
  eq(de({ id: 'f', tono: 'Db' }, true).filter(l => l.trim()), ['Ficha [C#]', '[Intro]', '[Coro]', 'Letra'], 'Cantante: sin melodía');
  eq(de({ id: 'c', tono: 'C#' }).map(l => l.trim()), ['Sostenida [Db]', '[Coro]', 'Gb', 'Letra'], 'Word en C# y ficha Db'); }
// v364: el Documento temporal se borra aunque la conversión falle a mitad; si no se puede borrar, va a la papelera, y si tampoco, queda para la limpieza de los 15 minutos.
{ const D = {}; let falla = {}; ctx.DOC = D;
  Object.assign(ctx, { console: { warn() {}, error() {} },
    Drive: { Files: { create: m => { if (falla.crear) throw new Error('crear'); const id = 'd' + (Object.keys(D).length + 1); D[id] = { meta: m, t: Date.now() }; return { id }; }, remove: id => { if (falla.borrar) throw new Error('borrar'); delete D[id]; },
      list: o => { ctx.Q_ = o.q; return { files: Object.keys(D).map(id => ({ id })) }; } } },
    DriveApp: { getFileById: id => ({ getAs: () => { if (falla.pdf) throw new Error('convertir'); return { setName: n => n }; }, setTrashed: () => { if (falla.papelera) throw new Error('papelera'); D[id].papelera = true; } }) } });
  const conv = x => { falla = x; try { return vm.runInContext(`pdfConvertir_('docx', 'Inventada', '')`, ctx); } catch (e) { return 'error ' + e.message; } }, hay = () => Object.values(D).map(d => !!d.papelera);
  eq([conv({}), hay()], ['Inventada.pdf', []], 'bien: sin temporal');
  eq([conv({ pdf: 1 }), hay()], ['error convertir', []], 'la conversión falla: se borra igual');
  eq([conv({ crear: 1 }), hay()], ['error crear', []], 'no llegó a crearse');
  eq([conv({ pdf: 1, borrar: 1 }), hay()], ['error convertir', [true]], 'no se pudo borrar: a la papelera');
  delete D.d1; eq([conv({ borrar: 1, papelera: 1 }), hay(), D.d1.meta.appProperties], ['Inventada.pdf', [false], { cancioneroTmp: 'pdf' }], 'nada anduvo: el PDF sale igual y el temporal queda marcado');
  falla = {}; vm.runInContext('pdfBorrarTemporales_()', ctx); eq([hay(), /cancioneroTmp.*trashed = false and createdTime < /.test(ctx.Q_)], [[], true], 'la limpieza lo borra'); }
console.log(f ? f + ' fallas' : 'ok');
process.exit(f ? 1 : 0);
