// v323: en pantalla, cada acorde de un grupo ("(G-A)", "{B-C F#-G}", "C/A-D7/Ab") se transporta, y sale igual que en el PDF del motor.
// Se compara lo que muestra la app con pdfAcordes_ (motor/PdfReunion.js, el código real) sobre lo mismo sin transportar. 375 y 412 px.
// Correr: node pruebas/grupos-acordes.test.mjs   CAPTURAS=<carpeta>
// REAL=1: con todas las canciones de PRUEBA, leídas frescas (no guarda nada). REAL=lista: además muestra los grupos y cómo quedan. FOTOS=<ids>: de qué canciones (un tono abajo).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { arrancar } from './app-comun.mjs';
import { CONFIG } from '../js/config.js';
const vm = createRequire(import.meta.url)('node:vm'), REAL = process.env.REAL, J = JSON.stringify, fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const ctx = {}; vm.createContext(ctx);
vm.runInContext('const DIAS_ = [];' + ['Convertir', 'Tonos', 'Editar', 'PdfReunion'].map(f => readFileSync(new URL(`../motor/${f}.js`, import.meta.url), 'utf8')).join('\n') + ';this.pdf = pdfAcordes_; this.mas = tonoMas_;', ctx);
const sec = (v, tono) => ({ t: 'sec', v, tono }), par = (...segs) => ({ t: 'pair', segs });
const CASOS = { uno: ['G', [sec('Coro', 'G'), par(['(G-A)', 'Letra '], ['(Bb-C#m-F#)', 'inventada']), par(['(D)', 'Opcional '], ['A9/(C#)', 'bajo '], ['|F', 'barra']), par(['(FIGURA)', 'palabra '], ['Gmaj(add2)', 'y agregado']),
  { t: 'ch', v: '(C - G)  D4 {B-C F#-G}', repite: true }, { t: 'mix', v: 'Bm/G – A/F# - C/A-D7/Ab  [Coro]', at: null }]] };
let DATOS = { info: { nombre: 'Iglesia' }, historial: [], personas: [], reuniones: [], canciones: Object.entries(CASOS).map(([id, [tono, lineas]]) => ({ id, titulo: 'Prueba ' + id, tono, fuente: id + '.docx', lineas })) };
if (REAL) { DATOS = (await (await fetch(CONFIG.motor.prueba + '?' + new URLSearchParams({ iglesia: CONFIG.iglesia, a: 'todo', fresco: 1 }))).json()).data; console.log('PRUEBA, leído', new Date().toLocaleTimeString(), DATOS.canciones.length, 'canciones');
  }
const A = await arrancar(async a => a === 'todo' ? DATOS : [], 'grupos'), { ev, hasta, foto, pantalla, limpio, abrir } = A;
const LEER = `[...document.querySelectorAll(ACS)].map(e => e.textContent)`;
let n = 0; const vistos = new Map();
try {
  for (const w of [375, 412]) { await pantalla(w, false); await limpio(); await abrir('#/canciones'); await hasta(`document.querySelectorAll('#app button.row').length > 0`, 20000);
    ok(await ev(`innerWidth === ${w} && visualViewport.scale === 1`), w + ': ancho o zoom');
    for (const s of DATOS.canciones) { if (!s.lineas) continue;
      const M = await ev(`(async () => { const ACS = ${J('.lines .sg > b:not(:empty), .lines .ch, .lines .mix, .lines .sg > i:not(:empty)')}, f = () => new Promise(r => requestAnimationFrame(r)); location.hash = ${J(`#/cancion/${s.id}/m`)};
        for (let i = 0; i < 200 && !(document.querySelector('#up') && location.hash.includes(${J(s.id)}) && window.__s !== document.querySelector('#up')); i++) await f(); window.__s = null;
        const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = k => { const m = /^([A-G])([#b]?)(m?)/.exec(k); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] ? 3 : 0); };
        const base = (pc(document.querySelector('#now').textContent.trim()) - pc(${J(s.tono)}) + 24) % 12;   // abre en el original: se va al escrito
        for (let i = 0; i < (base > 6 ? 12 - base : base); i++) document.querySelector(base > 6 ? '#up' : '#dn').click();
        const o = {}, ir = c => { document.querySelector(c).click(); return ${LEER}; }; o[0] = ${LEER}; o[1] = ir('#up'); o[2] = ir('#up'); ir('#dn'); ir('#dn'); ir('#dn'); o[-2] = ir('#dn'); window.__s = document.querySelector('#up'); return o; })()`);
      const tonos = [...new Set([s.tono, ...(s.tonos || []), ...s.lineas.filter(l => l.t === 'sec' && l.tono).map(l => l.tono)])], sin = x => x.replace(/\s+/g, '');
      for (const sh of [1, 2, -2]) { ok(M[sh].length === M[0].length, `${s.id}: otra cantidad de acordes`);
        M[0].forEach((c, i) => { n++; const da = sin(M[sh][i] || ''), D = tonos.map(t => sin(ctx.pdf(c, sh, ctx.mas(t, sh)))), k = s.id + '|' + i;
          if (REAL === 'lista' && w === 375 && /[-–]\S|\(.*\)|\|\S/.test(c) && /[A-G].*[A-G]/.test(c)) { const v = vistos.get(k) || [c.trim()]; v.push(da); vistos.set(k, v); }
          if (!D.includes(da)) fallas.push(`${w} ${s.titulo} [${s.tono}] «${c.trim()}» ${sh}: pantalla «${da}» PDF «${D[0]}»`); }); }
      if ((process.env.FOTOS || 'uno').split(',').includes(s.id)) await foto(`grupos-${s.id}-${w}`);
    } if (process.env.UNO) break; }
} catch (e) { fallas.push(String(e.stack || e)); }
await A.fin();
if (REAL === 'lista') for (const [k, v] of vistos) console.log(k, v.join('  →  '));
if (fallas.length) { console.log('grupos-acordes: FALLA', fallas.length); fallas.slice(0, 80).forEach(x => console.log(x)); process.exit(1); }
ok(n); console.log(`grupos-acordes: ok (${n} acordes o grupos iguales al PDF, 375 y 412)`); process.exit(0);
