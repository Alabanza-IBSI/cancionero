// v282: con qué entra a la banda quien se une por una invitación (motor simulado). Link → la dirección ya no tiene inv →
// entrar con Google (lleva el token) → Completá tu perfil. Un instrumento: entra con ese, sin preguntar. Varios: hoja
// "¿Qué vas a tocar en Domingo?" con sus instrumentos para tildar (Listo apagado hasta tildar uno) → elegirBanda con lo
// tildado. "Ahora no": no se suma y la pregunta vuelve al abrir la app. Aviso tocado (?r=r1&b=1): el Dueño cae en la banda
// de la reunión para editar; el director (Usuario) ve la clave. El director cambia el instrumento: el pedido lleva el suyo.
// 375 y 412 px reales, claro y oscuro (CAPTURAS=<carpeta>). Correr: node pruebas/invitar-instrumento-app.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
const TOK = 'c'.repeat(24);
let REUS, ROL, ELEGIR = null, YA = false;   // YA: el director la sumó mientras tenía la hoja abierta
const reiniciar = () => { YA = false; REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-27', director: 'Ana', canciones: [], banda: [{ n: 'Nico', c: 'cn', i: ['Bajo'] }] }]; ELEGIR = null; };
const OPS = ['Voz', 'Piano', 'Bajo'];
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'verInvitacion') return { de: 'Ana', reunion: { id: 'r1', nombre: 'Domingo', fecha: '2027-12-27' } };
  if (a === 'entrar') return { llave: 's1.n', sid: 'n', email: 'mia@x.com', nombre: 'Mia', rol: 'usuario', perfilOk: false, inv: b.inv === TOK ? 'pendiente' : 'invalida' };
  if (a === 'guardarPerfil') { const p = { nombre: 'Mia', instrumentos: b.instrumentos, opciones: OPS, google: 'Mia', ok: true };
    if (b.instrumentos.length > 1) { ELEGIR = { reunion: { id: 'r1', nombre: 'Domingo', fecha: '2027-12-27' }, opciones: b.instrumentos }; return { ...p, elegir: ELEGIR, union: { elegir: ELEGIR } }; }
    return { ...p, union: { reunion: { id: 'r1', nombre: 'Domingo' } } }; }
  if (a === 'cuenta') return { email: 'mia@x.com', rol: ROL, sid: 'n', perfil: { nombre: 'Mia', instrumentos: ['Voz', 'Piano'], opciones: OPS, google: 'Mia', ok: true, ...(ELEGIR ? { elegir: ELEGIR } : {}) }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'elegirBanda' && YA) { ELEGIR = null; return { reunion: { id: 'r1', nombre: 'Domingo' }, ya: 1 }; }
  if (a === 'elegirBanda') { ELEGIR = null; REUS[0].banda.push({ n: 'Mia', c: 'cm', i: b.instrumentos }); return { reunion: { id: 'r1', nombre: 'Domingo' } }; }
  if (a === 'bandaOpciones') return [];
  if (a === 'editarReunion') { if (b.cambios.banda) REUS[0].banda = b.cambios.banda; return REUS[0]; }
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'invi'), { limpio, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, cred, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const pidio = a => PEDIDOS.filter(p => p.a === a);
const entrarPorLink = async n => {
  await limpio(); await abrir('?inv=' + TOK); await hasta(`location.hash === '#/invitacion' && !!document.querySelector('.ivq')`, 10000);
  ok(!/inv=/.test(await ev('location.href')), `${n}: la dirección todavía tiene inv`);
  ok(await ev(`localStorage.getItem('cancionero.inv')`) === TOK, `${n}: no guardó el token`);
  await hasta(`typeof window.__gcb === 'function'`); await ev(`window.__gcb({ credential: ${JSON.stringify(cred('mia@x.com'))} }); true`);
  await hasta(`location.hash === '#/completar' && !!document.querySelector('#iadd')`);
  ok(pidio('entrar').slice(-1)[0]?.b.inv === TOK, `${n}: entrar sin el token (después de borrarlo de la dirección)`);
};
const elegirPerfil = async L => { for (const o of L) { await ev(`document.querySelector('#iadd').click(); true`); await hasta(`!!document.querySelector('[data-a="${o}"]')`); await ev(`document.querySelector('[data-a="${o}"]').click(); true`); }
  await ev(`document.querySelector('#pfg').click(); true`); };
try {
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; await pantalla(w, osc); reiniciar(); ROL = 'usuario'; PEDIDOS.length = 0;
    // 1. Un instrumento: directo.
    await entrarPorLink(n); ok(await ev('innerWidth') === w, `${n}: ancho`);
    await elegirPerfil(['Bajo']);
    await hasta(`/^Estás en la banda de Domingo/.test(document.querySelector('#cpfin')?.textContent)`).catch(() => fallas.push(`${n}: 1 instrumento no entró directo`));
    ok(!(await ev(`!!document.querySelector('.tocl')`)) && pidio('elegirBanda').length === 0, `${n}: 1 instrumento preguntó`);
    // 2. Dos instrumentos: pregunta y entra con lo elegido.
    reiniciar(); await entrarPorLink(n); await elegirPerfil(['Voz', 'Piano']);
    await hasta(`!!document.querySelector('.tocl')`).catch(() => fallas.push(`${n}: 2 instrumentos sin la pregunta`));
    ok((await txt('#tc-t'))[0] === '¿Qué vas a tocar en Domingo?', `${n}: título ${await txt('#tc-t')}`);
    ok(JSON.stringify(await txt('.tocl [data-tc]')) === '["Voz","Piano"]', `${n}: opciones ${await txt('.tocl [data-tc]')}`);
    ok(await ev(`document.querySelector('#tcy').disabled`), `${n}: Listo prendido sin elegir`);
    await pausa(350); await foto('tocar-' + n);
    await ev(`document.querySelector('[data-tc="Piano"]').click(); true`);
    ok(!(await ev(`document.querySelector('#tcy').disabled`)), `${n}: Listo apagado con uno elegido`);
    await ev(`document.querySelector('#tcy').click(); true`);
    await hasta(`/^Estás en la banda de Domingo/.test(document.querySelector('#cpfin')?.textContent)`).catch(() => fallas.push(`${n}: sin "Estás en la banda" después de elegir`));
    ok(JSON.stringify(pidio('elegirBanda').slice(-1)[0]?.b.instrumentos) === '["Piano"]', `${n}: elegirBanda ${JSON.stringify(pidio('elegirBanda').slice(-1)[0]?.b)}`);
    ok(JSON.stringify(pidio('guardarPerfil').slice(-1)[0]?.b.instrumentos) === '["Voz","Piano"]', `${n}: el perfil cambió`);
    // 3. Cerrar sin elegir: no se suma y vuelve al abrir la app.
    reiniciar(); await entrarPorLink(n); await elegirPerfil(['Voz', 'Piano']); await hasta(`!!document.querySelector('.tocl')`);
    const antes = pidio('elegirBanda').length;
    await ev(`document.querySelector('#tcc').click(); true`); await pausa(400);
    ok(pidio('elegirBanda').length === antes, `${n}: "Ahora no" lo sumó`);
    ok(/Después elegís qué vas a tocar/.test(await ev(`document.querySelector('#cpfin')?.textContent || ''`)), `${n}: sin aviso de que vuelve a preguntar`);
    await abrir('#/inicio'); await hasta(`!!document.querySelector('.tocl')`, 10000).catch(() => fallas.push(`${n}: al abrir la app no volvió a preguntar`));
    await ev(`document.querySelector('[data-tc="Voz"]').click(); document.querySelector('[data-tc="Piano"]').click(); document.querySelector('#tcy').click(); true`);
    await hasta(`/^Estás en la banda de Domingo$/.test(document.querySelector('#toast .tm')?.textContent)`).catch(() => fallas.push(`${n}: sin aviso al elegir desde Inicio`));
    ok(JSON.stringify(pidio('elegirBanda').slice(-1)[0]?.b.instrumentos) === '["Voz","Piano"]', `${n}: elegido desde Inicio`);
    await abrir('#/inicio'); await pausa(2500); ok(!(await ev(`!!document.querySelector('.tocl')`)), `${n}: preguntó otra vez después de contestar`);
    // 3b. El director la suma mientras tiene la hoja abierta: al tocar Listo, "Ya estás en la banda de Domingo" y se cierra.
    await entrarPorLink(n); await elegirPerfil(['Voz', 'Piano']); await hasta(`!!document.querySelector('.tocl')`);
    YA = true; await ev(`document.querySelector('[data-tc="Voz"]').click(); document.querySelector('#tcy').click(); true`);
    await hasta(`/^Ya estás en la banda de Domingo/.test(document.querySelector('#cpfin')?.textContent)`).catch(async () => fallas.push(`${n}: completar sin "Ya estás" (${await ev(`document.querySelector('#cpfin')?.textContent + ' | ' + (document.querySelector('#tce')?.textContent || '')`)})`));
    await pausa(500); ok(!(await ev(`!!document.querySelector('.tocl')`)), `${n}: la hoja no se cerró (ya en la banda)`);
    ok(!/ya no sirve/.test(await ev('document.body.textContent')), `${n}: dice "ya no sirve"`);
    await foto('ya-en-banda-' + n);
    ELEGIR = { reunion: { id: 'r1', nombre: 'Domingo', fecha: '2027-12-27' }, opciones: ['Voz', 'Piano'] };
    await abrir('#/inicio'); await hasta(`!!document.querySelector('.tocl')`, 10000);
    await ev(`document.querySelector('[data-tc="Piano"]').click(); document.querySelector('#tcy').click(); true`);
    await hasta(`/^Ya estás en la banda de Domingo$/.test(document.querySelector('#toast .tm')?.textContent.trim())`).catch(async () => fallas.push(`${n}: desde Inicio sin "Ya estás" (${await ev(`document.querySelector('#toast .tm')?.textContent`)})`));
    await pausa(500); ok(!(await ev(`!!document.querySelector('.tocl')`)), `${n}: desde Inicio la hoja no se cerró`);
    YA = false;
    // 4. Aviso tocado: el Dueño cae en la banda para editar y cambia el instrumento de Mia.
    await limpio(); ROL = 'duenio'; await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('?r=r1&b=1'); await hasta(`location.hash === '#/reunion/r1/editar/banda' && !!document.querySelector('#bnd .bnd')`, 10000).catch(async () => fallas.push(`${n}: el aviso no abrió la banda (${await ev('location.hash')})`));
    ok(!/[?&](r|b)=/.test(await ev('location.search')), `${n}: r o b quedaron en la dirección`);
    await pausa(400); ok(await ev(`(() => { const r = document.querySelector('#bnd').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()`), `${n}: la banda no está a la vista`);
    await foto('banda-aviso-' + n);
    const k = await ev(`[...document.querySelectorAll('#bnd .bnd > li')].findIndex(li => li.querySelector('b').textContent === 'Mia')`);
    ok(k >= 0, `${n}: Mia no está en la banda`);
    await ev(`document.querySelector('[data-bk="${k}"][data-bo="Voz"]').click(); true`); await pausa(300);
    await ev(`document.querySelector('[data-ba="${k}"]').click(); true`); await hasta(`!!document.querySelector('[data-bk="${k}"][data-bn="Bajo"]')`);
    await ev(`document.querySelector('[data-bk="${k}"][data-bn="Bajo"]').click(); true`); await pausa(300);
    await ev(`document.querySelector('#edsi').click(); true`); await hasta(`!!document.querySelector('[data-re="banda"]')`); await ev(`document.querySelector('#edsi').click(); true`); await hasta(`location.hash === '#/reunion/r1'`);
    const ult = pidio('editarReunion').slice(-1)[0]?.b.cambios.banda.find(x => x.n === 'Mia');
    ok(ult && JSON.stringify(ult.i) === '["Piano","Bajo"]', `${n}: el director no cambió el instrumento (${JSON.stringify(ult)})`);
    // El director con clave (Usuario): la clave.
    await limpio(); ROL = 'usuario'; await sesion('usuario', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('?r=r1&b=1'); await hasta(`!!document.querySelector('#kk')`, 10000).catch(() => fallas.push(`${n}: el director no ve la clave`));
  }
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href')); } catch {} }
finally { await A.fin(); }
if (fallas.length) { console.log('invitar-instrumento-app: FALLA', fallas); process.exit(1); }
console.log('invitar-instrumento-app: ok (inv fuera de la dirección; 1 instrumento directo; varios pregunta; Ahora no vuelve a preguntar; ya en la banda; aviso abre la banda; director cambia el instrumento; 375/412 claro/oscuro)');
process.exit(0);
