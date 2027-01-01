// v353: el aviso de "dos editando la misma reunión" en la app (motor falso con las respuestas de choque.test.cjs).
// - Guardar manda la base de cuando se abrió Editar. Si contesta choque: quién y qué cambió, Cancelar | Sobrescribir. Cancelar no guarda y deja
//   todo en Editar; Sobrescribir reenvía con la base del choque. Cosas distintas: sin aviso, y lo del otro queda en la pantalla.
// - Acordes de la hoja: el mismo aviso, con cómo quedaron. - ✎ de un dato propio: solo mientras sigue en revisión. - Historial sin "word".
// 375 y 412 px, claro y oscuro. CAPTURAS=<carpeta>. Correr: node pruebas/choque-app.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 4).map((s, i) => ({ ...s, id: 'c' + i, titulo: 'Canción ' + 'ABCD'[i], bpm: 0, datosCambios: [] }));
Object.assign(SONGS[0], { bpm: 90, datosCambios: [{ campo: 'word', antes: 'fila 9: Uno.docx', despues: 'fila 9: Dos.docx', fecha: '2026-12-20T10:00:00Z', admin: 'admin' }] });
const copia = x => JSON.parse(JSON.stringify(x)), it = (pid, id, tono) => ({ pid, id, tono, quien: 'Celia', arr: [] });
const R0 = { id: 'r1', nombre: 'Culto', fecha: '2027-12-27', director: 'Celia', ver: { canciones: 'v1' }, banda: [{ n: 'Darío', c: '', i: ['Bajo'] }], canciones: [it('a', 'c0', 'G'), it('b', 'c1', 'D'), it('n', '', '')] };
delete R0.canciones[2].id; Object.assign(R0.canciones[2], { nota: 'Lectura' });
let R = copia(R0), RESP = [], PEND = [], ROL = 'admin';
const A = await arrancar((a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia', datosPend: PEND }, canciones: SONGS, historial: [], reuniones: [copia(R)], personas: ['Celia', 'Benito'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: ROL, sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'verificarClave') return true;
  if (/^(editarReunion|editarAcordes)$/.test(a)) { const x = RESP.shift(); return typeof x === 'function' ? x(b) : x; }
  return [];
}, 'choque');
const { limpio, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS, fin } = A;
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, igual = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n + ': ' + JSON.stringify(a));
const click = s => ev(`document.querySelector(${JSON.stringify(s)}).click(); true`), hayAviso = `!!document.querySelector('.tsheetw:not(.cierra) #cssi')`, mandados = a => PEDIDOS.filter(p => p.a === a).map(p => p.b);
const editar = async () => { R = copia(R0); RESP = []; await limpio(); await sesion('admin', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`); await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ed')`, 15000); await click('#ed'); await hasta(`document.querySelectorAll('.ajidx [data-re]').length === 4`); PEDIDOS.length = 0; };
const poner = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const nombre = async v => { await click('[data-re="datos"]'); await hasta(`!!document.querySelector('#drn')`); await poner('#drn', v); await click('#edsi'); await hasta(`document.querySelectorAll('.ajidx [data-re]').length === 4`); };
// La ventana sube con una animación: se mide cuando terminó (una espera fija fallaba con la máquina cargada).
const quieto = () => hasta(`document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity)`);
const entra = () => ev(`(() => { const s = document.querySelector('.tsheetw:not(.cierra) #cssi').closest('.tsheet'), r = s.getBoundingClientRect(), b = document.querySelector('.tsheetw:not(.cierra) #cssi').getBoundingClientRect(); return r.top >= 0 && r.right <= innerWidth && s.scrollWidth <= s.clientWidth && b.bottom <= innerHeight && b.height >= 40; })()`);
try {
  for (const [w, osc] of [[375, false], [412, false], [375, true], [412, true]]) {
    const n = w + (osc ? '-oscuro' : '-claro'); await pantalla(w, osc); await editar(); await nombre('Otro nombre');
    const D = { ...copia(R0), nombre: 'El de Ana', director: 'Benito', banda: [{ n: 'Darío', c: '', i: ['Piano'] }], ver: { canciones: 'v2', nombre: 'v2' }, canciones: [{ ...it('b', 'c1', 'E') }, { ...it('a', 'c0', 'G'), quien: 'Benito' }, it('z', 'c2', 'A')] };
    const base = { ver: { canciones: 'v2', nombre: 'v2' }, playlist: null };
    RESP = [{ choque: [{ campo: 'nombre', quien: 'Ana', yo: false }, { campo: 'canciones', quien: 'Ana', yo: false }, { campo: 'banda', quien: '', yo: false, personas: ['n:darío'] }], base, reunion: D }];
    await click('#edsi'); await hasta(hayAviso); await quieto();
    igual(mandados('editarReunion').map(b => b.cambios), [{ nombre: 'Otro nombre', base: { ver: { canciones: 'v1' }, playlist: null } }], n + ': manda solo lo cambiado, con la base');
    igual([(await txt('.tsheet h3'))[0], await txt('.chq li'), await txt('.tsheet .cbtn button')], ['Cambió mientras editabas',
      ['Ana nombre: Culto → El de Ana sumó Canción C sacó una nota Canción B: D → E Canción A: dirige Benito cambió el orden', 'Alguien con la clave Darío: Piano'], ['Cancelar', 'Sobrescribir']], n + ': quién y qué');
    ok(await entra(), n + ': el aviso entra entero'); await foto('choque-' + n);
    await click('#csno'); await hasta(`!document.querySelector('.tsheetw')`); igual([PEDIDOS.length && mandados('editarReunion').length, await ev('location.hash'), (await txt('.meta'))[0], await ev(`document.querySelector('#edsi').disabled || document.querySelector('#edsi').textContent`)], [1, '#/reunion/r1/editar', 'Otro nombre', 'Guardar'], n + ': Cancelar deja todo en Editar');
    RESP = [{ choque: [{ campo: 'nombre', quien: 'Ana', yo: true }], base, reunion: D }, b => ({ ...D, nombre: b.cambios.nombre })];
    await click('#edsi'); await hasta(hayAviso); igual(await txt('.chq li b'), ['Vos, en otro aparato'], n + ': yo mismo'); await click('#cssi'); await hasta(`location.hash === '#/reunion/r1'`);
    const M = mandados('editarReunion').map(b => b.cambios.base.ver); igual(M.slice(1), [{ canciones: 'v1' }, base.ver], n + ': después de Cancelar, la base de siempre; al sobrescribir, la del choque');
    await hasta(`document.querySelector('.title').textContent.includes('Otro nombre') || document.body.innerText.includes('Otro nombre')`); ok(await ev(`document.body.innerText.includes('Canción C') && !document.body.innerText.includes('Lectura')`), n + ': las canciones que guardó Ana quedan a la vista');
    // Acordes de una parte, desde la hoja.
    await editar(); await click('#edno'); await hasta(`location.hash === '#/reunion/r1'`); await click('[data-o="0"]'); await hasta(`!!document.querySelector('#edm')`); await click('#edm'); await hasta(`!!document.querySelector('[data-ac]')`);
    const parte = v => ({ src: 0, label: 'x', rep: 1, pid: 'ap0', lineas: [{ t: 'ch', v: 'F G Am' }, { t: 'ly', v: 'letra que dejó la otra' }], v });
    const hoja = async () => { await ev(`(() => { const t = document.querySelector('#ac-t'); t.value += '\\nG'; t.dispatchEvent(new Event('input')); return true; })()`); await click('#ac-ok'); await hasta(`document.querySelector('#ac-ok').textContent === 'Guardar'`); await click('#ac-ok'); };
    await click('[data-ac]'); await hasta(`!!document.querySelector('#ac-t')`); RESP = [{ choque: true, parte: parte('v9'), v: 'v9' }]; await hoja(); await hasta(hayAviso); await quieto();
    ok((await txt('.tsheetw:not(.cierra) #cs-t'))[0] === 'Alguien cambió estos acordes' && (await ev(`document.querySelector('body > .tsheetw .acpv').innerText`)).includes('letra que dejó la otra'), n + ': muestra cómo quedaron'); ok(await entra(), n + ': el aviso de acordes entra'); await foto('acordes-' + n);
    await click('#csno'); await hasta(`!document.querySelector('#cssi')`); igual(await ev(`[!!document.querySelector('#ac-t'), document.querySelector('#ac-ok').disabled, document.querySelector('#ac-t').value.endsWith('G')]`), [true, false, true], n + ': Cancelar sigue en la hoja con lo escrito');
    RESP = [{ choque: true, parte: parte('v9'), v: 'v9' }, ...Array(9).fill(b => ({ ...parte('v10'), lineas: b.lineas, cambios: [], editado: { fecha: 'v10' } }))]; await click('#ac-ok'); await hasta(hayAviso); await click('#cssi'); await hasta(`!document.querySelector('.tsheetw')`);
    igual(mandados('editarAcordes').slice(0, 3).map(b => b.base), ['', '', 'v9'], n + ': base de la parte, y la nueva al sobrescribir');
  }
  // ✎ de un dato propio, e historial.
  await pantalla(375, false); R = copia(R0);
  const ficha = async pend => { ROL = 'usuario'; PEND = pend; await limpio(); await sesion('usuario', { perfilOk: true }); await ev(`localStorage.setItem('cancionero-mis-datos', JSON.stringify({ 'c0|bpm': '90' })); true`); await abrir('#/cancion/c0'); await hasta(`!!document.querySelector('.datos')`, 15000); await pausa(300); return ev(`!!document.querySelector('[data-dato="bpm"]')`); };
  igual([await ficha(['c0|bpm']), await ficha([]), await ficha(undefined)], [true, false, true], '✎: en revisión sí, aprobado no, motor anterior como siempre');
  const H = (await ev(`document.querySelector('.datos .ach').textContent`)); ok(/Archivo de Word «fila 9: Uno\.docx»/.test(H) && !/\bword «/.test(H), 'historial: ' + H);
} catch (e) { fallas.push(String(e.stack || e)); }
await fin(); console.log(`choque-app: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); if (fallas.length) process.exit(1);
