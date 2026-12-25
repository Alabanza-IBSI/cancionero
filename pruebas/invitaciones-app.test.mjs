// v289: Administración → Invitaciones en la app. Emulación Android con toques reales, 375 y 412 px, claro y oscuro.
// - "Sí, anular" → la fila dice "Anulada" AL INSTANTE (el motor tarda 4 s en contestar) y nunca vuelve a "Anular", tampoco
//   cuando llega tarde la lista que se pidió al entrar (todavía con la invitación vigente). Si el motor falla: vuelve atrás y avisa.
// - Textos: vigente "Vence el …", vencida "Venció el …", anulada "Anulada el [fecha de anulación]" (no la del vencimiento).
// - Orden: vigentes primero (más nuevas arriba), después anuladas y vencidas.
// - Borrar una (en su fila, rojo) y "Borrar anuladas y vencidas (N)" (confirmación arriba); la vigente no tiene Borrar.
// - Todo campo de texto que aparece en las pantallas recorridas tiene autocomplete="off".
// CAPTURAS=<carpeta>. Correr: node pruebas/invitaciones-app.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-27', director: 'Ana', canciones: [], banda: [] }];
const espera = ms => new Promise(ok => setTimeout(ok, ms));
const iso = (d, h = 10) => `2026-12-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00Z`;
let INVS, LENTO_LISTA = 0, LENTO = 0, FALLA = false;
const reiniciar = () => { INVS = [
  { id: 'iv1', de: 'Ana', reunion: 'Domingo 27-12-2027', rid: 'r1', token: 'a'.repeat(24), creada: iso(20), vence: '2027-12-31T10:00:00Z', estado: 'activa', usos: [{ nombre: 'Nico', cuando: iso(21) }] },
  { id: 'iv2', de: 'Bruno', reunion: '', creada: iso(23), vence: '2027-12-30T10:00:00Z', estado: 'activa', usos: [] },
  { id: 'ia1', de: 'Celia', reunion: '', creada: iso(22), vence: '2027-12-31T10:00:00Z', estado: 'anulada', anulada: iso(22, 15), usos: [] },
  { id: 'ie1', de: 'Diego', reunion: 'Jueves', creada: iso(1), vence: iso(8), estado: 'vencida', usos: [] }]; };
const lista = () => JSON.parse(JSON.stringify(INVS));
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'invitaciones') { const L = lista(); if (LENTO_LISTA) await espera(LENTO_LISTA); return L; }   // la foto es de cuando se pidió
  if (a === 'anularInvitacion') { if (LENTO) await espera(LENTO); if (FALLA) return { __err: { code: 'red', error: 'No se pudo conectar con el servidor. Probá de nuevo.' } };
    INVS = INVS.map(x => x.id === b.id ? { ...x, estado: 'anulada', anulada: new Date().toISOString() } : x); return lista(); }
  if (a === 'borrarInvitacion') { if (LENTO) await espera(LENTO); INVS = b.id === '*' ? INVS.filter(x => x.estado === 'activa') : INVS.filter(x => x.id !== b.id); return lista(); }
  if (a === 'bandaOpciones') return [];
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|misPedidosLink|cuentas)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'invapp'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const tocar = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); true`); await pausa(120);
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(200); };
// v311: cada tarjeta, el mismo orden y los botones siempre abajo a la derecha, en un renglón (devuelve las que no).
const tarjetas = () => ev(`(() => { const u = document.querySelector('.invl').getBoundingClientRect(); return [...document.querySelectorAll('.invl > li')].filter(l => { const z = l.querySelector('.invbs'), B = [...z.children].map(b => b.getBoundingClientRect()), T = [...l.querySelectorAll('.invh > *, .invu')].map(e => e.getBoundingClientRect());
  const D = z.textContent; return !(['CompartirAnular', 'Anular', 'Borrar'].includes(D) && B.every(b => b.height >= 44 && Math.abs(b.top - B[0].top) < 1) && Math.abs(B[B.length - 1].right - u.right) < 1 && (B.length < 2 || Math.abs(B[1].left - B[0].right - 8) < 1)
    && T.every((t, i) => Math.abs(t.left - u.left) < 1 && (!i || t.top >= T[i - 1].bottom)) && B[0].top >= T[T.length - 1].bottom + 8 && l.querySelector('.invh').firstElementChild.tagName === 'B'); }).map(l => l.dataset.iv + ': ' + l.innerText); })()`);
const fila = id => `[data-iv="${id}"]`;
const estado = id => ev(`(() => { const li = document.querySelector('${fila(id)}'); return li ? (li.querySelector('[data-anu]') ? 'Anular' : /^Anulada/.test(li.querySelector('.invm').textContent) ? 'Anulada' : 'Vencida') : null; })()`);
const camposMal = () => ev(`[...document.querySelectorAll('input, textarea')].filter(e => !/^(checkbox|radio|file|range|hidden)$/.test(e.type) && e.getAttribute('autocomplete') !== 'off').map(e => e.id || e.className || e.outerHTML.slice(0, 60))`);
const revisarCampos = async q => { const m = await camposMal(); ok(!m.length, `${q}: campos sin autocomplete="off" ${JSON.stringify(m)}`); };
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); FALLA = false; LENTO = 0; LENTO_LISTA = 0; await pantalla(w, osc);
    await limpio(); await sesion('duenio', { perfilOk: true });
    await abrir('#/ajustes/invitaciones'); await hasta(`document.querySelectorAll('.invl > li').length === 4`, 15000);
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    // Orden y textos.
    ok(JSON.stringify(await ev(`[...document.querySelectorAll('.invl > li')].map(li => li.dataset.iv)`)) === '["iv2","iv1","ia1","ie1"]', `${n}: orden ${await ev(`[...document.querySelectorAll('.invl > li')].map(li => li.dataset.iv)`)}`);
    ok(JSON.stringify(await txt('.invm')) === JSON.stringify(['Vence el 30-12-2027 · Nadie entró todavía', 'Vence el 31-12-2027 · 1 entró', 'Anulada el 22-12-2026 · Nadie entró todavía', 'Venció el 08-12-2026 · Nadie entró todavía']), `${n}: textos ${JSON.stringify(await txt('.invm'))}`);
    ok(!(await ev(`!!document.querySelector('${fila('iv1')} [data-bor]') || !!document.querySelector('${fila('iv2')} [data-bor]')`)), `${n}: una vigente tiene Borrar`);
    ok((await txt('#invbt'))[0] === 'Borrar anuladas y vencidas (2)', `${n}: botón de arriba ${await txt('#invbt')}`);
    ok(await ev(`getComputedStyle(document.querySelector('[data-bor="ia1"]')).color === getComputedStyle(document.querySelector('.invbo')).color && getComputedStyle(document.querySelector('[data-bor="ia1"]')).color !== getComputedStyle(document.querySelector('[data-anu]')).color`), `${n}: Borrar no está en rojo`);
    ok(JSON.stringify(await txt('.invh b')) === '["Invitación a la app","Domingo 27-12-2027","Invitación a la app","Jueves"]' && JSON.stringify(await txt('.invd')) === '["Creada por Bruno","Creada por Ana","Creada por Celia","Creada por Diego"]', `${n}: títulos ${await txt('.invh')}`);
    { const M = await tarjetas(); ok(!M.length, `${n}: tarjetas ${JSON.stringify(M)}`); }
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: se ensancha`);
    await foto('invitaciones-' + n);
    if (w === 375 && !osc) { await pantalla(360, false); const M = await tarjetas(); ok(!M.length && await ev(`document.documentElement.scrollWidth <= innerWidth`), `360: tarjetas ${JSON.stringify(M)}`); await foto('invitaciones-360'); await pantalla(w, osc); }
    // Anular al instante, con la lista de la entrada llegando tarde (todavía vigente).
    LENTO = 4000; LENTO_LISTA = 2500;
    await abrir('#/ajustes/invitaciones'); await hasta(`!!document.querySelector('${fila('iv1')} [data-anu]')`, 15000);   // pinta lo guardado; la lista nueva tarda
    const vistos = []; await ev(`window.__vistos = []; new MutationObserver(() => { const li = document.querySelector('${fila('iv1')}'); window.__vistos.push(li ? (li.querySelector('[data-anu]') ? 'Anular' : 'Anulada') : '-'); }).observe(document.querySelector('#invs'), { childList: true, subtree: true }); true`);
    await tocar(`${fila('iv1')} [data-anu]`); await hasta(`!!document.querySelector('[data-ivq="iv1"] .confirm')`);
    ok(await ev(`document.querySelector('[data-ivq="iv1"]').closest('li').dataset.iv === 'iv1'`), `${n}: la confirmación no está en la fila`);
    const t0 = Date.now(); await tocar('[data-ivq="iv1"] #y');
    await hasta(`!document.querySelector('${fila('iv1')} [data-anu]') && /^Anulada el /.test(document.querySelector('${fila('iv1')} .invm').textContent)`, 600).catch(() => fallas.push(`${n}: no pasó a Anulada al instante`));
    ok(Date.now() - t0 < 1000, `${n}: tardó ${Date.now() - t0} ms en mostrar Anulada`);
    ok(!(await ev(`!!document.querySelector('[data-ivq="iv1"] .confirm')`)), `${n}: la confirmación quedó abierta`);
    await foto('anulada-al-instante-' + n);
    await hasta(`document.querySelector('#toast .tm')?.textContent === 'Invitación anulada.'`, 8000).catch(async () => fallas.push(`${n}: sin aviso al terminar (${await ev(`document.querySelector('#toast .tm')?.textContent`)})`));
    await pausa(800); const v = await ev('window.__vistos');
    ok(await estado('iv1') === 'Anulada', `${n}: terminó en ${await estado('iv1')}`);
    ok(!v.slice(v.indexOf('Anulada')).includes('Anular'), `${n}: volvió a "Anular" (${v.join(',')})`);
    // Falla del motor: vuelve atrás y avisa.
    LENTO = 300; FALLA = true;
    await tocar(`${fila('iv2')} [data-anu]`); await tocar('[data-ivq="iv2"] #y');
    await hasta(`!!document.querySelector('${fila('iv2')} [data-anu]') && /No se pudo conectar/.test(document.querySelector('#toast .tm')?.textContent || '')`, 5000).catch(async () => fallas.push(`${n}: con falla no volvió atrás (${await estado('iv2')})`));
    ok(await ev(`!document.querySelector('#toast').hidden`), `${n}: el error no se ve`);
    FALLA = false; LENTO = 0; await tocar('#toast .tok');
    // Borrar una.
    await tocar(`${fila('ie1')} [data-bor]`); await hasta(`!!document.querySelector('[data-ivq="ie1"] .confirm.peligro')`);
    ok((await txt('[data-ivq="ie1"] .cbtn button')).join('|') === 'Cancelar|Sí, borrar', `${n}: botones ${await txt('[data-ivq="ie1"] .cbtn button')}`);
    await foto('borrar-una-' + n);
    await tocar('[data-ivq="ie1"] #y'); await hasta(`!document.querySelector('${fila('ie1')}')`, 1000).catch(() => fallas.push(`${n}: borrar una no la sacó`));
    ok(PEDIDOS.filter(p => p.a === 'borrarInvitacion').map(p => p.b.id).join() === 'ie1', `${n}: pedidos ${PEDIDOS.filter(p => p.a === 'borrarInvitacion').map(p => p.b.id)}`);
    await hasta(`(document.querySelector('#invbt')?.textContent || '') === 'Borrar anuladas y vencidas (2)'`, 3000).catch(async () => fallas.push(`${n}: botón de arriba ${await txt('#invbt')}`));   // iv1 + ia1
    // Borrar todas.
    await tocar('#invbt'); await hasta(`!!document.querySelector('#invbq .confirm')`);
    ok(/^¿Borrar las 2\? No se puede deshacer\.$/.test((await txt('#invbq .cq'))[0]), `${n}: texto ${await txt('#invbq .cq')}`);
    await foto('borrar-todas-' + n);
    await tocar('#invbq #y');
    await hasta(`[...document.querySelectorAll('.invl > li')].map(li => li.dataset.iv).join() === 'iv2' && document.querySelector('.invtop').hidden`, 3000).catch(async () => fallas.push(`${n}: después de borrar todas ${await ev(`[...document.querySelectorAll('.invl > li')].map(li => li.dataset.iv)`)}`));
    ok(PEDIDOS.some(p => p.a === 'borrarInvitacion' && p.b.id === '*'), `${n}: no pidió borrar todas`);
    PEDIDOS.length = 0;
  }
  // Campos de texto en pantallas con campos: autocomplete="off" en todos los que aparecen.
  await pantalla(375, false); await revisarCampos('Invitaciones');
  await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
  for (const [h, espera0] of [['#/ajustes/perfil', '#pfn'], ['#/reuniones/nueva', '#fd'], ['#/canciones', 'input'], ['#/canciones/cargar', 'input'], ['?r=r1&b=1', '#bad']]) {
    await abrir(h); await hasta(`!!document.querySelector('${espera0}')`, 15000).catch(() => fallas.push(`campos: no abrió ${h}`)); await revisarCampos(h);
  }
  await tocar('#bad'); await hasta(`!!document.querySelector('.bpkh #bpq')`).catch(() => {}); await revisarCampos('hoja Persona');
  await ev(`[...document.querySelectorAll('.bpx button')][0]?.click(); true`); await hasta(`!!document.querySelector('.newp input')`).catch(() => fallas.push('no abrió "Agregar un nombre"'));
  await revisarCampos('Agregar un nombre');
  // Un Admin no ve el registro ni puede borrar.
  await limpio(); await sesion('admin', { perfilOk: true }); await abrir('#/ajustes/invitaciones'); await pausa(800);
  ok(!(await ev(`!!document.querySelector('[data-bor], #invbt')`)), 'Admin ve Borrar');
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href'), (await ev('document.querySelector("#app").innerText')).slice(0, 200)); } catch {} }
await A.fin();
if (fallas.length) { console.log('invitaciones-app: FALLA', fallas); process.exit(1); }
console.log('invitaciones-app: ok (Anulada al instante y nunca vuelve, falla vuelve atrás, textos y orden, borrar una y todas, vigente sin Borrar, Admin no; campos con autocomplete off; 375/412 claro/oscuro)');
process.exit(0);
