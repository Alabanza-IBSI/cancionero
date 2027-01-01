// Pruebas del conversor de Word (motor/Convertir.js): reglas cerradas de SPEC §0 y §6.
// Correr:  node pruebas/conversor.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const dir = new URL('.', import.meta.url);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') +
  ';this.f = { parentesis_, CH_RE, convertirParrafos_, labels_, tituloLibre_, tituloSuelto_, titAcordes_ };', ctx);
const { parentesis_, CH_RE, convertirParrafos_, labels_, tituloLibre_, tituloSuelto_, titAcordes_ } = ctx.f;

let fallas = 0, ok = 0;
const igual = (a, b, msg) => {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) ok++; else { fallas++; console.log('✗ ' + msg + '\n    esperado ' + y + '\n    obtenido ' + x); }
};

// Acordes entre paréntesis (regla cerrada 29-11-2026).
[
  ['(A  D  A  F#m)', '(A  D  A  F#m)'],         // varios en un paréntesis: un grupo, queda tal cual (10-12-2026)
  ['(F# B C# F#)', '(F# B C# F#)'],             // Lavado: voz del piano con espacios
  ['(B-F#-B)', '(B-F#-B)'],                     // Lavado: con guiones
  ['E   (F#)', 'E   (F#)'],                     // un solo acorde: sigue opcional
  ['D(F#m)', 'D (F#m)'],                       // pegados se separan
  ['(Am)C9', '(Am) C9'],
  ['(Am-)G', '(Am)-G'],
  ['(Gm7  F  A# D#', '(Gm7)  F  A# D#'],       // sin cerrar: solo el primero
  ['F)', 'F'],                                 // sin abrir: se saca
  ['E7(#9)', 'E7(#9)'],                        // alteración, no opcional
  ['A9/(C#)', 'A9/(C#)'],                      // bajo entre paréntesis, no se toca
].forEach(([de, a]) => igual(parentesis_(de), a, 'paréntesis ' + de));

// Acordes que se reconocen (conversor 15) y los que no.
['A7M/C#', 'C7M/E', 'G7dim', 'Eb7aug5/C#', 'E7(#9)', 'Bbsus4', 'G#m', 'C9', 'F#m7', '(D)']
  .forEach(c => igual(CH_RE.test(c), true, 'acorde ' + c));
['H', 'Hola', 'Coro', 'x2'].forEach(c => igual(CH_RE.test(c), false, 'no acorde ' + c));

// Un Word chico: tono del primer renglón, títulos, repeticiones, acordes sobre la letra.
const word = s => s.split('\n').map(x => ({ runs: [{ text: x, bold: /^\s*\[/.test(x) }] }));
const r = convertirParrafos_(word('Prueba [G]\n[Coro] x2\nG       C\nHay poder en Jesús\n\n  [Estrofa 1]\nD  G\nHola'));
igual(r.tono, 'G', 'tono del primer renglón');
igual(r.lineas[0], { t: 'sec', v: 'Coro x2' }, 'título con repetición afuera');
igual(r.lineas[1], { t: 'pair', segs: [['G', 'Hay p'], ['C', 'oder en Jesús']] }, 'acordes sobre la misma letra que en el Word (v356)');
igual(r.lineas[3], { t: 'sec', v: 'Estrofa 1' }, 'título con espacios adelante (conversor 14)');
igual(r.lineas[4], { t: 'pair', segs: [['D', 'Ho'], ['G', 'la']] }, 'acordes sobre una palabra corta');

let sinTono = false; try { convertirParrafos_(word('Sin tono\nHola')); } catch (e) { sinTono = true; }
igual(sinTono, true, 'error si el primer renglón no tiene [Tono]');

// Las canciones de prueba (ya convertidas) tienen la forma que espera la app.
const SONGS = JSON.parse(fs.readFileSync(new URL('canciones-prueba.json', dir), 'utf8'));
const TIPOS = new Set(['blank', 'sec', 'pair', 'ch', 'ly']);
Object.values(SONGS).forEach(s => {
  const malas = (s.lineas || []).filter(l => !TIPOS.has(l.t));
  igual(malas.length, 0, 'tipos de renglón en ' + s.id);
});

// "Pegar todo" (js/pegar.js): los títulos de parte se reconocen igual que en el conversor del motor.
{
  const P = await import('../js/pegar.js');
  const lineas = ['Coro:', 'CORO', 'PRE-CORO', 'Coro x2', 'Estrofa 1:', 'PUENTE (Repite "cumple Señor")', 'CORO (Dm)',
    'Inter: Bb F C - Gm Dm C', 'INTERLUDIO(2x): G - D', 'FINAL /B-E-F#/', 'Intro: (Primera parte de la estrofa)',
    'Intro F# - C# - D#m-B – F#-C#  x2', 'Solo hay uno digno', 'Coro de ángeles que cantan', 'Verse 2', 'Bridge', 'Tag', 'Outro x4'];
  lineas.forEach(l => igual(P.tituloLibre(l), tituloLibre_(l), 'pegar = motor, título ' + l));
  ['(Coro)', '(Estrofa)', 'I)', 'II)', 'IV)', '(Chorus)', '(no es título)'].forEach(l => {
    igual(P.tituloSuelto(l, false), tituloSuelto_(l, null), 'pegar = motor, suelto ' + l);
    igual(P.tituloSuelto(l, true), tituloSuelto_(l, { t: 'sec' }), 'pegar = motor, suelto tras título ' + l); });
  ['[Coro] x2', '[Coro][Repite final]', '[Puente 2a] [x2]', '[Parte 1]: x2'].forEach(l => igual(P.etiquetas(l), labels_(l), 'pegar = motor, corchetes ' + l));

  const r = P.partirCancion(`Mi canción [G]

Intro: G D Em C

Estrofa 1:
G         D
Canto uno
[Coro] x2
C       G
Hay poder
ESTROFA 2
Em      C
Canto dos
CORO
C       G
Hay poder
[Coro]
PUENTE (Repite "cumple Señor")
D
Cumple Señor`);
  igual([r.titulo, r.tono], ['Mi canción', 'G'], 'pegar: título y tono del primer renglón');
  igual(r.partes.map(p => [p.tipo, p.nombre, p.rep, !!p.de]),
    [['Intro', 'Intro', 1, false], ['Estrofa', 'Estrofa 1', 1, false], ['Coro', 'Coro', 2, false], ['Estrofa', 'Estrofa 2', 1, false], ['Coro', 'Coro', 1, true], ['Coro', 'Coro', 1, true], ['Otro', 'Puente (Repite "cumple Señor")', 1, false]],
    'pegar: partes, veces y repeticiones (mismo texto o sin texto)');
  igual(r.partes[0].texto, 'G D Em C', 'pegar: acordes del título quedan en la parte');
  igual(r.partes[1].texto, 'G         D\nCanto uno', 'pegar: el texto queda tal cual');
  // El tipo sigue agrupando (Parte, Verso… = Estrofa); el título cambia solo por su equivalencia (v330): pruebas/pegado.test.mjs.
  const u = P.partirCancion(`[Intro] G\n\nPrimera Parte\nG\nuno\n[Parte 2]\nG\ndos\nVerso 3:\nG\ntres\n[Pre-Estribillo]\nC\ncuatro\nEstribillo:\nD\ncinco\n` +
    `[Ponte]\nEm\nseis\nIntroducción\nG\nsiete\n[Interludio]\nC D\n[Inter 2]\nG C\nRefrão\nD\nocho\n[Tag]\nG\nnueve\nSegunda parte\nC\ndiez\n[Outro]\nG\nPrimera Estrofa\nG\nonce\nSEGUNDA ESTROFA:\nC\ndoce`);
  igual(u.partes.map(p => p.tipo === 'Otro' ? p.nombre : p.tipo),
    ['Intro', 'Estrofa', 'Estrofa', 'Estrofa', 'PreCoro', 'Coro', 'Puente', 'Intro', 'Inter', 'Inter', 'Coro', 'Tag', 'Estrofa', 'Final', 'Estrofa', 'Estrofa'],
    'pegar: nombres unificados (Parte/Verso → Estrofa, Estribillo/Refrão → Coro, Ponte → Puente, Interludio → Inter; Tag tal cual)');
  const s = P.partirCancion('Letra sin títulos\nsegundo renglón');
  igual([s.titulo, s.partes.length, s.partes[0].tipo, s.partes[0].nombre], ['', 1, 'Otro', ''], 'pegar: sin títulos, una parte sin título (v331)');
}

// Editar la canción (02-12-2026): el motor escribe el Word con las medidas de Times New Roman y estira la letra con "_"
// cuando dos acordes no entran; al volver a leerlo, cada acorde cae en la misma sílaba.
{
  const c2 = {}; vm.createContext(c2);
  vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') + '\n' + fs.readFileSync(new URL('../motor/Editar.js', dir), 'utf8') +
    ';this.f = { convertirParrafos_, textoWordDeLineas_, parrafosDe_ };', c2);
  const { textoWordDeLineas_: tw, parrafosDe_: pd, convertirParrafos_: cv } = c2.f;
  const L = [{ t: 'sec', v: 'Coro' }, { t: 'pair', segs: [['', 'venimos hoy rendi'], ['F#', ''], ['E', 'dos '], ['B/G#', 'a Ti']] },
    { t: 'pair', segs: [['C', 'vi'], ['(G)', 'da']] }, { t: 'pair', segs: [['', 'Dios pode'], ['D (F#m)', 'roso'], ['E4', '']] },
    { t: 'blank' }, { t: 'sec', v: 'Inter', mod: 'SUBE' }, { t: 'ch', v: 'A  E  F#m  D' }];
  const w = tw(L), r = cv(pd('Prueba [G]\n' + w.texto, new Set(w.negrita.map(i => i + 1))));
  igual(r.lineas.map(({ tono, ...l }) => l), L, 'editar canción: ida y vuelta por el Word sin mover acordes');
}

// Cambiar el nombre (04-12-2026): qué parte del nombre del Word se cambia y qué nombres no se aceptan.
{
  const c3 = { apiError_: (m, code) => Object.assign(new Error(m), { code }), cancioneroConDatos_: () => [] }; vm.createContext(c3);
  vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') + '\n' + fs.readFileSync(new URL('../motor/Editar.js', dir), 'utf8') +
    ';this.f = { partesNombreWord_, renombrarCancion_ };', c3);
  const { partesNombreWord_: pn, renombrarCancion_: rn } = c3.f;
  igual(pn('Digno (Elevation) [C].docx'), { base: 'Digno (Elevation)', resto: ' [C].docx' }, 'renombrar: base con versión');
  igual(pn('Digno (Marcos Brunet) [E-A].docx'), { base: 'Digno (Marcos Brunet)', resto: ' [E-A].docx' }, 'renombrar: varios tonos');
  igual(pn('Sin tono.docx'), { base: 'Sin tono', resto: '.docx' }, 'renombrar: sin [tono]');
  const err = n => { try { rn({}, 'a@b', 'duenio', 'x', n); return 'sin error'; } catch (e) { return e.code; } };
  ['', '   ', 'a/b', 'a\\b', 'Tono [C]', 'a:b', 'x'.repeat(121)].forEach(n => igual(err(n), 'formato', 'renombrar: rechaza ' + JSON.stringify(n.slice(0, 12))));
  igual(err('Al estar aquí (Marcos Witt)'), 'no-existe', 'renombrar: nombre válido pasa la validación');
}

// Grupos de notas sobre la letra (Lavado, 10-12-2026): un solo acorde, en la posición de su primera nota, y se transporta cada nota.
{
  const segs = t => convertirParrafos_(word('Lavado [B]\n' + t.replace('    ', ' '.repeat(12)))).lineas[0].segs;
  igual(segs('E    (F# B C# F#)\nDios, tu amor'), [['E', 'Dios, tu '], ['(F# B C# F#)', 'amor']], 'grupo con espacios sobre la letra');
  igual(segs('E    (B-F#-B)\nDios, tu amor'), [['E', 'Dios, tu '], ['(B-F#-B)', 'amor']], 'grupo con guiones sobre la letra');
  igual(segs('E    (F#)\nDios, tu amor'), [['E', 'Dios, tu '], ['(F#)', 'amor']], 'un solo acorde sigue aparte');
  igual(convertirParrafos_(word('Lavado [B]\n(B-F#-B)')).lineas[0], { t: 'ch', v: '(B-F#-B)' }, 'grupo solo en un renglón de acordes');
  const { transposer } = await import('../js/music.js'), { textoALineas } = await import('../js/texto.js');
  const T = transposer({ tono: 'B' }, 2, 0), L = textoALineas('E    (F# B C# F#)\nDios, tu amor\n\nE    (B-F#-B)\nDios, tu amor', T.chord, T.line).lineas || textoALineas('E    (F# B C# F#)\nDios, tu amor\n\nE    (B-F#-B)\nDios, tu amor', T.chord, T.line);
  const cs = (Array.isArray(L) ? L : L.L || []).filter(l => l.t === 'pair').map(l => l.segs[1][0]);
  igual(cs, ['(Ab Db Eb Ab)', '(Db-Ab-Db)'], 'grupos transportados +2, juntos');
  igual(T.line('(B-F#-B)', false), '(Db-Ab-Db)', 'renglón de acordes con el grupo, transportado');
}

// v356 (conversor 21): cada acorde sobre la letra que tiene debajo en el Word, la letra tal cual, guiones, marcas, indicaciones y acordes al lado del título.
{
  vm.runInContext(fs.readFileSync(new URL('../motor/Tonos.js', dir), 'utf8') + '\n' + fs.readFileSync(new URL('../motor/Editar.js', dir), 'utf8') +
    ';this.w = { ancho_, textoWordDeLineas_, parrafosDe_, leerDocx_ };', ctx);
  const { ancho_, textoWordDeLineas_, parrafosDe_, leerDocx_ } = ctx.w, L = t => convertirParrafos_(word('Inventada [G]\n' + t)).lineas, X = await import('../js/texto.js');
  const ancho = t => Array.from(t).reduce((a, c) => a + ancho_(c, false), 0);
  // Posición: con cualquier corrimiento, el acorde queda a menos de una letra de donde se ve en el Word.
  const letra = 'Una letra   inventada, muy larga para probar';
  for (let n = 3; n < 60; n += 4) { const s = L('G' + ' '.repeat(n) + 'C\n' + letra)[0].segs, x = ancho('G' + ' '.repeat(n)), y = ancho(s[0][1]);
    igual(s.map(z => z[1]).join('').trimEnd(), letra, 'la letra no cambia, ' + n);
    if (x < ancho(letra)) igual(Math.abs(x - y) <= 500, true, `posición con ${n} espacios: ${x} y ${y}`); }
  igual(L('G  {F#-G}  {B-C F#-G} x2\nLetra inventada larga para esto')[0].segs.map(s => s[0]).join(' '), 'G {F#-G} {B-C F#-G} x2', 'guiones y x2 sobre la letra');
  igual(L('G   C {>>>}\nLetra de prueba')[0].t, 'pair', 'las flechas no lo vuelven letra');
  igual(L('G\nle__tra')[0].segs.map(s => s[1]).join(''), 'letra', 'sin "_"');
  igual(L('[Intro] G  C\n        D  G')[1], { t: 'ch', v: 'G  C', lado: true }, 'acordes al lado del título, y otro renglón');
  igual(L('[Intro] G  C')[1], { t: 'ch', v: 'G  C' }, 'uno solo: sin marca');
  igual(L('[Inter]\nG - C | D - Em (Baja a F)').map(l => l.t), ['sec', 'mix'], '"(Baja a F)" no lo vuelve letra');
  igual(L('G\nLetra final\n[(2da vez C/D – D)]').map(l => l.t), ['pair', 'mix'], '"[( … )]" no es el título de una parte');
  igual(L('G\nLetra final\n(Esta es la letra de un coro)').pop().t, 'ly', 'un paréntesis que es letra sigue siendo letra');
  igual([X.indicacion('(2da vez C – D)'), X.indicacion('(Repite completa)'), X.indicacion('(Esta es la letra)'), X.indicacion('G C D')].map(Boolean), [true, true, false, false], 'indicación, en la app');
  igual(['Faug(add11)/C#', 'C (suave)'].map(t => X.conNotas(t, () => '#')), ['Faug(add11)/C#', 'C #'], '"(add11)" es del acorde');
  // Ida y vuelta: lo que se guarda en el Word se vuelve a leer igual; y lo mismo por el recuadro de Corregir.
  const T = '[Intro] G  C\n        D  G\n\n[Coro]\nG      {F#-G}      C\nLetra   con espacios y más\n(Repite completa)\n\n[Final]\nG - C | D (Baja a F)', A = L(T), tw = textoWordDeLineas_(A, true);
  igual(convertirParrafos_(parrafosDe_('Inventada [G]\n' + tw.texto, new Set(tw.negrita.map(i => i + 1)))).lineas, A, 'ida y vuelta por el Word');
  const B = A.filter(l => l.t !== 'sec'), R = X.textoALineas(X.lineasATexto(B, c => c, v => v), c => c, v => v);
  igual((R.lineas || R).map(l => [l.t, l.v || l.segs]), B.map(l => [l.t, l.v || l.segs]), 'ida y vuelta por el recuadro');
  // Shift+Enter (<w:br>): renglón nuevo; un salto de página no.
  const el = (n, k = [], at = {}, t = '') => ({ getName: () => n, getChildren: () => k, getChild: x => k.find(y => y.getName() === x) || null, getText: () => t, getAttribute: a => at[a] ? { getValue: () => at[a] } : null });
  const t = x => el('t', [], {}, x), doc = el('document', [el('body', [el('p', [el('r', [t('G  C'), el('br'), t('Letra'), el('br', [], { type: 'page' }), t('sigue')])])])]);
  Object.assign(ctx, { Utilities: { unzip: () => [{ getName: () => 'word/document.xml', getDataAsString: () => '' }] }, XmlService: { parse: () => ({ getRootElement: () => doc }), getNamespace: () => 'w' } });
  igual(leerDocx_({ setContentType: () => null }).map(q => q.runs.map(r => r.text).join('')), ['G  C', 'Letra sigue'], 'Shift+Enter es un renglón nuevo');
}

// v364 (conversor 25): indicación con palabras y dos acordes o más, no toda entre paréntesis, por los dos caminos; y "Pegar todo" como el conversor.
{
  const L = t => convertirParrafos_(word('Inventada [G]\n' + t)).lineas.map(l => [l.t, l.v || l.segs]), X = await import('../js/texto.js'), P = await import('../js/pegar.js');
  const c4 = { c: null }; vm.createContext(c4); vm.runInContext(['Convertir', 'Tonos', 'Editar', 'Word'].map(f => fs.readFileSync(new URL(`../motor/${f}.js`, dir), 'utf8')).join('\n') + ';this.f = { textoWordDeLineas_, parrafosDe_, tonoWord_ };', c4);
  const pega = t => P.partirCancion('Inventada [G]\n' + t).partes.flatMap(p => [...(p.sin ? [] : [['sec', p.nombre + (p.rep > 1 ? ' x' + p.rep : '')]]), ...X.textoALineas(p.texto, c => c, v => v).lineas.map(l => [l.t, l.v || l.segs])]).filter(l => l[0] !== 'blank');
  const sb = l => l.filter(x => x[0] !== 'blank'), dos = (t, esp, n) => { igual(sb(L(t)), esp, 'Word: ' + n); igual(pega(t), esp, 'pegar: ' + n); };
  const sub = 'Subida a F: (Bb/C C), Subida a F#: (C#/B C#)', par = ['pair', [['G', 'Letra inventada']]], tx = 'G\nLetra inventada';
  dos(`[Coro]\n${tx}\n\n${sub}`, [['sec', 'Coro'], par, ['mix', sub]], 'subida en renglón propio');
  dos(`[Inter] (para volver a empezar) : C - D/C - G`, [['sec', 'Inter'], ['mix', '(para volver a empezar) : C - D/C - G']], 'al lado del título');
  dos('[Inter] (E  B/G#  B) (E/C#  B/D#m7)', [['sec', 'Inter'], ['mix', '(E  B/G#  B) (E/C#  B/D#m7)']], 'acordes con uno mal escrito, al lado del título');
  ['Te digo: A Dios sea la gloria', 'Cantaré a Dios, mi Rey', 'Fa, Sol y Do', 'El Dios que adoramos'].forEach(v => dos(`[Coro]\n${tx}\n${v}`, [['sec', 'Coro'], par, ['ly', v]], 'sigue siendo letra: ' + v));
  igual(sb(L('[Coro] A Dios sea la gloria')), [['sec', 'Coro'], ['ly', 'A Dios sea la gloria']], 'al lado del título, una letra que empieza con A');
  igual([sub, 'G C D', 'G C (suave)', 'A Dios, E Dios'].map(X.indicacion), [true, false, false, false], 'indicación, en la app');
  // Ida y vuelta por el Word y por el recuadro.
  const A = convertirParrafos_(word(`Inventada [G]\n[Coro]\n${tx}\n${sub}`)).lineas, w = c4.f.textoWordDeLineas_(A, true);
  igual(convertirParrafos_(c4.f.parrafosDe_('Inventada [G]\n' + w.texto, new Set(w.negrita.map(i => i + 1)))).lineas, A, 'subida: ida y vuelta por el Word');
  igual(X.textoALineas(X.lineasATexto(A.slice(1), c => c, v => v), c => c, v => v).lineas, A.slice(1), 'subida: ida y vuelta por el recuadro');
  // Acordes arriba de "[Coro] letra": van con esa letra, no con la parte de antes.
  dos('[Estrofa]\nC\nUno\n\n         G\n[Coro]   Letra', [['sec', 'Estrofa'], ['pair', [['C', 'Uno']]], ['sec', 'Coro'], ['pair', [['G', 'Letra']]]], 'acordes arriba del título con letra');
  dos('[Inter]\nC G\n[Coro] x2\nC\nUno', [['sec', 'Inter'], ['ch', 'C G'], ['sec', 'Coro x2'], ['pair', [['C', 'Uno']]]], 'arriba de un título solo, no');
  igual((({ titulo, tono }) => [titulo, tono])(P.partirCancion('Una + Otra [F#] (-1)\n[Coro]\nC\nUno')), ['Una + Otra', 'F#'], 'pegar: "[F#] (-1)"');
  // Tono del Word de una cargada que modula: cada tono una sola vez.
  igual([['F#', 'A', 'F#', 'A', 'F#'], ['Eb', 'E'], ['C']].map(t => c4.f.tonoWord_({ tono: t[0], tonos: t })), ['F#-A', 'Eb-E', 'C'], 'tono del Word');
}

// v365: los títulos de los Word con su equivalencia, igual que al pegar; "(x2)" al título; la sílaba casi en el medio.
{
  const P = await import('../js/pegar.js'), c5 = vm.createContext({});
  vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') + ';this.e = equivalente_; this.v = (l, h) => tituloVisto_(l, new Set(h));', c5);
  ['Verso', 'VERSO 2', 'Verso1', 'Verse I', 'Verso ii', 'Coro II', 'Chorus 2', 'Estribillo', 'Estribillo Final', 'Refrain', 'Refrão', 'Pre-Coro', 'pre coro 2', 'Pre-Chorus', 'Pré-Refrão', 'Interludio', 'Interlude 2', 'Bridge', 'Ponte (2)', 'Outro',
    'Introducción', 'Primera Parte', 'Segunda Estrofa (bis)', 'Parte 3', 'Parte Final', 'Parte D', 'Instrumental', 'Solo', 'Riff', 'Tag', 'Bis', 'Coda', 'Coro 1 (y 2)', 'Verso 1 y 2', 'Inter para subir a A']
    .forEach(t => igual(c5.e(t), P.equivalente(t), 'equivalencia, motor = pegar: ' + t));
  const secs = s => convertirParrafos_(word('Inventada [G]\n' + s)).lineas.filter(l => l.t === 'sec').map(l => l.v);
  const los2 = (s, q) => { igual(secs(s), q, 'títulos del Word: ' + s.replace(/\n/g, ' / ')); igual(P.partirCancion(s).partes.map(p => p.nombre + (p.rep > 1 ? ' x' + p.rep : '')), q, 'títulos al pegar: ' + s.replace(/\n/g, ' / ')); };
  los2('[Verso I]\nG\nuno\n[Interludio x2] ( Am F )\n[Chorus]\nC\ndos\n[Outro] x3', ['Estrofa 1', 'Inter x2', 'Coro', 'Final x3']);
  los2('[Coro]\nG\nuno\n[Refrain]\nC\ndos\n[Coro]\n[Refrain]', ['Coro', 'Refrain', 'Coro', 'Refrain']);
  los2('[Tag X3]\nG\nuno', ['Tag x3']);
  los2('[Estribillo]\nG\nuno\n[Coro]\nG\nuno', ['Coro', 'Coro']);
  los2('[Coro]\nG\nuno\n[Coro] (x2)\n[Puente] (x4)\nC\ndos', ['Coro', 'Coro x2', 'Puente x4']);
  igual([c5.v('Verso 1 x2', ['Estrofa 1']), c5.v('Refrain', ['Coro', 'Refrain']), c5.v('CORO', ['Coro'])], ['Estrofa 1 x2', 'Refrain', 'Coro'], 'título visto');
  const pares = s => convertirParrafos_(word('Inventada [G]\n' + s)).lineas.filter(l => l.t === 'pair')[0].segs;
  igual(pares('               G\nAleluya Dios mío')[1], ['G', 'Dios mío'], 'sílaba: casi en el medio de "D" e "i", al comienzo');
}

console.log(`${ok} pruebas bien, ${fallas} fallas`);
process.exit(fallas ? 1 : 0);
