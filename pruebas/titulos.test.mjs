// v328: el título de cada parte es el escrito en el Word, con su (xN) (en Corregir, con su equivalencia, v330, salvo que choque con otra parte, v331), en la canción suelta (Músico y Cantante), en la
// reunión, en las partes de Corregir y en "Ver cómo queda" (sin guardar). Una parte repetida va solo con su título; Intro e Inter
// (e Instrumental), con sus acordes al lado (v205). 375 y 412 px.
// Correr: node pruebas/titulos.test.mjs   CAPTURAS=<carpeta>
// DATOS=<archivo> usa la respuesta de a=todo de PRUEBA guardada ahí ({ canciones, reuniones }), solo lectura; IDS=<ids separados por coma>.
import { readFileSync } from 'node:fs';
import { arrancar } from './app-comun.mjs';
import { equivalente } from '../js/pegar.js';   // qué cambia y qué no: pegado.test.mjs
const par = (a, b) => ({ t: 'pair', segs: [['F', a], ['G', b]] }), B = { t: 'blank' }, sec = v => ({ t: 'sec', v, tono: 'C' });
const INV = { id: 's1', titulo: 'Títulos de prueba', tono: 'C', fuente: 'Títulos de prueba [C].docx', lineas: [
  sec('Intro x2'), { t: 'ch', v: 'C - F' }, B, sec('Verso I'), par('Uno inven', 'tado'), B, sec('Coro 1 (y 2)'), par('Dos inven', 'tado'), B, sec('Instrumental 1 x2'), { t: 'ch', v: 'Dm7 - F - Am7 - G' }, B,
  sec('Coro 2'), { t: 'ly', v: '(x4)' }, B, par('Tres inven', 'tado'), B, sec('Instrumental 1'), B, sec('Coro 2'), B, sec('Instrumental 1'), B, sec('Coro 2'), { t: 'ly', v: '(x2)' }, B, sec('Coro 3'), par('Cuatro inven', 'tado'), B, sec('Puente 1 x3'), par('Cinco inven', 'tado')] };
// v331: letra antes del primer título (queda sin título) y dos partes que chocarían (Coro y Refrain conservan su palabra).
const INV2 = { id: 's2', titulo: 'Sin título primero', tono: 'C', fuente: 'Sin título primero [C].docx', lineas: [B, par('Seis inven', 'tado'), B, sec('Verso 1'), par('Siete inven', 'tado'), B, sec('Coro x2'), par('Ocho inven', 'tado'), B,
  sec('Refrain'), par('Nueve inven', 'tado'), B, sec('Coro'), B, sec('Refrain')] };
const D = process.env.DATOS ? JSON.parse(readFileSync(process.env.DATOS, 'utf8')) : { canciones: [INV, INV2], reuniones: [{ id: 'r1', fecha: '2099-01-04', nombre: 'Domingo', canciones: [{ id: 's1', tono: 'C', arr: [] }] }] };
const TODO = { info: { nombre: 'Iglesia' }, historial: [], personas: [], ...D };
const motor = a => a === 'todo' ? TODO : a === 'cuenta' ? { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [], planilla: [] }, avisos: [], sesiones: [], borradores: [] } : [];
// Lo escrito en el Word: [título, veces], con las veces de adentro del corchete o de "(xN)" al lado.
const X = /^\(x(\d+)\)$/, limpio_ = t => t.replace(/\s+/g, ' ').trim();
const delWord = s => s.lineas.flatMap((l, i, L) => { if (l.t !== 'sec') return []; const m = /^(.*?)\s*[xX×]\s*(\d+)\s*$/.exec(l.v), f = L[i + 1] && L[i + 1].t === 'ly' && X.exec(L[i + 1].v.trim()); return [[limpio_(m ? m[1] : l.v), +(m ? m[2] : f ? f[1] : 1)]]; });
const corregido = W => W.map(([t, n]) => { const e = equivalente(t).toLowerCase(), choca = W.some(([o]) => o.toLowerCase() !== t.toLowerCase() && equivalente(o).toLowerCase() === e);
  return [choca && e !== t.toLowerCase() ? t : equivalente(t), n]; });
const A = await arrancar(motor, 'titulos'), { limpio, ev, hasta, abrir, foto, pantalla, sesion } = A;
const fallas = [], igual = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) fallas.push(m + '\n   ' + JSON.stringify(a) + '\n ≠ ' + JSON.stringify(b)); };
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`);
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await quieto(); await ev(`document.querySelector(${JSON.stringify(sel)}).click(); true`); };
// Títulos que se ven en una hoja: "[Coro 2] (x4)" y "[Intro] x2" → [título, veces]. solo: partes que son nada más que el título.
const hoja = raiz => ev(`[...document.querySelectorAll('${raiz} .parte')].map(p => { const h = p.querySelector('.sec'); if (!h) return null; const t = h.innerText.replace(/▾/g, '').replace(/\\s+/g, ' ').trim(), m = /^\\[(.*?)\\](?: x(\\d+))?(?: \\(x(\\d+)\\))?/.exec(t); return m ? [m[1], +(m[2] || m[3] || 1)] : [t, 0]; }).filter(Boolean)`);
const acordesAlLado = () => ev(`[...document.querySelectorAll('.lines .parte .sec')].map(h => { const c = h.querySelector('.ch'), t = h.querySelector('span'); return c ? [t.textContent.replace(/ x\\d+$/, ''), c.textContent.replace(/\\s+/g, ' ').trim()] : null; }).filter(Boolean)`);
let paso = '';
try {
  if (!process.env.DATOS) { igual(corregido(delWord(INV))[1], ['Estrofa 1', 1], 'Verso I pasa a Estrofa 1'); igual(corregido(delWord(INV2)).map(x => x[0]), ['Estrofa 1', 'Coro', 'Refrain', 'Coro', 'Refrain'], 'Refrain queda Refrain'); }
  const ids = process.env.IDS ? process.env.IDS.split(',') : ['s1', 's2'];
  for (const w of [375, 412]) {
    await pantalla(w, w === 412); await limpio(); await sesion('duenio', { perfilOk: true }); await abrir('#/canciones');
    if (!await ev(`innerWidth === ${w} && visualViewport.scale === 1`)) fallas.push(w + ': ancho o zoom');
    for (const id of ids) { const s = TODO.canciones.find(x => x.id === id), W = delWord(s), sinT = (s.lineas.find(l => l.t !== 'blank') || {}).t !== 'sec', Wc = corregido(W), n = `${w} ${s.titulo} [${s.tono}]`;
      const ir = async h => { await ev(`location.hash = ${JSON.stringify(h)}; true`); await hasta(`location.hash === ${JSON.stringify(h)} && !!document.querySelector('.lines .parte')`); await quieto(); };
      paso = n + ' suelta'; await ir(`#/cancion/${id}/m`); igual(await hoja('.lines'), W, n + ': suelta, Músico'); await foto(`${w}-${id}-suelta`);
      if (id === 's1' && !process.env.DATOS) igual(await acordesAlLado(), [['[Intro]', 'C - F'], ...Array(3).fill(['[Instrumental 1]', 'Dm7 - F - Am7 - G'])], n + ': Intro e Instrumental, con sus acordes al lado; las demás repetidas, sin nada');
      if (!process.env.DATOS) { await ir(`#/cancion/${id}/c`); igual((await hoja('.lines')).filter(x => !/^(Intro|Instrumental)/.test(x[0])), W.filter(x => !/^(Intro|Instrumental)/.test(x[0])), n + ': suelta, Cantante'); await ir(`#/cancion/${id}/m`); }
      paso = n + ' Corregir'; if (!process.env.DATOS) await ev('Math.random = () => 0.5; true');   // v330: el azar repetido no puede dar dos partes con el mismo id
      await tocar('#edm'); await tocar('#cg-rec'); await hasta(`!!document.querySelector('#cg-pv .parte')`); await quieto();
      igual(await hoja('#cg-pv'), Wc, n + ': Ver cómo queda'); await tocar('#cg-corr');
      igual(await ev(`[...document.querySelectorAll('.cgparte')].map(p => [(p.querySelector('.cgnom') ? p.querySelector('.cgnom').value : p.querySelector('.cgph b').textContent).replace(/\\s+/g, ' ').trim(), +p.querySelector('[data-rep]').value])`), (sinT ? [['', 1]] : []).concat(Wc), n + ': partes de Corregir');
      igual(await ev(`[...document.querySelectorAll('[data-tx]')].filter(t => /^\\s*\\(x\\d+\\)/.test(t.value)).length`), 0, n + ': (xN) quedó como texto');
      await ev(`document.querySelector('.cgparte:nth-child(5)')?.scrollIntoView({ block: 'start' }); true`); await foto(`${w}-${id}-corregir`);
      igual(await ev(`localStorage.getItem('cancionero.corrige.${id}')`), null, n + ': mirar dejó un borrador');
      igual(await ev('document.documentElement.scrollWidth <= innerWidth'), true, n + ': se ensancha');
      for (const r of TODO.reuniones) { const i = r.canciones.findIndex(c => c.id === id); if (i < 0) continue;
        paso = `${n} reunión ${r.fecha}`; await ir(`#/reunion/${r.id}/${i}/m`);
        const c = r.canciones[i]; if (c.ordenPropio || (c.ordenPropio == null && (c.arr || []).length && c.arr.length !== W.length)) continue;   // orden cambiado en la reunión
        igual(await hoja('.lines'), W, paso); await foto(`${w}-${id}-reunion`); }
    }
    // v352: "Intro C F G Am" sin corchetes, escrito en el cuadro: en Cargar y en Corregir, el título con sus acordes.
    if (!process.env.DATOS) for (const [donde, h] of [['Cargar', '#/canciones/cargar'], ['Corregir', '#/cancion/s1/m']]) {
      paso = `${w} ${donde}: título y acordes juntos`; await ev(`location.hash = '${h}'; true`); if (donde === 'Corregir') await tocar('#edm');
      await hasta(`!!document.querySelector('#cg-todo') && document.querySelector('#cg-can, #cg-rec') && location.hash.endsWith('${donde.toLowerCase()}')`); await quieto();
      await ev(`(() => { const t = document.querySelector('#cg-todo'); t.value = 'Intro C F G Am\\n\\nInter - F G (x2)\\n\\nCoro\\nC    F    G\\nbla bla bla\\nFinal de la historia'; t.dispatchEvent(new Event('input', { bubbles: true })); })(); true`);
      await tocar('#cg-rec'); if (donde === 'Corregir') await tocar('#cg-pegar .cgask #y'); await hasta(`document.querySelectorAll('#cg-pv .parte').length === 3`); await quieto();
      igual(await hoja('#cg-pv'), [['Intro', 1], ['Inter', 2], ['Coro', 1]], paso);
      const v = await ev(`document.querySelector('#cg-pv').innerText.replace(/\\s+/g, ' ')`); igual([/C F G Am/.test(v), /Final de la historia/.test(v), /\[Final/.test(v)], [true, true, false], paso + ' (contenido) ' + v);
      await ev(`document.querySelector('#cg-pv').scrollIntoView({ block: 'start' }); true`); await foto(`${w}-${donde}-juntos`); }
  }
} catch (e) { fallas.push(paso + ': ' + (e.stack || e)); }
await A.fin();
console.log(fallas.length ? 'titulos: ' + fallas.length + ' FALLAS\n' + fallas.join('\n') : 'titulos: todo bien'); process.exit(fallas.length ? 1 : 0);
