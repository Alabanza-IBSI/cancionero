// v354: todo renglón de solo acordes que no entra baja cortado en una "|", también con una nota al final ("(Sube a E)"), con el cartel
// "↑ E" (acordes abajo) o al lado del título, en pantalla y en Pantalla libre. La impresión no cambia. Canción inventada.
// v355: solo la "|" corta; un guion nunca, ni en pantalla ni en la impresión: sin "|", el renglón queda entero y se desliza.
// CAPTURAS=<carpeta>. Correr: node pruebas/acordes-bajan.test.mjs
import { arrancar } from './app-comun.mjs';
const se = (v, tono) => ({ t: 'sec', v, tono }), bl = { t: 'blank' }, ch = v => ({ t: 'ch', v }), mix = (v, m) => ({ t: 'mix', v, ...m }), pr = (c, x) => ({ t: 'pair', segs: [[c, x]] });
const LARGO = 'B  |  E  C#m F#m  |  D#º G#4 G#7  |  C#m B  A  |  E/G#  F#m B4  B7';
const LINEAS = [se('Intro', 'Eb'), ch('Eb Ab  |  Fm7  Eb/G  Ab  |  Bb4 Eb Cm11  |  Ab Eb/G  Bb/F Bb Eb'), bl, se('Estrofa', 'Eb'), pr('Eb', 'Letra corta'), bl,
  se('Final', 'Eb'), mix('Eb Ab  |  Fm7  Eb/G  Ab  |  Bb4 Eb Cm11  |  Ab Eb/G  Bb/F (x2)'), bl, se('Inter', 'E'), mix(LARGO + ' (Sube a E)'), bl, se('Coro', 'E'), pr('E', 'Otra letra corta'), mix('E  |  A (suave)', { at: 'letra' })];
const S = { id: 'x', titulo: 'Canción inventada', interprete: 'Nadie', tono: 'Eb', tonos: ['Eb', 'E'], modulante: true, tonoOriginal: 'Eb', lineas: LINEAS, estado: 'oficial' };
const GUION = 'Eb - Ab - Fm7 - Eb/G – Ab - Bb4 - Eb - Cm11 – Ab - Eb/G - Bb/F - Bb - Eb - Ab - Bb', G = { ...S, id: 'g', titulo: 'Canción con guiones', lineas: [se('Intro', 'Eb'), ch(GUION), bl, se('Inter', 'Eb'), mix(GUION + ' (x2)'), bl, se('Final', 'Eb'), ch('Eb - Ab - Fm7 - Eb/G  |  ' + GUION + '  |  Ab - Bb')] };
const { ev, hasta, pausa, abrir, foto, pantalla, limpio, fin } = await arrancar(a => a === 'todo' ? { info: {}, canciones: [S, G], historial: [], reuniones: [], personas: ['Eva'] } : [], 'bajan');
const fallas = []; let bien = 0; const ok = (c, m) => { if (c) bien++; else fallas.push(m); };
const VER = `(() => { const L = document.querySelector('.lines'), lim = L.getBoundingClientRect().left + L.clientWidth;
  return { desliza: L.scrollWidth - L.clientWidth, fs: parseFloat(L.style.getPropertyValue('--fs')), r: [...L.querySelectorAll('.ch, .mix:not(.at)')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const f = [...e.textContent.split('\\n')];
    return { pasa: Math.round(g.getBoundingClientRect().right - lim), f, corta: f.slice(0, -1).every(x => x.trimEnd().endsWith('|')), sube: e.innerText.includes('Sube') }; }) }; })()`;
const mirar = async (n, cortes = true) => { const v = await ev(VER); ok(v.r.length === 3, n + ': renglones ' + v.r.length); ok(v.desliza <= 2, `${n}: se desliza ${v.desliza}`);
  v.r.forEach((x, i) => ok(x.pasa <= 1 && x.corta && !x.sube && (!cortes || x.f.length > 1), `${n} renglón ${i}: ${JSON.stringify(x)}`)); return v; };
try {
  for (const [w, osc] of [[375, false], [412, true]]) { const n = w + (osc ? '-oscuro' : '-claro'); await pantalla(w, osc); await limpio(); await abrir('#/cancion/x/m'); await hasta(`document.querySelectorAll('.lines .mix').length === 3`, 15000); await pausa(600);
    const v = await mirar(n); ok(v.fs > 11, `${n}: la letra quedó chica ${v.fs}`); await foto(n);
    await ev(`document.querySelector('#libre').click(); true`); await hasta(`document.body.classList.contains('libre')`); await pausa(500); await mirar(n + ' libre'); await foto(n + '-libre');
    await ev('history.back(); true'); await hasta(`!document.body.classList.contains('libre')`); await pausa(400);
    await pantalla(1200, osc); await pausa(600); const g = await mirar(n + ' ancho', false); ok(g.r.every(x => x.f.length === 1), n + ': al ensanchar vuelve a un renglón ' + JSON.stringify(g));
    ok(await ev(`document.querySelectorAll('.lines .mix .sube').length === 1`), n + ': la nota oculta se conserva'); await pantalla(w, osc); await pausa(600); await mirar(n + ' de vuelta'); }
  await ev(`document.querySelector('#pr').click(); true`); await hasta(`document.body.classList.contains('pcopia')`, 15000);
  ok(await ev(`(() => { const M = [...document.querySelectorAll('#print .mix:not(.at)')]; return M.length === 2 && M.every(m => m.dataset.orig == null && !m.textContent.includes('\\n')) && M[1].textContent.includes('(Sube a E)'); })()`), 'la impresión cambió');
  // Con guiones: los que no tienen "|" quedan enteros (se deslizan); el que tiene, corta solo en la "|" aunque el tramo no entre.
  for (const libre of [false, true]) { await pantalla(375, false); await abrir('#/cancion/g/m'); await hasta(`document.querySelectorAll('.lines .mix').length === 1`, 15000); await pausa(600);
    if (libre) { await ev(`document.querySelector('#libre').click(); true`); await hasta(`document.body.classList.contains('libre')`); await pausa(500); }
    const v = await ev(VER), n = 'guiones' + (libre ? ' libre' : ''); ok(v.r.length === 3 && v.desliza > 2, `${n}: ${JSON.stringify(v)}`);
    ok(v.r.slice(0, 2).every(x => x.f.length === 1), n + ': cortó en un guion ' + JSON.stringify(v.r)); ok(v.r[2].f.length === 3 && v.r[2].corta, n + ': con "|" ' + JSON.stringify(v.r[2])); await foto(n.replace(' ', '-'));
    if (libre) { await ev('history.back(); true'); await hasta(`!document.body.classList.contains('libre')`); await pausa(400); } }
  await ev(`document.querySelector('#pr').click(); true`); await hasta(`document.body.classList.contains('pcopia') && document.querySelectorAll('#print .ch').length === 2`, 15000);
  ok(await ev(`[...document.querySelectorAll('#print .ch')].every(e => e.textContent.split('\\n').slice(0, -1).every(x => x.trimEnd().endsWith('|')))`), 'la impresión cortó en un guion');
} catch (e) { fallas.push(String(e.stack || e)); }
await fin(); console.log(`acordes-bajan: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f.slice(0, 500))); if (fallas.length) process.exit(1);
