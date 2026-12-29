// v290: Ajustes → Avisos y disponibilidad → Notificaciones, en la app. Emulación Android con toques reales, 375 y 412 px,
// claro y oscuro. Firebase es falso (app-comun.mjs).
// - Al abrir con sesión, si este celular las tenía activadas, el token se vuelve a mandar al motor (a=push).
// - El interruptor muestra lo que dice el motor: si contesta que no está (activo false / falla), queda apagado y lo dice.
// - Lo guardado en el celular es por cuenta: con otra cuenta en el mismo celular no aparece "activadas".
// - "Enviar prueba": cada resultado del motor se dice en palabras simples.
// CAPTURAS=<carpeta>. Correr: node pruebas/notificaciones-app.test.mjs
import { arrancar } from './app-comun.mjs';

let PREG = false, FALLA = false, OTRA = false, ACTIVO = true, PRUEBA = { registrado: true, res: 'ok', cod: 200, motivo: '', borrado: false };
const motor = async (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [], personas: [] };
  if (a === 'cuenta') return { email: OTRA ? 'otra@x.com' : 'yo@x.com', rol: 'usuario', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true, ...(PREG ? { preguntarAvisos: true } : {}) }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'push') return b.quitar ? { activo: false } : { activo: ACTIVO };
  if (a === 'pushPrueba') return PRUEBA;
  if (a === 'guardarPerfil') { if (FALLA) return { __err: { code: 'x', error: 'Sin conexión.' } }; return { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true, disponible: b.disponible }; }
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|misPedidosLink|cuentas|bandaOpciones)$/.test(a)) return [];
  return null;
};
const A = await arrancar(motor, 'notifapp'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS, URL0 } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const tocar = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); true`); await pausa(120);
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(200); };
const K = 'cancionero.push:1BjV_7ZrAKoO0IW6F92YGLj8bGyMfjDnc:yo@x.com';
const pushes = () => PEDIDOS.filter(p => p.a === 'push' && !p.b.quitar).length;
try {
  await cdp('Browser.grantPermissions', { permissions: ['notifications'], origin: URL0.replace(/\/$/, '') });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; ACTIVO = true; OTRA = false; await pantalla(w, osc);
    await limpio(); await sesion('usuario', { perfilOk: true });
    // 1) Apagadas: activar con un toque en el interruptor.
    await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#ntsw')`, 15000);
    ok(await ev('innerWidth') === w, `${n}: ancho`);
    ok(!(await ev(`document.querySelector('#ntsw').checked`)), `${n}: empieza prendido sin haberlo activado`);
    ok(await ev(`document.querySelector('.ntpr').hidden`), `${n}: "Enviar prueba" visible con las notificaciones apagadas`);
    await pausa(1800); let p0 = pushes(); await tocar('#ntsw'); await hasta(`document.querySelector('#ntsw-d').textContent === 'Notificaciones activadas'`);
    ok(pushes() === p0 + 1, `${n}: activar no mandó el token`);
    ok(await ev(`localStorage.getItem(${JSON.stringify(K)}) === 'tokFalso_aaaaaaaaaaaaaaaaaaaaaa'`), `${n}: no quedó guardado por cuenta`);
    ok(!(await ev(`localStorage.getItem('cancionero.push')`)), `${n}: quedó la clave vieja sin cuenta`);
    // 2) Enviar prueba: cada respuesta en palabras simples.
    ok(!(await ev(`document.querySelector('.ntpr').hidden`)), `${n}: no aparece "Enviar prueba"`);
    const probar = async () => { await tocar('#ntpr'); await hasta(`!/Enviando/.test(document.querySelector('#nth').textContent) && document.querySelector('#nth').textContent !== ''`); return (await txt('#nth'))[0]; };
    PRUEBA = { registrado: true, res: 'ok', cod: 200 };
    ok(/Enviada: en segundos tiene que sonar/.test(await probar()), `${n}: prueba ok → ${await txt('#nth')}`);
    // v311: el aire, con la escala: 24 entre filas, 16 hasta el botón, 8 hasta el resultado.
    const aire = () => ev(`document.fonts.ready.then(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return [r('#nt .fila-aj').top - r('#dsp .fila-aj').bottom, r('#ntpr').top - r('#nt .fila-aj').bottom, r('#nth').top - r('#ntpr').bottom].map(Math.round); })`);
    ok(JSON.stringify(await aire()) === '[24,16,8]', `${n}: aire ${await aire()}`);
    await foto(`notif-${n}-prueba`);
    // v311: la ayuda de "Disponible para reuniones" dice cómo está; si no se guardó, vuelve.
    const disp = async (t, q) => { await hasta(`document.querySelector('#pfd-d').textContent === ${JSON.stringify(t)}`).catch(() => {}); ok((await txt('#pfd-d'))[0] === t, `${n}: ${q}: ${await txt('#pfd-d')}`); };
    await disp('Te pueden sumar a bandas nuevas', 'prendido'); await tocar('#pfd'); await disp('No te suman a bandas nuevas', 'apagado'); await foto(`notif-${n}-nodisponible`); FALLA = true; await tocar('#pfd'); await hasta(`/No se guardó/.test(document.querySelector('#dspe').textContent)`); await disp('No te suman a bandas nuevas', 'falló'); FALLA = false; await tocar('#pfd'); await disp('Te pueden sumar a bandas nuevas', 'de nuevo');
    ok(await ev(`(() => { const b = document.querySelector('#ntpr').getBoundingClientRect(); return b.height >= 44 && b.right <= innerWidth; })()`), `${n}: botón chico o afuera`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: se ensancha`);
    PRUEBA = { registrado: true, res: 'error', cod: 500, motivo: 'INTERNAL', borrado: false };
    ok(/No salió: error de Firebase \(INTERNAL\)/.test(await probar()), `${n}: prueba 500 → ${await txt('#nth')}`);
    // v298: sin anotar y vencido se distinguen; en los dos queda apagado.
    PRUEBA = { registrado: false };
    ok(/^Sin anotar: apagá y prendé el interruptor$/.test(await probar()), `${n}: prueba sin anotar → ${await txt('#nth')}`);
    ok(!(await ev(`document.querySelector('#ntsw').checked`)), `${n}: sin anotar, el interruptor sigue prendido`);
    await tocar('#ntsw'); await hasta(`document.querySelector('#ntsw-d').textContent === 'Notificaciones activadas'`);
    PRUEBA = { registrado: true, res: 'error', cod: 404, motivo: 'NOT_FOUND', borrado: true };
    ok(/^Vencido: apagá y prendé el interruptor$/.test(await probar()), `${n}: prueba vencido → ${await txt('#nth')}`);
    ok(!(await ev(`document.querySelector('#ntsw').checked`)), `${n}: con el token vencido el interruptor sigue prendido`);
    ok((await txt('#ntsw-d'))[0] === 'No están llegando: volvé a activarlas', `${n}: texto con token vencido ${await txt('#ntsw-d')}`);
    // 3) Al abrir: se re-manda el token; si el motor lo tiene, prendido.
    await tocar('#ntsw'); await hasta(`document.querySelector('#ntsw-d').textContent === 'Notificaciones activadas'`);
    p0 = pushes(); await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#ntsw')`);
    await hasta(`${p0} < 0 || true`); await pausa(2200);
    ok(pushes() === p0 + 1, `${n}: al abrir no re-mandó el token (${pushes() - p0})`);
    ok(await ev(`document.querySelector('#ntsw').checked`), `${n}: al abrir, el motor dice activo y queda apagado`);
    // 4) Al abrir, el motor dice que NO lo tiene (y no lo pudo guardar): el interruptor lo muestra.
    ACTIVO = false; await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#ntsw')`); await pausa(2200);
    ok(!(await ev(`document.querySelector('#ntsw').checked`)), `${n}: el motor no lo tiene y sigue "activadas"`);
    ok((await txt('#ntsw-d'))[0] === 'No están llegando: volvé a activarlas', `${n}: texto ${await txt('#ntsw-d')}`);
    await foto(`notif-${n}-nollegan`);
    // 5) Otra cuenta en el mismo celular: no hereda "activadas".
    ACTIVO = true; OTRA = true; await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await pausa(300); await sesion('usuario', { perfilOk: true, email: 'otra@x.com' });
    await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#ntsw')`); await pausa(500);
    ok(!(await ev(`document.querySelector('#ntsw').checked`)), `${n}: otra cuenta ve "activadas"`);
  }
  // 6) v347: si el navegador no contesta nunca, se corta a los 20 s (acá, 400 ms), se dice y se puede volver a probar.
  const MSJ = 'Tardó demasiado: reabrí la app y probá'; OTRA = false; await pantalla(375, false);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{ const s = window.setTimeout; window.__topes = 0; window.setTimeout = (f, ms, ...r) => { if (ms === 20000) window.__topes++; return s(f, ms === 20000 ? 400 : ms, ...r); }; window.__fcmTok = new Promise(() => {}); }` }, S);
  await limpio(); await sesion('usuario', { perfilOk: true }); await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#ntsw')`, 15000); await pausa(1800);
  let p1 = pushes(); await tocar('#ntsw'); await hasta(`document.querySelector('#nth').textContent === ${JSON.stringify(MSJ)}`);
  ok(await ev(`window.__topes === 1 && !document.querySelector('#ntsw').checked && !document.querySelector('#ntsw').disabled`), 'sin respuesta: el interruptor no vuelve a apagado'); ok(pushes() === p1 && !(await ev(`localStorage.getItem(${JSON.stringify(K)})`)), 'sin respuesta: quedó un token'); await foto('notif-tope-ajustes');
  await ev(`window.__fcmTok = ''; true`); await tocar('#ntsw'); await hasta(`document.querySelector('#ntsw-d').textContent === 'Notificaciones activadas'`); await pausa(700); ok((await txt('#nth'))[0] === '' && pushes() === p1 + 1, 'después del corte, volver a probar anda');
  // Lo mismo desde la pregunta "¿Activar notificaciones?": lo dice el aviso de abajo.
  PREG = true; await limpio(); await sesion('usuario', { perfilOk: true }); await abrir('#/inicio'); await hasta(`!!document.querySelector('#avsi')`, 15000); await pausa(500); await tocar('#avsi');
  await hasta(`!document.querySelector('#toast').hidden && document.querySelector('#toast').textContent.includes(${JSON.stringify(MSJ)})`); await pausa(400); await foto('notif-tope-pregunta');
} catch (e) { fallas.push('error: ' + e.message + ' nth=' + JSON.stringify(await txt('#nth').catch(() => '')) + ' ' + JSON.stringify(PEDIDOS.slice(-4).map(p => p.a))); }
await A.fin();
if (fallas.length) { console.log('FALLAS:\n' + fallas.join('\n')); process.exit(1); }
console.log('notificaciones-app: todo bien (375/412, claro/oscuro, toques reales)');
