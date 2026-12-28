// v339, a 375 y 412 px. Pantalla libre: el pie fijo abajo de todo, con una canción corta y una larga, y sin "▶ Escuchar".
// Cantante: el cambio de tono con texto ("[Coro] (Sube a F)"), transportado y una sola vez; sin las indicaciones para músicos. Músico, con la flecha.
// Correr: node pruebas/sube-cantante.test.mjs
import { arrancar } from './app-comun.mjs';
import { conAcordes } from '../js/songs.js';
import { readFile } from 'node:fs/promises';
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
// La regla de la pantalla y la del PDF son la misma.
const cuerpo = (s, n) => (s.match(new RegExp(`const ${n} = (v => \\{[\\s\\S]*?\\r?\\n\\};)`)) || [])[1]?.replace(/\s+/g, ' ');
const LEE = f => readFile(new URL('../' + f, import.meta.url), 'utf8'), cA = cuerpo(await LEE('js/songs.js'), 'conAcordes');
ok(cA && cA === cuerpo(await LEE('motor/PdfReunion.js'), 'pdfConAcordes_'), 'conAcordes no es igual a pdfConAcordes_');
ok(!conAcordes('A ti canto, A ti canto') && conAcordes('Subida a F: (Bb/C C)') && conAcordes('(Solo D)') && !conAcordes('(Sube +2)'), 'conAcordes');
const se = (v, tono) => ({ t: 'sec', v, tono }), ly = v => ({ t: 'ly', v }), pr = (c, x) => ({ t: 'pair', segs: [[c, x]] }), bl = { t: 'blank' };
const CORTA = [se('Coro', 'D'), pr('D', 'Una letra corta')], LARGA = Array.from({ length: 9 }, (_, i) => [se('Estrofa ' + (i + 1), 'D'), pr('D', 'Un renglón inventado'), pr('G', 'y otro más'), pr('A', 'y uno más'), bl]).flat();
const CAMBIA = [se('Intro', 'D'), { t: 'ch', v: 'D G' }, bl, se('Estrofa', 'D'), pr('D', 'A ti canto, A ti canto'), ly('Subida a E: (A/B B)'), pr('', 'Melody : E.., Eb, Db, B'), pr('G', 'letra final'), bl,
  se('Coro 1', 'E'), ly('(Sube a E)'), pr('E', 'Coro inventado'), bl, se('Coro 2', 'F'), ly('(Sube)'), pr('F', 'Coro otra vez'), bl, se('Puente', 'F'), ly('(Sube +2)'), pr('F', 'Puente inventado'), bl, se('Final', 'D'), ly('(más suave)'), pr('D', 'Fin')];
const S = (id, titulo, lineas, mas) => ({ id, titulo, interprete: 'Grupo Inventado', bpm: 72, tono: 'D', tonos: ['D'], lineas, estado: 'oficial', link: 'https://youtu.be/aaaaaaaaaaa', ...mas });
const SONGS = [S('co', 'Canción corta', CORTA), S('la', 'Canción larga', LARGA), S('ca', 'Canción que cambia', CAMBIA, { tonos: ['D', 'E', 'F', 'D'], modulante: true, tonoOriginal: 'D' })];
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2030-01-03', director: 'Feli', canciones: SONGS.map((s, i) => ({ pid: 'p' + i, id: s.id, tono: i === 2 ? 'E' : 'D', quien: 'Feli', arr: [] })) }];
const A = await arrancar(a => a === 'todo' ? { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Feli'] } : /^(sesiones|avisos|pedidos|misNotas|misBorradores)$/.test(a) ? [] : null, 'sube');
const { ev, hasta, pausa, abrir, foto, pantalla, limpio } = A; let n = '';
const pie = () => ev(`(() => { const r = document.querySelector('.snav').getBoundingClientRect(); return [Math.round(r.height), Math.round(innerHeight - r.bottom)]; })()`);
const ve = s => ev(`!!document.querySelector(${JSON.stringify(s)})?.checkVisibility()`);
const partes = () => ev(`[...document.querySelectorAll('.lines .parte')].map(p => p.innerText.replace(/\\s+/g, ' ').trim())`);
try {
  for (const w of [375, 412]) for (const modo of ['m', 'c']) {
    n = `${w}-${modo}`; await pantalla(w, w === 412); await limpio(); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: '${modo}' } })); true`);
    for (const [i, cual] of [[0, 'corta'], [1, 'larga']]) {
      if (i) { await ev(`location.hash = '#/reunion/r1/1'; true`); } else await abrir('#/reunion/r1/0');
      await hasta(`document.querySelector('.title')?.textContent.includes('Canción ${cual}') && !!document.querySelector('#libre')`, 15000); await pausa(500);
      ok(await ev('innerWidth') === w, `${n}: ancho`); ok(await ve('.mesc'), `${n} ${cual}: en la vista normal falta Escuchar`);
      await ev(`document.querySelector('#libre').click(); true`); await hasta(`document.body.classList.contains('libre')`); await pausa(400);
      ok(await ev('document.documentElement.scrollHeight > innerHeight + 50') === (cual === 'larga'), `${n} ${cual}: no es ${cual}`);
      ok(!await ve('.mesc') && !await ve('[data-escuchar]'), `${n} ${cual}: se ve Escuchar`);
      for (const y of [0, 200, 99999]) { await ev(`scrollTo(0, ${y}); true`); await pausa(120); const p = await pie(); ok(p[0] === 24 && p[1] === 0, `${n} ${cual}: pie ${p} en ${y}`); }
      ok(await ev(`(() => { const L = [...document.querySelectorAll('.lines .parte')].pop().getBoundingClientRect(), p = document.querySelector('.snav').getBoundingClientRect(); return L.bottom <= p.top; })()`), `${n} ${cual}: el pie tapa el último renglón`);
      await ev('scrollTo(0, 0); true'); await pausa(120); await foto(`libre-${cual}-${n}`); await ev('history.back(); true'); await hasta(`!document.body.classList.contains('libre')`); await pausa(400);
    }
    for (const [h, t] of [['#/cancion/ca/' + modo, ['E', 'F', 'D']], ['#/reunion/r1/2', ['F#', 'G', 'E']]]) {
      await ev(`location.hash = '${h}'; true`); await hasta(`document.querySelector('.title')?.textContent.includes('que cambia') && !!document.querySelector('.lines .parte') && location.hash === '${h}'`); await pausa(500);
      const P = await partes(), fl = await ev(`document.querySelectorAll('.lines .modi').length`);
      if (modo === 'c') { const Q = ['[Intro]', '[Estrofa] A ti canto, A ti canto letra final', `[Coro 1] (Sube a ${t[0]}) Coro inventado`, `[Coro 2] (Sube a ${t[1]}) Coro otra vez`, '[Puente] (Sube +2) Puente inventado', `[Final] (más suave) (Baja a ${t[2]}) Fin`];
        ok(JSON.stringify(P) === JSON.stringify(Q) && fl === 0, `${n} ${h}: ${JSON.stringify(P)}`); }
      else ok(fl === 3 && P[1].includes('Subida a E') && P[1].includes('Melody') && P[3].includes('(Sube)') && !P.some(x => /\((Sube|Baja) a/.test(x)), `${n} ${h}: Músico cambió ${JSON.stringify(P)}`);
      await foto(`cambia-${h.includes('reunion') ? 'reunion' : 'suelta'}-${n}`);
    }
  }
} catch (e) { fallas.push(n + ': ' + e.message); } finally { await A.fin(); }
if (fallas.length) { console.log('sube-cantante: FALLA\n' + fallas.join('\n')); process.exit(1); }
console.log('sube-cantante: ok (375/412, corta y larga, Músico y Cantante)'); process.exit(0);
