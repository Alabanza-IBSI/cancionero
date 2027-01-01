// v366: la lectura sin cuenta ya no dice de quién es cada dato. La app sabe cuáles links son propios y cuál es su lugar en la banda por lo
// que le manda a=cuenta; el historial de la ficha no muestra nombres (tampoco con un motor anterior). Motor simulado, datos inventados.
// Correr: node pruebas/privado-app.test.mjs
import { arrancar } from './app-comun.mjs';

const F = '2026-11-20T10:00:00Z', Y = n => 'https://youtu.be/' + n.repeat(11), lineas = [{ t: 'ch', v: 'D      G' }, { t: 'ly', v: 'letra inventada' }];
const SONGS = ['Canción de ejemplo', 'Canto inventado', 'Otra canción'].map((titulo, i) => ({ id: 's' + i, titulo, interprete: 'Grupo ' + i, bpm: 72, tono: 'D', tonos: ['D'], tonoOriginal: 'E', lineas, estado: 'oficial', link: i < 2 ? Y('AB'[i]) : '',
  datosCambios: [{ fecha: F, campo: 'bpm', antes: '70', despues: 72, admin: 'nadie@x.com', quien: 'Celia Inventada' }] }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2030-01-03', director: 'Feli', banda: [{ n: 'Otra', c: 'kotra', i: ['Guitarra acústica'] }, { n: 'Yo', c: 'kyo', i: ['Bajo'] }], canciones: [{ pid: 'p0', id: 's0', tono: 'D', quien: 'Feli', arr: [] }] }];
const PERFIL = { nombre: 'Yo', opciones: ['Voz', 'Piano', 'Bajo'], instrumentos: ['Piano'], google: 'Yo', disponible: true, ok: true, noSoy: [], pidio: [] };
const { limpio, ev, hasta, abrir, sesion, fin, PEDIDOS } = await arrancar((a, b) => a === 'todo' ? { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Feli'] }
  : a === 'cuenta' ? { email: 'yo@x.com', rol: 'usuario', perfil: PERFIL, c: 'kyo', links: ['s0|link'], avisos: [], sesiones: [], borradores: [], notas: {} } : a === 'perfil' ? PERFIL : a === 'miRol' ? { email: 'yo@x.com', rol: 'usuario' }
  : a === 'editarDatos' ? { ...SONGS.find(s => s.id === b.cancion), ...b.campos } : a === 'misTonos' ? {} : /^(sesiones|avisos|pedidos|misPedidosLink|misBorradores)$/.test(a) ? [] : null, 'privado');
let mal = 0; const ok = (n, v) => { if (!v) mal++; console.log(`${v ? 'ok ' : 'MAL'} ${n}`); };
const boton = async id => { await abrir('#/cancion/' + id); await hasta(`!!document.querySelector('[data-dlink="link"]')`); return ev(`document.querySelector('[data-dlink="link"]').title`); };
const CTA = `JSON.parse(localStorage.getItem('cancionero.cta') || '{}')`;
try {
  await limpio(); await sesion('usuario', { perfilOk: true }); await abrir('#/inicio'); await hasta(`${CTA}.c === 'kyo'`, 15000);
  ok('el link propio se cambia', await boton('s0') === 'Cambiar');
  const h = await ev(`[...document.querySelectorAll('details.ach')].map(d => d.textContent).join()`); ok('historial: fecha y admin, sin el nombre', /admin/.test(h) && /72/.test(h) && !/Celia|@/.test(h));
  ok('el de otra persona se pide', await boton('s1') === 'Pedir cambio'); ok('sin link, se carga', await boton('s2') === 'Cargar');
  await ev(`document.querySelector('[data-dlink="link"]').click(); true`); await hasta(`!!document.querySelector('#dd-v')`);
  await ev(`document.querySelector('#dd-v').value = '${Y('C')}'; document.querySelector('#dd-ok').click(); true`); await hasta(`!!document.querySelector('#y')`); await ev(`document.querySelector('#y').click(); true`);
  await hasta(`(${CTA}.links || []).includes('s2|link')`); ok('el recién cargado queda como propio', PEDIDOS.some(p => p.a === 'editarDatos'));
  await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`); await abrir('#/reunion/r1/0'); await hasta(`!!document.querySelector('.lines .ch')`, 15000);
  await ev(`(() => { const g = document.createRange(), e = document.querySelector('.lines .ch'); g.selectNodeContents(e); const r = g.getBoundingClientRect(); e.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + 4, clientY: r.top + r.height / 2 })); return true; })()`);
  await hasta(`!!document.querySelector('.acd-seg [aria-pressed="true"]')`); await hasta(`document.querySelector('.acd-seg [aria-pressed="true"]').dataset.ins === 'bajo'`).catch(() => {});
  ok('el diagrama abre en lo que toca en esa reunión', await ev(`document.querySelector('.acd-seg [aria-pressed="true"]').dataset.ins`) === 'bajo');
} catch (e) { ok(e.stack + ' · ' + await ev(`location.hash + ' ' + document.querySelector('#app').innerText.slice(0, 300)`), false); }
await fin(); console.log(mal ? `${mal} MAL` : 'TODO OK'); process.exit(mal ? 1 : 0);
