// v302: en la pantalla de la reunión, Modo · Imprimir · Editar · ⋯ van en un solo renglón a 360, 375 y 412 px, en Músico y en
// Cantante, en los tres temas, claro y oscuro: misma altura, sin cortar textos, sin salirse, con la letra de siempre (13,5 px)
// y 40 px o más para tocar. Chrome sin ventana, motor simulado, datos inventados. Correr: node pruebas/fila-reunion.test.mjs
import { arrancar } from './app-comun.mjs';
const REU = { id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Ana', canciones: [{ pid: 'p1', id: 's1', tono: 'G', quien: 'Ana', arr: [] }] };
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: [{ id: 's1', titulo: 'Uno', tono: 'G', lineas: [] }], historial: [], personas: ['Ana'], reuniones: [REU] } : {};
const { limpio, ev, hasta, abrir, pantalla, foto, fin } = await arrancar(motor, 'fila-reunion');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); };
try {
  await limpio(); await pantalla(360, false); await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('[data-mode="m"]')`); await ev(`document.querySelector('[data-mode="m"]').click()`);
  for (const w of [360, 375, 412]) for (const osc of [false, true]) { await pantalla(w, osc); await hasta(`innerWidth === ${w}`);
    for (const modo of ['Músico', 'Cantante']) {
      if (!await ev(`document.querySelector('#sm2')?.textContent.includes('${modo}')`)) { await hasta(`!!document.querySelector('#sm2')`); if (!await ev(`document.querySelector('#sm2').textContent.includes('${modo}')`)) await ev(`document.querySelector('#sm2').click()`); }
      await hasta(`document.querySelector('#sm2')?.textContent.includes('${modo}') && document.querySelectorAll('#sm2').length === 1`);
      for (const tema of ['', 'escenario', 'cuaderno']) {
        await ev(`(async () => { const h = document.documentElement; ${tema ? `h.dataset.estilo = '${tema}'` : 'delete h.dataset.estilo'}; void h.offsetWidth; await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return true; })()`);
        const n = `${w} ${osc ? 'oscuro' : 'claro'} ${modo} ${tema || 'normal'}`;
        const L = await ev(`['sm2', 'pr', 'ed', 'rmas'].map(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(e); const q = t.getBoundingClientRect(), p = e.parentNode.getBoundingClientRect();
          return { i, y: Math.round(r.top), h: e.offsetHeight, w: e.offsetWidth, fs: getComputedStyle(e).fontSize, corta: q.left < r.left - .5 || q.right > r.right + .5 || q.height > r.height + .5, sale: r.right > p.right + .5 || r.left < p.left - .5, x: r.left, x2: r.right }; })`);
        ok(new Set(L.map(x => x.y)).size === 1, n + ': no van en un renglón ' + L.map(x => x.i + '@' + x.y));
        ok(L.every((x, k) => !x.corta && !x.sale && (!k || x.x >= L[k - 1].x2)), n + ': algo se corta, se pisa o se sale ' + JSON.stringify(L));
        ok(L.slice(0, 3).every(x => x.fs === '13.5px') && L.every(x => x.h >= 40 && x.w >= 40), n + ': letra o tamaño ' + JSON.stringify(L.map(x => [x.fs, x.w, x.h])));
        if (!tema) await foto(`fila-${w}-${osc ? 'oscuro' : 'claro'}-${modo[0]}`);
      } } }
} catch (e) { fallas.push('Error: ' + (e.stack || e)); }
await fin();
console.log(fallas.length ? `fila-reunion: ${bien} bien, FALLAS:\n- ` + fallas.slice(0, 12).join('\n- ') : `fila-reunion: TODO OK (${bien})`);
process.exit(fallas.length ? 1 : 0);
