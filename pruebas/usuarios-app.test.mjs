// v295: Usuarios en la app (Chrome sin ventana, motor simulado, datos inventados): la lista con instrumentos y el resumen en
// un renglón a 360 px; el detalle con lo asociado; Admin ve y no tiene cómo cambiar nada; el Dueño quita un instrumento y
// elimina una cuenta (aviso en rojo con lo que tiene asociado; Cancelar no hace nada) y la banda queda con la persona sin
// cuenta; ni la propia, ni la del Dueño, ni la de un Administrador traen el botón. A 375 y 412 reales, claro y oscuro.
// v300: el detalle se abre con menos de 300 ms de trabajo con la CPU 6 veces más lenta (v312: 50 ms de procesador, no de reloj) y el motor sin contestar; si la respuesta de eliminar
// v325: también con mucho historial (103 canciones dirigidas y 40 reuniones, como la cuenta más grande de verdad), con el mismo límite.
// se corta, tarda o dice que ya no está, termina bien y sin error; si de verdad no se eliminó, lo dice.
// Correr: node pruebas/usuarios-app.test.mjs   (CAPTURAS=carpeta guarda capturas)
import { arrancar } from './app-comun.mjs';
let ROL, CTAS, BANDA, FALLA = false, ELIM = '', FRENO = null, VIEJA = false, GRANDE = false;   // GRANDE: cnad con mucho historial · ELIM: qué pasa con la respuesta de eliminar · FRENO: cuentaDetalle espera · VIEJA: la lista sin el detalle, como la de antes de v300
const cta = (c, email, nombre, rol, instrumentos, bandas, cargadas) => ({ c, email, nombre, rol, instrumentos, bandas, cargadas, oculto: false });
const reiniciar = rol => { ROL = rol; FALLA = false; ELIM = ''; FRENO = null; VIEJA = GRANDE = false; BANDA = [{ n: 'Pablo Prueba', c: 'cpab', i: ['Voz', 'Piano'] }];
  CTAS = [cta('cdue', 'due@x.com', 'Dora Dueña', 'duenio', ['Voz'], 1, 0), cta('cadm', 'adm@x.com', 'Ada Admin', 'admin', ['Bajo'], 0, 0),
    cta('cpab', 'pablo@x.com', 'Pablo Prueba', 'usuario', ['Voz', 'Piano'], 2, 1), cta('clar', 'una.cuenta.con.un.email.bien.largo.de.prueba@ejemplo-inventado.com', 'María de los Ángeles Fernández Inventada', 'usuario', ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica'], 112, 128),
    cta('cnad', 'nadie@x.com', '', 'usuario', [], 0, 0)]; };
const fechas = n => Array.from({ length: n }, (_, i) => ({ titulo: 'Canción inventada ' + (i + 1), f: '2026-11-0' + (i + 1), t: 'G' }));
const detalle = c => { const x = CTAS.find(y => y.c === c); if (!x) return { __err: { code: 'no-existe', error: 'Esa cuenta ya no está.' } };
  return { ...x, ...(c === 'cpab' ? { director: 'Pablo Prueba', reuniones: [{ id: 'r1', nombre: 'Domingo especial', fecha: '2027-01-03', dirigio: false, toca: ['Voz', 'Piano'] }, { id: 'r2', nombre: '', fecha: '2026-12-06', dirigio: true, toca: ['Voz'] }],
    cargas: [{ titulo: 'Canción nueva', estado: 'aprobada', fecha: '2026-12-01T10:00:00Z' }, { titulo: 'A medias', estado: 'borrador', fecha: '2026-12-02T10:00:00Z' }], canciones: fechas(7), invitaciones: [{ reunion: 'Domingo especial', creada: '2026-12-20T10:00:00Z', vence: '2026-12-30T10:00:00Z', estado: 'activa', usos: 1 }] }
    : c === 'cnad' && GRANDE ? { director: 'Otro', bandas: 40, reuniones: Array.from({ length: 40 }, (_, i) => ({ id: 'g' + i, nombre: '', fecha: `2026-${String(1 + i % 12).padStart(2, '0')}-${String(1 + i % 28).padStart(2, '0')}`, dirigio: true, toca: ['Voz'] })), cargas: [], canciones: Array.from({ length: 103 }, (_, i) => ({ titulo: 'Canción inventada ' + i, f: '2026-11-05', t: 'G' })), invitaciones: [] }
    : { director: '', reuniones: [], cargas: [], canciones: [], invitaciones: [] }) }; };
const solo = f => ROL === 'duenio' ? f() : { __err: { code: 'duenio', error: 'Solo el dueño del cancionero puede hacer esto.' } };
const YO = { duenio: 'due@x.com', admin: 'adm@x.com' };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo especial', fecha: '2027-01-03', director: 'Eva', canciones: [], banda: BANDA }], personas: ['Eva'] };
  if (a === 'cuenta') return { email: YO[ROL], rol: ROL, sid: 'a', celulares: 1, perfil: { nombre: 'Yo', ok: true, opciones: ['Voz'], instrumentos: ['Voz'], google: 'Yo', disponible: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'cuentas') return VIEJA ? CTAS : CTAS.map(x => detalle(x.c));
  if (a === 'cuentaDetalle') return FRENO ? FRENO.then(() => detalle(b.c)) : detalle(b.c);
  if (a === 'editarPerfil') return solo(() => { Object.assign(CTAS.find(y => y.c === b.c), { nombre: b.nombre, instrumentos: b.instrumentos }); return detalle(b.c); });
  if (a === 'eliminarCuenta') return solo(() => { if (ELIM === 'nada') return { __corta: 1 }; if (FALLA) return { __err: { code: 'ocupado', error: 'El motor está ocupado.' } }; CTAS = CTAS.filter(y => y.c !== b.c); BANDA = BANDA.map(p => p.c === b.c ? { ...p, c: '' } : p);
    return ELIM === 'corta' ? { __corta: 1 } : ELIM === 'ya' ? { __err: { code: 'no-existe', error: 'Esa cuenta ya no está.' } } : ELIM === 'colgada' ? new Promise(() => {}) : true; });
  if (/^(sesiones|avisos|pedidos|misPedidosLink|misBorradores|directores|bandaOpciones)$/.test(a)) return [];
  return {};
};
const { limpio, cdp, S, ev, hasta, abrir, foto, pantalla, sesion, txt, PEDIDOS, fin } = await arrancar(motor, 'usuarios');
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
  ok(!(await hay('#use')) && !(await hay('#us .ix')) && !(await hay('#usx')), 'Admin: sin editar ni eliminar');
  const T = (await txt('#us'))[0];
  for (const x of ['Reuniones (2)', 'Domingo especial', 'En la banda: Voz, Piano', 'Dirige · En la banda: Voz', 'Canciones y borradores que cargó (2)', 'A medias Borrador', 'Canciones que dirigió (7)', 'Ver las otras 2', 'Invitaciones que creó (1)', 'Activa · entró 1 persona']) ok(T.includes(x), 'detalle: falta ' + x);
  await foto('usuario-admin-375-claro');
  await clic('.back'); await hasta(`location.hash === '#/ajustes/usuarios' && !!document.querySelector('.usrs')`); await clic('.back'); await hasta(`location.hash === '#/ajustes/admin'`);
  ok(!pedidos('eliminarCuenta').length && !pedidos('editarPerfil').length, 'Admin: ningún pedido de cambio');

  // ---- Dueño ----
  reiniciar('duenio'); await limpio(); await sesion('duenio', { email: 'due@x.com' });
  await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
  for (const [w, osc] of [[360, false], [375, false], [412, true]]) { await pantalla(w, osc); await hasta(`innerWidth === ${w}`); await reposo();
    ok(await resumenes(), `${w}: un resumen no entra en un renglón`); ok(await ancho(), `lista ${w}: se ensancha`); await foto(`usuarios-${w}`); }
  await pantalla(375, false);
  // Ni la propia ni la de un Administrador.
  for (const [c, n] of [['cdue', 'propia'], ['cadm', 'Administrador']]) { await clic(`a[href="#/ajustes/usuarios/${c}"]`); await hasta(`document.querySelectorAll('.usd').length >= 5`); ok(!(await hay('#usx')), n + ': sin Eliminar'); ok(await hay('#use') === (c === 'cadm'), n + ': Editar perfil');
    if (c === 'cadm') ok((await txt('#us'))[0].includes('Para eliminarla, destildá'), 'Administrador: dice qué hacer'); await clic('.back'); await hasta(`!!document.querySelector('.usrs')`); }
  // Quitar un instrumento (v332: dentro de Editar perfil; lo demás, en editar-perfil-app): Cancelar no hace nada; Guardar, sí.
  await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`!!document.querySelector('#use')`); ok(!(await hay('#us .ix')), 'sin editar no hay × para quitar');
  await clic('#use'); await hasta(`!!document.querySelector('#upf [data-q="Voz"]')`); await clic('#upf [data-q="Voz"]'); await hasta(`!document.querySelector('#upf [data-q="Voz"]')`);
  await reposo(); await foto('usuario-quitar-375'); await clic('#upf #n'); await hasta(`!document.querySelector('#upf')`); ok(!pedidos('editarPerfil').length && (await txt('#usp .ichip')).join() === 'Voz,Piano', 'quitar: Cancelar no manda nada');
  await clic('#use'); await hasta(`!!document.querySelector('#upf')`); await clic('#upf [data-q="Voz"]'); await clic('#upf #y'); await hasta(`!document.querySelector('#upf') && document.querySelectorAll('#usp .ichip').length === 1`);
  ok(JSON.stringify(pedidos('editarPerfil').map(b => [b.c, b.instrumentos])) === '[["cpab",["Piano"]]]', 'quitar: pedido'); ok(BANDA[0].i.length === 2, 'la banda no cambia');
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
  // v300: la respuesta de eliminar se corta, llega tarde (nunca) o dice que ya no está, con la cuenta eliminada: termina bien.
  for (const [w, osc, como] of [[375, false, 'corta'], [412, true, 'corta'], [375, true, 'ya'], [412, false, 'colgada']]) {
    reiniciar('duenio'); await limpio(); await pantalla(w, osc); await sesion('duenio', { email: 'due@x.com' }); await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
    ELIM = como; await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`!!document.querySelector('#usx')`); await clic('#usx'); await hasta(`!!document.querySelector('#usq #y')`);
    await ev(`window.__err = []; new MutationObserver(() => document.querySelectorAll('.err').forEach(e => e.textContent && window.__err.push(e.textContent))).observe(document.body, { childList: true, subtree: true, characterData: true }); true`);
    await clic('#usq #y'); await hasta(`location.hash === '#/ajustes/usuarios' && document.querySelectorAll('.usrs li').length === 4 && !document.querySelector('#usq')`, 25000);
    ok(!(await txt('.usrs b')).includes('Pablo Prueba'), `${como} ${w}: sigue en la lista`); ok((await ev('window.__err')).length === 0, `${como} ${w}: mostró un error ` + await ev('window.__err.join()')); await foto(`usuario-eliminada-${como}-${w}`); }
  // Se cortó y el motor no la eliminó: pasado el tope, lo dice y se puede repetir.
  reiniciar('duenio'); await limpio(); await pantalla(375, false); await sesion('duenio', { email: 'due@x.com' }); await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
  ELIM = 'nada'; await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`!!document.querySelector('#usx')`); await clic('#usx'); await hasta(`!!document.querySelector('#usq #y')`); await clic('#usq #y');
  await hasta(`document.querySelector('#usq .err').textContent === 'No se eliminó. Probá de nuevo.'`, 45000); ok(await ev(`!document.querySelector('#usq #y').disabled`), 'no se eliminó: se puede repetir');

  // v300: el detalle al instante: CPU 6 veces más lenta y el motor sin contestar. Desde el toque hasta que se pintó.
  // v312: el reloj sube al doble o al cuádruple si otros programas ocupan la máquina (75 → 600 ms con el mismo código): se mide el tiempo
  // de procesador de la página (threadTicks, sin contar el frenado: 300 ms a 6x son 50). El reloj queda solo con un tope amplio, por si espera algo.
  await cdp('Performance.enable', { timeDomain: 'threadTicks' }, S); const cpu = async () => (await cdp('Performance.getMetrics', {}, S)).result.metrics.find(m => m.name === 'TaskDuration').value * 1000;
  const abre = async (c, listo) => ev(`(async () => { const a = document.querySelector('a[href="#/ajustes/usuarios/${c}"]'), t = performance.now(); a.click(); while (!(${listo})) await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); return Math.round(performance.now() - t); })()`);
  // v364: tres vueltas (app abierta de nuevo en cada una) y vale la menor: el código siempre da lo mismo, y lo que otro programa le saca al procesador
  // (o una limpieza de memoria de Chrome justo ahí) solo puede sumar. Un detalle lento de verdad da de más en las tres.
  const MED = {};
  for (const [w, osc] of [[375, false], [412, true], [375, false], [412, true], [375, false], [412, true]]) { reiniciar('duenio'); GRANDE = true; await limpio(); await pantalla(w, osc); await sesion('duenio', { email: 'due@x.com' }); await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
    let soltar; FRENO = new Promise(r => { soltar = r; }); await cdp('Emulation.setCPUThrottlingRate', { rate: 6 }, S);
    for (const c of ['cpab', 'clar', 'cnad']) { const c0 = await cpu(), ms = await abre(c, `document.querySelectorAll('.usd').length === 6`), tr = Math.round(await cpu() - c0); (MED[`${c} a ${w} px`] ||= []).push([tr, ms]);
      await clic('.back'); await hasta(`!!document.querySelector('.usrs')`); }
    // Lo nuevo llega con la pregunta abierta: no la cierra; al cancelar, se ve.
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S); await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`!!document.querySelector('#usx')`); await clic('#usx'); await hasta(`!!document.querySelector('#usq #y')`);
    CTAS = CTAS.map(x => x.c === 'cpab' ? { ...x, instrumentos: ['Saxo'] } : x); soltar(); await hasta(`localStorage['cancionero.cuentas'].includes('Saxo')`);
    ok(await hay('#usq #y') && (await txt('#usp .ichip')).join() !== 'Saxo', `${w}: la pregunta sigue abierta`); await clic('#usq #n'); await hasta(`document.querySelector('#usp .ichip')?.textContent === 'Saxo' && !document.querySelector('#usq #y')`); }
  for (const [q, L] of Object.entries(MED)) { const tr = Math.min(...L.map(x => x[0])), ms = Math.min(...L.map(x => x[1])), d = `detalle ${q}: ${tr} ms de procesador (${L.map(x => x[0]).join(', ')}); reloj, CPU 6x: ${ms} ms`; console.log('  ' + d); ok(L.length === 3 && tr > 0 && tr < 50 && ms < 2000, d); }
  // Con la lista guardada de antes (sin el detalle): al instante, instrumentos y resumen; después, el resto.
  reiniciar('duenio'); VIEJA = true; await limpio(); await pantalla(375, false); await sesion('duenio', { email: 'due@x.com' }); await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 5`);
  let soltar; FRENO = new Promise(r => { soltar = r; }); await clic('a[href="#/ajustes/usuarios/cpab"]'); await hasta(`document.querySelector('#us .ichip')?.textContent === 'Voz' && document.querySelector('#us').innerText.includes('En 2 bandas · cargó 1 canción')`); await foto('usuario-parcial-375');
  soltar(); await hasta(`document.querySelectorAll('.usd').length === 6`); VIEJA = false;

  // Sin perfil ni nada: se ve igual.
  await abrir('#/ajustes/usuarios/cnad'); await hasta(`document.querySelectorAll('.usd').length === 6`); ok((await txt('#us'))[0].includes('Todavía no eligió ninguno.'), 'cuenta vacía');
} catch (e) { fallas.push(String(e.message || e)); } finally { await fin(); }
console.log(fallas.length ? 'usuarios-app: FALLA ' + JSON.stringify(fallas, null, 1) : `usuarios-app: ok (${bien} comprobaciones)`); process.exit(fallas.length ? 1 : 0);
