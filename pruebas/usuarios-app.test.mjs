// v295: Usuarios en la app (Chrome sin ventana, motor simulado, datos inventados): la lista con instrumentos y el resumen en
// un renglón a 360 px; el detalle con lo asociado; Admin ve y no tiene cómo cambiar nada; el Dueño quita un instrumento y
// elimina una cuenta (aviso en rojo con lo que tiene asociado; Cancelar no hace nada) y la banda queda con la persona sin
// cuenta; ni la propia, ni la del Dueño, ni la de un Administrador traen el botón. A 375 y 412 reales, claro y oscuro.
// Correr: node pruebas/usuarios-app.test.mjs   (CAPTURAS=carpeta guarda capturas)
import { arrancar } from './app-comun.mjs';
let ROL, CTAS, BANDA, FALLA = false;
const cta = (c, email, nombre, rol, instrumentos, bandas, cargadas) => ({ c, email, nombre, rol, instrumentos, bandas, cargadas, oculto: false });
const reiniciar = rol => { ROL = rol; FALLA = false; BANDA = [{ n: 'Pablo Prueba', c: 'cpab', i: ['Voz', 'Piano'] }];
  CTAS = [cta('cdue', 'due@x.com', 'Dora Dueña', 'duenio', ['Voz'], 1, 0), cta('cadm', 'adm@x.com', 'Ada Admin', 'admin', ['Bajo'], 0, 0),
    cta('cpab', 'pablo@x.com', 'Pablo Prueba', 'usuario', ['Voz', 'Piano'], 2, 1), cta('clar', 'una.cuenta.con.un.email.bien.largo.de.prueba@ejemplo-inventado.com', 'María de los Ángeles Fernández Inventada', 'usuario', ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica'], 112, 128),
    cta('cnad', 'nadie@x.com', '', 'usuario', [], 0, 0)]; };
const fechas = n => Array.from({ length: n }, (_, i) => ({ titulo: 'Canción inventada ' + (i + 1), f: '2026-11-0' + (i + 1), t: 'G' }));
const detalle = c => { const x = CTAS.find(y => y.c === c); if (!x) return { __err: { code: 'no-existe', error: 'Esa cuenta ya no está.' } };
  return { ...x, ...(c === 'cpab' ? { director: 'Pablo Prueba', reuniones: [{ id: 'r1', nombre: 'Domingo especial', fecha: '2027-01-03', dirigio: false, toca: ['Voz', 'Piano'] }, { id: 'r2', nombre: '', fecha: '2026-12-06', dirigio: true, toca: ['Voz'] }],
    cargas: [{ titulo: 'Canción nueva', estado: 'aprobada', fecha: '2026-12-01T10:00:00Z' }, { titulo: 'A medias', estado: 'borrador', fecha: '2026-12-02T10:00:00Z' }], canciones: fechas(7), invitaciones: [{ reunion: 'Domingo especial', creada: '2026-12-20T10:00:00Z', vence: '2026-12-30T10:00:00Z', estado: 'activa', usos: 1 }] }
    : { director: '', reuniones: [], cargas: [], canciones: [], invitaciones: [] }) }; };
const solo = f => ROL === 'duenio' ? f() : { __err: { code: 'duenio', error: 'Solo el dueño del cancionero puede hacer esto.' } };
const YO = { duenio: 'due@x.com', admin: 'adm@x.com' };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo especial', fecha: '2027-01-03', director: 'Eva', canciones: [], banda: BANDA }], personas: ['Eva'] };
  if (a === 'cuenta') return { email: YO[ROL], rol: ROL, sid: 'a', celulares: 1, perfil: { nombre: 'Yo', ok: true, opciones: ['Voz'], instrumentos: ['Voz'], google: 'Yo', disponible: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'cuentas') return CTAS;
  if (a === 'cuentaDetalle') return detalle(b.c);
  if (a === 'quitarInstrumento') return solo(() => { const x = CTAS.find(y => y.c === b.c); x.instrumentos = x.instrumentos.filter(i => i !== b.instrumento); return detalle(b.c); });
  if (a === 'eliminarCuenta') return solo(() => { if (FALLA) return { __err: { code: 'ocupado', error: 'El motor está ocupado.' } }; CTAS = CTAS.filter(y => y.c !== b.c); BANDA = BANDA.map(p => p.c === b.c ? { ...p, c: '' } : p); return CTAS; });
  if (/^(sesiones|avisos|pedidos|misPedidosLink|misBorradores|directores|bandaOpciones)$/.test(a)) return [];
  return {};
};
const { limpio, ev, hasta, abrir, foto, pantalla, sesion, txt, PEDIDOS, fin } = await arrancar(motor, 'usuarios');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); };
const clic = s => ev(`(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e) throw new Error('no está ' + ${JSON.stringify(s)}); e.click(); return true; })()`), hay = s => ev(`!!document.querySelector(${JSON.stringify(s)})`);
const pedidos = a => PEDIDOS.filter(p => p.a === a).map(p => p.b), llego = async (a, n = 1) => { for (const t = Date.now(); pedidos(a).length < n;) { if (Date.now() - t > 8000) throw new Error('no llegó el pedido ' + a); await ev('new Promise(r => setTimeout(r, 50, true))'); } };
const ancho = () => ev('document.documentElement.scrollWidth <= innerWidth');
// Todo lo que se ve entra en la pantalla y los renglones de resumen, enteros en uno solo.
const resumenes = () => ev(`[...document.querySelectorAll('.usre')].every(e => e.scrollWidth <= e.clientWidth && e.getClientRects().length === 1 && e.offsetHeight < 1.9 * parseFloat(getComputedStyle(e).fontSize))`);
const reposo = () => hasta(`!document.getAnimations().some(a => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)`);
const pie = s => ev(`(() => { const e = document.querySelector(${JSON.stringify(s)}); e.scrollIntoView({ block: 'center' }); return true; })()`);
try {
  // ---- Admin: ve, no cambia ----
  reiniciar('admin'); await limpio(); await pantalla(375, false); await sesion('admin', { email: 'adm@x.com' });
  await abrir('#/ajustes/admin'); await hasta(`!!document.querySelector('#usb')`); await clic('#usb'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
  ok(JSON.stringify(await txt('.usre')) === JSON.stringify(['En 1 banda', 'Sin bandas ni canciones', 'En 2 bandas · cargó 1 canción', 'En 112 bandas · cargó 128 canciones', 'Sin bandas ni canciones']), 'resúmenes: ' + JSON.stringify(await txt('.usre')));
  ok((await txt('.usrs li:nth-child(3) .usin')).join('|') === 'pablo@x.com|Voz, Piano', 'instrumentos en la lista');
  ok(!(await hay('.usrs input')), 'Admin: sin marcas para cambiar');
  await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`document.querySelectorAll('.usd').length === 5`); await reposo();
  ok(!(await hay('[data-qi]')) && !(await hay('#usx')), 'Admin: sin quitar ni eliminar');
  const T = (await txt('#us'))[0];
  for (const x of ['Reuniones (2)', 'Domingo especial', 'En la banda: Voz, Piano', 'Dirige · En la banda: Voz', 'Canciones y borradores que cargó (2)', 'A medias Borrador', 'Canciones que dirigió (7)', 'Ver las otras 2', 'Invitaciones que creó (1)', 'Activa · entró 1 persona']) ok(T.includes(x), 'detalle: falta ' + x);
  await foto('usuario-admin-375-claro');
  await clic('.back'); await hasta(`location.hash === '#/ajustes/usuarios' && !!document.querySelector('.usrs')`); await clic('.back'); await hasta(`location.hash === '#/ajustes/admin'`);
  ok(!pedidos('eliminarCuenta').length && !pedidos('quitarInstrumento').length, 'Admin: ningún pedido de cambio');

  // ---- Dueño ----
  reiniciar('duenio'); await limpio(); await sesion('duenio', { email: 'due@x.com' });
  await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
  for (const [w, osc] of [[360, false], [375, false], [412, true]]) { await pantalla(w, osc); await hasta(`innerWidth === ${w}`); await reposo();
    ok(await resumenes(), `${w}: un resumen no entra en un renglón`); ok(await ancho(), `lista ${w}: se ensancha`); await foto(`usuarios-${w}`); }
  await pantalla(375, false);
  // Ni la propia ni la de un Administrador.
  for (const [c, n] of [['cdue', 'propia'], ['cadm', 'Administrador']]) { await clic(`a[href="#/ajustes/usuarios/${c}"]`); await hasta(`document.querySelectorAll('.usd').length >= 5`); ok(!(await hay('#usx')), n + ': sin Eliminar');
    if (c === 'cadm') ok((await txt('#us'))[0].includes('primero destildá'), 'Administrador: dice qué hacer'); await clic('.back'); await hasta(`!!document.querySelector('.usrs')`); }
  // Quitar un instrumento: Cancelar no hace nada; Sí, lo quita.
  await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`!!document.querySelector('[data-qi="Voz"]')`);
  await clic('[data-qi="Voz"]'); await hasta(`!!document.querySelector('#usi #y')`); ok((await txt('#usi .cq'))[0] === '¿Quitar Voz del perfil de Pablo Prueba? Las bandas ya armadas no cambian.', 'quitar: texto');
  await reposo(); await foto('usuario-quitar-375'); await clic('#usi #n'); await hasta(`!document.querySelector('#usi #y')`); ok(!pedidos('quitarInstrumento').length, 'quitar: Cancelar no manda nada');
  await clic('[data-qi="Voz"]'); await hasta(`!!document.querySelector('#usi #y')`); await clic('#usi #y'); await hasta(`!document.querySelector('[data-qi="Voz"]') && !!document.querySelector('[data-qi="Piano"]')`);
  ok(JSON.stringify(pedidos('quitarInstrumento').map(b => [b.c, b.instrumento])) === '[["cpab","Voz"]]', 'quitar: pedido'); ok(BANDA[0].i.length === 2, 'la banda no cambia');
  // Eliminar: el aviso, a 375 y 412, claro y oscuro.
  await clic('#usx'); await hasta(`!!document.querySelector('#usq #y')`);
  ok((await txt('#usxt'))[0] === '¿Estás seguro?' && (await txt('#usxd'))[0] === 'Está en 2 bandas, cargó 1 canción, tiene 1 borrador, dirigió 7 canciones y tiene 1 invitación activa.', 'aviso: ' + (await txt('#usxd'))[0]);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) { await pantalla(w, osc); await hasta(`innerWidth === ${w}`); await pie('#usq'); await reposo();
    ok(await ancho(), `aviso ${w}: se ensancha`);
    const con = await ev(`(() => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = x => { c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; }, lum = v => v.slice(0, 3).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
      const p = document.querySelector('#usxd'); let f = p; while (/^(transparent|rgba\\(0, 0, 0, 0\\))$/.test(getComputedStyle(f).backgroundColor)) f = f.parentElement; const [a, b] = [lum(rgb(getComputedStyle(p).color)), lum(rgb(getComputedStyle(f).backgroundColor))].sort((x, y) => y - x); return (a + .05) / (b + .05); })()`);
    ok(con >= 4.5, `aviso ${w} ${osc ? 'oscuro' : 'claro'}: contraste ${con}`); await foto(`usuario-eliminar-${w}-${osc ? 'oscuro' : 'claro'}`); }
  await clic('#usq #n'); await hasta(`!document.querySelector('#usq #y')`); ok(!pedidos('eliminarCuenta').length, 'eliminar: Cancelar no manda nada');
  // Si el motor falla, se ve el error y se puede repetir.
  FALLA = true; await clic('#usx'); await hasta(`!!document.querySelector('#usq #y')`); await clic('#usq #y'); await hasta(`document.querySelector('#usq .err').textContent === 'El motor está ocupado.'`);
  ok(await ev(`!document.querySelector('#usq #y').disabled`), 'después de un error se puede repetir'); FALLA = false;
  const antes = pedidos('todo').length; await clic('#usq #y'); await hasta(`location.hash === '#/ajustes/usuarios' && document.querySelectorAll('.usrs li').length === 4`); await llego('todo', antes + 1);
  ok(!(await txt('.usrs b')).includes('Pablo Prueba'), 'sale de la lista'); ok(pedidos('eliminarCuenta').every(b => b.c === 'cpab'), 'pedido con el id');
  await hasta(`Object.keys(localStorage).some(k => /reuniones$/.test(k) && localStorage[k].includes('Pablo Prueba') && !localStorage[k].includes('cpab'))`);   // la app ya tiene la banda nueva
  await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
  await abrir('?r=r1&b=1'); await hasta(`!!document.querySelector('.bnd li')`).catch(async () => { throw new Error('sin banda: ' + await ev('location.hash + document.body.innerText.slice(0, 300)')); }); ok((await txt('.bnd .bndh'))[0].startsWith('Pablo Prueba sin cuenta') && (await txt('.bnd .ichip')).length === 2, 'en la banda: ' + (await txt('.bnd li'))[0]); await foto('usuario-banda-375');
  // Sin perfil ni nada: se ve igual.
  await abrir('#/ajustes/usuarios/cnad'); await hasta(`document.querySelectorAll('.usd').length === 6`); ok((await txt('#us'))[0].includes('Todavía no eligió ninguno.'), 'cuenta vacía');
} catch (e) { fallas.push(String(e.message || e)); } finally { await fin(); }
console.log(fallas.length ? 'usuarios-app: FALLA ' + JSON.stringify(fallas, null, 1) : `usuarios-app: ok (${bien} comprobaciones)`); process.exit(fallas.length ? 1 : 0);
