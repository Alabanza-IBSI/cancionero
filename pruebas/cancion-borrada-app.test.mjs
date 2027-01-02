// v369: una canción de la reunión que se borró y no quedó en otra versión se ve en su lugar, "Esta canción fue borrada": en la reunión (con su número, no se
// abre), en Editar (se mueve y se quita) y en el Inicio; el pie de las otras cuenta igual que la lista. Un medley que todavía se abre sigue con el aviso de
// arriba. 375 y 412, claro y oscuro. Motor simulado, canciones inventadas. Correr: node pruebas/cancion-borrada-app.test.mjs
import { arrancar } from './app-comun.mjs';
const S = (id, titulo) => ({ id, titulo, tono: 'G', lineas: [{ t: 'sec', v: 'Coro' }, { t: 'pair', segs: [['G', 'Letra de ' + titulo]] }] });
const REU = { id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Ana', canciones: [{ pid: 'a', id: 's1', tono: 'G', quien: 'Ana', arr: [] }, { pid: 'b', id: 'borrada-1', tono: 'A', quien: 'Ana', arr: [] },
  { pid: 'n', nota: 'Una nota' }, { pid: 'c', id: 's2', tono: 'G', quien: 'Ana', arr: [] }, { pid: 'm', tipo: 'medley', nombre: 'Uno + Ida', tono: 'G', quien: 'Ana', canciones: [{ id: 's1' }, { id: 'borrada-2' }], arr: [] }] };
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: [S('s1', 'Uno'), S('s2', 'Dos')], historial: [], personas: ['Ana'], reuniones: [REU] }
  : a === 'verificarClave' ? true : /^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a) ? [] : {};
const { limpio, ev, hasta, abrir, pantalla, foto, fin, txt, pausa } = await arrancar(motor, 'cancion-borrada');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, T = 'Esta canción fue borrada';
const tocar = async s => { await hasta(`!!document.querySelector(${JSON.stringify(s)})`); await ev(`document.querySelector(${JSON.stringify(s)}).click(), true`); };
try {
  await limpio(); await ev(`localStorage.setItem('cancionero.vistos', JSON.stringify({ 'borrada-1': 'Canto viejo' })), true`);
  await abrir('#/reunion/r1'); await tocar('[data-mode="m"]'); await hasta(`document.querySelectorAll('.setlist > li').length === 5`);
  for (const w of [375, 412]) for (const osc of [false, true]) { await pantalla(w, osc); await hasta(`innerWidth === ${w}`); const n = `${w} ${osc ? 'oscuro' : 'claro'}`;
    ok((await txt('.setlist .borrada'))[0] === `2 ${T} Canto viejo`, n + ': renglón ' + await txt('.setlist .borrada'));
    ok((await txt('.setlist .num')).join() === '1,2,3,4', n + ': números ' + await txt('.setlist .num'));
    ok(await ev(`(() => { const e = document.querySelector('.setlist .borrada'), b = e.querySelector('b'), r = document.createRange(); r.selectNodeContents(b); return !e.closest('button') && !e.querySelector('button') && r.getClientRects().length === 1 && document.documentElement.scrollWidth <= innerWidth; })()`), n + ': se toca, se parte o se sale');
    await foto(`borrada-${w}-${osc ? 'oscuro' : 'claro'}`); }
  ok((await txt('.faltan p')).join() === 'Una canción ya no está: se quitó', 'aviso de arriba, solo por el medley: ' + await txt('.faltan p'));
  await tocar('[data-o="3"]'); await hasta(`!!document.querySelector('.snav .pos')`); ok((await txt('.snav .pos'))[0] === '3 de 4', 'el pie: ' + await txt('.snav .pos'));
  ok(await ev(`document.querySelector('#pv').getAttribute('aria-label') === 'Anterior: Uno'`), 'Anterior saltea la borrada');
  await abrir('#/reunion/r1/1'); await hasta(`!!document.querySelector('.setlist')`); ok((await txt('.setlist .borrada')).length === 1, 'entrar directo a la borrada queda en la reunión');
  await abrir('#/'); await hasta(`!!document.querySelector('.next-songs')`); ok((await txt('.next-songs')).join().includes(T), 'Inicio: ' + await txt('.next-songs'));
  // Editar: se ve, se mueve y se quita.
  await abrir('#/reunion/r1'); await tocar('#ed'); await hasta(`!!document.querySelector('#ask input')`);
  await ev(`(() => { const i = document.querySelector('#ask input'); i.value = '1234'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await ev(`(document.querySelector('#ask .primary') || document.querySelector('#ask button')).click(), true`); await hasta(`!!document.querySelector('.ajidx')`);
  ok((await txt('[data-re="canciones"]'))[0].startsWith('4 canciones'), 'resumen: ' + await txt('[data-re="canciones"]'));
  await tocar('.ajrow[href$="canciones"]'); await hasta(`!!document.querySelector('.list .borrada')`);
  ok((await txt('.list .borrada .edt'))[0] === `${T} Canto viejo`, 'Editar: ' + await txt('.list .borrada .edt')); await foto('borrada-editar');
  await tocar('.borrada [data-up]'); await pausa(400); ok((await txt('.list li.ed .num'))[0] === '1' && await ev(`!!document.querySelector('.list li.ed:first-child .borrada')`), 'no subió');
  await tocar('.borrada [data-rm]'); await hasta(`!document.querySelector('.list .borrada')`); ok((await txt('.list li.ed')).length === 4, 'no se quitó sola');
} catch (e) { fallas.push('Error: ' + (e.stack || e)); }
await fin();
console.log(fallas.length ? `cancion-borrada-app: ${bien} bien, FALLAS:\n- ` + fallas.slice(0, 12).join('\n- ') : `cancion-borrada-app: TODO OK (${bien})`);
process.exit(fallas.length ? 1 : 0);
