// v362: datos de un formato más nuevo que el que entiende la app (formato de a=todo mayor que FORMATO): sigue con su copia guardada, sin pisarla
// ni decir que está al día, hasta actualizarse. Sin copia, muestra lo que llega. Con el formato de siempre (o sin número), todo entra como antes.
// Correr: node pruebas/formato-viejo.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
const fallas = [], igual = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) fallas.push(`${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const num = (f, re) => +re.exec(readFileSync(join(RAIZ, f), 'utf8'))[1], F = num('js/apidatasource.js', /const FORMATO = (\d+)/);
igual(F, num('motor/Api.js', /const FORMATO_ = (\d+)/), 'la app y el motor tienen que llevar el mismo número');
const cancion = letra => [{ id: 'x', titulo: 'Canción inventada', interprete: 'Grupo', bpm: 72, tono: 'C', tonos: ['C'], lineas: [{ t: 'sec', v: 'Estrofa', tono: 'C' }, { t: 'pair', segs: [['C', letra]] }], estado: 'oficial' }];
const reunion = n => [{ id: 'r1', nombre: n, fecha: '2099-01-04', director: 'Persona Uno', canciones: [] }];
let D; const datos = (letra, n, formato) => { D = { ...(formato ? { formato } : {}), info: {}, canciones: cancion(letra), historial: [], reuniones: reunion(n), personas: [] }; };
datos('Letra primera', 'Primera', 0);
const A = await arrancar(a => a === 'todo' ? D : /^(sesiones|avisos|pedidos|misNotas|misBorradores)$/.test(a) ? [] : null, 'formato');
const { ev, hasta, pausa, abrir, limpio, PEDIDOS } = A;
const letra = () => ev(`document.querySelector('.lines').innerText.replace(/\\s+/g, ' ')`), copia = k => ev(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('cancionero:api:') && k.endsWith(':${k}'))))`);
const ver = async () => { const n = PEDIDOS.length; await abrir('#/cancion/x/m'); await hasta(`!!document.querySelector('.lines .pair')`, 15000); for (let i = 0; i < 80 && !PEDIDOS.slice(n).some(p => p.a === 'todo'); i++) await pausa(100); await pausa(700); return letra(); };
try {
  await limpio(); igual(/Letra primera/.test(await ver()), true, 'sin número de formato, entra'); datos('Letra segunda', 'Segunda', F);
  igual(/Letra segunda/.test(await ver()), true, 'con el formato de ahora, entra'); const at = await copia('at');
  datos('Le tra ro ta', 'Tercera', F + 1); await pausa(50);
  igual(/Letra segunda/.test(await ver()), true, 'con uno más nuevo, sigue la copia');
  igual([(await copia('canciones'))[0].lineas[1].segs[0][1], (await copia('reuniones'))[0].nombre, await copia('at') === at], ['Letra segunda', 'Segunda', true], 'la copia y su hora no se tocan');
  await ev(`location.hash = '#/ajustes'; true`); await hasta(`!!document.querySelector('#refresh, .syncb button, .estado button') || [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Actualizar')`);
  const n = PEDIDOS.length; await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Actualizar').click(); true`); for (let i = 0; i < 80 && !PEDIDOS.slice(n).some(p => p.a === 'todo'); i++) await pausa(100); await pausa(700);
  igual((await copia('canciones'))[0].lineas[1].segs[0][1], 'Letra segunda', 'tampoco con Actualizar');
  await limpio(); igual(/Le tra ro ta/.test(await ver()), true, 'sin copia, muestra lo que llega');
} catch (e) { fallas.push(e.message); } finally { await A.fin(); }
if (fallas.length) { console.log('formato-viejo: FALLA\n' + fallas.join('\n')); process.exit(1); }
console.log('formato-viejo: ok'); process.exit(0);
