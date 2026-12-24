// v281: invitar (motor simulado). Banda → Agregar persona: al final de la lista "Invitar a la app" → "¿Crear invitación
// para la reunión Domingo - 27-12-2026?" → crea con la reunión y pasa el link al Compartir (sin Compartir: lo copia y
// "Link copiado"). Ajustes → "Invitar a la app" (solo con cuenta; "Link por 7 días") → link sin reunión. Abrir el link sin
// sesión: "Ana te invitó al cancionero · banda de Domingo", entrar → Completá tu perfil → "Listo, quedaste en la banda de
// Domingo." → Seguir abre la reunión; reunión pasada: "La reunión ya pasó, pero tu cuenta quedó creada."; con cuenta: "Ya
// tenés cuenta." y abre la reunión; link que no sirve: "Esta invitación ya no sirve.". Administración → Invitaciones: solo
// el Dueño (botón y pantalla); Anular pide confirmar y deja de estar activa. 375 y 412 px, claro y oscuro.
// CAPTURAS=<carpeta>. Correr: node pruebas/invitar.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-27', director: 'Ana', canciones: [], banda: [] }];
const TOK = 'a'.repeat(24), MALO = 'b'.repeat(24);
let ROL = 'duenio', UNION = { reunion: { id: 'r1', nombre: 'Domingo' } }, INVS = [];
const nuevaLista = () => [{ id: 'i1', de: 'Ana', reunion: 'Domingo', creada: '2026-12-23T10:00:00Z', vence: '2026-12-30T10:00:00Z', estado: 'activa', usos: [{ nombre: 'Nico', cuando: '2026-12-23T12:00:00Z' }] },
  { id: 'i2', de: 'Leandro', reunion: '', creada: '2026-12-01T10:00:00Z', vence: '2026-12-08T10:00:00Z', estado: 'vencida', usos: [] }];
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: ROL, sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'bandaOpciones') return [{ c: 'aaaaaaaaaaaa', nombre: 'Ana', instrumentos: ['Piano'] }];
  if (a === 'editarReunion') return REUS[0];
  if (a === 'crearInvitacion') return { token: TOK, vence: '2026-12-30T10:00:00Z', reunion: b.reunion ? { id: 'r1', nombre: 'Domingo' } : null };
  if (a === 'verInvitacion') return b.token === TOK ? { de: 'Ana', reunion: { id: 'r1', nombre: 'Domingo', fecha: '2027-12-27' } } : { __err: { code: 'invitacion', error: 'Esta invitación ya no sirve.' } };
  if (a === 'entrar') return { llave: 's1.n', sid: 'n', email: 'nico@x.com', nombre: 'Nico', rol: 'usuario', perfilOk: false, inv: 'pendiente' };
  if (a === 'usarInvitacion') return { inv: 'ya', reunion: 'r1' };
  if (a === 'guardarPerfil') return { nombre: 'Nico', instrumentos: b.instrumentos, opciones: ['Voz', 'Bajo'], google: 'Nico', ok: true, union: UNION };
  if (a === 'invitaciones') return ROL === 'duenio' ? INVS : { __err: { code: 'duenio', error: 'Solo el dueño del cancionero puede hacer esto.' } };
  if (a === 'anularInvitacion') { INVS = INVS.map(x => x.id === b.id ? { ...x, estado: 'anulada' } : x); return INVS; }
  if (/^(sesiones|misNotas|misBorradores|cuentas|directores|avisos|pedidos|misPedidosLink)$/.test(a)) return [];
  return null;
};
const A = await arrancar(motor, 'invt'), { limpio, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, cred, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const pidio = a => PEDIDOS.filter(p => p.a === a);
const toast = () => ev(`document.querySelector('#toast .tm')?.textContent`);
try {
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await pantalla(w, osc); await limpio(); ROL = 'duenio'; await sesion('duenio', { perfilOk: true }); PEDIDOS.length = 0;
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);   // sin la pregunta Cantante / Músico
    // 1. Banda → Agregar persona → Invitar a la app.
    await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('#ed')`, 15000);
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    await ev(`document.querySelector('#ed').click(); true`); await hasta(`!!document.querySelector('[data-re="banda"]')`, 8000); await ev(`document.querySelector('[data-re="banda"]').click(); true`); await hasta(`!!document.querySelector('#bad')`, 8000);
    await ev(`document.querySelector('#bad').click(); true`); await hasta(`!!document.querySelector('[data-pinv]') && !!document.querySelector('[data-pc]')`);
    ok(await ev(`(() => { const b = document.querySelector('.bpx'); return !!b && b.lastElementChild.matches('[data-pinv]') && !!(document.querySelector('#bps').compareDocumentPosition(b) & 4); })()`), `${n}: "Invitar a la app" no está al final`);   // v285: en la hoja, debajo de la lista
    ok((await txt('[data-pinv]'))[0] === 'Invitar a la app Link por 7 días', `${n}: fila ${await txt('[data-pinv]')}`);
    await ev(`document.querySelector('[data-pinv]').click(); true`); await hasta(`!!document.querySelector('#binv .confirm')`);
    ok((await txt('#binv .cq'))[0] === '¿Crear invitación para la reunión Domingo - 27-12-2027?', `${n}: confirmación ${await txt('#binv .cq')}`);
    ok(pidio('crearInvitacion').length === 0, `${n}: creó antes de confirmar`);
    await foto('banda-invitar-' + n);
    await ev(`document.querySelector('#binv #y').click(); true`); await hasta(`!!window.__share`);
    const c1 = pidio('crearInvitacion').slice(-1)[0], sh = await ev('window.__share');
    ok(c1 && c1.b.reunion === 'r1', `${n}: no creó con la reunión ${JSON.stringify(c1 && c1.b)}`);
    ok(sh.text === `Te invito a unirte a la reunión del Domingo 27-12-2027 en el Cancionero. ${A.URL0}?inv=${TOK}`, `${n}: texto compartido ${sh.text}`);
    await hasta(`!document.querySelector('#binv .confirm')`).catch(() => fallas.push(`${n}: la confirmación quedó abierta`));
    // Sin Compartir: copia.
    await ev(`localStorage.setItem('test.sinShare', '1'); true`); await abrir('#/ajustes');
    await hasta(`!!document.querySelector('#ajinv')`, 10000);
    ok((await txt('#ajinv'))[0] === 'Invitar a la app Link por 7 días', `${n}: fila de Ajustes ${await txt('#ajinv')}`);
    await foto('ajustes-invitar-' + n);
    await ev(`document.querySelector('#ajinv').click(); true`); await hasta(`!!window.__copia`);
    ok(await ev('window.__copia') === `Te invito a unirte al Cancionero. ${A.URL0}?inv=${TOK}`, `${n}: copiado ${await ev('window.__copia')}`);
    ok(!pidio('crearInvitacion').slice(-1)[0].b.reunion, `${n}: desde Ajustes creó con reunión`);
    ok(await toast() === 'Link copiado', `${n}: aviso ${await toast()}`);
    await ev(`localStorage.removeItem('test.sinShare'); true`);
    // 2. Administración → Invitaciones (Dueño).
    INVS = nuevaLista();
    await abrir('#/ajustes/admin'); await hasta(`!!document.querySelector('#ivb')`, 10000);
    await ev(`document.querySelector('#ivb').click(); true`); await hasta(`location.hash === '#/ajustes/invitaciones' && document.querySelectorAll('.invl > li').length === 2`);
    ok(JSON.stringify(await txt('.invh b')) === '["Ana","Leandro"]' && JSON.stringify(await txt('.invh small')) === '["Domingo","Sin reunión"]', `${n}: lista ${await txt('.invh')}`);
    ok(JSON.stringify(await txt('.invm')) === '["Vence el 30-12-2026 · 1 entró","Venció el 08-12-2026 · Nadie entró todavía"]', `${n}: renglones ${JSON.stringify(await txt('.invm'))}`);
    ok((await txt('.invu li'))[0] === 'Nico · 23-12-2026', `${n}: quién entró ${await txt('.invu li')}`);
    ok(await ev(`document.querySelectorAll('[data-anu]').length`) === 1, `${n}: Anular en la vencida`);
    await ev(`document.querySelector('[data-anu]').click(); true`); await hasta(`!!document.querySelector('[data-ivq] .confirm')`);
    ok((await txt('[data-ivq] .cq'))[0] === '¿Anular esta invitación? El link deja de servir.', `${n}: confirmación anular`);
    await foto('invitaciones-' + n);
    await ev(`document.querySelector('[data-ivq] #y').click(); true`); await hasta(`!document.querySelector('[data-anu]')`);
    ok(pidio('anularInvitacion').slice(-1)[0]?.b.id === 'i1', `${n}: no anuló i1`);
    ok((await txt('.invst'))[0] === 'Anulada', `${n}: no dice Anulada`);
    // 3. Abrir el link sin sesión → entrar → Completá tu perfil → en la banda.
    await limpio(); UNION = { reunion: { id: 'r1', nombre: 'Domingo' } };
    await abrir('?inv=' + TOK); await hasta(`location.hash === '#/invitacion' && !!document.querySelector('.ivq')`, 10000);
    ok(!/inv=/.test(await ev('location.search')), `${n}: el token quedó en la dirección`);
    ok((await txt('.ivq'))[0] === 'Ana te invitó al cancionero · banda de Domingo', `${n}: invitación ${await txt('.ivq')}`);
    await foto('link-' + n);
    await hasta(`typeof window.__gcb === 'function'`);
    await ev(`window.__gcb({ credential: ${JSON.stringify(cred('nico@x.com'))} }); true`);
    await hasta(`location.hash === '#/completar' && !!document.querySelector('#iadd')`).catch(async () => fallas.push(`${n}: no fue a completar (${await ev('location.hash')})`));
    ok(pidio('entrar').slice(-1)[0]?.b.inv === TOK, `${n}: entrar sin el token`);
    ok(await ev(`localStorage.getItem('cancionero.inv')`) === TOK, `${n}: el token no quedó pendiente`);
    await ev(`document.querySelector('#iadd').click(); true`); await hasta(`!!document.querySelector('[data-a="Bajo"]')`);
    await ev(`document.querySelector('[data-a="Bajo"]').click(); document.querySelector('#pfg').click(); true`);
    await hasta(`/Listo, quedaste en la banda de Domingo\\./.test(document.querySelector('#cpfin')?.textContent)`).catch(async () => fallas.push(`${n}: sin "quedaste en la banda" (${await ev(`document.querySelector('#cpfin')?.textContent`)})`));
    ok(await ev(`localStorage.getItem('cancionero.inv')`) === null, `${n}: el token sigue después de completar`);
    await foto('unido-' + n);
    await ev(`document.querySelector('#cpseg').click(); true`); await hasta(`location.hash === '#/reunion/r1'`).catch(async () => fallas.push(`${n}: Seguir no abrió la reunión (${await ev('location.hash')})`));
  }
  await pantalla(375, false);
  // Reunión pasada antes de completar.
  await limpio(); UNION = { paso: 1 };
  await abrir('?inv=' + TOK); await hasta(`typeof window.__gcb === 'function' && !!document.querySelector('.ivq')`, 10000);
  await ev(`window.__gcb({ credential: ${JSON.stringify(cred('nico@x.com'))} }); true`); await hasta(`!!document.querySelector('#iadd')`);
  await ev(`document.querySelector('#iadd').click(); true`); await hasta(`!!document.querySelector('[data-a="Voz"]')`);
  await ev(`document.querySelector('[data-a="Voz"]').click(); document.querySelector('#pfg').click(); true`);
  await hasta(`/La reunión ya pasó, pero tu cuenta quedó creada\\./.test(document.querySelector('#cpfin')?.textContent)`).catch(() => fallas.push('reunión pasada: sin el mensaje'));
  // Ya tiene cuenta: "Ya tenés cuenta." y abre la reunión.
  await limpio(); await sesion('usuario', { perfilOk: true }); ROL = 'usuario';
  await abrir('?inv=' + TOK); await hasta(`location.hash === '#/reunion/r1'`, 10000).catch(async () => fallas.push(`ya tiene cuenta: no abrió la reunión (${await ev('location.hash')})`));
  ok(await toast() === 'Ya tenés cuenta.', `ya tiene cuenta: aviso ${await toast()}`);
  ok(await ev(`localStorage.getItem('cancionero.inv')`) === null, 'ya tiene cuenta: el token quedó');
  // Link que no sirve.
  await limpio(); await abrir('?inv=' + MALO); await hasta(`/Esta invitación ya no sirve\\./.test(document.querySelector('#ivx')?.textContent)`, 10000).catch(() => fallas.push('link malo: sin el mensaje'));
  // Usuario y Admin: sin Invitaciones en Administración; la pantalla dice que es del Dueño. Sin cuenta: sin "Invitar a la app".
  for (const r of ['admin', 'usuario']) { await limpio(); ROL = r; await sesion(r, { perfilOk: true });
    if (r === 'admin') { await abrir('#/ajustes/admin'); await hasta(`!!document.querySelector('#drb')`, 10000); ok(!(await ev(`!!document.querySelector('#ivb')`)), 'Admin ve el botón Invitaciones'); }
    await abrir('#/ajustes/invitaciones'); await pausa(800);
    ok(/Solo el dueño ve las invitaciones/.test(await ev(`document.querySelector('#invs')?.textContent || ''`)), `${r}: ve la pantalla de Invitaciones`); }
  await limpio(); await abrir('#/ajustes'); await hasta(`!!document.querySelector('.ajidx')`, 10000);
  ok(!(await ev(`!!document.querySelector('#ajinv')`)), 'sin cuenta: ve "Invitar a la app"');
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href'), (await ev('document.querySelector("#app").innerText')).slice(0, 200)); } catch {} }
finally { await A.fin(); }
if (fallas.length) { console.log('invitar: FALLA', fallas); process.exit(1); }
console.log('invitar: ok (banda con confirmación y Compartir, Ajustes con copia, link → completar → banda, reunión pasada, ya con cuenta, link malo, Invitaciones solo Dueño con Anular; 375/412 claro/oscuro)');
process.exit(0);
