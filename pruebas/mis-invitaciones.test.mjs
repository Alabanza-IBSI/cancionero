// v305: Ajustes → Mis invitaciones (debajo de "Invitar a la app"): las que creó la cuenta, para qué, vencimiento, usos y estado; en
// las vigentes Compartir y Anular; en las demás Borrar (v311), que la saca de esta lista y no del registro del Dueño (motor/Invitaciones.js). 360 (un renglón), 375 y 412 px, claro y oscuro.
// Correr: node pruebas/mis-invitaciones.test.mjs   CAPTURAS=<carpeta>
import { arrancar } from './app-comun.mjs';
const iso = d => `2026-12-${String(d).padStart(2, '0')}T10:00:00Z`; let INVS, FALLA = false;
const reiniciar = () => { INVS = [
  { id: 'v1', de: 'Mia', rid: 'r1', reunion: 'Domingo 27-12-2027', token: 'a'.repeat(24), creada: iso(20), vence: '2027-12-31T10:00:00Z', estado: 'activa', usos: [{ nombre: 'Nico', cuando: iso(21) }, { nombre: 'Lía', cuando: iso(22) }] },
  { id: 'v2', de: 'Mia', reunion: '', token: 'b'.repeat(24), creada: iso(23), vence: '2027-12-30T10:00:00Z', estado: 'activa', usos: [] },
  { id: 'a1', de: 'Mia', reunion: '', creada: iso(22), vence: '2027-12-31T10:00:00Z', estado: 'anulada', anulada: iso(22), usos: [] },
  { id: 'e1', de: 'Mia', reunion: 'Jueves de ensayo general con todos', creada: iso(1), vence: iso(8), estado: 'vencida', usos: [] }]; };
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo 27-12-2027', fecha: '2027-12-27', director: 'Ana', canciones: [], banda: [] }], personas: [] };
  if (a === 'cuenta') return { email: 'mia@x.com', rol: 'usuario', sid: 'a', perfil: { nombre: 'Mia', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Mia', ok: true }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'misInvitaciones') return JSON.parse(JSON.stringify(INVS));
  if (a === 'invitaciones') return { __err: { code: 'duenio', error: 'Solo el dueño.' } };
  if (a === 'anularInvitacion') { if (FALLA) return { __err: { code: 'x', error: 'No se pudo anular.' } }; if (!b.mias) return true; INVS = INVS.map(x => x.id === b.id ? { ...x, token: undefined, estado: 'anulada', anulada: new Date().toISOString() } : x); return JSON.parse(JSON.stringify(INVS)); }
  if (a === 'borrarInvitacion') { if (!b.mias) return { __err: { code: 'duenio', error: 'Solo el dueño.' } }; INVS = INVS.filter(x => x.id !== b.id); return JSON.parse(JSON.stringify(INVS)); }
  return [];
};
reiniciar();
const A = await arrancar(motor, 'misinv'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
// v311: cada tarjeta, el mismo orden y los botones siempre abajo a la derecha, en un renglón (devuelve las que no).
const tarjetas = () => ev(`(() => { const u = document.querySelector('.invl').getBoundingClientRect(); return [...document.querySelectorAll('.invl > li')].filter(l => { const z = l.querySelector('.invbs'), B = [...z.children].map(b => b.getBoundingClientRect()), T = [...l.querySelectorAll('.invh > *, .invu')].map(e => e.getBoundingClientRect());
  const D = z.textContent; return !(['CompartirAnular', 'Anular', 'Borrar'].includes(D) && B.every(b => b.height >= 44 && Math.abs(b.top - B[0].top) < 1) && Math.abs(B[B.length - 1].right - u.right) < 1 && (B.length < 2 || Math.abs(B[1].left - B[0].right - 8) < 1)
    && T.every((t, i) => Math.abs(t.left - u.left) < 1 && (!i || t.top >= T[i - 1].bottom)) && B[0].top >= T[T.length - 1].bottom + 8 && l.querySelector('.invh').firstElementChild.tagName === 'B'); }).map(l => l.dataset.iv + ': ' + l.innerText); })()`);
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center' }); true`); await pausa(300);
  const p = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }, S); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(200); };
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[360, false], [375, false], [375, true], [412, false], [412, true]]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); FALLA = false;
    await pantalla(w, osc); await limpio(); await sesion('usuario', { email: 'mia@x.com', nombre: 'Mia', perfilOk: true }); await abrir('#/ajustes'); await hasta(`!!document.querySelector('#ajmis')`); await pausa(500); ok(await ev('innerWidth') === w, `${n}: ancho`);
    ok(await ev(`document.querySelector('#ajinv').nextElementSibling.id`) === 'ajmis', `${n}: no está debajo de Invitar a la app`); await foto('ajustes-misinv-' + n);
    ok(await ev(`(() => { const s = document.querySelector('#ajmis small'); return s.textContent === 'Compartir o anular las que creaste' && s.scrollWidth <= s.clientWidth && s.getBoundingClientRect().height < 24; })()`), `${n}: el resumen no entra en un renglón`);
    await tocar('#ajmis'); await hasta(`document.querySelectorAll('.invl > li').length === 4`); ok((await txt('h2.title'))[0] === 'Mis invitaciones' && (await txt('a.back'))[0] === 'Ajustes', `${n}: título o flecha`); await foto('mis-invitaciones-' + n);
    ok(JSON.stringify(await txt('.invl > li .invh b')) === '["Invitación a la app","Domingo 27-12-2027","Invitación a la app","Jueves de ensayo general con todos"]', `${n}: para qué ${JSON.stringify(await txt('.invl > li .invh b'))}`);
    ok(JSON.stringify(await txt('.invm')) === JSON.stringify(['Vence el 30-12-2027 · Nadie entró todavía', 'Vence el 31-12-2027 · 2 entraron', 'Anulada el 22-12-2026 · Nadie entró todavía', 'Venció el 08-12-2026 · Nadie entró todavía']), `${n}: ${JSON.stringify(await txt('.invm'))}`);
    { const M = await tarjetas(); ok(!M.length, `${n}: tarjetas ${JSON.stringify(M)}`); } ok(!(await txt('.invd')).length, `${n}: dice quién la creó`);
    ok(await ev(`['v1', 'v2'].every(i => document.querySelector('[data-iv="' + i + '"] [data-com]') && document.querySelector('[data-iv="' + i + '"] [data-anu]')) && document.querySelectorAll('[data-com], [data-anu]').length === 4 && [...document.querySelectorAll('[data-bor]')].map(b => b.dataset.bor).join() === 'a1,e1' && [...document.querySelectorAll('#invbt')].every(b => !b.offsetParent)`), `${n}: botones`);
    ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: se ensancha`);
    await ev('window.__share = null; true'); await tocar('[data-com="v1"]'); await hasta('!!window.__share'); ok((await ev('window.__share.url || window.__share.text')).includes('a'.repeat(24)), `${n}: comparte otro link`);
    FALLA = true; await tocar('[data-anu="v2"]'); await tocar('[data-ivq="v2"] #y'); await hasta(`/No se pudo anular/.test(document.body.innerText)`); await hasta(`!!document.querySelector('[data-anu="v2"]')`); FALLA = false;
    await tocar('[data-anu="v2"]'); await tocar('[data-ivq="v2"] #y'); await hasta(`/^Anulada el /.test(document.querySelector('[data-iv="v2"] .invm')?.textContent)`); await hasta(`document.querySelectorAll('.invl > li').length === 4 && !document.querySelector('[data-iv="v2"] [data-com]')`);
    await tocar('[data-bor="e1"]'); await foto('mis-invitaciones-borrar-' + n); await tocar('[data-ivq="e1"] #y'); await hasta(`!document.querySelector('[data-iv="e1"]') && /Invitación borrada/.test(document.querySelector('#toast .tm')?.textContent)`); ok(INVS.length === 3 && !(await tarjetas()).length, `${n}: después de borrar`);
    ok(PEDIDOS.filter(p => /^(anular|borrar)Invitacion$/.test(p.a)).every(p => p.b.mias) && !PEDIDOS.some(p => p.a === 'invitaciones'), `${n}: pidió la lista de todos`);
    INVS = []; await abrir('#/ajustes/misinvitaciones'); await hasta(`/Todavía no creaste invitaciones/.test(document.querySelector('#invs').innerText)`); }
} catch (e) { fallas.push(String(e.stack || e)); await foto('falla'); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 300)')); } catch {} }
await A.fin();
if (fallas.length) { console.log('mis-invitaciones: FALLA', fallas); process.exit(1); }
console.log('mis-invitaciones: ok (solo las propias, estados, Compartir, Anular, Borrar, tarjetas iguales; 360/375/412 claro/oscuro)');
process.exit(0);
