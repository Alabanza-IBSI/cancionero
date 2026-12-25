// v312: ninguna letra con cola (g, j, p, q, y) queda cortada por abajo, ni ninguna por arriba. En cada texto a la vista, en todas
// las pantallas, hojas y menús y con todos los temas (cada uno con su letra), a 375 y 412 px, se mide hasta dónde llegarían "gjpqy"
// (aunque ese texto hoy no las tenga) y hasta dónde sube lo que dice, contra el borde de todo lo que esconde lo que sobra (overflow, contain). También la hoja impresa.
// Además, cada regla del CSS que corta con "…" tiene que haberse visto: una nueva sin recorrer hace fallar la prueba.
// Correr: node pruebas/colas.test.mjs   (CAPTURAS=carpeta guarda capturas)
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
import { defArr } from '../js/songs.js';

const F = '2026-11-20T10:00:00Z', L1 = 'https://youtu.be/abcdefghijk', LARGO = 'Reunión de jóvenes y adolescentes que oran por la ciudad', NOTA = 'Pasaje bíblico y oración, ensayar aparte con quien dirige\nEl resto de la nota';
const BASE = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 3);   // la segunda tiene un coro con otros acordes: con el orden cambiado, ofrece las variantes
const SONGS = [...BASE, ...BASE.map(s => ({ ...s, titulo: s.titulo + ' (otra versión)' }))].map((s, i) => ({ ...s, id: 'c' + i, interprete: 'Conjunto Inventado', link: L1, spotify: 'https://open.spotify.com/track/' + 'a'.repeat(22) }));
const item = (s, i) => ({ pid: 'p' + i, id: s.id, tono: s.tono || 'G', quien: 'Benito', arr: defArr(s) });
const med = { pid: 'pm', tipo: 'medley', tono: 'G', quien: 'Benito', canciones: SONGS.slice(3, 5).map(s => ({ id: s.id })), arr: SONGS.slice(3, 5).flatMap(s => defArr(s).map(e => ({ ...e, cancion: s.id }))) };
const reu = (id, nombre, fecha) => ({ id, nombre, fecha, director: 'Benito', banda: [{ n: 'Leandro', c: 'cl', i: ['Voz', 'Guitarra acústica'] }], ensayo: { f: '2099-12-23', h: '20:55', av: [] }, playlist: { yt: L1 },
  canciones: [...SONGS.slice(0, 3).map((s, i) => { const x = item(s, i); if (i === 1) x.arr.reverse(); return x; }), med, { pid: 'pn', nota: NOTA }] });
const REUS = [reu('r1', 'Domingo 27-12-2099', '2099-12-27'), reu('r2', LARGO, '2099-12-28'), reu('r3', 'Encuentro', '2026-11-08')];
const BANDAS = REUS.map(r => ({ id: r.id, nombre: r.nombre, fecha: r.fecha, dirigio: true, toca: ['Voz'], toco: ['Voz'] }));
const CANC = SONGS.map(s => ({ id: s.id, titulo: s.titulo, f: '2026-11-01', t: 'C', tonos: [{ t: 'C', f: '2026-11-01', veces: 1 }, { t: 'B', f: '2025-06-01', veces: 2 }] }));
const CTA = { c: 'cc', email: 'celia.inventada@ejemplo.com', nombre: 'Celia', rol: 'usuario', instrumentos: ['Voz'], bandas: 5, cargadas: 2, director: 'Celia', reuniones: BANDAS, canciones: CANC,
  cargas: [{ titulo: 'Canción', estado: 'publicada', fecha: F }], invitaciones: [{ reunion: LARGO, creada: F, vence: '2099-12-30T10:00:00Z', estado: 'activa', usos: 1 }] };
const ped = (id, tipo, x) => ({ id, tipo, cancion: 'c0', titulo: SONGS[0].titulo, nombre: 'Celia', quien: 'Celia', motivo: 'Se repite', fecha: F, campo: 'bpm', antes: '70', valor: '72', n: 'Benito', aparece: 3, ...x });
const REV = { cargas: [{ id: 'k1', titulo: 'Canción', estado: 'publicada', nombre: 'Celia', email: CTA.email, fecha: F, texto: 'x' }], planilla: [], pedidos: [ped('q1', 'borrar'), ped('q2', 'dato'), ped('q4', 'link', { campo: 'link', valor: L1 })], sugerencias: [] };
const SESI = ['a', 'b'].map(sid => ({ sid, email: 'd@x.com', nombre: 'Leandro', disp: 'Celular de prueba', uso: F, v: 'v288' }));
const PERFIL = { nombre: 'Leandro', opciones: ['Voz', 'Piano'], instrumentos: ['Voz'], google: 'Leandro', disponible: true, ok: true, noSoy: [], pidio: [] };
const INV = ['activa', 'anulada'].map((estado, i) => ({ id: 'i' + i, de: 'Celia', reunion: LARGO, creada: F, vence: '2099-12-30T10:00:00Z', estado, token: 'a'.repeat(24), usos: [{ nombre: 'Nicolás', cuando: F }] }));
const AVISOS = ['a1', 'a2'].map(id => ({ id, quien: 'Ada', que: 'dato', campo: 'interprete', antes: 'Uno', despues: 'Otro', titulo: SONGS[0].titulo, fecha: F, leido: false }));
const BORR = [{ id: 'b1', titulo: 'A medias', interprete: 'Conjunto Inventado', fecha: F }];
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia de prueba', actualizado: '2026-12-20' }, canciones: SONGS, historial: SONGS.map(s => ({ fecha: '2026-11-01', titulo: s.titulo, tono: 'C', quien: 'Benito', id: s.id })), reuniones: REUS, personas: ['Benito', 'Leandro'] }
  : a === 'cuenta' ? { email: 'd@x.com', rol: 'duenio', sid: 'a', celulares: 1, perfil: PERFIL, revisiones: REV, avisos: AVISOS, sesiones: SESI, borradores: BORR }
  : a === 'perfil' ? PERFIL : a === 'revisiones' ? REV : a === 'miRol' ? { email: 'd@x.com', rol: 'duenio' } : a === 'cuentas' ? [CTA] : a === 'cuentaDetalle' ? CTA
  : a === 'miRegistro' ? { persona: 'Leandro', canciones: CANC, reuniones: BANDAS } : a === 'sesiones' ? SESI : a === 'avisos' ? AVISOS : /nvitaciones$/.test(a) ? INV : a === 'directores' ? [{ n: 'Benito', reuniones: 3, registro: 12 }]
  : /^misCargas/.test(a) ? [{ id: 'k1', titulo: 'Canción', estado: 'rechazada', rechazo: 'Se repite', fecha: F }] : a === 'misBorradores' ? BORR : /^(pedidos|misPedidosLink|bandaOpciones|cuentasVincular)$/.test(a) ? [] : a === 'pdfImprimir' ? { __err: { code: 'x', error: 'No.' } } : {};   // sin el PDF del motor, imprime la app

const { limpio, cdp, S, ev, hasta, abrir, foto, pantalla, sesion, fin } = await arrancar(motor, 'colas');
const fallas = new Map(), vistas = new Set(); let textos = 0, donde = '';
// Todos los textos a la vista cuyas colas pasan el borde de algo que esconde. Si adentro se puede desplazar, el borde es el final del contenido.
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.print = () => {};
window.colas = async temas => { await document.fonts.ready; const M = [], ctx = document.createElement('canvas').getContext('2d'), letra = new Map(), vistas = new Set(); let n = 0;
  if (temas) await Promise.all(Object.keys(TEMAS).map(e => { cargarFuentesTema(e); const l = document.getElementById('f-' + e); return l.sheet || new Promise(ok => { l.onload = l.onerror = ok; }); }));
  const medida = c => { const k = [c.fontStyle, c.fontWeight, c.fontSize, c.fontFamily].join(' '); if (!letra.has(k)) { ctx.font = k; const g = ctx.measureText('gjpqy'); letra.set(k, { f: k, A: Math.round(g.fontBoundingBoxAscent), D: Math.round(g.fontBoundingBoxDescent), abajo: g.actualBoundingBoxDescent }); } return letra.get(k); };
  const R = document.documentElement, antes = R.dataset.estilo;
  for (const e of temas ? ['', ...Object.keys(TEMAS)] : [antes || '']) { if (e) R.dataset.estilo = e; else delete R.dataset.estilo; letra.clear(); document.body.offsetHeight; await document.fonts.ready;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const t = w.currentNode, p = t.parentElement; if (!t.data.trim() || p.closest('script, style, select, svg, .sr, .gbtn')) continue;
      const r = document.createRange(); r.selectNodeContents(t); const L = [...r.getClientRects()].filter(x => x.width > 1); if (!L.length) continue; n++;
      const c = getComputedStyle(p), m = medida(c), may = c.textTransform === 'uppercase'; ctx.font = m.f; const arriba = ctx.measureText(may ? t.data.toUpperCase() : t.data).actualBoundingBoxAscent;
      for (let q = p; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'inline' || s.display === 'contents') continue;
        if (s.overflowY === 'visible' && s.contentVisibility !== 'auto' && !/paint|content|strict/.test(s.contain)) continue;
        const b = q.getBoundingClientRect(), k = q.offsetHeight ? b.height / q.offsetHeight : 1, desp = /auto|scroll/.test(s.overflowY), y0 = b.top + (q.clientTop - (desp ? q.scrollTop : 0)) * k, y1 = y0 + (desp ? Math.max(q.scrollHeight, q.clientHeight) : q.clientHeight) * k;
        for (const x of L) { const z = x.height / (m.A + m.D), base = x.top + m.A * z, ab = may ? 0 : base + m.abajo * z - y1, ar = y0 - (base - arriba * z);
          if (base - 2 > y1 || base < y0) continue;   // entero afuera: escondido a propósito (plegado)
          if (ab > .3 || ar > .3) { const sel = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].map(c => '.' + c).join(''); M.push([(ab > .3 ? 'abajo ' + ab.toFixed(1) : 'arriba ' + ar.toFixed(1)), sel(q.parentElement) + ' > ' + sel(q), t.data.trim().slice(0, 30), e || 'zafiro', c.fontSize].join(' | ')); } } } }
    for (const i of document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=hidden]), .elegir')) { if (!i.getClientRects().length) continue; const m = medida(getComputedStyle(i)); if (i.clientHeight < m.A + m.D - 2) M.push('campo | ' + (i.id || i.className) + ' | ' + i.clientHeight); } }
  if (antes) R.dataset.estilo = antes; else delete R.dataset.estilo;
  const reglas = (L, o) => { for (const x of L) { if (x.cssRules && !(x instanceof CSSStyleRule)) { if (!/print/.test(x.media?.mediaText || '')) reglas(x.cssRules, o); } else if (x.style?.textOverflow === 'ellipsis') o.push(x.selectorText); } return o; };
  const T = reglas([...document.styleSheets].filter(h => h.href?.includes('/css/')).flatMap(h => [...h.cssRules]), []); T.forEach(s => { if ([...document.querySelectorAll(s)].some(e => e.getClientRects().length && e.textContent.trim())) vistas.add(s); });
  return { n, M: [...new Set(M)], vistas: [...vistas], todas: T }; };` }, S);
let todas = [];
const revisar = async (d, temas = true) => { donde = d; await hasta(`!document.getAnimations().some(a => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)`);
  for (const w of [375, 412]) { await pantalla(w, false); const r = await ev(`colas(${temas})`); textos += r.n; todas = r.todas; r.vistas.forEach(v => vistas.add(v)); if (!r.n) fallas.set(`${d}: sin textos`, d);
    for (const m of r.M) { const [q, s, , ...x] = m.split(' | '), k = q.split(' ')[0] + ' ' + s; if (!fallas.has(k)) fallas.set(k, `${w} · ${d} · ${m}`); } }
  await pantalla(375, false); };
const tocar = async s => { await hasta(`!!document.querySelector(${JSON.stringify(s)})`); await ev(`document.querySelector(${JSON.stringify(s)}).click(); true`); };
const modo = m => ev(`localStorage.setItem('cancionero:prefs', '{"modos":{"r1":"${m}","r2":"${m}","r3":"${m}"}}'); true`);
const cerrar = async () => { await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true`); await hasta(`!document.querySelector('.tsheetw')`); };
try {
  await limpio(); await sesion('duenio', { email: 'd@x.com', nombre: 'Leandro', perfilOk: true }); await modo('m');
  for (const [h, s] of [['#/inicio', '.next'], ['#/canciones', '.row'], ['#/reuniones', '.row'], ['#/historial', '.row'], ['#/ajustes', '.ajrow'], ['#/ajustes/perfil', '#pfn'], ['#/ajustes/avisos', '#pfd'], ['#/ajustes/pantalla', '[data-estilo]'], ['#/ajustes/admin', 'main button'],
    ['#/ajustes/revisiones', '#app .title'], ['#/ajustes/sesiones', '.ctas li'], ['#/ajustes/dispositivos', '.ctas li'], ['#/ajustes/invitaciones', '.invl > li'], ['#/ajustes/misinvitaciones', '.invl > li'], ['#/ajustes/cargadas', '#mcs *'], ['#/ajustes/borradores', '#app li'],
    ['#/ajustes/registro/canciones', '.mrc'], ['#/ajustes/registro/reuniones', '.ajrow'], ['#/ajustes/usuarios', '.ajrow'], ['#/ajustes/usuarios/cc', '#app .title'], ['#/ajustes/directores', '.dirs li'], ['#/canciones/cargar', 'input'], ['#/reunion/r2', '#ed']]) {
    donde = h; await abrir(h); await hasta(`!!document.querySelector(${JSON.stringify(s)})`, 15000); await ev(`document.querySelectorAll('details').forEach(d => { d.open = true; }); true`); await revisar(h); if (/ajustes\/avisos|reuniones$/.test(h)) await foto('colas-' + h.replace(/\W+/g, '-')); }
  // La canción: ficha, tonos por persona, y la hoja de ▶ Escuchar.
  await abrir('#/cancion/c0'); await tocar('#ppb'); await ev(`document.querySelectorAll('details').forEach(d => { d.open = true; }); true`); await revisar('ficha de la canción'); await foto('colas-cancion');
  await tocar('[data-mode="m"]'); await hasta(`!!document.querySelector('.ctl .grp')`); await revisar('canción');
  await tocar(".escuchar"); await hasta(`!!document.querySelector('.tsheet')`); await revisar('hoja de links'); await cerrar();
  // La reunión: lista con nota y medley, una canción adentro (barra de la siguiente), menú.
  await abrir('#/reunion/r1'); await hasta(`!!document.querySelector('.rnt')`); await tocar('#rmas'); await revisar('reunión y su menú');
  await abrir('#/reunion/r1/0'); await hasta(`!!document.querySelector('.snav .nx')`); await revisar('canción de la reunión'); await foto('colas-cancion-reunion');
  await abrir('#/reunion/r1/1'); await tocar('.varc'); await hasta(`!!document.querySelector('.tsheet')`); await revisar('otra variante de una parte'); await cerrar();
  // Editar: apartados, partes, medley, selector y sus opciones.
  await abrir('#/reunion/r2'); await tocar('#ed'); await hasta(`!!document.querySelector('[data-re]')`); await revisar('Editar reunión'); await foto('colas-editar');
  for (const a of ['datos', 'banda', 'playlist']) { await tocar(`[data-re="${a}"]`); await hasta(`location.hash.endsWith('/editar/${a}')`); await revisar('Editar, ' + a); if (a === 'datos') { await tocar('.elegir'); await hasta(`!!document.querySelector('.tsheet')`); await revisar('hoja de un selector'); await cerrar(); }
    await tocar('#app .back'); await hasta(`location.hash.endsWith('/editar')`); }
  await tocar('[data-re="canciones"]'); await tocar('#mb'); for (const q of ['a', 'e']) { await ev(`(() => { const i = document.querySelector('#mbq'); i.value = '${q}'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await tocar('#mbs button'); }
  await hasta(`document.querySelectorAll('.medsel li').length === 2`); await revisar('Editar, canciones y medley'); await foto('colas-medley');
  await tocar('[data-pa="0"]'); await hasta(`!!document.querySelector('.pc .pv')`); await ev(`document.querySelector('.pc .pv').click(); true`); await revisar('Editar, partes');
  // La vista previa de un tema (cada pantalla, achicada) y lo impreso.
  await abrir('#/ajustes/pantalla'); await tocar('[data-estilo]:not([aria-checked="true"])'); await hasta(`!!document.querySelector('.vista')`); await revisar('vista previa del tema', false);
  await abrir('#/reunion/r2'); await tocar('#pr'); await hasta(`document.body.classList.contains('pcopia')`); await cdp('Emulation.setEmulatedMedia', { media: 'print' }, S); donde = 'impresión';
  { const r = await ev('colas(false)'); r.M.forEach(m => fallas.set('impresión ' + m, 'impresión · ' + m)); r.vistas.forEach(v => vistas.add(v)); if (!r.n) fallas.set('impresión: sin textos', 'impresión: sin textos'); } await cdp('Emulation.setEmulatedMedia', { media: '' }, S);
  const sin = todas.filter(s => !vistas.has(s)); if (sin.length) fallas.set('sin ver', 'reglas con "…" que no se vieron: ' + sin.join('  ||  '));
  // El control detecta: con el renglón como estaba, la "j" de "‹ Ajustes" falla.
  if (!fallas.size) { await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#pfd')`); await ev(`document.head.insertAdjacentHTML('beforeend', '<style>.back span { line-height: 1 !important; padding: 0 !important; }</style>'); true`); if (!(await ev('colas(false)')).M.some(m => /back/.test(m))) fallas.set('control', 'el control no detecta el renglón de antes'); }
} catch (e) { fallas.set('error', donde + ': ' + String(e.stack || e) + ' ' + await ev('location.hash + " " + document.body.innerText.slice(0, 200)').catch(() => '')); await foto('colas-error'); }
await fin();
if (fallas.size) { console.log(`colas: FALLA (${fallas.size})\n` + [...fallas.values()].join('\n')); process.exit(1); }
console.log(`colas: ok (${textos} textos medidos, ${todas.length} reglas con "…", todos los temas, 375 y 412 px, y lo impreso)`);
process.exit(0);
