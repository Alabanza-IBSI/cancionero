// v285: Banda → "Agregar persona" abre una hoja (como Dirige) con las cuentas (nombre + instrumentos) y el buscador SIN
// foco: el teclado aparece solo si se toca el buscador. Al final, "Escribir otro nombre…" (diálogo "Agregar un nombre",
// ahí sí con foco) e "Invitar a la app". Tocar una cuenta la suma con sus instrumentos para elegir. Además, otros lugares
// que enfocaban un campo solos: la ruedita (fecha, nombre y director) y "Crear medley" ya no.
// Emulación Android con toques reales (Input.dispatchTouchEvent), 375 y 412 px, claro y oscuro (CAPTURAS=<carpeta>).
// Correr: node pruebas/banda-persona.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
let REUS;
const reiniciar = () => { REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-27', director: 'Ana', canciones: [], banda: [] }]; };
const CUENTAS = [{ c: 'elio00000000', nombre: 'Elio Gomez', instrumentos: ['Voz', 'Guitarra acústica', 'Guitarra eléctrica'] }, { c: 'igor0000000', nombre: 'Igor Gomez', instrumentos: ['Voz', 'Guitarra acústica'] }, { c: 'lu0000000000', nombre: 'Lu', instrumentos: ['Bajo'] }];
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'bandaOpciones') return CUENTAS;
  if (a === 'editarReunion') { Object.assign(REUS[0], b.cambios); return REUS[0]; }
  if (a === 'crearInvitacion') return { token: 'a'.repeat(24), vence: '2026-12-30T10:00:00Z', reunion: { id: 'r1', nombre: 'Domingo' } };
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'bper'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const enInput = () => ev(`(e => !!e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))(document.activeElement)`);
// Toque real en el centro del elemento (lo trae a la vista antes).
const tocar = async sel => {
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel);
  await pausa(150);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(250);
};
const escribir = t => cdp('Input.insertText', { text: t }, S);
const abrirHojaP = async n => { await tocar('#bad'); await hasta(`!!document.querySelector('.bpkh') && !!document.querySelector('#bps [data-pc]')`).catch(() => fallas.push(`${n}: la hoja de Persona no abrió`)); await pausa(400); };
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); await pantalla(w, osc);
    await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('?r=r1&b=1'); await hasta(`!!document.querySelector('#bad')`, 10000);   // como desde el aviso: entra a editar la banda
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    // 1. Tocar "Agregar persona": hoja, ningún campo con foco, la lista con nombre + instrumentos.
    await abrirHojaP(n);
    ok(!(await enInput()), `${n}: al abrir, foco en un campo (${await ev('document.activeElement.outerHTML.slice(0, 80)')})`);
    ok((await txt('#bp-t'))[0] === 'Persona', `${n}: título ${await txt('#bp-t')}`);
    ok(JSON.stringify(await txt('#bps [data-pc]')) === JSON.stringify(['Elio Gomez Voz, Guitarra acústica, Guitarra eléctrica', 'Igor Gomez Voz, Guitarra acústica', 'Lu Bajo']), `${n}: lista ${JSON.stringify(await txt('#bps [data-pc]'))}`);
    ok(await ev(`document.querySelector('#bpq').placeholder`) === 'Buscar…', `${n}: placeholder`);
    ok(JSON.stringify(await txt('.bpx button')) === JSON.stringify(['Escribir otro nombre…', 'Invitar a la appLink por 7 días']) || JSON.stringify(await txt('.bpx button')) === JSON.stringify(['Escribir otro nombre…', 'Invitar a la app Link por 7 días']), `${n}: al final ${JSON.stringify(await txt('.bpx button'))}`);
    ok(await ev(`(() => { const s = document.querySelector('.bpkh').getBoundingClientRect(); return s.left >= 0 && s.right <= innerWidth && s.bottom <= innerHeight + 1; })()`), `${n}: la hoja se sale de la pantalla`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: se ensancha`);
    await foto('persona-' + n);
    // 2. Tocar el buscador: foco y filtra.
    await tocar('#bpq'); ok(await ev(`document.activeElement === document.querySelector('#bpq')`), `${n}: tocar el buscador no le dio el foco`);
    await escribir('igo'); await pausa(300);
    ok(JSON.stringify(await txt('#bps [data-pc] b')) === '["Igor Gomez"]', `${n}: filtrar ${JSON.stringify(await txt('#bps [data-pc] b'))}`);
    await foto('persona-busca-' + n);
    // Elegir la cuenta: se suma con sus instrumentos para elegir el rol (varios en el perfil: ninguno marcado).
    await tocar('#bps [data-pc]'); await hasta(`!document.querySelector('.bpkh') || document.querySelector('.tsheetw.cierra')`);
    await hasta(`[...document.querySelectorAll('#bnd .bnd > li b')].some(b => b.textContent === 'Igor Gomez')`).catch(() => fallas.push(`${n}: la cuenta no se sumó`));
    ok(JSON.stringify(await txt('#bnd [data-bt]')) === '["Voz","Guitarra acústica"]', `${n}: instrumentos para elegir ${JSON.stringify(await txt('#bnd [data-bt]'))}`);
    await tocar('#bnd [data-bt][data-bn="Voz"]'); await pausa(300); ok(!PEDIDOS.some(p => p.a === 'editarReunion'), `${n}: se guardó sola`);
    // v305: Guardar del apartado y Guardar del índice; y se vuelve a entrar para seguir.
    await tocar('#edsi'); await hasta(`!!document.querySelector('[data-re="banda"]')`); await pausa(400); await tocar('#edsi'); await hasta(`location.hash === '#/reunion/r1' && !!document.querySelector('#ed')`); await pausa(400);
    const igor = PEDIDOS.filter(p => p.a === 'editarReunion').slice(-1)[0]?.b.cambios.banda?.find(x => x.n === 'Igor Gomez');
    ok(igor && igor.c === 'igor0000000' && JSON.stringify(igor.i) === '["Voz"]', `${n}: guardado ${JSON.stringify(igor)}`);
    // v290: con la banda va la base (la banda al entrar a Editar), para que el motor junte y no pise lo de otro.
    const ult = PEDIDOS.filter(p => p.a === 'editarReunion').slice(-1)[0]?.b.cambios;
    ok(Array.isArray(ult?.bandaBase) && JSON.stringify(ult.bandaBase) === '[]', `${n}: base de la banda ${JSON.stringify(ult?.bandaBase)}`);
    PEDIDOS.length = 0; await tocar('#ed'); await hasta(`!!document.querySelector('[data-re="banda"]')`); await pausa(400); await tocar('[data-re="banda"]'); await hasta(`!!document.querySelector('#bad')`); await pausa(400);
    // 3. "Escribir otro nombre…": diálogo "Agregar un nombre" (con foco: es lo único que hay).
    await abrirHojaP(n); ok(!(await ev(`[...document.querySelectorAll('#bps [data-pc] b')].some(b => b.textContent === 'Igor Gomez')`)), `${n}: Igor sigue para elegir`);
    await tocar('[data-pon]'); await hasta(`!!document.querySelector('#bnd .newp input')`).catch(() => fallas.push(`${n}: sin "Agregar un nombre"`));
    ok((await txt('#bnd .newp .dlgt'))[0] === 'Agregar un nombre', `${n}: título del diálogo`);
    ok(await ev(`document.activeElement === document.querySelector('#bnd .newp input')`), `${n}: "Agregar un nombre" sin foco`);
    await pausa(300); await foto('otro-nombre-' + n);
    await escribir('Juan'); await tocar('#bnd .newp .primary');
    await hasta(`[...document.querySelectorAll('#bnd .bnd > li')].some(li => li.querySelector('b').textContent === 'Juan' && /sin cuenta/.test(li.textContent))`).catch(() => fallas.push(`${n}: "Juan" no se sumó sin cuenta`));
    await pausa(300); if (await ev(`!!document.querySelector('#bnd .iopc')`)) { await tocar('#bnd .iopc [data-bn="Bajo"]'); await pausa(300); }
    // 4. "Invitar a la app" desde la hoja.
    await ev(`localStorage.removeItem('test.sinShare'); window.__share = null; true`);
    await abrirHojaP(n); await tocar('[data-pinv]'); await hasta(`!!document.querySelector('#binv .confirm')`).catch(() => fallas.push(`${n}: invitar sin confirmación`));
    ok(!(await enInput()), `${n}: la confirmación puso foco en un campo`);
    ok(await ev(`(() => { const b = document.querySelector('#binv .confirm').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1; })()`), `${n}: la confirmación no está a la vista`);
    await foto('invitar-' + n);
    await tocar('#binv #y'); await hasta(`!!window.__share`).catch(() => fallas.push(`${n}: no compartió`));
    ok(PEDIDOS.filter(p => p.a === 'crearInvitacion').slice(-1)[0]?.b.reunion === 'r1', `${n}: invitación sin la reunión`);
    await hasta(`!document.querySelector('.bpkh:not(.cierra *)') || !!document.querySelector('.tsheetw.cierra')`).catch(() => {}); await pausa(600);
    ok(!(await ev(`!!document.querySelector('.bpkh')`)), `${n}: la hoja quedó abierta después de invitar`);
    // 5. Otros campos que se enfocaban solos: Datos (antes, la ruedita) y Crear medley, ya no.
    const apartado = async k => { await tocar('#edsi'); await hasta(`!!document.querySelector('[data-re="${k}"]')`); await pausa(400); await tocar(`[data-re="${k}"]`); };
    await apartado('datos'); await hasta(`!!document.querySelector('#drn')`); await pausa(400);
    ok(!(await enInput()), `${n}: Datos enfocó un campo`);
    await apartado('canciones'); await hasta(`!!document.querySelector('#mb')`); await pausa(400);
    await tocar('#mb'); await pausa(300); ok(!(await enInput()), `${n}: Crear medley enfocó el buscador`);
    await tocar('#edno'); await hasta(`!!document.querySelector('[data-re="banda"]')`); await pausa(300); await tocar('#edno'); await hasta(`!/editar/.test(location.hash)`);
  }
} catch (e) { fallas.push(String(e.stack || e)); }
finally { await A.fin(); }
if (fallas.length) { console.log('banda-persona: FALLA', fallas); process.exit(1); }
console.log('banda-persona: ok (hoja de Persona sin foco; buscador con foco al tocarlo y filtra; otro nombre e invitar desde la hoja; Datos y medley sin foco; Android, toques reales, 375/412 claro/oscuro)');
process.exit(0);
