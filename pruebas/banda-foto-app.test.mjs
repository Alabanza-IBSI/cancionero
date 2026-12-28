// v286: reunión registrada → sección "Banda" con la foto de ese día (cada integrante y sus instrumentos, aunque la banda
// de hoy sea otra); Mi registro → Reuniones con "Dirigiste" / "Tocaste: Piano, Voz" (las dos si dirigió y tocó), mismo
// orden y leyenda. 375 y 412 px reales, claro y oscuro (CAPTURAS=<carpeta>). Correr: node pruebas/banda-foto-app.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
const FOTO = [{ n: 'Feli', c: 'aaa', i: ['Voz'] }, { n: 'Benito Pérez de la Fuente', c: 'bbb', i: ['Piano', 'Voz', 'Guitarra acústica'] }, { n: 'Magui', c: '', i: ['Bajo'] }];
const REUS = [{ id: 'r1', nombre: 'Navidad', fecha: '2026-12-20', director: 'Feli', registrada: true, canciones: [{ pid: 'p1', id: 'c0', tono: 'G', quien: 'Feli' }],
  banda: [{ n: 'Otro', c: '', i: ['Batería'] }], bandaFoto: FOTO },
  { id: 'r2', nombre: 'Vieja', fecha: '2026-11-01', director: 'Benito', registrada: true, canciones: [{ pid: 'p1', id: 'c1', tono: 'A', quien: 'Benito' }], bandaFoto: [] }];
const MIO = { persona: 'Feli', canciones: [], reuniones: [
  { id: 'r1', nombre: 'Navidad', fecha: '2026-12-20', dirigio: true, toco: ['Voz'] },
  { id: 'r3', nombre: 'Santa Cena', fecha: '2026-12-13', dirigio: true },
  { id: 'r2', nombre: 'Vieja', fecha: '2026-11-01', dirigio: false, toco: ['Piano', 'Voz'] }] };
const motor = a => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Feli', 'Benito'] };
  if (a === 'cuenta') return { email: 'flo@x.com', rol: 'usuario', sid: 'a', perfil: { nombre: 'Feli', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Feli', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'miRegistro') return MIO;
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|bandaOpciones)$/.test(a)) return [];
  return null;
};
const A = await arrancar(motor, 'bfoto'), { limpio, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
try {
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; await pantalla(w, osc);
    await limpio(); await sesion('usuario', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm', r2: 'm' } })); true`);
    // 1. Historial: la banda de la foto.
    await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('.bandav')`, 10000).catch(() => fallas.push(`${n}: sin sección Banda`));
    ok(await ev('innerWidth') === w, `${n}: ancho`);
    ok(await ev(`document.querySelector('.bandad summary').textContent`) === 'Banda · 3 integrantes' && !(await ev(`document.querySelector('.bandad').open`)), `${n}: renglón cerrado`);   // v336
    await ev(`document.querySelector('.bandad summary').click(); true`);
    const L = await ev(`[...document.querySelectorAll('.bandav > p')].map(p => [p.querySelector('b').textContent, ...[...p.querySelectorAll('.bvi')].map(x => x.textContent)])`);   // v337: igual que sin registrar
    ok(JSON.stringify(L) === JSON.stringify([['Voces', 'Feli', 'Benito Pérez de la Fuente'], ['Instrumentos', 'Benito Pérez de la Fuente · Piano, Guitarra acústica', 'Magui · Bajo']]), `${n}: integrantes ${JSON.stringify(L)}`);
    ok(!(await ev(`document.body.textContent.includes('Batería')`)), `${n}: muestra la banda de hoy en vez de la foto`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: se ensancha`);
    ok(await ev(`(() => { const b = document.querySelector('.bandav').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; })()`), `${n}: la banda se sale`);
    await ev(`document.querySelector('.bandav').scrollIntoView({ block: 'center' }); true`); await pausa(200); await foto('historial-banda-' + n);
    await abrir('#/reunion/r2'); await hasta(`!!document.querySelector('.setlist')`, 10000); await pausa(300);
    ok(!(await ev(`!!document.querySelector('.bandav')`)), `${n}: foto vacía muestra banda`);
    // 2. Mi registro → Reuniones: las dos marcas, mismo orden y leyenda.
    await abrir('#/ajustes/registro/reuniones'); await hasta(`document.querySelectorAll('#mrl .ajrow').length === 3`, 10000).catch(() => fallas.push(`${n}: Mi registro sin las 3 reuniones`));
    const R = await ev(`[...document.querySelectorAll('#mrl .ajrow')].map(a => [a.querySelector('b').textContent, a.querySelector('.mrmk').textContent])`);
    ok(JSON.stringify(R) === JSON.stringify([['Navidad', 'Dirigiste · Tocaste: Voz'], ['Santa Cena', 'Dirigiste'], ['Vieja', 'Tocaste: Piano, Voz']]), `${n}: marcas ${JSON.stringify(R)}`);
    ok((await txt('#app .hint'))[0] === 'Reuniones desde que se usa la app.', `${n}: leyenda ${await txt('#app .hint')}`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: Mi registro se ensancha`);
    await foto('mi-registro-reuniones-' + n);
  }
} catch (e) { fallas.push(String(e.stack || e)); }
finally { await A.fin(); }
if (fallas.length) { console.log('banda-foto-app: FALLA', fallas); process.exit(1); }
console.log('banda-foto-app: ok (Banda de la foto en el historial; Mi registro con Dirigiste / Tocaste; 375/412 claro/oscuro)');
process.exit(0);
