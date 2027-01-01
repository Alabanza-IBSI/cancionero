// Pruebas del cálculo de tonos por parte (js/music.js → tonosDelItem). Casos de SPEC §7.
// Correr:  node pruebas/tonos.test.mjs [cancionero.json]
// Con un cancionero completo (respuesta de a=canciones del motor), además compara la secuencia de
// tonos con tonosTocados_ de motor/Tonos.js en todas las canciones modulantes, con arreglos al azar.
import fs from 'node:fs';
import vm from 'node:vm';
import { tonosDelItem, transposer, keyAt, tituloTransportado } from '../js/music.js';
import { blocksOf, defArr, contenidoDe, variantesDe, mismoOrden, ordenCambiado } from '../js/songs.js';

const dir = new URL('.', import.meta.url);
const SONGS = JSON.parse(fs.readFileSync(new URL('canciones-prueba.json', dir), 'utf8'));
let fallas = 0, ok = 0;
const igual = (a, b, msg) => {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) ok++; else { fallas++; console.log('✗ ' + msg + '\n    esperado ' + y + '\n    obtenido ' + x); }
};

// Motor (Apps Script) cargado en Node, para comparar con lo que anota el Registro.
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../motor/Tonos.js', dir), 'utf8') + ';this.tonosTocados_ = tonosTocados_;', ctx);
const motor = (item, songs) => ctx.tonosTocados_(JSON.parse(JSON.stringify(item)), songs).map(x => x.tonos);

/** Arreglo base con el tono de cada parte que no es transición. */
const conTonos = (s, tonos) => { let k = 0; return defArr(s).map(e => {
  const b = blocksOf(s)[e.src]; return b && b.sec && b.sec.transicion ? e : { ...e, tono: tonos[k++] }; }); };
const tonosPartes = r => r.partes.filter(p => !p.transicion).map(p => p.tono);
const parte = (r, s, re) => r.partes.find(p => re.test(blocksOf(s)[p.src].label));
/** Acordes puente de la parte (entre paréntesis), transportados como los mostraría la vista; null si se ocultan. */
const puente = (r, s, re) => {
  const p = parte(r, s, re), l = blocksOf(s)[p.src].lines.find(x => x.puente);
  if (!l || !p.puente.ver) return null;
  const T = transposer({ tono: p.puente.escrito }, p.puente.sh, 0);
  const cs = l.segs.map(x => x[0]).filter(Boolean), k = cs.findIndex(c => c.startsWith('('));
  // Sin transporte (sh = 0), tal como está escrito.
  return cs.slice(k).map(c => c === '-' || !p.puente.sh ? c : T.chord(c)).join(' ').replace('( ', '(');
};

// ---------- "Hay poder [G-Ab-A-Bb-C]" ----------
{
  const s = SONGS['hay-poder-2'], songs = { [s.id]: s }, base = { id: s.id, quien: 'X' };
  // Modulante, original
  let item = { ...base, tono: 'G', arr: defArr(s) }, r = tonosDelItem(item, songs);
  igual(tonosPartes(r), ['G', 'Ab', 'A', 'Bb', 'Bb', 'C'], 'Hay poder original: tonos por parte');
  igual(r.secuencias[0].tonos, ['G', 'Ab', 'A', 'Bb', 'C'], 'Hay poder original: registro');
  igual(motor(item, songs), [r.secuencias[0].tonos], 'Hay poder original: igual que el motor');
  igual([/1er/, /ESTROFA 1/, /2da/, /3ra/].map(re => puente(r, s, re)), ['(Eb)', '(E)', '(F)', '(G)'], 'Hay poder original: puentes tal como están escritos');
  igual(r.partes.every(p => p.puente.ver), true, 'Hay poder original: los ( ) se ven siempre');
  igual(r.partes.map(p => p.indicador && p.indicador.texto).filter(Boolean), ['↑ Ab (+½)', '↑ A (+½)', '↑ Bb (+½)', '↑ C (+1)'], 'Hay poder original: indicadores');

  // Modulante con solo 2 subidas: G, =, =, +½, =, +½
  item = { ...base, tono: 'G', arr: conTonos(s, ['G', 'G', 'G', 'Ab', 'Ab', 'A']) }; r = tonosDelItem(item, songs);
  igual(tonosPartes(r), ['G', 'G', 'G', 'Ab', 'Ab', 'A'], 'Hay poder 2 subidas: tonos por parte');
  igual([/1er/, /ESTROFA 1/].map(re => puente(r, s, re)), ['(Eb)', '(Eb)'], 'Hay poder 2 subidas: los ( ) de Coro 1ª y Estrofa 1 se ven, transportados con su parte');
  igual(puente(r, s, /2da/), '(Eb)', 'Hay poder 2 subidas: (F) de Coro 2ª, que pasa de A a G → (Eb)');
  igual(puente(r, s, /3ra/), '(F)', 'Hay poder 2 subidas: (G) de Coro 3ª, que pasa de Bb a Ab → (F)');
  igual(r.secuencias[0].tonos, ['G', 'Ab', 'A'], 'Hay poder 2 subidas: registro');
  igual(motor(item, songs), [r.secuencias[0].tonos], 'Hay poder 2 subidas: igual que el motor');
  item.arr = item.arr.map((e, i) => i === 0 ? { ...e, mostrar: true } : e); r = tonosDelItem(item, songs);
  igual(puente(r, s, /1er/), '(Eb)', 'Hay poder 2 subidas: "Mostrar igual" no cambia los ( )');

  // Un solo tono (G)
  item = { ...base, tono: 'G', modulante: false, arr: defArr(s) }; r = tonosDelItem(item, songs);
  igual(tonosPartes(r), ['G', 'G', 'G', 'G', 'G', 'G'], 'Hay poder un solo tono: todo en G');
  igual([/1er/, /ESTROFA 1/, /2da/, /3ra/].map(re => puente(r, s, re)), ['(Eb)', '(Eb)', '(Eb)', '(E)'], 'Hay poder un solo tono: los ( ) se ven, en G');
  igual(r.partes.map(p => p.sh), [0, -1, -2, -3, -3, -5], 'Hay poder un solo tono: transporte de cada parte a G');
  igual(r.secuencias[0].tonos, ['G'], 'Hay poder un solo tono: registro');
  igual(motor(item, songs), [r.secuencias[0].tonos], 'Hay poder un solo tono: igual que el motor');
}

// ---------- "Al estar aquí [F# - A]" ----------
{
  const s = SONGS['al-estar-aqui'], songs = { [s.id]: s }, base = { id: s.id, quien: 'X' };
  const inter = r => r.partes.find(p => p.transicion);
  // Modulante, original
  let item = { ...base, tono: 'F#', arr: defArr(s) }, r = tonosDelItem(item, songs);
  igual(r.secuencias[0].tonos, ['F#', 'A', 'F#', 'A', 'F#'], 'Al estar aquí original: registro');
  igual(motor(item, songs), [r.secuencias[0].tonos], 'Al estar aquí original: igual que el motor');
  igual(puente(r, s, /^Verso 1$/), '(D/F# - E/Ab)', 'Al estar aquí original: puente del Verso 1 tal como está escrito');
  igual([inter(r).ver, inter(r).sh], [true, 0], 'Al estar aquí original: "Inter para subir a A" con sus acordes originales');
  igual(parte(r, s, /^Verso 2$/).indicador.texto, '↑ A (+1½)', 'Al estar aquí original: "↑ A (+1½)" en el Verso 2');
  igual(parte(r, s, /^Final$/).indicador.texto, '↓ F# (−1½)', 'Al estar aquí original: "↓ F# (−1½)" al entrar al Final');

  // Un solo tono (F#)
  item = { ...base, tono: 'F#', modulante: false, arr: defArr(s) }; r = tonosDelItem(item, songs);
  igual([...new Set(tonosPartes(r))], ['F#'], 'Al estar aquí un solo tono: todo en F#');
  igual([inter(r).ver, puente(r, s, /^Verso 1$/)], [false, '(D/F# - E/Ab)'], 'Al estar aquí un solo tono: Inter oculta; el ( ) del Verso 1 se ve');
  igual(r.secuencias[0].tonos, ['F#'], 'Al estar aquí un solo tono: registro');
  igual(motor(item, songs), [r.secuencias[0].tonos], 'Al estar aquí un solo tono: igual que el motor');
  item.arr = item.arr.map(e => (blocksOf(s)[e.src].sec || {}).transicion ? { ...e, mostrar: true } : e); r = tonosDelItem(item, songs);
  igual(inter(r).ver, true, 'Al estar aquí un solo tono: "Mostrar igual" muestra la Inter');

  // Modulante, inicio en G (+½)
  item = { ...base, tono: 'G', arr: defArr(s) }; r = tonosDelItem(item, songs);
  igual(r.secuencias[0].tonos, ['G', 'Bb', 'G', 'Bb', 'G'], 'Al estar aquí en G: registro');
  igual(motor(item, songs), [r.secuencias[0].tonos], 'Al estar aquí en G: igual que el motor');
  igual(puente(r, s, /^Verso 1$/), '(Eb/G - F/A)', 'Al estar aquí en G: puente del Verso 1 → (Eb/G - F/A)');
  igual([inter(r).tono, inter(r).sh], ['Bb', 1], 'Al estar aquí en G: Inter transportada al destino Bb');
}

// ---------- Medley ----------
{
  const a = SONGS['hay-poder-2'], b = SONGS['al-estar-aqui'], songs = { [a.id]: a, [b.id]: b };
  const item = { tipo: 'medley', tono: 'G', quien: 'X', canciones: [{ id: a.id }, { id: b.id, quien: 'Y' }], arr: [] };
  const r = tonosDelItem(item, songs);
  igual(r.modulante, true, 'Medley: siempre Modulante');
  igual(r.secuencias.map(x => [x.id, x.quien]), [[a.id, 'X'], [b.id, 'Y']], 'Medley: una secuencia por canción, con quién dirigió');
  item.arr = [].concat(...[a, b].map(s => defArr(s).map(e => ({ ...e, cancion: s.id }))));
  igual(motor(item, songs), r.secuencias.map(x => x.tonos), 'Medley: igual que el motor');
}

// ---------- [ ] (modular) y { } (repetir): "Quiero llenar" ----------
{
  const s = SONGS['quiero-llenar'], songs = { [s.id]: s }, base = { id: s.id, quien: 'X', tono: 'D' };
  const vis = r => r.partes.map(p => [p.modula.ver, p.repite.ver]);
  let r = tonosDelItem({ ...base, arr: defArr(s) }, songs);
  igual(vis(r), [[false, true], [true, false], [true, false], [true, false], [true, true]], 'Quiero llenar modulante: [ ] antes de subir, { } ocultos; en la última, los dos');
  r = tonosDelItem({ ...base, modulante: false, arr: defArr(s) }, songs);
  igual(vis(r), [[false, true], [false, true], [false, true], [false, true], [false, true]], 'Quiero llenar un solo tono: [ ] ocultos siempre (también en la última), { } visibles');
}

// ---------- # o b: sin transporte, tal como está escrito; con transporte, según el tono de destino ----------
{
  const t = (k, sh) => transposer({ tono: k }, sh, 0);
  igual([t('A', 0).key, t('A', 0).chord('Bb'), t('A', 0).chord('G#m'), t('F#', 0).key, t('F#', 0).chord('Gb/Bb')], ['A', 'Bb', 'G#m', 'F#', 'Gb/Bb'], 'Sin transporte: acordes y tono tal como están escritos');
  igual([t('E', 2).key, t('C', 6).key, t('Ab', -2).key, keyAt({ tono: 'B' }, 7)], ['F#', 'F#', 'F#', 'F#'], 'Con transporte: F#, nunca Gb');
  igual(['A', 'C#m', 'D', 'E', 'Ab', 'Bb', 'F', 'C', 'D#'].map(t('G', 2).chord).slice(), ['B', 'D#m', 'E', 'F#', 'Bb', 'C', 'G', 'D', 'F'], 'G → A: diatónicos con #, prestados con b (Bb = bII, C = bIII, F = bVI, G = bVII)');
  igual(['F', 'Bb', 'C/E', 'Eb', 'Db'].map(t('F', 1).chord), ['F#', 'B', 'C#/E#'.replace('E#', 'F'), 'E', 'D'], 'F → F#: con #');
  igual(['E', 'A', 'B7', 'C#m', 'F#m'].map(t('E', 1).chord), ['F', 'Bb', 'C7', 'Dm', 'Gm'], 'E → F: con b');
}

// ---------- Bloque que solo trae "(Baja a F#)" repite el anterior con el mismo nombre ----------
{
  const s = { id: 'x', tono: 'F#', lineas: [
    { t: 'sec', v: 'Verso 1', tono: 'F#' }, { t: 'pair', segs: [['F#', 'Te adoro']] },
    { t: 'sec', v: 'Verso 2', tono: 'A' }, { t: 'ly', v: '(Sube a A)' }, { t: 'pair', segs: [['A', 'Otra letra']] },
    { t: 'sec', v: 'Verso 1', tono: 'F#' }, { t: 'ly', v: '(Baja a F#)' }, { t: 'blank' } ] };
  igual([0, 1, 2].map(i => contenidoDe(s, i).id), [0, 1, 0], 'Solo "(Baja a F#)": repite el Verso 1 anterior; los demás se muestran a sí mismos');
  // "Al estar aquí": el segundo Verso 1 trae "(Baja a F#)" y además un renglón propio, así que no es una repetición.
  const a = SONGS['al-estar-aqui'], v1 = blocksOf(a).filter(b => b.label === 'Verso 1');
  igual(contenidoDe(a, v1[1].id).id, v1[1].id, 'Al estar aquí: el segundo Verso 1 (indicación + un renglón) se muestra a sí mismo');
}

// ---------- arr vacío = versión base (app y motor iguales) ----------
{
  const a = SONGS['al-estar-aqui'], b = SONGS['hay-poder-2'], songs = { [a.id]: a, [b.id]: b };
  let item = { id: a.id, quien: 'X', tono: 'G', arr: [] };
  igual(motor(item, songs), tonosDelItem(item, songs).secuencias.map(x => x.tonos), 'arr vacío: igual que el motor');
  item = { tipo: 'medley', tono: 'A', quien: 'X', canciones: [{ id: b.id }, { id: a.id }], arr: [] };
  igual(motor(item, songs), tonosDelItem(item, songs).secuencias.map(x => x.tonos), 'Medley con arr vacío: igual que el motor');
}

// ---------- Títulos que nombran un tono ----------
igual(['Inter para subir a A', 'Coro (Sube a A)', 'BAJA AL F#', 'Coro (baja a Am)', 'Subir a Dios', 'Coro'].map(t => tituloTransportado(t, 1)),
  ['Inter para subir a Bb', 'Coro (Sube a Bb)', 'BAJA AL G', 'Coro (baja a Bbm)', 'Subir a Dios', 'Coro'], 'Título con tono: se transporta');
{
  const s = SONGS['al-estar-aqui'], songs = { [s.id]: s };
  const R = tonosDelItem({ id: s.id, tono: 'G', modulante: true, arr: [] }, songs);
  const k = R.arr.findIndex(e => /inter para subir/i.test(e.label));
  igual(tituloTransportado(R.arr[k].label, R.partes[k].sh), 'Inter para subir a Bb', 'Al estar aquí en G: "Inter para subir a Bb"');
}

// ---------- Variantes de una parte ----------
// Los coros de "Hay poder" son los mismos acordes en otro tono (con "(C - G)" de paso y un puente final que
// cambia según el destino): no son variantes.
{
  const h = SONGS['hay-poder-2'];
  const coros = blocksOf(h).filter(b => b.has && /coro/i.test(b.label));
  igual(coros.map(b => variantesDe(h, b.id).length), coros.map(() => 0), 'Hay poder: los coros en otro tono no son variantes');
}

// ---------- Título con barra: "C/D - Eb" son tres tonos (no un acorde con bajo) ----------
{
  const c2 = vm.createContext({}); vm.runInContext(fs.readFileSync(new URL('../motor/Tonos.js', dir), 'utf8') + ';this.s = secuenciaTitulo_;', c2);
  igual([...c2.s('C/D - Eb')], ['C', 'D', 'Eb'], 'Te alabaré [C/D - Eb]: la barra separa tonos');
  igual([...c2.s('E-F')], ['E', 'F'], 'For the Lord is Good [E-F]');
}

// ---------- Comparación con el motor en todo el cancionero (opcional) ----------
if (process.argv[2]) {
  let todo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); todo = todo.data || todo;
  const by = Object.fromEntries(todo.map(s => [s.id, s]));
  const TON = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  let n = 0, dif = 0, rnd = 1;
  const azar = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  todo.filter(s => s.modulante).forEach(s => {
    for (let v = 0; v < 20; v++) {
      const arr = defArr(s).map(e => azar() < .3 ? { ...e, tono: TON[Math.floor(azar() * 12)] } : e).filter(() => azar() < .9);
      const item = { id: s.id, quien: 'X', tono: TON[Math.floor(azar() * 12)], modulante: v % 5 ? undefined : false, arr };
      const x = tonosDelItem(item, by).secuencias.map(q => q.tonos), y = motor(item, by);
      n++; if (JSON.stringify(x) !== JSON.stringify(y)) { dif++; if (dif <= 5) console.log('≠ motor', s.id, JSON.stringify(x), JSON.stringify(y)); }
    }
  });
  igual(dif, 0, `Cancionero completo: ${n} arreglos al azar iguales al motor`);
  console.log(`(${n} arreglos al azar comparados con el motor)`);
}

// Tono sugerido al cargar una canción (sugerirTono, js/music.js): con todos los acordes, no solo el primero.
{
  const { sugerirTono } = await import('../js/music.js');
  // v365: lo que va al Registro, igual en el motor y en la app.
  const { itemsPlanos } = await import('../js/songs.js'), c6 = vm.createContext({});
  vm.runInContext(fs.readFileSync(new URL('../motor/Tonos.js', dir), 'utf8') + ';this.f = (it, S) => tonosTocados_(it, S).map(t => tonoRegistro_(it, t, S));', c6);
  const L = ['F#', 'A', 'F#', 'A', 'F#'].map((tono, i) => [{ t: 'sec', v: 'Parte ' + i, tono }, { t: 'ly', v: 'letra ' + i }]).flat(), Sg = { a: { id: 'a', tono: 'F#', modulante: true, fuente: 'Una [F# - A].docx', lineas: L }, b: { id: 'b', tono: 'C', fuente: 'Dos [C].docx', lineas: [{ t: 'ly', v: 'x' }] }, c: { id: 'c', tono: 'F#', modulante: true, fuente: 'carga', lineas: L } };
  const arr = defArr(Sg.a), reg = (it, q, n) => { igual(Array.from(c6.f(it, Sg)), q, 'Registro, motor: ' + n); igual(itemsPlanos({ canciones: [it] }, i => Sg[i]).map(x => x.tono), q, 'Registro, app: ' + n); };
  reg({ id: 'a' }, ['F# - A'], 'los tonos del título'); reg({ id: 'a', tono: 'G' }, ['G - Bb'], 'en otro tono'); reg({ id: 'a', modulante: false }, ['F#'], 'sin modular');
  reg({ id: 'a', arr: arr.map((p, i) => i === 1 ? { ...p, tono: 'G' } : p) }, ['F#→G→E→G→E'], 'con un tono propio, los que se tocaron'); reg({ id: 'a', arr: [arr[0], arr[2]] }, ['F#'], 'sin las partes que suben');
  reg({ id: 'b', tono: 'D' }, ['D'], 'un solo tono'); reg({ id: 'c' }, ['F#→A→F#→A→F#'], 'sin Word');
  reg({ tipo: 'medley', tono: 'F#', canciones: [{ id: 'a' }, { id: 'b' }] }, ['F#→A→F#→A→F#', 'F#'], 'medley, como siempre');
  // v365: el bajo, con el nombre que le toca según la raíz.
  igual(['E/Gb', 'C#/Eb', 'B/Eb', 'Cdim/Gb', 'D/F#', 'C#/F', 'Faug/C#', 'A/Bb', 'G/B'].map(transposer({ tono: 'C' }, 0, 0).chord), ['E/F#', 'C#/D#', 'B/D#', 'Cdim/Gb', 'D/F#', 'C#/F', 'Faug/C#', 'A/Bb', 'G/B'], 'bajo, en el tono original');
  igual([transposer({ tono: 'Ab' }, 3, 0).chord('Db/Eb'), transposer({ tono: 'F' }, 0, 1).chord('E/Gb')], ['E/F#', 'Mi/Fa#'], 'bajo, al transponer y en Do Re Mi');
  const sug = p => { const r = sugerirTono(p); return r && r.secuencia.join('→'); };
  igual(sug(['Em  C  G  D', 'C  D  G  Em', 'C  D  G']), 'G', 'sugerido: arranca en Em, está en G');
  igual(sug(['Am  F  C  G', 'F  G  C']), 'C', 'sugerido: vi-IV-I-V termina en C');
  igual(sug(['Am  Dm  E  Am', 'F  G  E  Am']), 'Am', 'sugerido: menor con dominante mayor');
  igual(sug(['D  A/C#  Bm  G', 'G  A  D']), 'D', 'sugerido: D con bajos');
  igual(sug(['G  C  D  G', 'C  D  G', 'A  D  E  A', 'D  E  A']), 'G→A', 'sugerido: modula de G a A');
  // "Cara a cara" pegada medio tono abajo: D y el interludio sube a Eb. Todos los acordes juntos daban G (ninguno de los dos).
  igual(sug(['D  G  Em7  D/F#  G  A4  D  Bm11  G  D/F#  A/E  A  D',
             'D D2 D Bm7(11) B7 Em7 C#º F#4 F#7 Bm A G D/F# Em7 A4 A7(4) D D2 D Bm7(11) B7 Em7 C# F#4 F#7 Bm A G D/F# Em7 A4 A7',
             'Em7 A F#m Fº Em7 F#7 Bm7 G A/G F#4 F#7 Bm7 G D/F# Em7 D/A A4 A7 Em7 A F#m Fº Em7 F#7 Bm7 A G A/G F#4 F#7 Bm7 G D/F# Em7 A4 D7M D',
             'Bb Eb Cm Fm Dº G4 G7 Cm Bb Ab Eb/G Fm Bb4 Bb7',
             'Eb Cm C7 Fm Dm7(b5) G4 G7 Cm Bb Ab Eb/G Fm Bb4 Bb',
             'Fm Bb7 Gm Gbº Fm G7 Cm Bb Ab Bb/Ab G4 G Cm Ab Eb/G Fm Eb7M/Bb Bb4 Bb7 Fm Bb Gm Gbº Fm G7 Cm Bb Ab Bb/Ab G4 G Cm Ab Eb/G Cm Bb Bb7 Eb',
             'Ab Bb/Ab G4 G Cm Ab Eb/G Cm Bb Bb7 Eb']), 'D→Eb', 'sugerido: arranca en D y modula a Eb (Cara a cara)');
  igual(sug(['G  (Em)  C  D  G']), 'G', 'sugerido: los opcionales entre paréntesis no cuentan');
  igual(sug(['', 'sin acordes']), null, 'sugerido: sin acordes, nada');
}

// Aviso antes de guardar en el Word (04-12-2026): los 3 casos de PRUEBA que el Word no guarda tal cual.
{
  const { cambiosAlGuardar: cg } = await import('../js/texto.js');
  igual(cg([{ t: 'ly', v: 'Coro' }]).length, 1, 'aviso Word: "Coro" como letra');
  igual(cg([{ t: 'ch', v: 'Dios de B' }]).length, 1, 'aviso Word: acordes que se leen como letra');
  // Desde el 08-12-2026 "/B-E-F#-G#m-F#-B/" (Dios de promesas) se lee como acordes: ya no avisa.
  igual(cg([{ t: 'ch', v: '/B-E-F#-G#m-F#-B/' }]).length, 0, 'aviso Word: acordes entre barras ya no avisan');
  const { chordy: cy } = await import('../js/texto.js');
  igual([cy('/B-E-F#-G#m-F#-B/'), cy('//G - D//'), cy('/Dios/'), cy('y/o'), cy('G/B  D')], [true, true, false, false, true], 'acordes entre barras y con guiones');
  igual(transposer({ tono: 'B' }, 2, 0).line('/B-E-F#-G#m-F#-B/', false), '/Db-Gb-Ab-Bbm-Ab-Db/', 'transporta acordes entre barras, sin tocar barras ni guiones');
  igual(cg([{ t: 'ch', v: 'B  A' }, { t: 'ly', v: 'siempre' }]).length, 1, 'aviso Word: acordes sobre una letra suelta');
  igual(cg([{ t: 'ly', v: 'Coronado' }, { t: 'ch', v: 'B  A' }, { t: 'blank' }]).length, 0, 'aviso Word: renglones normales');
}

// v202: "orden modificado" solo por orden o estructura; corregir letra/acordes o poner tonos no lo dispara.
for (const s of Object.values(SONGS).filter(x => defArr(x).length > 1).slice(0, 20)) {
  const d = defArr(s);
  igual(mismoOrden(s, d.map((e, j) => ({ ...e, pid: 'p' + j, lineas: [{ t: 'ly', v: 'corregida' }], editado: true, cambios: 1 }))), true, 'corrección no cambia el orden: ' + s.id);
  igual(mismoOrden(s, d.map(e => ({ ...e, tono: 'A' }))), true, 'tonos no cambian el orden: ' + s.id);
  igual(mismoOrden(s, [d[1], d[0], ...d.slice(2)]), false, 'otro orden: ' + s.id);
  igual(mismoOrden(s, d.slice(1)), false, 'parte quitada: ' + s.id);
  igual(mismoOrden(s, [...d, d[0]]), false, 'parte repetida: ' + s.id);
  igual(mismoOrden(s, [...d, { src: 'x', label: 'Nueva', nueva: true }]), false, 'parte agregada: ' + s.id);
}

// v206: "orden modificado" solo a propósito; la reunión se adapta al Word nuevo (motor arrAlDia_).
{
  { const c = vm.createContext({}); vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') + '\n' + fs.readFileSync(new URL('../motor/Tonos.js', dir), 'utf8') + ';this.f = arrAlDia_;', c);
    const s = { lineas: [{ t: 'sec', v: 'Estrofa 1' }, { t: 'ly', v: 'a' }, { t: 'sec', v: 'Coro' }, { t: 'ly', v: 'b' }] };   // v365: reunión de antes, con orden propio y una parte nueva
    igual(c.f(s, [{ src: 1, label: 'Coro', rep: 2 }, { src: 0, label: 'Verso 1', rep: 1 }, { nueva: true, label: 'Interludio' }], true), [{ src: 1, label: 'Coro', rep: 2 }, { src: 0, label: 'Estrofa 1', rep: 1 }, { nueva: true, label: 'Inter' }], 'reunión de antes: títulos con su equivalencia, cada parte en su lugar'); }
  const c3 = vm.createContext({}); vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') + '\n' + fs.readFileSync(new URL('../motor/Tonos.js', dir), 'utf8') + ';this.f = arrAlDia_;', c3);
  const AL = (song, arr, propio) => JSON.parse(JSON.stringify(c3.f(song, arr, propio)));
  const W = secs => ({ id: 'w', lineas: [].concat(...secs.map(x => x.endsWith('*') ? [{ t: 'sec', v: x.slice(0, -1) }] : [{ t: 'sec', v: x }, { t: 'ch', v: 'C G' }])) });
  const viejo = W(['Intro', 'Verso 1', 'Coro', 'Inter', 'Verso 2', 'Coro*', 'Inter*']);
  const nuevo = W(['Intro', 'Estrofa 1', 'Coro', 'Inter 1', 'Estrofa 2', 'Coro*', 'Inter 1*']);
  const arr0 = defArr(viejo).map((e, j) => ({ ...e, pid: 'p' + j }));
  // Lo harás otra vez: partes renombradas en el Word (Verso → Estrofa, Inter → Inter 1); misma estructura
  igual(ordenCambiado(nuevo, { arr: arr0 }), false, 'renombrar partes en el Word: sin aviso (reunión de antes)');
  igual(AL(nuevo, arr0).map(e => e.label).join('|'), 'Intro|Estrofa 1|Coro|Inter 1|Estrofa 2|Coro|Inter 1', 'la reunión toma los nombres del Word nuevo');
  igual(AL(nuevo, arr0).map(e => e.pid).join(','), arr0.map(e => e.pid).join(','), 'conserva los pid (acordes corregidos)');
  // Corrección de letra/acordes: sin aviso
  igual(ordenCambiado(viejo, { ordenPropio: false, arr: arr0.map(e => ({ ...e, lineas: [{ t: 'ch', v: 'D' }] })) }), false, 'corregir acordes: sin aviso');
  // Word con [Final] agregado después: sin aviso y la reunión lo suma
  const conFinal = W(['Intro', 'Verso 1', 'Coro', 'Inter', 'Verso 2', 'Coro*', 'Inter*', 'Final']);
  const f = AL(conFinal, arr0, false);
  igual(f.map(e => e.label).join('|'), 'Intro|Verso 1|Coro|Inter|Verso 2|Coro|Inter|Final', 'Word con [Final]: la reunión lo suma');
  igual(ordenCambiado(conFinal, { ordenPropio: false, arr: f }), false, 'Word con [Final]: sin aviso');
  // Orden cambiado a propósito: aviso y no se toca
  const mov = [arr0[0], arr0[2], arr0[1], ...arr0.slice(3)];
  igual(ordenCambiado(viejo, { ordenPropio: true, arr: mov }), true, 'orden cambiado a propósito: aviso');
  igual(ordenCambiado(viejo, { arr: mov }), true, 'reunión de antes con otro orden: aviso');
  igual(AL(conFinal, mov, true).length, mov.length, 'orden propio: no se adapta al Word');
  igual(ordenCambiado(viejo, { ordenPropio: true, arr: [...arr0, arr0[2]] }), true, 'parte repetida: aviso');
  igual(ordenCambiado(viejo, { ordenPropio: true, arr: arr0.slice(1) }), true, 'parte quitada: aviso');
  // Lo harás otra vez: la reunión guardó la posición de la repetición (src 6); en el Word nuevo es solo el título (remite a la 3)
  const conCont = W(['Intro', 'Verso 1', 'Coro', 'Inter', 'Verso 2', 'Coro*', 'Inter']);
  const arrG = defArr(conCont).map((e, j) => ({ ...e, pid: 'p' + j }));
  igual(arrG[6].src, 6, 'la reunión guardó src 6');
  igual(ordenCambiado(nuevo, { arr: arrG }), false, 'parte que pasó a ser solo título en el Word: sin aviso');
  igual(AL(nuevo, arrG).map(e => e.label + ':' + e.src).join('|'), 'Intro:0|Estrofa 1:1|Coro:2|Inter 1:3|Estrofa 2:4|Coro:2|Inter 1:3', 'y se adapta al Word nuevo');
  // v216, Alabaré al Señor: el Word suma "x2" (Inter 2 x2, Coro x2) y renombra Inter → Inter 1; la reunión de antes lo toma.
  const alaV = W(['Intro', 'Coro', 'Inter', 'Estrofa', 'Coro*', 'Inter*', 'Inter 2', 'Coro*']);
  const alaN = W(['Intro', 'Coro', 'Inter 1', 'Estrofa', 'Coro*', 'Inter 1*', 'Inter 2 x2', 'Coro x2*']);
  const arrA = defArr(alaV).map((e, j) => ({ ...e, pid: 'a' + j }));
  igual(AL(alaN, arrA).map(e => e.label + 'x' + e.rep).join('|'), defArr(alaN).map(e => e.label + 'x' + e.rep).join('|'), 'Word con x2 y nombres nuevos: la reunión de antes lo toma');
  igual(AL(alaN, mov.length ? arrA.slice().reverse() : arrA).length, arrA.length, 'otro orden: se conserva');
}

console.log(`${ok} pruebas bien, ${fallas} fallas`);
process.exit(fallas ? 1 : 0);
