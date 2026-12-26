// v319: en una reunión, "Tono Original: C" va al final de intérprete · BPM solo si la reunión la hace en otro tono. Entra en el
// renglón o baja entero, sin el "·"; "Orig." lleva al original y el cuadro sigue diciendo el de la reunión. Fuera, todo igual.
// 375 y 412 px (zoom 100 %), claro y oscuro. Correr: node pruebas/tono-original.test.mjs   CAPTURAS=<carpeta>
// REAL=1: además, con los datos frescos del motor de PRUEBA (solo los lee): las canciones de la reunión de fecha FECHA.
import { arrancar } from './app-comun.mjs';
import { CONFIG } from '../js/config.js';
const FECHA = process.env.FECHA || '2026-12-27', REAL = !!process.env.REAL, J = JSON.stringify;
const L = [{ t: 'sec', v: 'Coro', tono: 'C' }, { t: 'pair', segs: [['C', 'Letra '], ['F', 'inventada']] }];
const cancion = (id, x) => ({ id, titulo: 'Prueba ' + id, tono: 'C', fuente: id + '.docx', lineas: L, tonoOriginal: 'C', interprete: 'Banda', bpm: 72, ...x });
const SONGS = [cancion('corta'), cancion('larga', { interprete: 'Intérprete Inventado De Prueba', bpm: 172 }), cancion('eterna', { interprete: 'Un intérprete inventado larguísimo con muchos invitados y coros' }),
  cancion('igual'), cancion('sola', { interprete: '', bpm: '' }), cancion('sindato', { tonoOriginal: '' }), cancion('menor', { tonoOriginal: 'Am' }), cancion('bemol', { tonoOriginal: 'Db' })];
const TONOS = { corta: 'E', larga: 'E', eterna: 'E', igual: 'C', sola: 'E', sindato: 'E', menor: 'C', bemol: 'C' }, DICE = { corta: 'C', larga: 'C', eterna: 'C', sola: 'C', bemol: 'Db' };
let DATOS = { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], personas: [], reuniones: [{ id: 'r1', nombre: 'Reunión inventada', fecha: '2031-03-02', director: '', canciones: SONGS.map(s => ({ id: s.id, tono: TONOS[s.id] })) }] };
const A = await arrancar(async a => a === 'todo' ? DATOS : [], 'tono-orig'), { ev, hasta, pausa, abrir, foto, pantalla, limpio } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`);
const tocar = async s => { await quieto(); await ev(`document.querySelector(${J(s)}).click(); true`); await quieto(); };
const ver = () => ev(`(() => { const q = s => document.querySelector('.songhead ' + s), m = q('.mto'), r = q('.mrow'), R = x => x.getBoundingClientRect(), c = q('.stamp'), bpm = q('.mt');
  const o = { linea: r ? r.textContent.replace(/\\s+/g, ' ').trim() : '', cab: q('div').textContent, to: m && m.textContent, sello: c && [...c.children].map(x => x.textContent).join('|'), now: document.querySelector('#now')?.textContent, orig: document.querySelector('#orig') && !document.querySelector('#orig').disabled,
    bien: innerWidth === visualViewport.width && visualViewport.scale === 1 && document.documentElement.scrollWidth <= innerWidth && (!bpm || bpm.scrollWidth <= Math.ceil(R(bpm).width) + 1) };
  if (m) { const p = m.closest('.mlin'), a = R(m), b = R(p), y = R(r), cs = getComputedStyle(m), pm = getComputedStyle(q('.meta'));
    Object.assign(o, { abajo: r.textContent ? a.top >= y.bottom - 1 : false, entero: a.height < 1.6 * parseFloat(cs.fontSize) * 1.3 && m.getClientRects().length === 1 && a.right <= b.right + .5 && a.left >= b.left - .5 && m.scrollWidth <= Math.ceil(a.width) + 1,
      cabia: y.width + a.width + .9 * parseFloat(cs.fontSize) <= b.width + .5, puntoAfuera: a.left - b.left < 1, punto: getComputedStyle(m, '::before').content, recorta: getComputedStyle(p).clipPath, estilo: cs.color === pm.color && cs.fontSize === pm.fontSize && cs.fontWeight === pm.fontWeight }); }
  return o; })()`);
const mirar = async (n, dice, vista) => { const x = await ver(); ok(x.bien, `${n}: ancho, zoom o BPM cortado`);
  if (!dice) { ok(!x.to && !/Tono/.test(x.cab), `${n}: no tenía que decir el tono (${x.cab})`); return x; }
  ok(x.to === 'Tono Original: ' + dice, `${n}: dice ${x.to}`); ok(x.entero && x.estilo, `${n}: cortado o con otro estilo ${J(x)}`);
  if (x.linea) { ok(x.abajo !== x.cabia, `${n}: ${x.abajo ? 'bajó y entraba' : 'no bajó'}`); ok(x.abajo ? x.puntoAfuera && /inset/.test(x.recorta) : !x.puntoAfuera && /·/.test(x.punto), `${n}: el punto ${J(x)}`); } else ok(/none|normal/.test(x.punto), `${n}: punto sin nada antes`);
  if (vista) await foto('tono-' + n.replace(/\W+/g, '-')); return x; };
let paso = '';
const probar = async (n, r) => { const vistos = { abajo: 0, alLado: 0 };
  for (const [i, c] of r.canciones.entries()) { const s = DATOS.canciones.find(x => x.id === c.id); if (!s) continue;
    const dice = r.id === 'r1' ? DICE[s.id] : s.tonoOriginal && s.tonoOriginal !== c.tono ? s.tonoOriginal : '', k = `${n} ${s.titulo}`; paso = k;
    await abrir(`#/reunion/${r.id}/${i}/m`); await hasta(`!!document.querySelector('#orig')`); await quieto();
    const x = await mirar(k, dice, true); if (x.to && x.linea) vistos[x.abajo ? 'abajo' : 'alLado']++;
    const kr = s.id === 'menor' ? 'Am' : c.tono;   // v138: escrita en mayor y con original menor, se lee en menor
    ok(x.sello === kr + '|Reunión' && x.now === kr, `${k}: cuadro ${x.sello}`); if (dice) ok(x.orig, `${k}: Orig. apagado`);
    if (x.orig) { await tocar('#orig'); const y = await ver(); if (dice) ok(y.now === dice || dice === 'Db' && y.now === 'C#', `${k}: Orig. llevó a ${y.now}`); ok(!y.orig && y.to === x.to && y.sello.endsWith('→ ' + c.tono), `${k}: después de Orig. ${J(y)}`); if (i < 2) await foto('orig-' + k.replace(/\W+/g, '-'));
      await tocar('#vreu'); ok((await ver()).sello === c.tono + '|Reunión', `${k}: no volvió al de la reunión`); }
    await tocar('#sw'); await hasta(`!document.querySelector('#orig')`); await quieto(); await mirar(k + ' Cantante', dice); await tocar('#sw'); await hasta(`!!document.querySelector('#orig')`);
    // Desde Canciones: sin el texto, abre en el original y Orig. vuelve ahí.
    if (dice || i < 1) { await abrir(`#/cancion/${s.id}/m`); await hasta(`!!document.querySelector('#orig')`); await quieto(); const z = await mirar(k + ' suelta', ''); ok(!z.orig, `${k} suelta: Orig. prendido al abrir`); await tocar('#up'); await tocar('#orig'); const f = await ver(); ok(f.now === z.now && f.sello === z.sello && !f.orig, `${k} suelta: Orig. ${J(f)}`); }
  } return vistos; };
try {
  const tandas = [['', DATOS]];
  if (REAL) { const j = await (await fetch(CONFIG.motor.prueba + '?' + new URLSearchParams({ iglesia: CONFIG.iglesia, a: 'todo', fresco: 1 }))).json(); const r = j.data.reuniones.find(x => x.fecha === FECHA); console.log('PRUEBA, leído', new Date().toLocaleTimeString()); tandas.push(['real', { ...j.data, reuniones: [r] }]); }
  for (const [q, d] of tandas) { DATOS = d;
    for (const w of [375, 412]) for (const osc of [false, true]) { await pantalla(w, osc); await limpio(); const n = `${q} ${w}-${osc ? 'oscuro' : 'claro'}`.trim(), v = await probar(n, d.reuniones[0]);
      if (!q) ok(v.abajo && v.alLado, `${n}: faltó un caso ${J(v)}`); else console.log(n, J(v)); }
  }
  ok(!A.PEDIDOS.some(p => /editar|guardar|crear|borrar/i.test(p.a)), 'mandó a guardar algo');
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await foto('falla').catch(() => {}); }
await A.fin();
if (fallas.length) { console.log('tono-original: FALLA', fallas); process.exit(1); }
console.log('tono-original: ok (en la reunión, al lado o abajo entero; Orig. al original; suelta igual; 375/412 claro/oscuro)');
process.exit(0);
