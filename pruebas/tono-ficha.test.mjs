// v358, a 375 px, con canciones inventadas: el tono anotado en la ficha manda en todos lados (C#, no Db), también en los acordes y en los
// selectores; la melodía se ve como una parte más, "[Melodía]" y sus notas (v361; no en Cantante); una sola novedad por canción; "//" nunca queda solo. CAPTURAS=<carpeta>.
// Correr: node pruebas/tono-ficha.test.mjs
import { arrancar } from './app-comun.mjs';
const se = (v, tono = 'G') => ({ t: 'sec', v, tono }), bl = { t: 'blank' }, ch = (v, m) => ({ t: 'ch', v, ...m }), mix = v => ({ t: 'mix', v }), par = (...segs) => ({ t: 'pair', segs });
const LARGA = 'Una letra inventada que sigue y sigue amén amén. //';
const LINEAS = [se('Intro x2'), ch('G  D/F#', { lado: true }), mix('[Melodía] E.., Eb, D'), bl, se('Coro'), par(['G', 'Un canto '], ['Bm7', 'de prueba']), par(['C', LARGA]), bl,
  se('Coro 2'), ...[...Array(8)].map((_, n) => par(['G', 'x'.repeat(n + 1) + ' ' + LARGA])), bl, se('Inter para subir a A'), ch('C  D')];
const S = (id, o) => ({ id, titulo: 'Canción inventada', interprete: 'Nadie', tono: 'G', tonos: ['G'], tonoOriginal: 'C#', lineas: LINEAS, estado: 'oficial', fuente: 'Canción inventada [G].docx', ...o });
const hace = h => new Date(Date.now() - h * 36e5).toISOString(), hoy = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const CANC = [S('x', { nov: { tipo: 'actualizada', f: hace(3) } }), S('x-2', { tono: 'D', tonos: ['D'], fuente: 'Canción inventada [D].docx', nov: { tipo: 'actualizada', f: hace(2) } }),
  S('o', { titulo: 'Canción inventada (Otra)', fuente: 'Canción inventada (Otra) [G].docx', tonoOriginal: 'G', nov: { tipo: 'actualizada', f: hace(4) } })];
const R = { id: 'r', fecha: hoy, nombre: 'Domingo', director: 'Eva', canciones: [{ pid: 'p', id: 'x', tono: 'Db', quien: 'Eva', arr: [] }], banda: [] };
const HIST = [{ f: '2026-01-04', c: 'Canción inventada', id: 'x', t: 'Db', q: 'Eva' }];
const { ev, hasta, pausa, abrir, foto, pantalla, limpio, sesion, txt, fin } = await arrancar(a => a === 'todo' ? { info: {}, canciones: CANC, historial: HIST, reuniones: [R], personas: ['Eva'] } : [], 'tonoficha');
const fallas = []; let bien = 0; const igual = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) bien++; else fallas.push(`${m}: ${x}, esperado ${y}`); };
const t = s => ev(`document.querySelector(${JSON.stringify(s)})?.innerText.replace(/\\s+/g, ' ').trim()`);
try {
  await pantalla(375, false); await limpio(); await sesion('duenio', { exp: 9999999999 });
  await abrir('#/'); await hasta(`!!document.querySelector('ul.nov')`, 15000); await foto('v358-inicio');
  igual((await txt('ul.nov li b')).sort(), ['Canción inventada', 'Canción inventada (Otra)'], 'novedades');
  igual(await t('.next-songs i'), 'C#', 'Inicio');
  const abre = await ev(`[...document.querySelectorAll('ul.nov a')].find(a => a.querySelector('b').textContent === 'Canción inventada').getAttribute('href').split('/').pop()`);
  await abrir('#/canciones'); await hasta(`document.querySelectorAll('.list .row .key').length > 1`, 15000);
  igual((await txt('.list .row .key')).includes('Db'), false, 'lista');
  await ev(`document.querySelector('.list .row').click(), true`); await hasta(`!!document.querySelector('.songhead .stamp-k')`);
  igual(await ev(`location.hash.split('/')[2]`), abre, 'la novedad abre la misma que la lista');
  igual(await t('.songhead .stamp-k'), 'C#', 'ficha'); await foto('v358-ficha');
  igual((await txt('.hist .kc')).every(x => x === 'C#'), true, 'historial de la ficha');
  await abrir('#/cancion/x/m'); await hasta(`document.querySelectorAll('.lines .pair').length > 5`, 15000); await pausa(400); await foto('v358-hoja');
  igual([await t('.stamp-k'), await t('#now')], ['C#', 'C#'], 'cuadrado y tono actual');
  igual(await t('.lines .sec.inl'), '[Intro] x2 C# G#/C', 'acordes al lado del título');
  igual([await t('.lines .melo .mt'), await t('.lines .melo .pair')], ['[Melodía]', 'A#.., A, G#'], 'melodía');
  igual(await ev(`[...document.querySelectorAll('.lines .pair b')].map(b => b.textContent).filter(Boolean).slice(0, 2)`), ['C#', 'E#m7'.replace('E#', 'F')], 'acordes con sostenidos');
  igual((await txt('.lines .sec')).some(x => x.includes('Inter para subir a D#') || x.includes('Inter para subir a Eb')), true, 'título con tono');
  const SOLA = `[...document.querySelectorAll('.lines .w')].filter(w => w.innerText.replace(/[^\\/]/g, '') === '//' && !/amén/.test(w.innerText)).length`;
  igual(await ev(SOLA), 0, '"//" separado de su palabra'); igual(await ev(`[...document.querySelectorAll('.lines .parte > .pair')].slice(1).every(p => /amén\\.\\s+\\/\\/$/.test(p.textContent.trim()))`), true, 'la letra con "//" completa');
  await ev(`document.querySelector('#up').click(), true`); await pausa(300); igual(await t('#now'), 'D', 'transportada');
  await abrir('#/cancion/x/c'); await hasta(`!!document.querySelector('.lines.singer')`, 15000); await pausa(300); igual(await ev(`/Melod/.test(document.querySelector('.lines').innerText)`), false, 'Cantante');
  await ev(`localStorage.setItem('cancionero.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('cancionero.prefs') || '{}'), modos: { r: 'm' } })), true`);
  await abrir('#/reunion/r'); await pausa(500); if (await ev(`!!document.querySelector('[data-mode="m"]')`)) await ev(`document.querySelector('[data-mode="m"]').click(), true`);
  await hasta(`!!document.querySelector('.setlist .key')`, 15000); igual(await t('.setlist .key'), 'C#', 'reunión'); await foto('v358-reunion');
  await ev(`document.querySelector('[data-o]').click(), true`); await hasta(`!!document.querySelector('.stamp-k')`); igual([await t('.stamp-k'), await t('.stamp-l')], ['C#', 'Reunión'], 'canción de la reunión');
} catch (e) { fallas.push(String(e.stack || e)); await foto('v358-error'); }
await fin(); console.log(`tono-ficha: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f.slice(0, 700))); if (fallas.length) process.exit(1);
