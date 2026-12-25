// v302: al abrir la app sale UN solo pedido de datos (a=todo) y UNO de la cuenta (a=cuenta): la primera vez, con lo guardado en el
// teléfono, al recargar (F5, que pide lo último: fresco), en Ajustes y desde una notificación. Lo guardado se ve antes de que el
// motor conteste. "Actualizar" después de abrir sí pide de nuevo. Chrome sin ventana, motor simulado, datos inventados.
// Correr: node pruebas/abrir-un-pedido.test.mjs
import { arrancar } from './app-comun.mjs';
let SUELTA = null, FRENO = null, NOMBRE = 'Domingo de prueba';   // FRENO: el motor no contesta hasta soltarlo
const song = i => ({ id: 's' + i, titulo: 'Canción ' + i, tono: 'G', interprete: 'Grupo', partes: [], lineas: [{ t: 'sec', v: 'Coro' }, { t: 'pair', segs: [['G', 'Letra '], ['D', 'inventada']] }] });
const todo = () => ({ info: { nombre: 'Iglesia' }, canciones: [song(1), song(2)], historial: [], personas: ['Ana'],
  reuniones: [{ id: 'r1', nombre: NOMBRE, fecha: '2031-01-05', director: 'Ana', canciones: [{ pid: 'p1', id: 's1', tono: 'G', quien: 'Ana', arr: [] }] }] });
const motor = async a => {
  if (FRENO) await FRENO;
  if (a === 'todo') return todo();
  if (a === 'cuenta') return { email: 'due@x.com', rol: 'duenio', sid: 'a', celulares: 1, perfil: { nombre: 'Dora', ok: true, opciones: ['Voz'], instrumentos: ['Voz'], google: 'Dora', disponible: true },
    revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], notas: {}, borradores: [] };
  return /^(info|personas)$/.test(a) ? {} : [];
};
const { limpio, cdp, S, ev, hasta, pausa, sesion, PEDIDOS, fin, URL0 } = await arrancar(motor, 'abrir');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); };
const cuantos = a => PEDIDOS.filter(p => p.a === a).length;
const llego = async a => { for (const t = Date.now(); !cuantos(a); await pausa(50)) if (Date.now() - t > 15000) throw new Error('no llegó el pedido ' + a); };
// La revisión de la cuenta sale 1,5 s después de abrir: con ella adentro ya salió todo lo del arranque. Después se cuenta lo que
// haya salido con el motor quieto (sin pedidos nuevos durante 1 s).
const quieto = async () => { for (let n = -1; n !== PEDIDOS.length; await pausa(1000)) n = PEDIDOS.length; };
const contar = async (n, ir) => {
  PEDIDOS.length = 0; await ir(); await llego('todo'); await llego('cuenta'); await hasta(`performance.now() > 1600 && document.readyState === 'complete'`); await quieto();
  ok(cuantos('todo') === 1, `${n}: a=todo salió ${cuantos('todo')} veces`); ok(cuantos('cuenta') === 1, `${n}: a=cuenta salió ${cuantos('cuenta')} veces`);
  ok(!PEDIDOS.some(p => /^(info|canciones|reuniones|historial|personas|misNotas|revisiones|avisos|sesiones|miRol|perfil)$/.test(p.a)), `${n}: pedidos sueltos ${PEDIDOS.map(p => p.a)}`);
};
const ir = h => async () => { await cdp('Page.navigate', { url: 'about:blank' }, S); await cdp('Page.navigate', { url: URL0 + h }, S); await hasta(`location.href.startsWith(${JSON.stringify(URL0)})`); };
const recargar = async () => { await ev('window.__vieja = 1'); await cdp('Page.reload', {}, S); await hasta('!window.__vieja'); };
try {
  await limpio(); await sesion('duenio', { email: 'due@x.com' });
  await contar('primera vez', ir(''));
  await contar('con lo guardado', ir(''));
  await contar('recarga en Inicio', recargar);
  await ev(`location.hash = '#/reuniones'`); await hasta(`document.querySelector('#app').innerText.includes('Domingo de prueba')`);
  await contar('recarga en Reuniones', recargar);
  await ev(`location.hash = '#/ajustes'`); await hasta(`document.body.dataset.screen === 'ajustes' || /Ajustes/.test(document.querySelector('#app').innerText)`);
  await contar('recarga en Ajustes', recargar);
  await contar('desde una notificación', ir('?r=r1'));
  ok(await ev(`location.hash === '#/reunion/r1'`), 'la notificación abre la reunión');

  // Con el motor sin contestar se ve lo guardado; cuando contesta, entra lo nuevo.
  FRENO = new Promise(r => { SUELTA = r; }); NOMBRE = 'Domingo cambiado';
  await ir('')(); await hasta(`sessionStorage.getItem('cancionero:ruta') !== null`); await ev(`location.hash = '#/reuniones'`);
  await hasta(`document.querySelector('#app').innerText.includes('Domingo de prueba')`); ok(true, 'lo guardado, sin esperar al motor');
  FRENO = null; SUELTA(); await hasta(`document.querySelector('#app').innerText.includes('Domingo cambiado')`); ok(true, 'lo nuevo entra solo');
} catch (e) { fallas.push('Error: ' + (e.stack || e)); }
await fin();
console.log(fallas.length ? `abrir-un-pedido: ${bien} bien, FALLAS:\n- ` + fallas.join('\n- ') : `abrir-un-pedido: TODO OK (${bien})`);
process.exit(fallas.length ? 1 : 0);
