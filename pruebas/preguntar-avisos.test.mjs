// v293, en la app (Android con toques reales, 360 / 375 / 412 px, claro y oscuro; Firebase y el permiso del sistema falsos):
// 1) "¿Activar notificaciones?": una sola vez por cuenta (al terminar de crearla, o al abrir si ya existía sin celulares
//    registrados). "Ahora no" no vuelve, ni al reabrir ni en otro celular (celular limpio, mismo motor). El permiso del
//    sistema nunca se pide sin pasar por el diálogo, tampoco desde el interruptor.
// 2) Recuadro de la banda: un nombre por renglón y todos en la misma columna.
// CAPTURAS=<carpeta>. Correr: node pruebas/preguntar-avisos.test.mjs
import { arrancar } from './app-comun.mjs';

let PREG, NUEVA, INV, TOKEN, FALLA_MARCA;
const P = (n, i) => ({ n, c: '', i });
const REUS = [{ id: 'r1', nombre: 'Domingo 27-12-2027', fecha: '2027-12-27', director: 'Ana', canciones: [],
  banda: [P('Ana', ['Voz']), P('Leo', ['Voz', 'Guitarra acústica', 'Guitarra eléctrica']), P('Maximiliano de los Ángeles Etcheverrigaray', ['Voz']), P('Lu', ['Bajo']), P('Zoe', ['Batería'])] }];
const perfil = () => ({ nombre: 'Yo', instrumentos: NUEVA ? [] : ['Voz'], opciones: ['Voz', 'Piano'], google: 'Yo', ok: !NUEVA, ...(PREG && !NUEVA ? { preguntarAvisos: true } : {}) });
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'usuario', sid: 'a', perfil: perfil(), avisos: [], sesiones: [], borradores: [] };
  if (a === 'guardarPerfil') { NUEVA = false; return { ...perfil(), instrumentos: b.instrumentos, ...(INV ? { union: { reunion: REUS[0] } } : {}) }; }
  if (a === 'avisosPreguntado') { if (FALLA_MARCA) return { __err: { code: 'red', error: 'Sin conexión.' } }; PREG = false; return { ok: true }; }
  if (a === 'push') { TOKEN = b.quitar ? '' : b.token; PREG = false; return { activo: !b.quitar }; }
  if (/^(sesiones|misNotas|misBorradores|avisos|pedidos|misPedidosLink)$/.test(a)) return [];
  return null;
};
const A = await arrancar(motor, 'pregav'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
// Permiso del sistema falso: test.perm = cómo está; test.resp = lo que contesta la persona. __pidio cuenta los pedidos.
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { window.__pidio = 0;
  Object.defineProperty(Notification, 'permission', { get: () => localStorage.getItem('test.perm') || 'default', configurable: true });
  Notification.requestPermission = async () => { window.__pidio++; window.__conDialogo = window.__toco; const r = localStorage.getItem('test.resp') || 'granted'; localStorage.setItem('test.perm', r); return r; };
  document.addEventListener('click', e => { if (e.target.id === 'avsi') window.__toco = true; }, true); })();` }, S);
const tocar = async sel => {
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel);
  await pausa(150); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(300);
};
const DLG = `!!document.querySelector('#av-t')`, esta = () => ev(DLG);
// v364: se espera lo que tiene que pasar; con pausas fijas y la máquina cargada, se miraba antes.
const sale = () => hasta(DLG).then(() => true, () => false), seFue = () => hasta('!' + DLG).then(() => true, () => false);
const cumple = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await pausa(50)) if (f()) return true; return false; };
const marcas = () => PEDIDOS.filter(p => p.a === 'avisosPreguntado').length;
const celular = async (extra = {}) => { await limpio(); await sesion('usuario', { perfilOk: !NUEVA, ...extra }); };
const inicio = async () => { await abrir('#/inicio'); await pausa(2600); };
const renglones = sel => ev(`(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector(${JSON.stringify(sel)})); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; })()`);
const toast = () => ev(`document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').innerText.trim().split('\\n')[0]`);
const crear = async () => { await abrir('#/completar'); await hasta(`!!document.querySelector('#iadd')`, 15000); await pausa(2000);
  ok(!(await esta()), 'preguntó antes de completar el perfil');
  await tocar('#iadd'); await tocar('[data-a="Voz"]'); await tocar('#pfg'); await hasta(`!!document.querySelector('#cpseg')`); await tocar('#cpseg'); await hasta(DLG); await pausa(500); };
let n = '';
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  // v309: los oscuros van aparte (preguntar-avisos-oscuro.test.mjs): entera duraba 4:47, en el borde del tope de 5 min.
  for (const [w, osc] of process.env.OSCURO ? [[375, true], [412, true]] : [[360, false], [375, false], [412, false]]) {
    n = `${w}-${osc ? 'oscuro' : 'claro'}`; await pantalla(w, osc); FALLA_MARCA = false; TOKEN = '';
    // ---- Cuenta nueva: aparece al terminar; "Ahora no" ----
    PREG = NUEVA = true; INV = false; await celular(); await crear();
    ok(await ev('innerWidth') === w, `${n}: ancho`);
    ok(JSON.stringify(await txt('.tsheet')) === '["¿Activar notificaciones? Te avisamos cuando te sumen a una banda. Ahora no Activar"]', `${n}: diálogo ${await txt('.tsheet')}`);
    ok(await renglones('#av-t') === 1 && await renglones('#av-d') === 1, `${n}: texto en más de un renglón`);
    ok(await ev(`[...document.querySelectorAll('.tsheet button')].every(b => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })`), `${n}: botones chicos o afuera`);
    ok(await ev('__pidio') === 0, `${n}: pidió el permiso sin tocar Activar`); await foto(`preguntar-${n}`);
    await tocar('#avno');
    ok(await seFue() && await ev('__pidio') === 0 && !TOKEN, `${n}: "Ahora no" pidió algo`);
    ok(await cumple(() => PREG === false), `${n}: no quedó en el motor`);
    await inicio(); ok(!(await esta()), `${n}: volvió al reabrir`);
    await celular(); await inicio(); ok(!(await esta()), `${n}: volvió en otro celular`);
    // El interruptor de Ajustes sigue estando, y antes del permiso pasa por el diálogo.
    await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#ntsw')`, 15000); await pausa(1800);
    await tocar('#ntsw'); await hasta(DLG); await pausa(400); ok(await ev('__pidio') === 0, `${n}: el interruptor pidió el permiso directo`);
    await tocar('#avno'); await seFue(); await pausa(400); ok(!(await ev(`document.querySelector('#ntsw').checked`)) && (await txt('#nth'))[0] === '', `${n}: "Ahora no" en Ajustes`);
    await tocar('#ntsw'); await hasta(DLG); await pausa(400); await tocar('#avsi'); await hasta(`document.querySelector('#ntsw-d').textContent === 'Notificaciones activadas'`);
    ok(TOKEN && await ev('__pidio') === 1 && await ev('__conDialogo'), `${n}: Ajustes → Activar`);
    // ---- Cuenta nueva por invitación: Activar ----
    PREG = NUEVA = INV = true; TOKEN = ''; await celular(); await crear();
    ok(await ev('location.hash') === '#/reunion/r1', `${n}: invitación, no fue a la reunión`);
    await tocar('#avsi'); await hasta(`!document.querySelector('#toast').hidden`);
    ok(await toast() === 'Notificaciones activadas.' && TOKEN && await ev('__pidio') === 1, `${n}: activar → ${await toast()}`);
    // ---- Cuenta que ya existía sin token: al abrir, una vez; el sistema lo deniega ----
    PREG = true; NUEVA = INV = false; TOKEN = ''; await celular(); await ev(`localStorage.setItem('test.resp', 'denied'); true`); await inicio();
    ok(await sale(), `${n}: cuenta existente, no preguntó`); await tocar('#avsi'); await hasta(`!document.querySelector('#toast').hidden`);
    ok(await toast() === 'Podés activarlas desde Ajustes.' && !TOKEN, `${n}: denegado → ${await toast()}`); await foto(`denegado-${n}`);
    await celular(); await inicio(); ok(!(await esta()), `${n}: cuenta existente, preguntó dos veces`);
    // Si no se pudo anotar en el motor, no vuelve a preguntar en este celular y al abrir se anota.
    PREG = FALLA_MARCA = true; await celular(); await inicio(); ok(await sale(), `${n}: no preguntó (marca)`); await tocar('#avno'); ok(PREG, `${n}: la marca no falló`);
    FALLA_MARCA = false; const m0 = marcas(); await inicio(); ok(await cumple(() => marcas() > m0 && PREG === false) && !(await esta()), `${n}: la marca pendiente no se mandó`);
    // Con token en el motor (no manda preguntarAvisos): nada.
    await celular(); await inicio(); ok(!(await esta()), `${n}: preguntó sin que el motor lo pida`);
    // ---- Recuadro de la banda ----
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('.bandav')`, 15000); await ev(`document.querySelector('.bandad summary').click(); true`); await pausa(500);   // v336: cerrada al entrar
    const B = await ev(`(() => { const R = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      return { t: [...document.querySelectorAll('.bandav b')].map(e => ({ y: R(e).bottom, r: R(e).right })), n: [...document.querySelectorAll('.bvi')].map(e => { const b = R(e); return { x: Math.round(b.left * 10) / 10, y: b.top, f: b.bottom, r: b.right, t: e.textContent }; }), ancho: innerWidth, sw: document.documentElement.scrollWidth, der: document.querySelector('.bandav').getBoundingClientRect().right }; })()`);
    ok(B.ancho === w && B.sw <= w, `${n}: la banda ensancha`);
    ok(B.n.length === 6 && new Set(B.n.map(x => x.x)).size === 1, `${n}: nombres en distinta columna ${JSON.stringify(B.n)}`);
    ok(B.n.every((x, i) => !i || x.y >= B.n[i - 1].f - 1), `${n}: dos nombres en el mismo renglón`);
    ok(B.n.every(x => x.r <= B.der) && B.t.every(t => t.r < B.n[0].x), `${n}: un nombre se sale o pisa el título`);
    await foto(`banda-${n}`);
  }
} catch (e) { fallas.push(`${n} error: ${e.message} ` + JSON.stringify(PEDIDOS.slice(-5).map(p => p.a))); }
await A.fin();
if (fallas.length) { console.log('FALLAS:\n' + fallas.join('\n')); process.exit(1); }
console.log(`preguntar-avisos: todo bien (${process.env.OSCURO ? '375/412 oscuro' : '360/375/412 claro'}, toques reales)`);
