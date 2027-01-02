import './prefijo.js';
// UI del cancionero. Solo usa `ds` (DataSource) para leer y guardar.
import { LocalDataSource, ClaveError } from './datasource.js';
import { ApiDataSource } from './apidatasource.js';
import { CONFIG } from './config.js';
import { demoSeed, demoNovedades } from './demo.js';
import { KEYS, keyAt, shiftTo, keyOption, showKey, transposer, tonosDelItem, tonoMas, intervalo, enTonos, tituloTransportado, sugerirTono, CHORD, simple } from './music.js';
import { lineasATexto, textoALineas, chordy, juntarAcordes, cambiosAlGuardar, indicacion, conNotas, melodia, notasMel, rotuloMel, vecesDeParte } from './texto.js';
import { prepare, blocksOf, contenidoDe, SUBA, SUBE_SOLO, conAcordes, defArr, mismoOrden, ordenCambiado, mismaEstructura, variantesDe, blockText, norm, base, rOf, labOf, summary, historyOf, search, fmt, isoOf } from './songs.js';
import { CONSERVA, OCULTAS, TITULOS } from './grupos.js';
import { VISTA_CANCIONES, VISTA_REUNION } from './vista-tema.js';
import { leerAcorde, notasDe, guitarra, svgPiano, svgBajo, svgGuitarra, instrumentoDe } from './acordes.js';
import { partirCancion } from './pegar.js';
import { limpiarSitio } from './limpiar.js';
import { medidorIniciar, medidorHTML, medidorActivar, medidorPos, medidorMarca } from './medidor.js';   // medidor TEMPORAL (v253)

// Motor real si hay iglesia (?c= o config) y no se pidió ?demo=1; si no, modo demo local.
const qs = new URLSearchParams(location.search);
const IGLESIA = qs.get('c') || CONFIG.iglesia;
// La copia de prueba (…/cancionero-prueba/) es siempre demo: nunca habla con el motor ni con el Drive.
const DEMO = location.pathname.startsWith('/cancionero-prueba/') || qs.has('demo') || !IGLESIA || !CONFIG.motor[CONFIG.entorno];
// Pase a estable: la primera vez que abre la alpha, la copia sin conexión que ya había en el celular (de PRUEBA, mismas canciones) pasa a ser la suya:
// si no, quien abre sin señal justo después del pase no ve nada. Al haber red se reemplaza por lo de la planilla real.
// También lo de las notificaciones: es el mismo token, y sin esto Ajustes las mostraría apagadas y no se renovaría.
if (CONFIG.heredaDe && !DEMO) try { for (const p of ['cancionero:api:', 'cancionero.push:', 'cancionero.avisosPreg:']) { const de = p + CONFIG.heredaDe + ':', a = p + IGLESIA + ':';
  Object.keys(localStorage).filter(k => k.startsWith(de)).forEach(k => { const v = localStorage.getItem(k), n = a + k.slice(de.length); localStorage.removeItem(k); if (localStorage.getItem(n) == null) localStorage.setItem(n, v); }); } } catch (e) {}
const ds = DEMO ? new LocalDataSource({ seedFn: demoSeed, novFn: demoNovedades }) : new ApiDataSource({ url: CONFIG.motor[CONFIG.entorno], iglesia: IGLESIA });
// v247: cada pedido lleva la versión de la app ("v247"); el motor la anota en la sesión y Sesiones la muestra.
if (!DEMO) ds.vP = versionApp().then(v => { ds.v = v; }, () => {});
if (!DEMO) medidorIniciar({ version: () => nombreV(ds.v || ''), vuelo: () => ds.vuelo || 0, motor: () => ds.mediciones(ADMIN.token) });   // medidor TEMPORAL (v253)
// v248: escrituras al motor en vuelo (ds.vuelo, apidatasource.js): la recarga por versión nueva las espera, y cerrar o
// recargar la pestaña mientras tanto pide confirmación (v305: también con cambios sin guardar en Editar reunión).
const sinVuelo = () => ds.vuelo ? new Promise(ok => addEventListener('sin-vuelo', ok, { once: true })) : Promise.resolve();
addEventListener('beforeunload', e => { if (ds.vuelo || edSucio()) { e.preventDefault(); e.returnValue = ''; } });
ds.yo = () => ADMIN?.token;   // fase 5: quien edita con la clave manda su sesión, así no se avisa a sí mismo

// ---------- Estado ----------
const prefs = (() => { try { return JSON.parse(localStorage.getItem('cancionero:prefs') || '{}'); } catch (e) { return {}; } })();
const P = { not: prefs.not || 0, adj: prefs.adj || 0, sadj: prefs.sadj || 0, modos: prefs.modos || {}, tema: prefs.tema || '', estilo: prefs.estilo || '', nombre: prefs.nombre || '', verNotas: prefs.verNotas !== false, tonos: prefs.tonos || {} };
// A− / A+ (v82): P.adj (Músico) y P.sadj (Cantante) son px de más o de menos sobre el tamaño que entra a lo ancho. Lo
// guardado de antes podía quedar muy lejos (el contador seguía de largo en los topes): al abrir se acota a lo que alguna
// hoja puede mostrar. Músico: final 9–40 px, partida 11–18; Cantante: final 10–44, partida 12–28 (ver TAM y topesTam).
const ADJ_RANGO = { adj: [-9, 29], sadj: [-18, 32] };
let ADJ_CORREGIDO = false;
for (const k in ADJ_RANGO) { const [lo, hi] = ADJ_RANGO[k], v = Math.max(lo, Math.min(hi, Math.round(+P[k] || 0))); if (v !== P[k]) { P[k] = v; ADJ_CORREGIDO = true; } }
/** Modo claro / oscuro de este dispositivo ('' = el del sistema) y tema ('' = Zafiro, el principal).
 *  Lo aplica también index.html antes de pintar (TEMAS está ahí: nombre, fuentes y color de la barra de cada uno). */
const TEMAS = window.TEMAS || {};
function aplicarTema() {
  const t = P.tema === 'light' || P.tema === 'dark' ? P.tema : '', e = TEMAS[P.estilo] ? P.estilo : '', R = document.documentElement;
  if (t) R.dataset.theme = t; else delete R.dataset.theme;
  if (e) { R.dataset.estilo = e; window.cargarFuentesTema?.(e); } else delete R.dataset.estilo;
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  // Los colores salen de las etiquetas de index.html (una por esquema): sin tema forzado, cada una vuelve a su color.
  metas.forEach(m => { if (!m.dataset.orig) m.dataset.orig = m.content; });
  const de = esq => e ? TEMAS[e].barra[esq === 'dark' ? 1 : 0] : [...metas].find(m => m.media.includes(esq))?.dataset.orig;
  metas.forEach(m => { m.content = de(t || (m.media.includes('dark') ? 'dark' : 'light')); });
}
aplicarTema();
// Tono propio en una reunión (v211): medios tonos de distancia al tono de la reunión, por reunión y canción. P.tonos es lo que se
// ve en este aparato; con sesión, es el de la cuenta (v326, ver "Tono personal de la cuenta").
// Guardar la distancia (no el tono) hace que siga igual si el director cambia el tono.
const tonoPropioK = (r, c) => r.id + '|' + (c.id || tituloItem(c));
const tonoPropio = (r, c) => P.tonos[tonoPropioK(r, c)] || 0;
// Cuánto transportar el teclado: tono de la reunión menos tono en que leo, por el camino corto (−2½ … +3).
const difTeclado = d => { d = ((d % 12) + 12) % 12; return d > 6 ? d - 12 : d; };
const savePrefs = () => { try { localStorage.setItem('cancionero:prefs', JSON.stringify(P)); } catch (e) {} };
if (ADJ_CORREGIDO) savePrefs();

// Pase a estable: las claves de localStorage de ESTA app, sin su prefijo (la beta comparte el dominio con la alpha: index.html).
const misClaves = () => { const p = window.PREFIJO || ''; return Object.keys(localStorage).filter(k => k.startsWith(p)).map(k => k.slice(p.length)); };
const nombreV = v => CONFIG.visibles[v] || v;   // la alpha se muestra "v1.0.0"
let SONGS = [], REG = [], SES = [], PERS = [], INFO = {}, SWREG = null, ACTUALIZANDO = false;
let NOTAS_M = null, NOTAS_T = 0;   // notas "Solo para mí" (v209, ver ponerNotasMias)
const unlocked = {};             // id de reunión → clave verificada (solo en memoria)
let view = { shift: 0 };          // estado de la hoja abierta
let lastQ = '';

const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
// Canciones fijas de la vista previa de temas (id "vista-…", nunca están en la lista).
const VISTA_SONGS = prepare(VISTA_CANCIONES.map(x => ({ ...x })));
const FILAS_H = new Map();   // v257: HTML de cada fila de Canciones (ver songList)
let ALTO_FILA = 0;   // v273: alto real de una fila de Canciones (todas miden lo mismo), medido al verla
const claveFila = x => x.s.id + '|' + (x.ver || '') + '|' + (x.who || '') + '|' + (x.snip || '') + (conCartel(x.s) ? '|n' : '');
// v258: las filas de la lista completa se arman de antemano en los ratos libres (la primera vez que se abría Canciones
// tardaba más de 1 s armándolas); de a pocas, sin trabar nada. Se vuelve a empezar si cambian los datos.
let CALIENTA = 0;
function calentarFilas() {
  const yo = ++CALIENTA, idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 50));
  let f = null, i = 0;
  const paso = d => { if (yo !== CALIENTA) return; f ??= buscar('');
    while (i < f.length && d.timeRemaining() > 3) { const k = claveFila(f[i]); if (!FILAS_H.has(k)) FILAS_H.set(k, songItem(f[i], 'data-id')); i++; }
    if (i < f.length) idle(paso); };
  idle(paso);
}
const songBy = id => SONGS.find(s => s.id === id) || (String(id).startsWith('vista-') ? VISTA_SONGS.find(s => s.id === id) : undefined);
const sesBy = id => SES.find(r => r.id === id);
// Canciones y versiones (SPEC §0, regla cerrada el 28-11-2026): mismo título = misma canción; sus Word son la misma
// canción en otro tono (no se comparan acordes ni partes). Hay versiones distintas solo si cambia el intérprete o si el
// título trae una variante con nombre ("(New)", "(Simple)", "(Con subida)", "(Himno)"). Sin intérprete cargado, cuenta
// como la misma que las otras de su título.
// GR = id → Word de su versión; REP = id → { id que se muestra, regla del tono }; VERS = id → versiones de su título.
const VARIANTE = /\s*\((new|simple|con subida|himno)\)\s*$/i;
const claveT = t => norm(t).replace(/\s+/g, '');
const varianteDe = s => (VARIANTE.exec(s.titulo) || [])[1] || '';
let GR = {}, REP = {}, VERS = {};
function repDe(ids) {
  // Regla 1: el tono original del intérprete (si hay un Word en ese tono). Regla 2: el tono más usado en el
  // Registro (empate: el más reciente). Regla 3: el del primer Word (o el que el Dueño dijo que se conserva).
  const orig = ids.map(id => String(songBy(id).tonoOriginal || '').split(/\s*[-→]\s*/)[0]).find(Boolean);
  const r1 = ids.find(id => CONSERVA.includes(id)) || orig && ids.find(id => songBy(id).tono === orig);
  if (r1) return { id: r1, regla: 1 };
  const n = {}, ult = {}, porId = {};
  historyOf(ids, REG, SES, songBy).forEach(x => { const t = String(x.t || '').split(/\s*[-→]\s*/)[0]; if (!t) return;
    n[t] = (n[t] || 0) + 1; porId[x.id] = (porId[x.id] || 0) + 1; if ((x.f || '') >= (ult[t] || '')) ult[t] = x.f || ''; });
  const T = Object.keys(n).sort((a, b) => n[b] - n[a] || (ult[b] || '').localeCompare(ult[a] || ''))[0];
  return { id: !T ? ids[0] : ids.find(id => songBy(id).tono === T) || [...ids].sort((a, b) => (porId[b] || 0) - (porId[a] || 0))[0], regla: T ? 2 : 3 };
}
function armarGrupos() {
  GR = {}; REP = {}; VERS = {};
  const porTitulo = {};
  SONGS.forEach(s => { if (s.medley || s.oculta) return; (porTitulo[claveT(s.titulo.replace(VARIANTE, ''))] ||= []).push(s); });
  Object.values(porTitulo).forEach(L => {
    const ver = new Map();
    L.forEach(s => { const v = varianteDe(s), k = v ? 'v:' + claveT(v) : interp(s) ? 'i:' + claveT(interp(s)) : '';
      if (!ver.has(k)) ver.set(k, []); ver.get(k).push(s.id); });
    const sinI = ver.get('') || []; ver.delete('');
    const V = [...ver.values()];
    // Sin intérprete ni variante: se suma a una versión sin paréntesis; si todas tienen paréntesis, es una versión aparte
    // (v134: "Con mis manos levantadas [G-F]" quedaba escondida dentro de "(Simple)").
    if (!V.length) V.push(sinI); else if (sinI.length) { const g = V.find(ids => !varianteDe(songBy(ids[0]))); if (g) g.push(...sinI); else V.push(sinI); }
    V.forEach(ids => { if (ids.length < 2) return; const r = repDe(ids); ids.forEach(id => { GR[id] = ids; REP[id] = r; }); });
    if (V.length < 2) return;
    // La sugerida primero: la versión más tocada (Registro y reuniones); empate, la de sin variante y el orden de la carpeta.
    const usos = ids => historyOf(ids, REG, SES, songBy).length;
    const lista = V.map(ids => { const id = REP[ids[0]] ? REP[ids[0]].id : ids[0], x = songBy(id);
      return { id, ids, nombre: nombreVersion(x), n: usos(ids) }; })
      .sort((a, b) => b.n - a.n || !!varianteDe(songBy(a.id)) - !!varianteDe(songBy(b.id)));
    L.forEach(s => { VERS[s.id] = lista; });
  });
  // v140 (el Dueño, "Con mis manos levantadas (Simple)" [E] y [G]): los Word del mismo grupo son la misma canción en
  // otro tono; el dato que le falta a uno se toma de otro del grupo (intérprete, tono original, BPM, links).
  const yaVisto = new Set();
  Object.values(GR).forEach(ids => { if (yaVisto.has(ids)) return; yaVisto.add(ids);
    ['interprete', 'tonoOriginal', 'bpm', 'link', 'spotify'].forEach(c => {
      const de = ids.map(songBy).find(x => x && x[c] && x[c] !== '-'); if (!de) return;
      ids.forEach(id => { const x = songBy(id); if (x && !x[c]) { x[c] = de[c]; if (c === 'link' || c === 'spotify') x.linkId = { ...(x.linkId || {}), [c]: de.verDe || de.id }; } });
    }); });
}
// "▶ Escuchar" (v92; Spotify v93): links de la columna Link de la planilla (el motor manda solo los válidos y los vuelve
// a validar acá). Con uno solo, el botón lo abre directo; con YouTube y Spotify, abre una hoja para elegir. Siempre afuera
// (app de YouTube / Spotify en el celular, pestaña nueva en la compu).
const LINK_YT = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com\/(watch\?v=|shorts\/|live\/)|youtu\.be\/)[\w-]{11}([?&#][\w=&%.-]*)?$/;
const LINK_SP = /^https:\/\/open\.spotify\.com\/(intl-[a-z-]+\/)?(track|album|playlist)\/[A-Za-z0-9]{22}([?#][\w=&%.:-]*)?$/;
const linksDe = s => ({ yt: s && LINK_YT.test(String(s.link || '').trim()) ? String(s.link).trim() : '',
  sp: s && LINK_SP.test(String(s.spotify || '').trim()) ? String(s.spotify).trim() : '' });
// v128 (pedido por el Dueño): los links se cargan y se cambian desde este mismo botón, al lado del BPM (o de lo último
// del renglón), no en "Datos de la canción". Sin links dice "+ Link"; con alguno, "▶ Escuchar". Siempre abre la hoja.
// v191: con un solo link abre directo (sin hoja); la hoja solo con los dos. Sin links no hay botón: se cargan en Datos de la canción.
const botonLinks = (L, txt, attr) => L.yt && L.sp ? ` <button type="button" class="escuchar" ${attr} aria-haspopup="dialog">${txt}</button>`
  : L.yt || L.sp ? ` <a class="escuchar" href="${esc(L.yt || L.sp)}" target="_blank" rel="noopener noreferrer">${txt}</a>` : '';
const escuchar = s => !s || s.medley ? '' : ' ' + botonLinks(linksDe(s), '▶ Escuchar', `data-escuchar="${esc(s.id)}"`);
// Playlist de la reunión (v189): YouTube (video o playlist) y Spotify (canción, álbum o playlist). Mismas reglas que el
// motor (linkYoutubePlaylist_ / linkSpotify_). Sin links, no hay botón.
const LINK_YTL = /^https?:\/\/(www\.|m\.|music\.)?youtube\.com\/playlist\?list=[\w-]{10,}([&#][\w=&%.-]*)?$/;
const plYt = u => LINK_YT.test(u) || LINK_YTL.test(u);
const linksPlaylist = r => { const p = (r && r.playlist) || {}, yt = String(p.yt || '').trim(), sp = String(p.sp || '').trim();
  return { yt: plYt(yt) ? yt : '', sp: LINK_SP.test(sp) ? sp : '' }; };
// Ensayo (v307): el renglón debajo de "Dirige …" y los textos de los avisos. { f, h, av: [{ d: días antes, h } | { hs: horas antes }] }.
const ensayoTxt = e => `Ensayo: ${diaDe(e.f).toLowerCase()} ${e.f.slice(8)}-${e.f.slice(5, 7)} · ${esc(e.h)}`;
const ensayoHTML = r => r.ensayo ? `<p class="meta" id="ens-l">${ensayoTxt(r.ensayo)}</p>` : '';
const ENS_AV = [{ d: 2, h: '10:00' }, { d: 1, h: '10:00' }, { hs: 2 }], ENS_MAX = 5;
const avK = a => a.hs ? 'h' + a.hs : `d${a.d} ${a.h}`, avTxt = a => a.hs ? `${a.hs} ${a.hs === 1 ? 'hora' : 'horas'} antes` : `${a.d} ${a.d === 1 ? 'día' : 'días'} antes a las ${a.h}`;
const ensK = e => e ? [e.f, e.h, ...e.av.map(avK).sort()].join('|') : '';
const botonPlaylist = r => { const b = botonLinks(linksPlaylist(r), '▶ Playlist', `data-playlist="${esc(r.id)}"`); return b ? `<p class="plsb">${b}</p>` : ''; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-playlist]'); if (!b) return;
  const r = sesBy(b.dataset.playlist); if (!r) return; const L = linksPlaylist(r);
  const fila = (u, nom, logo) => u ? `<a class="dest" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${logo}<b>${nom}</b></a>` : '';
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="pl-t"><div class="bar"></div>
    <h3 id="pl-t">¿Dónde la escuchás?</h3><p>Playlist de ${esc(nombreSes(r))}</p>
    <div class="vars">${fila(L.yt, 'YouTube', LOGO.yt)}${fila(L.sp, 'Spotify', LOGO.sp)}</div>
    <button type="button" class="ok">Cancelar</button></div>`;
  app.append(w);
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); b.focus({ preventScroll: true, focusVisible: false }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok').onclick = cerrar;
  w.querySelectorAll('.vars a').forEach(a => a.addEventListener('click', () => setTimeout(cerrar, 50)));
  w.querySelector('.vars a').focus({ preventScroll: true });
  abrirHoja(w);
});
// ---------- Diagrama del acorde (fase 7, v197) ----------
// En Músico, tocar un acorde abre una hojita con el diagrama. Instrumento: el que la persona toca en la banda de esa reunión,
// si no el de su perfil, si no piano; los botones Piano · Guitarra · Bajo lo cambian (se recuerda por reunión, en el teléfono).
const DEG_I = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
/** Acorde tal como se ve (C, Do o grados) → en letras, para leerlo. */
function acordeEnLetras(t, kd) {
  if (P.not !== 2) return t;
  const ton = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], k0 = (leerAcorde(kd.replace(/m$/, '')) || { raiz: 0 }).raiz;
  const g = (acc, d) => ton[(k0 + DEG_I[d.toUpperCase()] + (acc === 'b' ? 11 : acc === '#' ? 1 : 0)) % 12];
  return t.replace(/^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)/, (m, a, d) => g(a, d) + (d === d.toLowerCase() ? 'm' : ''))
    .replace(/\/([b#]?)(VII|VI|IV|V|III|II|I)$/, (m, a, d) => '/' + g(a, d));
}
const DIAG_K = 'cancionero-diagrama';
async function instrumentoDiagrama(r) {
  try { const o = JSON.parse(localStorage.getItem(DIAG_K) || '{}')[r ? r.id : '']; if (o) return o; } catch (e) {}
  const c = r && r.banda ? ctaMia().c : '';   // v366: el id de la cuenta en las bandas lo dice el motor
  const yo = c && r.banda.find(x => x.c === c);
  const de = L => (L || []).map(instrumentoDe).find(Boolean);
  return (yo && de(yo.i)) || de(CTA && CTA.perfil && CTA.perfil.instrumentos) || 'piano';
}
function hojaAcorde(txt, kd, r) {
  const a = leerAcorde(acordeEnLetras(txt, kd)); if (!a) { toast('No conozco ese acorde.'); return; }
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet acd" role="dialog" aria-modal="true" aria-labelledby="acd-t"><div class="bar"></div>
    <h3 id="acd-t">${esc(txt)}</h3><p class="acd-notas">${esc(notasDe(a).join(' – '))}</p>
    <div class="seg acd-seg" role="group" aria-label="Instrumento">${['piano', 'guitarra', 'bajo'].map(i => `<button type="button" data-ins="${i}">${i[0].toUpperCase() + i.slice(1)}</button>`).join('')}</div>
    <div class="acd-dib"></div>
    <button type="button" class="ok">Cerrar</button></div>`;
  app.append(w);
  const dib = w.querySelector('.acd-dib'); let pos = 0;
  const pintar = ins => {
    w.querySelectorAll('[data-ins]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ins === ins));
    if (ins === 'piano') dib.innerHTML = svgPiano(a) + '<p class="acd-ley"><span class="acd-mi"></span>Mano izquierda <span class="acd-md"></span>Mano derecha</p>';
    else if (ins === 'bajo') dib.innerHTML = svgBajo(a) + '<p class="acd-ley"><span class="acd-fuerte"></span>Bajo <span class="acd-suave"></span>Otras notas del acorde</p>';
    else { const g = guitarra(a);
      if (!g) { dib.innerHTML = '<p class="hint">No tengo la posición de guitarra: tocá estas notas.</p>'; return; }
      pos = Math.min(pos, g.pos.length - 1);
      dib.innerHTML = `<div class="acd-gw">${g.pos.length > 1 ? `<button type="button" class="acd-pv" aria-label="Posición anterior"${pos ? '' : ' disabled'}>‹</button>` : ''}${svgGuitarra(g.pos[pos])}${g.pos.length > 1 ? `<button type="button" class="acd-nx" aria-label="Posición siguiente"${pos < g.pos.length - 1 ? '' : ' disabled'}>›</button>` : ''}</div>`
        + `<p class="acd-ley">${g.pos.length > 1 ? `Posición ${pos + 1} de ${g.pos.length}` : ''}${g.bajoAparte ? `${g.pos.length > 1 ? ' · ' : ''}Bajo en ${esc(g.bajoAparte)}` : ''}</p>`;
      const mv = d => { pos += d; pintar('guitarra'); };
      dib.querySelector('.acd-pv') && (dib.querySelector('.acd-pv').onclick = () => mv(-1));
      dib.querySelector('.acd-nx') && (dib.querySelector('.acd-nx').onclick = () => mv(1)); }
  };
  w.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => {
    try { const o = JSON.parse(localStorage.getItem(DIAG_K) || '{}'); o[r ? r.id : ''] = b.dataset.ins; localStorage.setItem(DIAG_K, JSON.stringify(o)); } catch (e) {}
    pintar(b.dataset.ins); });
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok').onclick = cerrar;
  pintar('piano'); instrumentoDiagrama(r).then(pintar);
  abrirHoja(w);
}
// Acorde tocado: sobre la letra (.sg b) o en un renglón de acordes (.ch / .mix: la palabra bajo el dedo).
// v198: solo el texto del acorde (con un margen cómodo para el dedo, sin llegar al vecino); la letra y el espacio vacío, no.
// Área de toque: el texto del acorde, hasta 8 px más a cada costado (si es angosto) y 10 px arriba; no baja a la letra.
const dentro = (e, R) => { const mx = Math.min(8, Math.max(0, (44 - R.width) / 2));
  return e.clientX >= R.left - mx && e.clientX <= R.right + mx && e.clientY >= R.top - 10 && e.clientY <= R.bottom + 2; };
// v199: cada acorde por separado, también dentro de un grupo ("(C/D D/F#)", "(F#-B-C#-F#)", "[A]", "{Bm}"): se miden
// las palabras de los textos de acordes del renglón y gana la más cercana al dedo que sea un acorde.
const SEP_AC = /[^\s|\-–()[\]{},]+/g;
function acordeTocado(e) {
  // Sobre la letra (.pair): solo los <b> (el <b> mide 0 de ancho: se mide el texto). Tocar la letra nunca abre nada.
  const pr = e.target.closest('.pair'), d = !pr && e.target.closest('.ch, .mix, .ind');
  const nodos = (pr ? [...pr.querySelectorAll('.sg > b')] : d ? [d] : []).flatMap(x => { const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), L = []; let n; while ((n = w.nextNode())) L.push(n); return L; });
  const kd = keyAt(view.song, view.shift); let mejor = '', dm = 1e9;
  nodos.forEach(n => { if (!n || n.nodeType !== 3) return; let m; SEP_AC.lastIndex = 0;
    while ((m = SEP_AC.exec(n.textContent))) {
      const tok = m[0].replace(/^\/+|[/,.;:]+$/g, ''); if (!tok || !leerAcorde(acordeEnLetras(tok, kd))) continue;
      const a0 = m.index + m[0].indexOf(tok), rr = document.createRange(); rr.setStart(n, a0); rr.setEnd(n, a0 + tok.length);
      const R = rr.getBoundingClientRect(), dx = Math.abs(e.clientX - (R.left + R.right) / 2);
      if (dentro(e, R) && dx < dm) { dm = dx; mejor = tok; } } });
  return mejor;
}
document.addEventListener('click', e => {
  if (!view.song || view.mode !== 'm' || !e.target.closest('.sheet .lines:not(.singer):not(.editando)')) return;
  const t = acordeTocado(e); if (!t || !leerAcorde(acordeEnLetras(t, keyAt(view.song, view.shift)))) return;
  hojaAcorde(t, keyAt(view.song, view.shift), view.ctx && view.ctx.ses);
});
// Logos de YouTube y Spotify (sus colores en --yt / --sp de css/app.css).
const LOGO = {
  yt: '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="var(--yt)"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>',
  sp: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="var(--sp)"/><path d="M6.2 9.2c3.9-1.1 8.2-.8 11.6 1.1M6.8 12.4c3.2-.9 6.6-.6 9.4 1M7.4 15.4c2.5-.7 5.1-.5 7.3.8" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round"/></svg>',
};
// Hoja "¿Dónde la escuchás?" (YouTube / Spotify). Cada opción es un link: lo abre el navegador y la hoja se cierra.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-escuchar]'); if (!b) return;
  const s = songBy(b.dataset.escuchar); if (!s) return; const L = linksDe(s);
  // Solo con los dos links (v191): cada opción abre. Cargar, cambiar o pedir cambio: en Datos de la canción.
  const fila = (c, u, nom, logo) => `<a class="dest" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${logo}<b>${nom}</b></a>`;
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="esc-t"><div class="bar"></div>
    <h3 id="esc-t">¿Dónde la escuchás?</h3><p>${esc(s.titulo)}</p>
    <div class="vars">${fila('link', L.yt, 'YouTube', LOGO.yt)}${fila('spotify', L.sp, 'Spotify', LOGO.sp)}</div>
    <button type="button" class="ok">Cancelar</button></div>`;
  app.append(w);
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); b.focus({ preventScroll: true, focusVisible: false }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok').onclick = cerrar;
  w.querySelectorAll('.vars a').forEach(a => a.addEventListener('click', () => setTimeout(cerrar, 50)));
  w.querySelector('.vars a').focus({ preventScroll: true });
  abrirHoja(w);
});
// v266 (SPEC §0 "Encabezado de la canción"): debajo del título, intérprete · BPM en UN renglón (si no entra, se acorta el
// intérprete con "…"; el BPM queda entero). El tono no va en el texto: lo dice el cuadro de la derecha (única excepción, v319:
// el original, en una reunión que la hace en otro tono). "▶ Escuchar"
// siempre en su propio renglón, abajo, en la ficha y en la hoja, en cualquier ancho.
const lineaEscuchar = s => { const e = escuchar(s); return e ? `<p class="mesc">${e.trim()}</p>` : ''; };
const renglonMeta = (s, tono) => { const t = [tono, s.bpm && !s.medley ? esc(s.bpm) + ' BPM' : ''].filter(Boolean).join(' · '), i = esc(interp(s));
  return `<span class="mrow">${i ? `<span class="mi">${i}</span>` : ''}${t ? `<span class="mt">${i ? '&nbsp;· ' : ''}${t}</span>` : ''}</span>`; };
// Búsqueda sobre todos los Word; cada grupo aparece una sola vez, con su Word representativo.
// Un título con varias versiones (SPEC §0, 29-11-2026): una fila por versión, una abajo de la otra, en orden alfabético
// de intérprete; debajo del título, el intérprete y la variante con nombre. Tocar la fila abre esa versión directo.
// Nombre de una versión: intérprete y variante juntos si tiene los dos ("Majo Solis · Con subida").
function nombreVersion(x) {
  const v = varianteDe(x), i = interp(x), V = v && v[0].toUpperCase() + v.slice(1);
  return i && V ? i + ' · ' + V : V || i || x.titulo;
}
const repLista = id => VERS[id] ? VERS[id][0].id : REP[id] ? REP[id].id : id;
const porInterprete = V => [...V].sort((a, b) => (interp(songBy(a.id)) || a.nombre).localeCompare(interp(songBy(b.id)) || b.nombre, 'es', { sensitivity: 'base' })
  || a.nombre.localeCompare(b.nombre, 'es'));
const buscar = q => { const vistos = new Set();
  // Cada versión de un título coincide por su propio nombre, intérprete y letra (buscar un intérprete no trae las otras).
  return [].concat(...search(SONGS.filter(s => !s.oculta), q).map(x => (VERS[x.s.id] || []).length > 1
    ? porInterprete(VERS[x.s.id]).map(v => { const y = search([songBy(v.id)], q)[0]; return y && { ...x, ...y, ver: v.nombre }; }).filter(Boolean)
    : [repLista(x.s.id) !== x.s.id ? { ...x, s: songBy(repLista(x.s.id)) } : x]))
    .filter(x => !vistos.has(x.s.id) && vistos.add(x.s.id)).sort((a, b) => (a.rank || 0) - (b.rank || 0)); };
// Versiones del mismo título o del mismo grupo (otro tono, otro archivo) comparten historial.
// v336: con más de una versión del título, solo los Word de ESTA (otro tono suma; otro intérprete o variante, no). Con una sola,
// todos los del mismo título, también los ocultos ("Infinito Dios").
const versiones = id => { const s = songBy(id); if (!s) return [id]; if (VERS[id]) return GR[id] || [id]; const t = s.titulo.toLowerCase();
  return [...new Set([...SONGS.filter(x => x.titulo.toLowerCase() === t).map(x => x.id), ...(GR[id] || [])])]; };
// ===== INTERRUPTOR DE ANIMACIONES =====
// false = ninguna animación en toda la app (cambios de pantalla, Cantante/Músico, transportar, hojas que suben,
// botones que se achican). Con "reducir movimiento" en el teléfono pasa lo mismo aunque esté en true.
const ANIMACIONES = true;
if (!ANIMACIONES) document.documentElement.classList.add('sin-animaciones');
const reduced = () => !ANIMACIONES || matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tono con que se muestra y abre una canción (misma regla que el encabezado): original del intérprete;
// si no, el habitual (el que más se repite en el Registro; empate: el más reciente); si no, el del Word.
const tonoHabitual = s => { const n = {}, ult = {};
  historyOf(versiones(s.id), REG, SES, songBy).forEach(x => { const t = String(x.t || '').split(/\s*[-→]\s*/)[0]; if (!t) return;
    n[t] = (n[t] || 0) + 1; if ((x.f || '') >= (ult[t] || '')) ult[t] = x.f || ''; });
  return Object.keys(n).sort((a, b) => n[b] - n[a] || (ult[b] || '').localeCompare(ult[a] || ''))[0] || ''; };
const tonoRegla = s => !s || s.medley ? (s && s.tono) || '' : String(s.tonoOriginal || '').split(/\s*[-→]\s*/)[0].trim() || tonoHabitual(s) || s.tono;
// v137 (el Dueño: "debería leer todos los menores como escalas"): un tono menor para una canción escrita en mayor se toma
// como su relativa mayor (Am → C, Em → G), no como la mayor de la misma letra (Am → A).
const relMayor = t => { const m = /^([A-G][#b]?)m$/.exec(t); return m ? KEYS[(KEYS.findIndex(k => shiftTo({ tono: k }, m[1]) === 0) + 3) % 12] : t; };
// v138 (el Dueño: "sería ideal que me tome el menor"): esa canción se muestra en menor: la lista, el sello y el tono
// actual dicen "Am", no "C" (los acordes son los mismos).
const menorRel = s => !!s && !s.medley && !/^[A-G][#b]?m/.test(s.tono || '') && /m$/.test(String(s.tonoOriginal || '').split(/\s*[-→]\s*/)[0].trim() || tonoHabitual(s));
const enMenor = k => { const m = /^([A-G][#b]?)(.*)$/.exec(k || ''); if (!m || /^m/.test(m[2])) return k; const i = KEYS.findIndex(x => shiftTo({ tono: x }, m[1]) === 0);
  return i < 0 ? k : ['Am', 'Bbm', 'Bm', 'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m'][i]; };
const shOrig = s => { let t = tonoRegla(s); if (t && /m$/.test(t) && !/^[A-G][#b]?m/.test(s.tono || '')) t = relMayor(t); return t && t !== s.tono ? shiftTo(s, t) : 0; };
// Tono que se ve en la lista, el buscador y al agregar a una reunión: el mismo con que abre.
const tonoInicial = s => shOrig(s) ? keyOption({ ...s, tono: keyAt(s, shOrig(s)) }) : keyOption(s);
// El tono anotado en la ficha manda en todos lados (v358; hasta la v357, solo en la lista): si uno de los suyos es el mismo escrito de otra
// forma (Db / C#), va como la ficha; en los acordes también (transposer). Solo el nombre: lo que se guarda no cambia. t puede ser una secuencia.
const escrito = (s, t) => { const F = s && !s.medley ? (String(s.tonoOriginal || '').match(/[A-G][#b]?m?/g) || []).map(simple) : [];
  return !F.length ? t : String(t || '').replace(/[A-G][#b]?m?(?![a-z])/g, k => F.find(o => /m$/.test(o) === /m$/.test(k) && !intervalo(o, k)) || k); };
const nomTono = (c, t = c.tono) => c.tipo === 'medley' ? t : escrito(songBy(c.id), t);   // ítem de una reunión (un medley, como siempre)
// Título de parte entre corchetes como en los Word; las repeticiones van afuera: "[Puente 2a] x2".
const corch = l => { const m = /^(.*?)(\s+[x×]\d+)$/.exec(l); return m ? `[${esc(m[1])}]${esc(m[2])}` : `[${esc(l)}]`; };
const interp = s => s.interprete && s.interprete !== '-' ? s.interprete : '';
const rid = s => s.verDe || s.id;   // id del Word (una versión de la planilla "<id>~n" abre el Word <id>)
// Ítems de reunión: canción ({ id }) o medley ({ tipo: 'medley', nombre, canciones: [{ id }] }).
// Canciones que ya no están en el cancionero (borradas o rechazadas, fase 9; pedido por el Dueño, 01-12-2026): se
// quitan de la reunión y arriba aparece un aviso que se cierra con ✕ ("La canción X ya no se encuentra…").
// El nombre sale de los que este teléfono ya vio (NOMBRES_VISTOS); cerrado, no vuelve a aparecer para esa reunión.
// v369 (el Dueño, 01-01-2027): si queda otra versión, el motor la pone en su lugar (reemplazoDe_, Store.js); si no, va un renglón "Esta canción
// fue borrada" donde estaba (BORRADA). El aviso de arriba queda solo para un medley que todavía se abre con sus otras canciones.
let NOMBRES_VISTOS = (() => { try { return JSON.parse(localStorage.getItem('cancionero.vistos')) || {}; } catch (e) { return {}; } })();
let AVISOS_X = (() => { try { return JSON.parse(localStorage.getItem('cancionero.faltanX')) || []; } catch (e) { return []; } })();
function avisoFaltan(r) {
  if (!SONGS.length) return '';
  const ids = [].concat(...(r.canciones || []).map(c => c.tipo === 'medley' && itemOk(c) ? (c.canciones || []).map(x => x.id) : []));
  const faltan = [...new Set(ids)].filter(id => id && !songBy(id) && !AVISOS_X.includes(r.id + ':' + id));
  return faltan.map(id => `<div class="faltan" role="status"><p data-1r="P">${NOMBRES_VISTOS[id] ? `“${esc(NOMBRES_VISTOS[id])}”` : 'Una canción'} ya no está: se quitó</p><button type="button" class="faltanx" data-fx="${esc(r.id + ':' + id)}" aria-label="Cerrar aviso">✕</button></div>`).join('');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (!b) return;
  AVISOS_X = AVISOS_X.concat(b.dataset.fx).slice(-300); try { localStorage.setItem('cancionero.faltanX', JSON.stringify(AVISOS_X)); } catch (x) {}
  b.closest('.faltan').remove(); });
// Notas de la reunión (prueba-guia): renglones { nota } intercalados entre las canciones; no son canciones.
const esNota = c => !!c && c.nota != null;
// En la lista de la reunión, cada nota es un renglón fino con su título (la primera línea); al tocarlo se despliega el resto.
const tituloNota = t => String(t).split('\n')[0];
const CANDADO = '<svg class="cand" viewBox="0 0 24 24" role="img" aria-label="Solo para mí"><title>Solo para mí</title><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const notaPlegada = (t, priv) => { const [tit0, ...resto] = String(t).split('\n'), cuerpo = resto.join('\n').trim(), tit = esc(tit0) + (priv ? ' ' + CANDADO : '');
  // Sin texto abajo no hay nada que desplegar: renglón simple, completo (si es largo, ocupa más de una línea).
  if (!cuerpo) return `<li class="rnota"><div class="rns">📝 ${tit}</div></li>`;
  return `<li class="rnota"><details><summary><span class="rnt">📝 ${tit}</span></summary><div class="rnb">${esc(cuerpo)}</div></details></li>`; };
const sinNotas = L => (L || []).filter(c => !esNota(c));
// Canción anterior o siguiente de la reunión (d = -1 | 1), salteando notas y canciones que ya no están.
const vecino = (r, i, d) => { for (let k = i + d; k >= 0 && k < r.canciones.length; k += d) if (itemOk(r.canciones[k])) return k; return -1; };
const itemOk = c => esNota(c) ? false : c.tipo === 'medley' ? (c.canciones || []).some(x => songBy(x.id)) : !!songBy(c.id);
const BORRADA = 'Esta canción fue borrada', nombreBorrada = c => c.nombre || [c].concat(c.canciones || []).map(x => NOMBRES_VISTOS[x.id]).filter(Boolean).join(' + ');
const tituloItem = c => c.tipo === 'medley' ? (c.nombre || (c.canciones || []).map(x => (songBy(x.id) || {}).titulo).filter(Boolean).join(' + '))
  : ((songBy(c.id) || {}).titulo || '');
/** Ítem con el transporte personal del músico (d semitonos): tono de inicio y tonos por parte. */
// Cambiar el tono de inicio corre también los tonos elegidos por parte, así se conservan las subidas.
const cambiarInicio = (c, t) => { const d = intervalo(c.tono, t); c.tono = t; (c.arr || []).forEach(p => { if (p.tono) p.tono = tonoMas(p.tono, d); }); };
// Tono sugerido por persona (SPEC §0, 01-12-2026): la última vez que esa persona dirigió la canción (sin contar la
// reunión que se está armando). → { t, f, q } o null. Solo sugiere: el tono elegido no cambia si después cambia quién dirige.
const tonoPersona = (r, id, quien) => { const s = songBy(id); if (!s || !quien) return null;
  const x = summary(versiones(id), REG, SES.filter(z => z !== r && z.id !== r.id && !z.borrada), songBy).per[quien];
  const t0 = x && String(x.t || '').split(/\s*[-→]\s*/)[0].trim(); if (!t0) return null;
  return { t: keyOption({ ...s, tono: t0 }), f: x.f || '', q: quien, s }; };
const txtPersona = g => g ? `Última vez en ${esc(escrito(g.s, g.t))}${g.f ? ' <span class="nw">(' + fmt(g.f) + ')</span>' : ''}` : '';
const conDelta = (c, d) => !d ? c : { ...c, tono: tonoMas(c.tono, d), arr: (c.arr || []).map(p => p.tono ? { ...p, tono: tonoMas(p.tono, d) } : p) };

// ---------- Fechas (siempre en español; la fecha de una reunión es solo día: AAAA-MM-DD) ----------
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const diaDe = f => { const [y, m, d] = String(f || '').split('-').map(Number); return y ? DIAS[new Date(y, m - 1, d).getDay()] : ''; };
/** "2026-11-29" → "Domingo 29-11-2026". */
const fechaLarga = f => f ? diaDe(f) + ' ' + fmt(f) : '';
/** Nombre de reunión para mostrar: si viene roto (fecha en inglés con hora y huso), se arma desde la fecha. */
const nombreSes = r => !r.nombre || /GMT|\d{1,2}:\d{2}:\d{2}|^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) /.test(r.nombre) ? fechaLarga(r.fecha) : r.nombre;

// Alto real visible: en Android (app instalada, pantalla completa) 100dvh incluye la barra de navegación
// del sistema y el pie quedaba debajo, obligando a hacer scroll.
// v367: escribiendo en un celular y con la pantalla mucho más baja que el teléfono, el teclado está abierto: lo de abajo no sube con él (css .tecla).
const fijarAlto = () => { const R = document.documentElement, e = document.activeElement; R.style.setProperty('--alto', innerHeight + 'px');
  R.classList.toggle('tecla', innerHeight < screen.height * .75 && matchMedia('(pointer: coarse)').matches && !!e && e.matches('textarea, input:not([type=checkbox], [type=radio], [type=range])')); };
fijarAlto(); addEventListener('resize', fijarAlto);

// ---------- Navegación ----------
// Niveles (SPEC §0, 29-11-2026): 0 = Inicio · 1 = Canciones, Reuniones, Ajustes · 2 = una canción, una reunión, el
// Historial · 3 = una canción dentro de una reunión, una reunión del Historial (y así hacia adentro: edición, partes).
// La flecha de arriba y el atrás del sistema suben siempre UN nivel, al padre de la pantalla. Excepción: a la próxima
// reunión abierta desde el Inicio se vuelve al Inicio. La entrada k del historial siempre es de nivel k: entrar más
// profundo apila UN paso, el mismo nivel reemplaza, volver es history.go(-n). "Adelante" se anula.
let NAVDIR = 'fwd';
const segs = h => decodeURIComponent((h || '').replace(/^#/, '') || '/').split('/').filter(Boolean);
const INICIO = '#/inicio';
// Id de la reunión que se abrió desde el Inicio (dura en una recarga, como la ruta).
let DESDE_INICIO = (() => { try { return sessionStorage.getItem('cancionero:desdeInicio') || ''; } catch (e) { return ''; } })();
// Canción abierta desde Revisiones pendientes (01-12-2026, pedido por el Dueño): su flecha vuelve a Revisiones.
let DESDE_REV = (() => { try { return sessionStorage.getItem('cancionero:desdeRev') || ''; } catch (e) { return ''; } })();
const desdeRev = id => { desdeMr(''); DESDE_REV = id || ''; try { sessionStorage.setItem('cancionero:desdeRev', DESDE_REV); } catch (e) {} };
// v278: canción o reunión abierta desde Mi registro ('c:id' / 'r:id'): la flecha vuelve a esa lista.
let DESDE_MR = (() => { try { return sessionStorage.getItem('cancionero:desdeMr') || ''; } catch (e) { return ''; } })();
const desdeMr = v => { DESDE_MR = v || ''; try { sessionStorage.setItem('cancionero:desdeMr', DESDE_MR); } catch (e) {} };
const desdeInicio = id => { desdeMr(''); DESDE_INICIO = id || ''; try { sessionStorage.setItem('cancionero:desdeInicio', DESDE_INICIO); } catch (e) {} };
const esPasada = r => !!r && !(r.fecha >= isoOf(new Date()));   // sin fecha cuenta como pasada (va al Historial)
const padre = h => {
  const p = segs(h);
  if (!p.length || p[0] === 'inicio') return null;
  if (p.length === 1) return p[0] === 'historial' ? '#/reuniones' : INICIO;      // canciones, reuniones, ajustes
  if (p[0] === 'cancion' && DESDE_MR === 'c:' + p[1]) return '#/ajustes/registro/canciones';
  if (p[0] === 'cancion') return DESDE_REV && DESDE_REV === p[1] ? '#/ajustes/revisiones' : '#/canciones';                                  // la canción y su vista: mismo nivel
  if (p[0] === 'canciones') return '#/canciones';                                // cargar canción
  // v277: las pantallas de Administración vuelven a Administración; las de Mi perfil, a Mi perfil; los apartados, a Ajustes.
  if (p[0] === 'ajustes') return p.length === 2 ? (/^(revisiones|usuarios|directores|sesiones|invitaciones)$/.test(p[1]) ? '#/ajustes/admin' : /^(dispositivos|registro|cargadas|borradores)$/.test(p[1]) ? '#/ajustes/perfil' : '#/ajustes') : p[1] === 'registro' ? '#/ajustes/registro' : p[1] === 'usuarios' ? '#/ajustes/usuarios' : '#/ajustes/revisiones';
  if (p[0] === 'reuniones') return '#/reuniones';                                // nueva reunión
  if (p[0] === 'reunion' && p.length === 2 && DESDE_MR === 'r:' + p[1]) return '#/ajustes/registro/reuniones';
  if (p[0] === 'reunion' && p.length === 2) return DESDE_INICIO === p[1] ? INICIO : esPasada(sesBy(p[1])) ? '#/historial' : '#/reuniones';
  if (p[0] === 'reunion') return '#/' + p.slice(0, -1).join('/');
  return INICIO;
};
const nivel = h => { let n = 0; for (let x = padre(h); x; x = padre(x)) n++; return n; };
/** Nombre de la pantalla de arriba, para la flecha: "Inicio", "Reuniones", el nombre de la reunión… */
const nombreDe = h => {
  const p = segs(h);
  if (!p.length || p[0] === 'inicio') return 'Inicio';
  if (p[0] === 'canciones') return 'Canciones';
  if (p[0] === 'reuniones') return 'Reuniones';
  if (p[0] === 'historial') return 'Historial';
  if (p[0] === 'ajustes') return p.length === 1 ? 'Ajustes' : p[1] === 'registro' ? (p[2] ? (p[2] === 'canciones' ? 'Canciones' : 'Reuniones') : 'Mi registro') : p[1] === 'usuarios' ? 'Usuarios' : AJ_SEC[p[1]] || 'Revisiones';
  if (p[0] === 'reunion') { const r = sesBy(p[1]); return p[2] === 'editar' ? ED_SEC[p[3]] || 'Editar reunión' : r ? nombreSes(r) : 'Reunión'; }
  return 'Volver';
};
let NIVEL = 0, IGNORAR = 0, DESTINO = null, SALIR = 0, ULTIMO0 = INICIO;
const st = d => ({ nav: 1, d });
const irA = (hash, dir) => {
  const t = nivel(hash);
  if (t > NIVEL) { NAVDIR = dir || 'fwd'; history.pushState(st(t), '', hash); NIVEL = t; return render(); }
  if (t === NIVEL) { NAVDIR = dir || 'fwd'; history.replaceState(st(t), '', hash); return render(); }
  NAVDIR = 'back'; DESTINO = hash; history.go(t - NIVEL);     // vuelve; popstate dibuja
};
// Con una ventana abierta (ver "Ventanas encima"), navegar saca antes su entrada del historial: así no quedan atrás muertos.
const go = (hash, dir) => frenaEd(hash) ? retenerEd(hash, () => go(hash, dir)) : GUARD ? sacarGuarda(() => irA(hash, dir)) : irA(hash, dir);
const replaceHash = hash => {
  if (GUARD) { history.replaceState({ ...st(NIVEL), capa: 1 }, '', hash); GUARD_HASH = hash; }
  else history.replaceState(st(NIVEL), '', hash);
  guardarRuta(); PREV = location.hash; };
const atras = () => GUARD ? sacarGuarda(atras0) : atras0();
const atras0 = () => { if (NIVEL > 0) { NAVDIR = 'back'; history.back(); } else go(location.hash || INICIO, 'back'); };
// Al abrir la app (también la PWA instalada que el sistema "restaura" con la última URL) se arranca siempre en
// la pantalla principal. Solo una recarga dentro de la app (recargar o deslizar para actualizar) se queda donde
// estaba: la última pantalla va en sessionStorage, que dura en una recarga pero no cuando se cierra la app.
const RUTA_KEY = 'cancionero:ruta';
const guardarRuta = () => { try { sessionStorage.setItem(RUTA_KEY, location.hash || INICIO); } catch (e) {} };
function esRecarga() {
  let tipo = ''; try { tipo = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
  let ruta = null; try { ruta = sessionStorage.getItem(RUTA_KEY); } catch (e) {}
  return tipo === 'reload' && ruta != null;
}
// "Compartir → Cancionero" (share_target del manifest, GET): ?st=título&sx=texto&su=link. Se guarda en el borrador de
// Cargar canción y se abre esa pantalla; la dirección queda sin esos datos. El link nunca se abre ni se busca.
function compartido() {
  const q = new URLSearchParams(location.search), st = q.get('st') || '', sx = (q.get('sx') || '').trim(), su0 = (q.get('su') || '').trim();
  if (!q.has('st') && !q.has('sx') && !q.has('su')) return false;
  ['st', 'sx', 'su'].forEach(k => q.delete(k));
  // Cifra Club comparte "Título - Artista <link>": con un link y como mucho 2 renglones más, es solo el link.
  const link = (/https?:\/\/\S+/.exec(sx) || [''])[0], soloLink = !!link && sx.replace(link, '').split('\n').filter(l => l.trim()).length <= 2;
  const su = su0 || (soloLink ? link : '') || (/^https?:\/\/\S+$/.test(st.trim()) ? st.trim() : '');
  const texto = soloLink ? '' : sx;
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + '#/canciones/cargar');
  if (!texto && !su) return false;
  const B = leerCarga(); B.compartido = { texto, url: su }; guardarCarga();
  return true;
}
// Notificación tocada con la app cerrada (v187): sw.js abre "?r=<reunión>". Se va a esa reunión (o a Reuniones si ya no
// existe) en vez de Inicio; el arranque espera los datos frescos si la reunión no estaba en lo guardado.
const ABRIR_R = qs.get('r') || '', ABRIR_V = !ABRIR_R && { rev: '#/ajustes/revisiones', adm: '#/ajustes/avisos' }[qs.get('v')] || '';   // v260: notificación de Revisiones; v332: la de un Administrador
let AVISOS_IR = qs.get('v') === 'adm';   // se llegó desde la notificación: los Avisos guardados todavía no la tienen
// v281: link de invitación (?inv=<token>): el token queda en el teléfono hasta completar Mi perfil (o hasta saber que no sirve).
const INV_K = 'cancionero.inv', ABRIR_INV = /^[0-9a-f]{24}$/.test(qs.get('inv') || '') ? qs.get('inv') : '';
if (ABRIR_INV) try { localStorage.setItem(INV_K, ABRIR_INV); } catch (e) {}
// v282: apenas se guarda, el token sale de la dirección (no queda en el historial ni se comparte sin querer).
const IR_INV = qs.has('inv');
if (IR_INV) { const q = new URLSearchParams(location.search); q.delete('inv'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); }
// v282: notificación "X se unió y quedó en la banda" (?r=<reunión>&b=1): abre la banda de esa reunión para editarla.
let BANDA_IR = qs.get('b') === '1' ? qs.get('r') || '' : '', BANDA_VER = '';
const invPend = () => { try { return localStorage.getItem(INV_K) || ''; } catch (e) { return ''; } };
const invQuitar = () => { try { localStorage.removeItem(INV_K); } catch (e) {} };
const destinoAviso = rid => sesBy(rid) ? '#/reunion/' + rid : '#/reuniones';
function navInit() {
  const comp = compartido();
  if (IR_INV) { desdeInicio(''); desdeRev(''); history.replaceState(null, '', location.pathname + location.search + (ABRIR_INV ? '#/invitacion' : INICIO)); }
  else if (ABRIR_R) { const q = new URLSearchParams(location.search); q.delete('r'); q.delete('b'); desdeInicio(''); desdeRev('');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + destinoAviso(ABRIR_R)); }
  else if (ABRIR_V) { const q = new URLSearchParams(location.search); q.delete('v'); desdeInicio(''); desdeRev('');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + ABRIR_V); }
  else if (!esRecarga()) { desdeInicio(''); desdeRev(''); history.replaceState(null, '', location.pathname + location.search + (comp ? '#/canciones/cargar' : INICIO)); }
  const h = location.hash || INICIO;
  if (history.state && history.state.nav) { NIVEL = history.state.d;   // recarga: el historial ya está armado
    if (history.state.capa) { IGNORAR++; history.back(); }               // se recargó con una ventana abierta: ya no está
    return; }
  const cadena = []; for (let x = h; x; x = padre(x)) cadena.unshift(x);
  // Debajo del nivel 0 queda una entrada "salida": atrás en la pantalla principal pide confirmar.
  history.replaceState(st(-1), '', cadena[0]);
  history.pushState(st(0), '', cadena[0]);
  for (let k = 1; k < cadena.length; k++) history.pushState(st(k), '', cadena[k]);
  NIVEL = cadena.length - 1;
}
addEventListener('popstate', e => {
  if (IGNORAR) { IGNORAR--; if (!IGNORAR) finGuarda(); return; }
  // Atrás con una ventana abierta: la cierra como Cancelar (sin guardar) y la pantalla queda donde estaba.
  if (GUARD) { GUARD = false; finGuarda(); const c = capas(); VISTOS = new Set(); if (c.length) c[c.length - 1].cerrar(); return; }
  if (e.state && e.state.capa) { IGNORAR++; history.back(); return; }   // "adelante" hacia una ventana ya cerrada
  const s = e.state;
  if (!s || !s.nav) {                                           // URL tipeada a mano o entrada vieja: se adopta como está
    NIVEL = nivel(location.hash); history.replaceState(st(NIVEL), '', location.hash || INICIO); return render();
  }
  // v305: atrás (flecha, botón o gesto) dejando cambios de Editar: se vuelve adonde estaba y se pregunta.
  if (s.d < NIVEL && !DESTINO && frenaEd(location.hash)) { const a = location.hash, n = s.d - NIVEL;
    IGNORAR = 1; TRAS_GUARD = () => retenerEd(a, () => sacarGuarda(() => { NAVDIR = 'back'; history.go(n); })); history.go(-n); return; }
  if (s.d === -1) {                                             // atrás en la pantalla principal
    if (Date.now() - SALIR < 2500) { history.back(); return; }  // segundo toque: sale de la app
    SALIR = Date.now(); history.pushState(st(0), '', ULTIMO0); NIVEL = 0;
    toast('Tocá atrás de nuevo para salir'); return;
  }
  if (s.d > NIVEL) { IGNORAR = 1; history.go(NIVEL - s.d); return; }   // "adelante": nunca vuelve a donde estaba
  NIVEL = s.d; NAVDIR = 'back';
  if (DESTINO && location.hash !== DESTINO) history.replaceState(st(NIVEL), '', DESTINO);
  DESTINO = null; render();
});
// ---------- Ventanas encima de la pantalla y el atrás (v84, SPEC §0) ----------
// Todo lo que se abre encima (vista previa de temas, hojas, confirmaciones, clave, menús chicos, buscador de canciones,
// creador de medley, nombre nuevo, modo edición de acordes) suma UNA entrada al historial (la "guarda", misma URL).
// El atrás del celular o de la compu saca la guarda y cierra lo de más arriba como Cancelar, sin guardar nada. Si se
// cierra con sus botones (Cancelar, Aplicar, Guardar…), la guarda se saca sola: el atrás siguiente sube de nivel.
// Se detecta mirando la página (MutationObserver), así cada ventana no tiene que avisar.
const enLibre = () => document.body.classList.contains('libre');   // Pantalla libre (v337)
let GUARD = false, GUARD_HASH = null, TRAS_GUARD = null, VISTOS = new Set();
const tecleaEscape = el => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
const abierta = el => !!el && el.isConnected && !el.closest('.cierra, [hidden]');
/** Lo que está abierto encima, de abajo hacia arriba: { k (para reconocerla), cerrar (como Cancelar) }. */
function capas() {
  const c = [], pone = (k, cerrar) => c.push({ k, cerrar });
  if (enLibre()) pone('libre', libreSalir);
  if (view.editAc && $('#edok')) pone('ed:' + view.editAc, () => ($('#edx') || $('#edok'))?.click());   // editar la canción: el atrás es Cancelar
  const mbx = $('#mbx'); if (abierta(mbx)) pone(mbx, () => $('#mbc')?.click());
  const sg = $('#sg'); if (abierta(sg) && sg.firstElementChild) pone(sg, () => { sg.innerHTML = ''; $('#ad')?.blur(); });   // la lista del medley va con su recuadro
  $$('.newp').forEach(b => pone(b, () => b.lastElementChild.click()));
  document.querySelectorAll('.tsheetw:not(.cierra)').forEach(w => pone(w, () => tecleaEscape(document)));
  // "Cambios sin guardar del…" (.cgpend) es parte de la pantalla: con el atrás se sale de ella (v316; antes quedaba en blanco).
  document.querySelectorAll('.askf:not(.cgpend)').forEach(f => { if (abierta(f)) pone(f, () => { const n = f.querySelector('#n, #cx'); if (n) n.click(); else cerrarAviso(f.parentElement); }); });
  document.querySelectorAll('.pop').forEach(p => pone(p, () => tecleaEscape(document)));
  const v = document.querySelector('.vista:not(.cierra)'); if (v) pone(v, () => tecleaEscape(v));
  return c;
}
function sacarGuarda(luego) { if (!GUARD) return luego?.(); GUARD = false; TRAS_GUARD = luego || null; IGNORAR++; history.back(); }
function finGuarda() {   // ya se volvió a la entrada de la pantalla
  if (GUARD_HASH && location.hash !== GUARD_HASH) history.replaceState(st(NIVEL), '', GUARD_HASH);
  GUARD_HASH = null; const f = TRAS_GUARD; TRAS_GUARD = null; f?.();
}
function revisarCapas() {
  const c = capas(), nueva = c.some(x => !VISTOS.has(x.k));
  VISTOS = new Set(c.map(x => x.k));
  if (nueva && !GUARD && !TRAS_GUARD) { GUARD = true; history.pushState({ ...st(NIVEL), capa: 1 }, '', location.hash); }
  else if (!c.length && GUARD) sacarGuarda();
}
let REVISA = false;
new MutationObserver(() => { if (REVISA) return; REVISA = true; queueMicrotask(() => { REVISA = false; revisarCapas(); }); })
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
// Links internos (#/…): pasan por go para respetar los niveles.
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  // v261: la pestaña en la que ya se está no vuelve a dibujar nada: arriba, nada; más abajo, sube suave hasta arriba.
  if (a.closest('#tabbar') && a.getAttribute('href') === location.hash) { if (scrollY > 0) scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); return; }
  a.hasAttribute('data-back') ? atras() : go(a.getAttribute('href'));
});
// v267 (SPEC §0 "Tocar una pestaña con la lista moviéndose"): si la lista todavía se desliza, Chrome usa el toque para
// frenarla y no manda el click: la pantalla no cambiaba y el toque siguiente, sobre la pestaña activa, subía la lista.
// Toque corto sobre OTRA pestaña: se navega al levantar el dedo si el click no llegó. La activa sigue solo con click (frenar no la sube).
{ let pd = null;
  const barra = document.getElementById('tabbar');
  barra?.addEventListener('pointerdown', e => { const a = e.target.closest('a[href^="#/"]'); pd = a && e.pointerType !== 'mouse' ? { a, x: e.clientX, y: e.clientY } : null; });
  barra?.addEventListener('pointerup', e => { const p = pd; pd = null; const a = e.target.closest('a[href^="#/"]');
    if (!p || a !== p.a || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10 || a.getAttribute('href') === location.hash) return;
    const h = a.getAttribute('href'), hecho = ev => { clearTimeout(t); removeEventListener('click', hecho, true); if (ev && ev.target.closest && ev.target.closest('#tabbar a') === a) return; if (location.hash !== h) go(h); };
    addEventListener('click', hecho, true); const t = setTimeout(hecho, 60); });
  barra?.addEventListener('pointercancel', () => { pd = null; }); }

// ---------- Movimiento entre pantallas (SPEC §10; v78 29-11-2026, v79 30-11-2026) ----------
// Abrir un elemento (canción de la lista, canción de la reunión): la pantalla nueva crece desde lo
// que se tocó; al volver, se achica hacia el mismo lugar. Entrar a una reunión y Siguiente / Anterior: de costado.
// Usa las View Transitions del navegador (Chrome / Android y Safari 18+; sin ellas, el cambio es instantáneo): el
// navegador saca una foto de la pantalla vieja y de la nueva, y acá se mueven esas fotos solo con transform y opacity,
// que las mueve la placa de video aunque el teléfono esté ocupado armando la pantalla. Nada de recortes, tamaños ni
// sombras animadas. Ir: 0,28 s; volver: 0,22 s (más rápido). Una sola curva, sin rebote.
const EASE = 'cubic-bezier(.32, .72, 0, 1)';
// v238: los cambios de pantalla (abrir, volver, izq, der) en ~150 ms; antes 280/220/260/220.
const T = { abrir: 150, volver: 120, izq: 150, der: 120, modo: 220, fundido: 160,
  hoja: 260, hojaFuera: 200, velo: 260, veloFuera: 200, aviso: 220, avisoFuera: 160, fila: 240, filaFuera: 180, sello: 220, selloFuera: 160, resalta: 500 };
let PREV = '';
const SCROLLS = {};
// v261: la posición la maneja la app (SCROLLS). Con 'auto', ir a Inicio (es un atrás del historial) dejaba que Chrome
// moviera el scroll al de Inicio antes de guardar el de la pantalla que se dejaba: Canciones guardaba 0 o una posición vieja.
history.scrollRestoration = 'manual';   // dónde estaba cada lista al abrir algo: al volver, la lista queda igual y la pantalla se achica hacia la fila
const num = x => /^\d+$/.test(x || '');
function movimiento(de, a) {
  const D = segs(de), A = segs(a), q = x => CSS.escape(x);
  const ini = x => !x.length || x[0] === 'inicio';
  const lista = x => ini(x) || (x.length === 1 && (x[0] === 'reuniones' || x[0] === 'historial'));
  const reu = x => x[0] === 'reunion' && x.length === 2, cancionReu = x => x[0] === 'reunion' && x.length === 3 && num(x[2]);
  if (D[0] === 'canciones' && D.length === 1 && A[0] === 'cancion') return { t: 'abrir', sel: `[data-id="${q(A[1])}"]` };
  if (A[0] === 'canciones' && A.length === 1 && D[0] === 'cancion') return { t: 'volver', sel: `[data-id="${q(D[1])}"]` };
  if (reu(D) && cancionReu(A) && A[1] === D[1]) return { t: 'abrir', sel: `[data-o="${A[2]}"]` };
  if (reu(A) && cancionReu(D) && A[1] === D[1]) return { t: 'volver', sel: `[data-o="${D[2]}"]` };
  // Pestañas de abajo (v159): de costado, según el orden de la barra (Inicio · Canciones · Reuniones · Ajustes).
  const tab = x => x.length <= 1 ? ['inicio', 'canciones', 'reuniones', 'ajustes'].indexOf(x[0] || 'inicio') : -1, td = tab(D), ta = tab(A);
  if (td >= 0 && ta >= 0 && td !== ta) return { t: ta > td ? 'izq' : 'der', tab: 1 };
  // Historial: crece desde el botón flotante de Reuniones y al volver se achica hacia él.
  if (D.length === 1 && D[0] === 'reuniones' && A.length === 1 && A[0] === 'historial') return { t: 'abrir', sel: '#fab-hist' };
  if (A.length === 1 && A[0] === 'reuniones' && D.length === 1 && D[0] === 'historial') return { t: 'volver', sel: '#fab-hist' };
  if (lista(D) && reu(A)) return { t: 'izq' };
  if (reu(D) && lista(A)) return { t: 'der' };
  if (cancionReu(D) && cancionReu(A) && D[1] === A[1] && D[2] !== A[2]) return { t: +A[2] > +D[2] ? 'izq' : 'der' };
  return null;
}
// Rectángulo de un elemento si se ve (aunque sea una parte) en la pantalla.
const enPantalla = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight ? r : null; };
// Transform que lleva la pantalla entera (origen arriba a la izquierda, ver CSS) a ocupar el rectángulo r.
const aCaja = r => `translate(${r.left}px, ${r.top}px) scale(${r.width / innerWidth}, ${r.height / innerHeight})`;
function animarVt(t, r, tab) {
  const R = document.documentElement, A = [], img = n => `::view-transition-${n}(root)`;
  // fill "both": cada imagen queda en su estado final hasta que el navegador saca la transición. Sin eso, la pantalla
  // vieja volvía a verse entera uno a tres cuadros al final de "volver" (el flash de la v78).
  const anim = (n, kf, ms) => A.push(R.animate(kf, { duration: ms, easing: EASE, fill: 'both', pseudoElement: img(n) }));
  if (t === 'abrir') {
    // Crece desde lo que se tocó; se termina de ver a mitad de camino.
    anim('new', [{ transform: aCaja(r), opacity: 0 }, { opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], T.abrir);
  } else if (t === 'volver') {
    // Se achica hacia el mismo lugar y se funde en la segunda mitad. Si ese lugar no se ve, se aleja apenas y se funde.
    const fin = r ? aCaja(r) : `translate(${innerWidth * .02}px, ${innerHeight * .02}px) scale(.96)`;
    anim('old', [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .35 }, { transform: fin, opacity: 0 }], T.volver);
  } else {
    // De costado, como las páginas del teléfono: la que va arriba se mueve entera y la de abajo solo un 30 %.
    const ida = t === 'izq', ms = T[t];
    // v256: entre las pestañas de abajo, como el gesto: las dos se mueven juntas, la misma distancia y el mismo tiempo.
    if (tab) { anim('new', [{ transform: `translateX(${ida ? 100 : -100}%)` }, { transform: 'none' }], T.izq); anim('old', [{ transform: 'none' }, { transform: `translateX(${ida ? -100 : 100}%)` }], T.izq); return A; }
    anim('new', [{ transform: `translateX(${ida ? 100 : -30}%)` }, { transform: 'none' }], ms);
    anim('old', [{ transform: 'none' }, { transform: `translateX(${ida ? -30 : 100}%)` }], ms);
  }
  return A;
}
// Transición en curso. Si se toca algo mientras corre, se corta en seco y lo nuevo se dibuja sin animar: empezar una
// transición encima de otra animada así hace que Chromium cierre la página (visto el 29-11-2026), y además se siente
// más rápido.
let VT = null, VT_ANIMS = [];
function cortarVt() {
  VT_ANIMS.forEach(a => { try { a.cancel(); } catch (e) {} }); VT_ANIMS = [];
  try { VT.skipTransition(); } catch (e) {}
  VT = null; delete document.documentElement.dataset.vt;
}
// v254: vuelve al scroll guardado y lo sostiene mientras la pantalla termina de crecer (datos que llegan, listas por
// tandas), si nadie la movió; si quedó más corta, lo más abajo posible.
let GESTO_FIN = null, GESTO_ANDA = false; const CAPA = {};   // v256: deslizar entre pestañas (ver "las dos pantallas a la vez")
const FONDO = {};   // v254: pantallas que se dejaron al final: al volver, de nuevo al final (aunque cambie de alto)
const alFinal = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
function volverA(y, fin) {
  if (fin) y = 1e7;
  scrollTo(0, y); if (scrollY >= y - 1) return;
  let ult = scrollY; const ro = new ResizeObserver(() => { if (Math.abs(scrollY - ult) > 1) return ro.disconnect(); scrollTo(0, y); ult = scrollY; if (scrollY >= y - 1) ro.disconnect(); });
  ro.observe(app); setTimeout(() => ro.disconnect(), 2500);
}
function transition(fn) {
  const R = document.documentElement, dir = NAVDIR;
  R.dataset.dir = NAVDIR; NAVDIR = 'fwd';
  const de = PREV; PREV = location.hash;
  let m = de && de !== PREV ? movimiento(de, PREV) : null, rect = null;
  // v226: las 4 pantallas principales guardan su scroll al dejarlas y lo recuperan al volver (barra de abajo o deslizar).
  // v254: toda pantalla guarda su scroll al dejarla; volver (flecha, gesto, atrás del celular: a un nivel más arriba)
  // la deja donde estaba. Ir a una pantalla nueva empieza arriba.
  const PRINC = /^#\/(inicio|canciones|reuniones|ajustes)$/, entre = de && PRINC.test(de) && PRINC.test(PREV);
  const vuelve = de && de !== PREV && dir === 'back' && nivel(PREV) < nivel(de);
  if (de && de !== PREV) { SCROLLS[de] = scrollY; FONDO[de] = !entre && scrollY > 0 && alFinal(); medidorPos('guardada', scrollY); }   // v257: entre pestañas nunca "al final": vuelve a su lugar exacto
  if (de && de !== PREV && PRINC.test(de)) capturarPant(de);   // v256: lo que se ve al deslizar hacia esta pantalla
  const a = PREV, dibujar = ((m && m.t === 'volver') || entre || vuelve) && SCROLLS[a] != null ? () => { fn(); volverA(SCROLLS[a], !entre && FONDO[a]); } : fn;
  if (GESTO_FIN) { if (VT) cortarVt(); dibujar(); GESTO_FIN(); GESTO_FIN = null; return; }
  // v258: tocar una pestaña de abajo cambia directo, en el mismo cuadro: sin animación que espere a dibujar las dos.
  if (m && m.tab) { if (VT) cortarVt(); dibujar(); return; }   // v256: el gesto ya hizo el movimiento
  // v261: la misma pantalla otra vez (datos nuevos, un cambio en Ajustes, al abrir): directo. Antes pasaba por una View
  // Transition sin movimiento (fundido de toda la página) y, mientras duraba, los toques caían en su capa y se perdían.
  if (!m) { if (VT) cortarVt(); dibujar(); return; }
  if (!document.startViewTransition || reduced() || document.hidden) { dibujar(); return; }
  if (VT) { cortarVt(); dibujar(); return; }
  if (m && m.t === 'abrir' && !(rect = enPantalla(document.querySelector(m.sel)))) m = null;
  if (m) R.dataset.vt = m.t;
  // Si el navegador no llega a ejecutar la transición (pestaña en segundo plano), dibujar igual.
  let done = false;
  const once = () => { if (done) return; done = true; dibujar(); if (m && m.t === 'volver') rect = enPantalla(document.querySelector(m.sel)); };
  const vt = VT = document.startViewTransition(once);
  vt.ready.then(() => { if (m && VT === vt) VT_ANIMS = animarVt(m.t, rect, m.tab); }).catch(() => {});   // saltearla no es un error
  // Al terminar (las fotos ya no existen) se cancelan las animaciones: con fill "both" quedarían colgadas en el documento.
  vt.finished.catch(() => {}).finally(() => { if (VT === vt) { VT_ANIMS.forEach(x => x.cancel()); VT = null; VT_ANIMS = []; if (R.dataset.vt === (m && m.t)) delete R.dataset.vt; } });
  setTimeout(() => { if (!done) { vt.skipTransition?.(); once(); } }, 300);
}

// Fundido de opacidad solo en los elementos que se ven (no en los cientos de acordes de la hoja: cada elemento animado
// es una capa más para la placa de video). Devuelve las animaciones.
const fundirVisibles = (els, kf, o) => els.filter(enPantalla).map(el => el.animate(kf, { duration: T.fundido, easing: EASE, ...o }));
const ACORDES = '.lines .sg > b:not(:empty), .lines .melo .sg > span,.lines .ch, .lines .mix, .lines .ind';

// Cantante ⇄ Músico en una canción: los acordes se funden y la letra se acomoda suave (FLIP: cada renglón de letra y
// cada título de parte sale de donde estaba, solo con transform). El renglón de arriba de todo queda en su lugar.
// Solo se animan los que se ven. A Cantante: primero se apagan los acordes (0,1 s, esperando a que terminen) y recién
// después se arma la hoja nueva, para que el trabajo de armarla no frene el fundido a la mitad.
function morphModo(dibujar, aMusico) {
  if (reduced()) { dibujar(); return; }
  const marcas = () => { const m = new Map(); $$('.lines [data-l], .lines .parte > .sec').forEach(el => m.set(el.dataset.l || 's' + el.parentElement.dataset.k, el)); return m; };
  // Tamaño de letra por tipo de renglón (todos los de una clase tienen el mismo): una sola lectura de estilo por tipo.
  const fsDe = (c => el => { const k = el.className + el.tagName; return c[k] ??= parseFloat(getComputedStyle(el).fontSize); });
  const paso = () => {
    const antes = new Map(), fs0 = fsDe({}); let ancla = null;
    marcas().forEach((el, k) => { const r = enPantalla(el); if (r) { antes.set(k, { b: r.bottom, l: r.left, fs: fs0(el) }); if (!ancla && r.top >= 0) ancla = k; } });
    dibujar();
    const despues = marcas(), fs1 = fsDe({});
    if (ancla && despues.get(ancla)) scrollBy(0, despues.get(ancla).getBoundingClientRect().bottom - antes.get(ancla).b);
    despues.forEach((el, k) => {
      const r = enPantalla(el); if (!r) return;
      const o = antes.get(k);
      if (!o) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.fundido, easing: EASE }); return; }
      const dx = o.l - r.left, dy = o.b - r.bottom, s = o.fs / fs1(el);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < .01) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: 'none' }], { duration: T.modo, easing: EASE });
    });
    // Los acordes aparecen con un fundido, apenas después de que la letra empieza a moverse.
    if (aMusico) fundirVisibles($$(ACORDES), [{ opacity: 0 }, { opacity: 1 }], { delay: 40, fill: 'backwards' });
  };
  if (aMusico) { paso(); return; }
  const out = fundirVisibles($$(ACORDES), [{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: 'forwards' });
  if (!out.length) { paso(); return; }
  Promise.all(out.map(a => a.finished)).then(paso, paso);
}
// Feedback de un cambio en el lugar: una clase que dispara un fundido corto en CSS. Siempre sobre un elemento recién
// dibujado (la lista se arma de nuevo), así que no hace falta reiniciar la animación.
const fundir = (el, c) => { if (el && !reduced()) el.classList.add(c); };

// ===== Hojas, confirmaciones, filas, resaltado y ✓ (v80) =====
// Hojas: suben desde abajo (0,26 s) y el fondo se oscurece (0,22 s); al cerrar bajan y se aclara, más rápido (0,2 / 0,18 s).
// Al cerrar, la hoja pasa a <body> (si la pantalla se redibuja, termina de bajar igual), se queda en su último cuadro y
// recién ahí se saca: así no vuelve a verse ni un cuadro (el mismo problema que el destello al volver de la v79).
const OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OJO_NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg>';
/** Hoja con un solo texto (notas de la reunión, dinámicas): Guardar llama guardar(texto recortado; '' = quitar). */
function hojaTexto(titulo, valor, max, ayuda, guardar, priv) {
  const w = document.createElement('div'), foco = document.activeElement; w.className = 'tsheetw';
  // Notas de la reunión (v209): priv = false | true → "Para todos" / "Solo para mí" (necesita la cuenta).
  const conPriv = priv != null, cta = !!ADMIN;
  let pv = !!priv && cta;
  const sel = !conPriv ? '' : `<div class="seg pvsel" role="radiogroup" aria-label="Quién la ve"><button type="button" role="radio" data-pv="0" aria-checked="${!pv}">Para todos</button><button type="button" role="radio" data-pv="1" aria-checked="${pv}"${cta ? '' : ' disabled'}>${CANDADO} Solo para mí</button></div>${cta ? '' : '<p class="hint" data-1r>“Solo para mí” necesita tu cuenta</p>'}`;
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="ht-t"><div class="bar"></div>
    <h3 id="ht-t">${esc(titulo)}</h3><form class="form" id="htf"><textarea autocomplete="off" id="htx" rows="3" maxlength="${max}" aria-label="${esc(titulo)}">${esc(valor)}</textarea>
    ${sel}<p class="hint">${esc(ayuda)}</p>
    ${valor ? '<button type="button" id="htb" class="del dlgq">Quitar la nota</button>' : ''}<div class="cbtn"><button type="button" class="neutro" id="htc">Cancelar</button><button class="primary">Guardar</button></div></form></div>`;
  app.append(w); abrirHoja(w);
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); };
  document.addEventListener('keydown', tecla);
  const fin = t => { document.removeEventListener('keydown', tecla); cerrarHoja(w); guardar(t, pv); };
  w.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => { pv = b.dataset.pv === '1';
    w.querySelectorAll('[data-pv]').forEach(x => x.setAttribute('aria-checked', String((x.dataset.pv === '1') === pv))); });
  w.querySelector('.veil').onclick = cerrar; w.querySelector('#htc').onclick = cerrar;
  const b = w.querySelector('#htb'); if (b) b.onclick = () => fin('');
  w.querySelector('#htf').onsubmit = ev => { ev.preventDefault(); fin(w.querySelector('#htx').value.trim().slice(0, max)); };
  w.querySelector('#htx').focus({ preventScroll: true });
}
// ===== Sin controles nativos (v275, SPEC §0) =====
// Cada <select> y cada <input autocomplete="off" type=date> (o time, v307) queda oculto como dato (el código lo sigue leyendo y escribiendo igual) y al lado
// va un botón con el estilo de los campos, que abre la hoja de elegir o el calendario de la app (nunca los de Android).
const NATIVO = 'select:not([multiple]), input[type=date], input[type=time]';
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function etiquetaDe(m) {
  if (m.getAttribute('aria-label')) return m.getAttribute('aria-label');
  const l = m.labels && m.labels[0]; if (!l) return ''; const c = l.cloneNode(true);
  c.querySelectorAll('select, input, button, .newp, .err, .hint').forEach(x => x.remove()); return c.textContent.trim();
}
function mejorarNativo(m) {
  if (m._elegir) return;
  const sel = m.tagName === 'SELECT', hora = m.type === 'time', b = document.createElement('button'); b.type = 'button'; b.className = 'elegir' + (sel ? '' : ' fecha');
  b.setAttribute('aria-haspopup', 'dialog'); m._elegir = b; m.hidden = true; m.tabIndex = -1; m.after(b);
  const pinta = () => { const t = sel ? (m.selectedOptions[0] ? m.selectedOptions[0].textContent : '') : hora ? m.value || 'Elegir hora' : m.value ? m.value.split('-').reverse().join('-') : 'Elegir fecha';
    b.textContent = t; b.disabled = m.disabled; b.setAttribute('aria-label', `${etiquetaDe(m)}: ${t}`); };
  // Lo que el código escribe (sel.value = …) también se ve en el campo.
  for (const k of sel ? ['value', 'selectedIndex'] : ['value']) { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(m), k);
    Object.defineProperty(m, k, { configurable: true, get() { return d.get.call(m); }, set(v) { d.set.call(m, v); pinta(); } }); }
  m.focus = o => b.focus(o);
  new MutationObserver(pinta).observe(m, { childList: true, subtree: true, attributes: true, characterData: true });
  m.addEventListener('change', pinta); m.addEventListener('input', pinta);
  b.onclick = () => (sel ? hojaElegir : hora ? hojaHora : hojaCalendario)(m);
  pinta();
}
new MutationObserver(R => { for (const r of R) for (const n of r.addedNodes) if (n.nodeType === 1) {
  if (n.matches(NATIVO)) mejorarNativo(n); else if (n.firstElementChild && n.getElementsByTagName('select').length + n.getElementsByTagName('input').length) n.querySelectorAll(NATIVO).forEach(mejorarNativo); }
}).observe(document.body, { childList: true, subtree: true });
// v301: una fecha nunca se parte ("Domingo 27-" / "12-2026"): cada una que aparece en la pantalla, venga de donde venga (títulos,
// listas, avisos, nombres escritos a mano), queda en un <fe-cha>, que no corta (SPEC §0). Corre antes de que se dibuje.
const FECHA = /\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?(?![-/\d])/g, SIN_FECHAS = '.lines, fe-cha, textarea, select, script, style, [contenteditable]';
function cuidarFechas(t, flex) {
  const s = t.data;
  const f = document.createDocumentFragment(); let i = 0;
  for (const m of s.matchAll(FECHA)) { const e = document.createElement('fe-cha'); e.textContent = m[0]; f.append(s.slice(i, m.index), e); i = m.index + m[0].length; }
  if (!i) return; f.append(s.slice(i));
  if (flex) { const e = document.createElement('fe-txt'); e.append(f); t.replaceWith(e); } else t.replaceWith(f);   // en un flex, el texto sigue siendo una sola pieza
}
// v325: primero se leen todos los estilos y después se cambia la página. De a una, cada fecha obligaba a recalcular los estilos de toda la pantalla.
new MutationObserver(R => { const L = new Set(), pone = t => { if (/\d[-/]\d/.test(t.data) && t.parentElement && !t.parentElement.closest(SIN_FECHAS)) L.add(t); };
  for (const r of R) for (const n of r.addedNodes) {
    if (!n.isConnected) continue; if (n.nodeType === 3) { pone(n); continue; }
    if (n.nodeType !== 1 || n.closest(SIN_FECHAS)) continue;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); while (w.nextNode()) pone(w.currentNode); }
  [...L].map(t => [t, /flex|grid/.test(getComputedStyle(t.parentElement).display)]).forEach(([t, flex]) => cuidarFechas(t, flex));
}).observe(document.body, { childList: true, subtree: true });
const elegirValor = (m, v) => { m.value = v; m.dispatchEvent(new Event('input', { bubbles: true })); m.dispatchEvent(new Event('change', { bubbles: true })); };
/** Hoja de elegir / calendario: armado común (título, Cancelar, velo, Escape solo para esta hoja, foco de vuelta al campo). */
function hojaCampo(m, cuerpo, clase, pie = '<button type="button" class="ok">Cancelar</button>') {
  const b = m._elegir, w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet ${clase}" role="dialog" aria-modal="true" aria-label="${esc(etiquetaDe(m))}"><div class="bar"></div><h3 id="el-t">${esc(etiquetaDe(m))}</h3>${cuerpo}${pie}</div>`;
  app.append(w);
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla, true); if (b.isConnected) b.focus({ preventScroll: true }); };
  const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); cerrar(); } };
  document.addEventListener('keydown', tecla, true);
  w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok, .neutro').onclick = cerrar;
  abrirHoja(w); return { w, cerrar };
}
function hojaElegir(m) {
  const ops = [...m.options].filter(o => o.value !== '' && !o.hidden);
  const { w, cerrar } = hojaCampo(m, !ops.length && m.dataset.vacio ? `<p>${esc(m.dataset.vacio)}</p>` : `<div class="vars elegirl">${ops.map(o => `<button type="button" data-op="${esc(o.value)}" aria-pressed="${o.selected}"${o.disabled ? ' disabled' : ''}>${esc(o.textContent)}</button>`).join('')}</div>`, 'elegirh');
  const B = [...w.querySelectorAll('[data-op]')];
  B.forEach((x, i) => { x.onclick = () => { cerrar(); if (x.dataset.op !== m.value || x.dataset.op === '__new') elegirValor(m, x.dataset.op); };
    x.onkeydown = ev => { const j = ev.key === 'ArrowDown' ? i + 1 : ev.key === 'ArrowUp' ? i - 1 : -1; if (B[j]) { ev.preventDefault(); B[j].focus(); } }; });
  const e = w.querySelector('[aria-pressed="true"]') || B[0] || w.querySelector('.ok'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' });
}
function hojaCalendario(m) {
  const hoy = isoOf(new Date()), dos = n => String(n).padStart(2, '0'); let [y, mo] = (m.value || hoy).split('-').map(Number);
  const { w, cerrar } = hojaCampo(m, `<div class="calm"><button type="button" data-mes="-1" aria-label="Mes anterior">‹</button><p class="calt" aria-live="polite"></p><button type="button" data-mes="1" aria-label="Mes siguiente">›</button></div>
    <div class="calg"></div>`, 'calh');
  const g = w.querySelector('.calg');
  const pinta = foco => { const n = new Date(y, mo, 0).getDate(), pre = (new Date(y, mo - 1, 1).getDay() + 6) % 7;
    w.querySelector('.calt').textContent = `${MESES_L[mo - 1][0].toUpperCase() + MESES_L[mo - 1].slice(1)} ${y}`;
    g.innerHTML = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map(d => `<span class="cald" aria-hidden="true">${d}</span>`).join('') + '<span></span>'.repeat(pre)
      + Array.from({ length: n }, (_, i) => { const iso = `${y}-${dos(mo)}-${dos(i + 1)}`;
        return `<button type="button" data-dia="${iso}" aria-label="${i + 1} de ${MESES_L[mo - 1]} de ${y}" aria-selected="${iso === m.value}"${iso === hoy ? ' aria-current="date"' : ''} tabindex="-1">${i + 1}</button>`; }).join('');
    const f = g.querySelector(`[data-dia="${foco}"]`) || g.querySelector('[aria-selected="true"]') || g.querySelector('[aria-current]') || g.querySelector('[data-dia]');
    f.tabIndex = 0; return f; };
  const ir = (iso, enfocar) => { [y, mo] = iso.split('-').map(Number); const f = pinta(iso); if (enfocar) f.focus({ preventScroll: true }); };
  const mover = (iso, dias) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + dias); return isoOf(d); };
  const pasarMes = n => { const d = new Date(y, mo - 1 + n, 1); y = d.getFullYear(); mo = d.getMonth() + 1; pinta(); };
  w.querySelectorAll('[data-mes]').forEach(x => x.onclick = () => pasarMes(+x.dataset.mes));
  // v306: deslizar de costado también cambia de mes (hacia la izquierda, el siguiente).
  const h = w.querySelector('.calh'); let t0 = null;
  h.addEventListener('touchstart', ev => { t0 = ev.touches.length === 1 ? ev.touches[0] : null; }, { passive: true });
  h.addEventListener('touchend', ev => { if (!t0) return; const t = ev.changedTouches[0], dx = t.clientX - t0.clientX, dy = t.clientY - t0.clientY; t0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) pasarMes(dx < 0 ? 1 : -1); }, { passive: true });
  g.onclick = ev => { const x = ev.target.closest('[data-dia]'); if (!x) return; cerrar(); if (x.dataset.dia !== m.value) elegirValor(m, x.dataset.dia); };
  g.onkeydown = ev => { const x = ev.target.closest('[data-dia]'); if (!x) return;
    const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
    if (k) { ev.preventDefault(); ir(mover(x.dataset.dia, k), true); }
    else if (ev.key === 'PageUp' || ev.key === 'PageDown') { ev.preventDefault(); const d = new Date(x.dataset.dia + 'T12:00'); d.setMonth(d.getMonth() + (ev.key === 'PageUp' ? -1 : 1)); ir(isoOf(d), true); } };
  pinta().focus({ preventScroll: true });
}
const PIE_HOJA = t => `<div class="cbtn"><button type="button" class="neutro">Cancelar</button><button type="button" class="primary" data-listo>${t}</button></div>`;
/** v308: rueda propia (hora y avisos del ensayo). Se desliza con el dedo y al soltar encaja; tocar un número lleva a él; flechas del teclado.
 *  gira: después del último sigue el primero (la lista va repetida y, al quedarse quieta, vuelve a la copia del medio sin que se note). */
const FILA_R = 56;   // igual que --fila-r en css/app.css
function rueda(el, V, v0, gira, cambio) {
  const R = gira ? 7 : 1, N = V.length, medio = N * (R >> 1); let v = null, t, dedo = false;
  el.innerHTML = Array(R).fill(V).flat().map(x => `<div aria-hidden="true">${esc(x)}</div>`).join('');
  const F = [...el.children], cual = () => Math.max(0, Math.min(F.length - 1, Math.round(el.scrollTop / FILA_R)));
  const pinta = () => { const p = el.scrollTop / FILA_R, k = cual();
    for (let j = Math.max(0, k - 3); j <= Math.min(F.length - 1, k + 3); j++) { const d = Math.min(1, Math.abs(j - p)); F[j].style.transform = `scale(${1 - .36 * d})`; F[j].style.opacity = 1 - .62 * d; }
    const x = V[k % N]; if (x !== v) { v = x; el.setAttribute('aria-valuenow', isNaN(x) ? k % N + 1 : +x); el.setAttribute('aria-valuetext', x); if (cambio) cambio(x); } };
  const ir = (k, suave) => el.scrollTo({ top: Math.max(0, Math.min(F.length - 1, k)) * FILA_R, behavior: suave && !reduced() ? 'smooth' : 'instant' });
  const quieta = () => { clearTimeout(t); if (gira) t = setTimeout(() => { if (dedo) return; const k = cual(), c = medio + k % N; if (k !== c && Math.abs(el.scrollTop - k * FILA_R) < 1) { ir(c); pinta(); } }, 150); };
  el.onscroll = () => { pinta(); quieta(); };
  el.ontouchstart = () => { dedo = true; }; el.ontouchend = el.ontouchcancel = () => { dedo = false; quieta(); };
  el.onclick = ev => { const r = el.getBoundingClientRect(), n = Math.round((ev.clientY - r.top - r.height / 2) / FILA_R); if (n) ir(cual() + n, true); };
  el.onkeydown = ev => { const n = { ArrowUp: -1, ArrowDown: 1 }[ev.key]; if (n) { ev.preventDefault(); ir(cual() + n); } };
  ir(medio + Math.max(0, V.indexOf(v0))); pinta(); return () => v;
}
const HTML_R = (r, que) => `<div class="rueda" data-r="${r}" role="spinbutton" tabindex="0" aria-label="${que}"></div>`, HTML_HORA = `<div class="ruedas">${HTML_R('ho', 'Hora')}<span aria-hidden="true">:</span>${HTML_R('mi', 'Minutos')}</div>`;
/** Las dos ruedas de una hora, 24 h → () => 'HH:mm'. */
function ruedasHora(w, v) {
  const de = n => Array.from({ length: n }, (_, i) => String(i).padStart(2, '0')), [h, mi] = v.split(':');
  const a = rueda(w.querySelector('[data-r="ho"]'), de(24), h, true), b = rueda(w.querySelector('[data-r="mi"]'), de(60), mi, true); return () => `${a()}:${b()}`;
}
/** Elegir hora: arranca en la cargada o en 10:00, así siempre hay una válida. Tamaño fijo: nada se mueve (SPEC §0). */
function hojaHora(m) {
  const { w, cerrar } = hojaCampo(m, HTML_HORA, 'calh', PIE_HOJA('Listo')), hora = ruedasHora(w, m.value || '10:00');
  w.querySelector('[data-listo]').onclick = () => { const v = hora(); cerrar(); if (v !== m.value) elegirValor(m, v); };
  w.querySelector('.rueda').focus({ preventScroll: true });
}
function abrirHoja(w, sinAnim) {
  if (reduced() || sinAnim) return;
  w.querySelector('.tsheet').animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: T.hoja, easing: EASE });
  w.querySelector('.veil').animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.velo, easing: EASE });
}
function cerrarHoja(w) {
  if (!w || w.classList.contains('cierra')) return;
  if (reduced() || !w.isConnected) { w.remove(); return; }
  const s = w.querySelector('.tsheet'), v = w.querySelector('.veil');
  // Si se cierra mientras todavía sube, baja desde donde está.
  const ts = getComputedStyle(s).transform, ov = +getComputedStyle(v).opacity;
  [s, v].forEach(x => x.getAnimations().forEach(a => a.cancel()));
  w.classList.add('cierra'); document.body.append(w);
  const A = [s.animate([{ transform: ts === 'none' ? 'none' : ts }, { transform: 'translateY(100%)' }], { duration: T.hojaFuera, easing: EASE, fill: 'forwards' }),
    v.animate([{ opacity: ov }, { opacity: 0 }], { duration: T.veloFuera, easing: EASE, fill: 'forwards' })];
  Promise.all(A.map(a => a.finished)).catch(() => {}).then(() => { w.remove(); if (NUEVOS) redibujar(); });
}
// Confirmaciones y clave (en la página, debajo de los botones): suben un poco y aparecen; al cerrar bajan un poco y se
// van, más rápido. Igual que las hojas: se quedan en el último cuadro hasta que se vacían.
// v288: confirmación dentro de la fila que se tocó (debajo del nombre); cierra la que hubiera abierta en otra fila.
function confirmEnFila(li, html) {
  document.querySelectorAll('.rowc').forEach(x => { if (x.parentElement !== li) x.remove(); });
  let a = li.querySelector(':scope > .rowc'); if (!a) { a = document.createElement('div'); a.className = 'askwrap rowc'; li.append(a); }
  a.innerHTML = html; abrirAviso(a); a.scrollIntoView({ block: 'nearest' }); return a;
}
function abrirAviso(a) {
  if (!a) return; a._cierre = (a._cierre || 0) + 1; a.classList.remove('cierra'); a.getAnimations().forEach(x => x.cancel());
  if (!reduced()) a.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: T.aviso, easing: EASE });
}
function cerrarAviso(a) {
  if (!a) return; const n = a._cierre = (a._cierre || 0) + 1;
  const vaciar = () => { if (a._cierre !== n) return; a.innerHTML = ''; a.classList.remove('cierra'); a.getAnimations().forEach(x => x.cancel()); };
  if (reduced() || !a.firstElementChild) return vaciar();
  a.classList.add('cierra'); a.getAnimations().forEach(x => x.cancel());
  a.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px)' }], { duration: T.avisoFuera, easing: EASE, fill: 'forwards' }).finished.then(vaciar, () => {});
}
// Filas que cambian (editar reunión, medley): antes de redibujar se mide cada fila (por su canción); después cada una se
// desliza desde donde estaba. La nueva se abre (crece desde arriba y aparece) y queda resaltada; la borrada se cierra en
// su lugar mientras las de abajo suben. extras: [elemento, rectángulo de antes] que también se deslizan (lo de abajo).
function medirFilas(lista, objDe) {
  const m = new Map(); if (!lista || reduced()) return m;
  lista.querySelectorAll(':scope > li:not(.fantasma)').forEach((li, k) => { const o = objDe(li, k); if (o != null && !m.has(o)) m.set(o, { li, r: li.getBoundingClientRect() }); });
  return m;
}
function moverFilas(antes, lista, objDe, extras = []) {
  if (!lista || reduced() || !antes.size) return;
  const vistas = new Set(), desliza = (el, dy) => { if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: T.fila, easing: EASE }); };
  lista.querySelectorAll(':scope > li:not(.fantasma)').forEach((li, k) => {
    const o = objDe(li, k); if (o == null) return;
    const a = antes.get(o);
    if (!a) { li.style.transformOrigin = '50% 0'; li.animate([{ opacity: 0, transform: 'scaleY(.7)' }, { opacity: 1, transform: 'none' }], { duration: T.fila, easing: EASE }); resaltar(li); return; }
    vistas.add(o); desliza(li, a.r.top - li.getBoundingClientRect().top);
  });
  const lr = lista.getBoundingClientRect();
  antes.forEach((a, o) => {
    if (vistas.has(o) || a.li.classList.contains('ido')) return;   // 'ido': ya salió deslizándose con el dedo
    if (getComputedStyle(lista).position === 'static') lista.style.position = 'relative';
    const g = a.li.cloneNode(true); g.classList.add('fantasma'); g.setAttribute('aria-hidden', 'true'); g.inert = true;
    Object.assign(g.style, { position: 'absolute', left: (a.r.left - lr.left - lista.clientLeft) + 'px', top: (a.r.top - lr.top - lista.clientTop) + 'px',
      width: a.r.width + 'px', margin: '0', transformOrigin: '50% 0', pointerEvents: 'none', translate: '', opacity: '' });
    lista.append(g);
    g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scaleY(.7)' }], { duration: T.filaFuera, easing: EASE, fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove());
  });
  extras.forEach(([el, r]) => { if (el && r) desliza(el, r.top - el.getBoundingClientRect().top); });
}
// Resaltado corto (un fondo que aparece y se va en medio segundo): la fila agregada y lo que cambió al llegar datos por detrás.
function resaltar(el) {
  if (!el || reduced()) return;
  if (getComputedStyle(el).position === 'static') el.classList.add('resalta-pos');
  el.classList.add('resalta'); clearTimeout(el._rt); el._rt = setTimeout(() => el.classList.remove('resalta', 'resalta-pos'), T.resalta + 60);
}
// Lo que se compara al llegar datos por detrás (reunión: cada fila; canción: tono, título, datos y cada renglón).
const FIRMAS = [['.setlist > li', (el, k) => k], ['.stamp', () => 0], ['.lines [data-l]', el => el.dataset.l], ['#app > .title, .songhead .title', () => 0], ['#app > .meta, .songhead .meta', (el, k) => k]];
const textoDe = el => el.textContent.replace(/\s+/g, ' ').trim();
function firmas() {
  if (reduced() || !/^#\/(cancion|reunion)\//.test(location.hash)) return null;
  const m = new Map(); FIRMAS.forEach(([sel, k], n) => app.querySelectorAll(sel).forEach((el, i) => m.set(n + ':' + k(el, i), textoDe(el)))); return m;
}
function resaltarCambios(F) {
  if (!F) return;
  FIRMAS.forEach(([sel, k], n) => {
    const c = [...app.querySelectorAll(sel)].filter((el, i) => F.get(n + ':' + k(el, i)) !== textoDe(el) && enPantalla(el));
    if (n === 2 && c.length > 8) return;   // cambió el tono de toda la canción: alcanza con el recuadro del tono
    c.forEach(resaltar);
  });
}
// ✓ chico al guardar: aparece (crece apenas), queda un momento y se va más rápido. Sin animaciones no aparece (el aviso escrito sigue).
function listo() {
  if (reduced()) return;
  let el = document.getElementById('listo');
  if (!el) { el = document.createElement('div'); el.id = 'listo'; el.className = 'listo'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; document.body.append(el); }
  el.getAnimations().forEach(a => a.cancel());
  el.animate([{ opacity: 0, transform: 'scale(.9)', easing: EASE }, { opacity: 1, transform: 'none', offset: .22 },
    { opacity: 1, transform: 'none', offset: .82, easing: EASE }, { opacity: 0, transform: 'scale(.96)' }], { duration: 1000 });
}
// Recuadro del tono (al transportar o "↺ Volver a X"): el de antes se desvanece en su lugar mientras el nuevo aparece.
function cruzarSello(viejo, rv, nuevo, dir) {
  if (reduced()) return;
  if (viejo && rv && rv.width) {
    Object.assign(viejo.style, { position: 'fixed', left: rv.left + 'px', top: rv.top + 'px', width: rv.width + 'px', height: rv.height + 'px', margin: '0', zIndex: '5', pointerEvents: 'none', boxSizing: 'border-box' });
    viejo.setAttribute('aria-hidden', 'true'); viejo.removeAttribute('id'); document.body.append(viejo);
    viejo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.selloFuera, easing: EASE, fill: 'forwards' }).finished.then(() => viejo.remove(), () => viejo.remove());
  }
  nuevo?.animate([{ transform: `translateY(${dir > 0 ? 6 : -6}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: T.sello, easing: EASE });
}


function render() {
  autoSalir();   // fase 6: otra pantalla (siguiente canción, volver) apaga el desplazamiento
  limpiarImpresion();
  guardarRuta();
  if (nivel(location.hash) === 0) ULTIMO0 = location.hash || INICIO;
  aplicarNuevos(true);
  transition(() => { scrollTo(0, 0); app.classList.remove('con-fab'); pantalla(); });
}
function pantalla() { pantalla0(); avisoSeguir(); }
function pantalla0() {
  if (enLibre() && !/^#\/(reunion\/[^/]+\/\d+|cancion\/[^/]+\/[mc])$/.test(location.hash)) libreSalir();
  if (!edDe(location.hash)) ED = null;
  if (location.hash !== '#/reuniones/nueva') NUEVA = null;
  const h = decodeURIComponent(location.hash.slice(1) || '/');
  const p = h.split('/').filter(Boolean);
  {
    if (!p.length || p[0] === 'inicio') return inicio();
    if (p[0] === 'canciones') return p[1] === 'cargar' || (p[1] === 'corregir' && CORRIGE) ? cargar() : p[1] === 'borradores' ? borradoresUI() : songList();
    if (p[0] === 'ajustes' && AJ_SEC[p[1]] && !p[2]) return ajustesSec(p[1]);   // v277: apartados de Ajustes
    if (p[0] === 'ajustes' && p[1] === 'registro') return miRegistro(p[2]);
    if (p[0] === 'ajustes' && p[1] === 'borradores') return borradoresUI();
    if (p[0] === 'ajustes' && p[1] === 'cargadas') return misCargadas();
    if (p[0] === 'ajustes' && p[1] === 'usuarios') return p[2] ? usuario(p[2]) : usuarios();
    if (p[0] === 'ajustes' && p[1] === 'directores') return directoresUI();
    if (p[0] === 'ajustes' && p[1] === 'invitaciones') return invitacionesUI();   // v281
    if (p[0] === 'ajustes' && p[1] === 'misinvitaciones') return invitacionesUI(true);   // v305
    if (p[0] === 'invitacion') return invitacionUI();
    if (p[0] === 'completar') return completarUI();
    if (p[0] === 'ajustes' && (p[1] === 'sesiones' || p[1] === 'dispositivos')) return pantallaSesiones(p[1] === 'dispositivos');
    if (p[0] === 'ajustes') return p[1] !== 'revisiones' ? settings() : p[2] === 'corregir' && CORRIGE ? cargar() : revisiones();
    if (p[0] === 'reuniones') return p[1] === 'nueva' ? newSes() : sesList();
    if (p[0] === 'historial') return historial();
    if (p[0] === 'cancion') { const s = songBy(p[1]); if (!s) return songList(); return p[2] ? openSheet(s, p[2], null) : pickMode(s); }
    if (p[0] === 'reunion') {
      const r = sesBy(p[1]); if (!r) return sesList();
      if (p[2] === 'editar') { if (!unlocked[r.id]) { setTimeout(() => go('#/reunion/' + r.id)); return openSes(r); } return editarSec(r, p[3], p[4]); }
      if (p[2] != null) return openSesSong(r, +p[2]);
      return openSes(r);
    }
    inicio();
  }
}

// Pantalla actual en el body (para los estilos): solo 'inicio' muestra el encabezado con Ajustes.
function setTabs(w) { document.body.dataset.screen = w || 'detail'; }

// ---------- Estado de conexión ----------
const statusEl = document.getElementById('status');
let VER = '';   // versión cargada ("v87 · motor @51"; en la alpha, solo "v1.0.0"), junto a "Actualizado…" en Ajustes (v87)
function paintStatus() {
  const s = ds.status(), d = s.updatedAt ? new Date(s.updatedAt) : null;
  const hm = d ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
  const isToday = d && isoOf(d) === isoOf(new Date());
  const when = d ? (isToday ? 'hoy ' + hm : fmt(isoOf(d)).slice(0, 5)) : '';
  statusEl.dataset.online = s.online; statusEl.classList.toggle('act', ACTUALIZANDO);
  const html = `<span class="dot" aria-hidden="true"></span><span class="info"><span>${s.online
    ? (ACTUALIZANDO ? 'Actualizando…' : d ? 'Actualizado ' + esc(when) : 'Conectado')
    : 'Sin conexión' + (d ? ' · datos del ' + esc(isToday ? 'hoy' : fmt(isoOf(d)).slice(0, 5)) : '')}</span>${VER ? `<span class="vapp" aria-label="Versión cargada">${esc(VER)}</span>` : ''}${s.source === 'demo' ? '<span class="demo">Modo demo</span>' : ''}</span>
    ${s.online ? `<button type="button" id="refresh"${ACTUALIZANDO ? ' disabled>Actualizando…' : '>Actualizar'}</button>` : ''}`;
  if (html !== statusEl._html) { statusEl.innerHTML = html; statusEl._html = html; }   // v257: sin cambios no se redibuja (parpadeaba en Ajustes)
  const b = document.getElementById('refresh');
  // Actualizar: datos del motor al momento (la planilla también) y, si hay una versión nueva de la app, la trae ya:
  // el service worker nuevo toma el control y la página se recarga sola en la misma pantalla.
  // v192: por detrás, como al abrir: la app se sigue usando y lo nuevo entra apenas llega (o al cerrar lo que esté a medio hacer).
  if (b) b.onclick = () => { if (INSTALAR) return INSTALAR(); SWREG && SWREG.update().catch(() => {}); NUEVOS = null; CARGA++; FALTA = FALTA || ds.cambio; ds.cambio = false; actualizando(Promise.all([porDetras(true), tonosSync()])); };
}
/** "Actualizando…" en la barra de estado mientras dura el pedido. */
function actualizando(p) { ACTUALIZANDO = true; paintStatus(); return p.finally(() => { ACTUALIZANDO = false; paintStatus(); }); }
addEventListener('online', paintStatus); addEventListener('offline', paintStatus);

// ---------- Componentes ----------
// Una versión de un título con varias (otro intérprete o variante): el título sin variante y, abajo, cuál es.
// v135 (el Dueño): el paréntesis (Simple, New…) va al lado del título, no abajo como si fuera el intérprete.
const songItem = ({ s, snip, who, ver }, attr) => (ver && (ver === s.titulo.replace(VARIANTE, '') || varianteDe(s)) && (ver = varianteDe(s) ? interp(s) : ''), ver && ver === interp(s) && (ver = ''), `<li><button type="button" ${attr}="${esc(s.id)}" class="row${ver ? ' ver' : ''}">
  <span class="row-main"><b>${esc(ver && !varianteDe(s) ? s.titulo.replace(VARIANTE, '') : s.titulo)}${conCartel(s) ? ' <span class="nueva">Nueva</span>' : ''}</b><small>${ver ? `<span class="vn">${esc(ver)}</span>` + (who ? ' · ' + esc(who) : snip ? ' · “' + esc(snip) + '”' : '') : who ? esc(who) : snip ? '“' + esc(snip) + '”' : esc(interp(s))}</small></span>
  <span class="key">${esc(escrito(s, menorRel(s) ? enMenor(tonoInicial(s)) : /^[A-G][#b]?m/.test(s.tono || '') && !s.medley ? ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'][KEYS.indexOf(tonoInicial(s))] || tonoInicial(s) : tonoInicial(s)))}</span></button></li>`);   // versión sin nombre propio: sin repetir el título abajo (v134)

// Flecha de volver: sube un nivel, al padre de la pantalla actual, y dice adónde ("← Inicio", "← Reuniones").
const back = (h = padre(location.hash) || INICIO) => {
  return `<a class="back" href="${esc(h)}" data-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg><span>${esc(nombreDe(h))}</span></a>`; };

function personSelect(attr, val) {
  return `<select ${attr}>${PERS.map(p => `<option${p === val ? ' selected' : ''}>${esc(p)}</option>`).join('')}<option value="__new">+ Agregar otro nombre…</option></select>`;
}
function wirePerson(sel, onSet) {
  let prev = sel.value;
  sel.addEventListener('change', () => {
    if (sel.value !== '__new') { prev = sel.value; onSet(sel.value); return; }
    // v274: con el molde de diálogos (SPEC §0 "Diálogos"): título, etiqueta arriba del campo, Cancelar | Agregar.
    const box = document.createElement('div'); box.className = 'askf newp'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Agregar un nombre');
    box.innerHTML = '<p class="dlgt">Agregar un nombre</p><span class="acn">Nombre<input autocomplete="off" aria-label="Nombre nuevo"></span><div class="cbtn"><button type="button" class="neutro">Cancelar</button><button type="button" class="primary">Agregar</button></div>';
    if (sel._elegir) sel._elegir.hidden = true;
    sel.replaceWith(box); const inp = box.querySelector('input'), [cx, ok] = box.querySelectorAll('.cbtn button'); inp.focus();
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } else if (e.key === 'Escape') { e.preventDefault(); cx.click(); } };
    const done = v => {
      if (v) {
        if (!PERS.includes(v)) PERS.push(v);
        if (![...sel.options].some(o => o.value === v)) { const o = document.createElement('option'); o.textContent = v; sel.insertBefore(o, sel.lastElementChild); }
        sel.value = v; prev = v; onSet(v);
      } else sel.value = prev;
      box.replaceWith(sel); if (sel._elegir) { sel._elegir.hidden = false; sel._elegir.focus(); }
    };
    ok.onclick = async () => done(await ds.addPersona(inp.value)); cx.onclick = () => done('');
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } if (e.key === 'Escape') cx.click(); };
  });
}
const ICON = {
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>',
  piano: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M8.8 14v6M15.2 14v6"/><rect class="bk" x="7.3" y="4" width="3" height="10" rx=".6"/><rect class="bk" x="13.7" y="4" width="3" height="10" rx=".6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  reloj: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
  // Historial (botón flotante de Reuniones, v89): calendario con una marca de "ya pasó".
  hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8.5 15.5l2.5 2.5 4.5-4.5"/></svg>',
};
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dateBlock = f => { const [y, m, d] = (f || '').split('-'); return f ? `<span class="dblock" aria-label="${esc(fmt(f))}"><b>${+d}</b><small>${MESES[+m - 1]}</small></span>` : '<span class="dblock"></span>'; };
const modeChooser = () => `<div class="mode">
  <button type="button" data-mode="c">${ICON.mic}<span class="mode-t">Cantante</span><small data-1r>Solo la letra, grande</small></button>
  <button type="button" data-mode="m">${ICON.piano}<span class="mode-t">Músico</span><small data-1r>Letra y acordes</small></button></div>`;

// ---------- Inicio (nivel 0) ----------
// La próxima reunión (se toca y entra directo) y, abajo, las novedades. Canciones y Reuniones están en la barra de abajo.
const proxima = () => { const today = isoOf(new Date()); return [...SES].filter(r => r.fecha >= today).sort((a, b) => a.fecha.localeCompare(b.fecha))[0]; };
function inicio() {
  contarRevisiones();
  setTabs('inicio');
  const today = isoOf(new Date()), next = proxima();
  const daysTo = next ? Math.round((new Date(next.fecha + 'T00:00') - new Date(today + 'T00:00')) / 864e5) : 0;
  const when = !next ? '' : daysTo === 0 ? 'Hoy' : daysTo === 1 ? 'Mañana' : daysTo < 7 ? 'Este ' + diaDe(next.fecha).toLowerCase() : 'Próxima reunión';
  const hero = next ? `<button type="button" class="next" id="next">
      <span class="next-top"><span class="next-when">${esc(when)}</span><span class="next-date">${esc(fmt(next.fecha))}</span></span>
      <span class="next-name">${esc(nombreSes(next))}</span>
      <span class="next-who">Dirige ${esc(next.director)}</span>${next.ensayo ? `<span class="next-who next-ens"><span>${ensayoTxt(next.ensayo)}</span></span>` : ''}
      <span class="next-songs">${sinNotas(next.canciones).slice(0, 5).map(c => `<span><i>${esc(nomTono(c))}</i>${esc(tituloItem(c) || (SONGS.length ? BORRADA : ''))}</span>`).join('')}
        ${sinNotas(next.canciones).length > 5 ? `<span class="more">y ${sinNotas(next.canciones).length - 5} más</span>` : ''}${sinNotas(next.canciones).length ? '' : '<span class="more">Todavía sin canciones</span>'}</span>
      <span class="next-go">Abrir la reunión ${ICON.chev}</span></button>` : '';
  // v157: sin los accesos (están en la barra de abajo). Abajo de la reunión, lo nuevo o actualizado (ver novedades).
  const nov = novedades().slice(0, 8);
  app.innerHTML = '<div id="npush"></div>' + (!hero && !nov.length ? '<p class="vacio-ini">No hay nada que ver aquí.</p>' : `${hero}
  ${nov.length ? `<h3 class="novh">Novedades</h3><ul class="nov">${nov.map(s => `<li><a href="#/cancion/${esc(s.id)}"><span><b>${esc(s.titulo)}</b><small>${s.nov.tipo === 'nueva' ? 'Canción nueva' : 'Canción actualizada'}</small></span><time>${esc(cuandoNov(s.nov.f))}</time></a></li>`).join('')}</ul>` : ''}`);
  avisoPush();
  $('#next') && ($('#next').onclick = () => { desdeInicio(next.id); go('#/reunion/' + next.id); });
}

// ---------- Canciones ----------
// Flecha "Volver arriba" (v129, pedido por el Dueño): en la lista de Canciones, cuando ya se bajó un poco; arriba están
// el buscador y "+ Cargar canción".
// v130: centrada y justo abajo del buscador (que queda fijo arriba al bajar); puede tapar una canción.
const verArriba = () => { const b = $('#arriba'); if (!b) return; b.hidden = scrollY < 400;
  const sb = $('.searchbox'); if (!b.hidden && sb) b.style.top = Math.max(esp(2), Math.round(sb.getBoundingClientRect().bottom) + esp(2)) + 'px'; };
addEventListener('scroll', verArriba, { passive: true });
const verVolver = () => { const b = $('#volverf'); if (b) b.hidden = scrollY < 250; };
addEventListener('scroll', verVolver, { passive: true });
function songList() {
  setTabs('c');
  app.innerHTML = `<h2 class="title">Canciones</h2><p class="cuenta">${buscar('').length} canciones</p><div class="searchbox">${ICON.search}<input type="search" id="q" placeholder="${innerWidth < 400 ? 'Nombre, intérprete o frase' : 'Buscar por nombre, intérprete o frase'}" value="${esc(lastQ)}" aria-label="Buscar canciones" autocomplete="off"></div>
  ${DEMO ? '' : '<button type="button" class="cargarb" id="cg">+ Cargar canción</button>'}
  ${filaBorradores()}
  <ul class="list" id="res"></ul>
  <button type="button" class="fab arriba" id="arriba" aria-label="Volver arriba" title="Volver arriba" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>`;
  if ($('#cg')) $('#cg').onclick = cargarNueva;
  $('#arriba').onclick = () => scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  requestAnimationFrame(verArriba);   // v239: en el cuadro siguiente; leer scrollY acá forzaba a calcular toda la página
  const q = $('#q'), res = $('#res');
  let tanda = 0;
  const paint = () => {
    lastQ = q.value;
    const f = buscar(q.value);
    // Coinciden por nombre arriba; solo por letra abajo (rank 1), con una línea entre los dos grupos si hay de los dos.
    // v226: cada fila ya dibujada se reusa (mismo HTML = mismo nodo, se mueve); solo se arman las que cambian.
    // v257: el HTML de cada fila se arma recién al ponerla (antes, las de todas las canciones juntas: ~3 s en un
    // teléfono lento) y queda guardado hasta que cambian los datos (FILAS_H, se vacía en aplicar).
    const H = []; f.forEach((x, i) => { if (i && x.rank === 1 && f[i - 1].rank !== 1) H.push('<li class="sep-letra" role="separator"></li>'); H.push(x); });
    if (!H.length) H.push('<li class="empty">No hay canciones con ese nombre, intérprete ni frase. Probá con otra palabra.</li>');
    const aHtml = x => { if (typeof x === 'string') return x; const k = claveFila(x); let h = FILAS_H.get(k); if (h == null) FILAS_H.set(k, h = songItem(x, 'data-id')); return h; };
    const viejas = new Map(); [...res.children].forEach(li => viejas.set(li._h, li));
    const t = document.createElement('template');
    const fila = x => { const h = aHtml(x); let li = viejas.get(h); if (li) { viejas.delete(h); return li; } t.innerHTML = h; li = t.content.firstElementChild; li._h = h; return li; };
    // v239: primero las filas que entran en pantalla (y hasta donde se vuelve, si se vuelve de una canción); el resto en el
    // cuadro siguiente. Las filas miden más de 48 px, así que n alcanza de sobra.
    // v273: volviendo a Canciones bajada, las filas de arriba de la vista (hasta una pantalla antes) no se arman en el primer
    // cuadro: un hueco de su alto exacto (todas miden ALTO_FILA) y se ponen en su lugar después, de a 60, sin mover la lista.
    // Antes se armaban y maquetaban todas (hasta 1,7 s en el teléfono, 600 ms con CPU 6×).
    const tA = performance.now(), y = SCROLLS[location.hash] || 0, n = Math.ceil((y + innerHeight * 1.5) / 48), yo = ++tanda;
    const arriba = ALTO_FILA && !q.value ? Math.min(n, Math.max(0, Math.floor((y - innerHeight) / ALTO_FILA))) : 0;
    if (ALTO_FILA) res.style.setProperty('--alto-fila', ALTO_FILA + 'px');
    const hueco = arriba ? Object.assign(document.createElement('li'), { className: 'hueco' }) : null;
    if (hueco) { hueco.setAttribute('aria-hidden', 'true'); hueco.style.height = arriba * ALTO_FILA + 'px'; }
    res.replaceChildren(...(hueco ? [hueco] : []), ...H.slice(arriba, n).map(x => { const li = fila(x); li.classList.remove('cv'); return li; }));
    medidorMarca(`lista: ${res.children.length} filas al principio${arriba ? ` (hueco de ${arriba})` : ''} en`, performance.now() - tA);   // medidor TEMPORAL (v273)
    requestAnimationFrame(() => { const li = res.querySelector(':scope > li:not(.cv):not(.hueco) > .row'); if (li) ALTO_FILA = Math.round(li.parentElement.getBoundingClientRect().height * 100) / 100; });
    const llenar = i => { if (yo !== tanda || !hueco.isConnected) return; const k = Math.min(arriba, i + 60);
      hueco.before(...H.slice(i, k).map(x => { const li = fila(x); li.classList.add('cv'); return li; }));
      if (k >= arriba) hueco.remove(); else { hueco.style.height = (arriba - k) * ALTO_FILA + 'px'; setTimeout(() => llenar(k)); } };
    if (hueco) requestAnimationFrame(() => setTimeout(() => llenar(0)));
    // El resto, de a 60 filas por tarea (sin tareas largas que traben el dedo). v258: con .cv, sin maquetar ni pintar hasta que se acercan.
    const mas = i => { if (yo !== tanda || !res.isConnected) return; if (i >= H.length) return medidorMarca(`lista completa (${H.length}) a los`, performance.now() - tA); res.append(...H.slice(i, i + 60).map(x => { const li = fila(x); li.classList.add('cv'); return li; })); setTimeout(() => mas(i + 60)); };
    if (H.length > n) requestAnimationFrame(() => setTimeout(() => mas(n)));
  };
  // v226: filtra cuando pasan 150 ms desde la última letra.
  let qT; q.oninput = () => { lastQ = q.value; clearTimeout(qT); qT = setTimeout(paint, 150); }; paint();
  res.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { desdeRev(''); } if (b) go('#/cancion/' + b.dataset.id); };
}

function pickMode(s) {
  setTabs(null);
  const { last, per } = summary(versiones(s.id), REG, SES, songBy), names = Object.keys(per);
  // v276: "Ver tonos por persona" abre la lista (la más reciente primero: tono y fecha de la última vez); arranca cerrada.
  const ddmm = f => f ? f.slice(0, 10).split('-').reverse().join('-') : 'sin fecha';
  names.sort((a, b) => (per[b].f || '').localeCompare(per[a].f || ''));
  // v279: sin Registro no hay recuadro; una fila sin persona muestra solo la fecha (cuenta para el tono, no se nombra).
  const hist = !last && !names.length ? ''
    : `<div class="hist">${last ? `<div class="hist-row"><span>Última vez</span><b>${esc(fechaLarga(last.f))}</b>${last.q ? ' · ' + esc(last.q) : ''}</div>
       <div class="hist-row"><span>Tono última vez</span><b class="kc">${esc(escrito(s, last.t))}</b></div>` : ''}
       ${names.length ? `<div class="pp"><button type="button" class="pplk" id="ppb" aria-expanded="false" aria-controls="ppl">Ver tonos por persona</button>
         <div id="ppl" hidden><ul class="ppl">${names.map(p => `<li><span class="ppn">${esc(p)}</span><b class="kc">${esc(escrito(s, per[p].t))}</b><span class="ppf">· ${esc(ddmm(per[p].f))}</span></li>`).join('')}</ul>
         <button type="button" class="pplk" id="ppc">Cerrar</button></div></div>` : ''}</div>`;
  app.innerHTML = `${back()}
  <header class="songhead"><div><h2 class="title">${esc(s.titulo)}</h2><p class="meta">${renglonMeta(s, '')}</p>${lineaEscuchar(s)}${s.estado === 'nueva' ? `<p class="meta nueva-m"><span class="nueva">Nueva · sin revisar</span>${s.sinAcordes ? ' Sin acordes todavía.' : ''}</p>` : ''}</div>${stamp(escrito(s, shOrig(s) ? keyAt(s, shOrig(s)) : s.tono), shOrig(s) ? (s.tonoOriginal ? 'Tono original' : 'Tono habitual') : !REP[s.id] ? (s.tonoOriginal && s.tono === String(s.tonoOriginal).split(/\s*[-→]\s*/)[0] ? 'Tono original' : 'Tono') : REP[s.id].regla === 1 ? 'Tono original' : REP[s.id].regla === 2 ? 'Tono más usado' : 'Tono original no registrado')}</header>
  <p class="ask">¿Cómo la vas a usar?</p>${modeChooser()}${hist}${fichaDatos(s)}${zonaBorrar(s)}`;
  activarBorrar(s);
  $$('[data-mode]').forEach(b => b.onclick = () => go(`#/cancion/${s.id}/${b.dataset.mode}`));
  $$('[data-dato]').forEach(b => b.onclick = () => editarDato(s, b.dataset.dato));
  $$('[data-dlink]').forEach(b => b.onclick = () => { const c = b.dataset.dlink;   // links (v191): antes desde la hoja de ▶ Escuchar
    if (!sesionG()) { toast(/*1r T*/'Para eso, entrá desde Ajustes'); return; }
    puedeLink(s, c) ? editarDato(s, c) : pedirCambioLink(s, c); });
  $('[data-nombre]')?.addEventListener('click', () => renombrar(s));
  const ppb = $('#ppb'), ppl = $('#ppl');
  if (ppb) {
    // v279: el hueco anti-salto va al final de la página (invisible), nunca dentro del recuadro; al desplazar se achica a
    // lo que todavía hace falta y se va en 0; al salir se va con la pantalla.
    let esp = null, alEsp = null;
    const sacarEsp = () => { esp?.remove(); esp = null; removeEventListener('scroll', alEsp); };
    alEsp = () => { if (!esp?.isConnected) return sacarEsp(); const h = esp.offsetHeight, falta = Math.max(0, Math.ceil(scrollY + innerHeight - (document.documentElement.scrollHeight - h)));
      if (!falta) sacarEsp(); else if (falta < h) esp.style.height = falta + 'px'; };
    ppb.onclick = () => { sacarEsp(); ppb.hidden = true; ppl.hidden = false; ppb.setAttribute('aria-expanded', 'true'); $('#ppc').focus({ preventScroll: true }); };
    // Al cerrar, "Ver tonos por persona" aparece donde empezaba la lista; si la página queda más corta que eso, un hueco
    // abajo (que se va al volver a abrir o al salir) evita que el navegador la suba de golpe.
    $('#ppc').onclick = () => { const y0 = ppl.getBoundingClientRect().top, s0 = scrollY, alto = document.documentElement.scrollHeight;
      ppl.hidden = true; ppb.hidden = false; ppb.setAttribute('aria-expanded', 'false');
      const falta = alto - document.documentElement.scrollHeight;
      if (falta > 0) { esp = Object.assign(document.createElement('div'), { className: 'ppesp' }); esp.setAttribute('aria-hidden', 'true'); esp.style.height = falta + 'px'; app.append(esp); }
      scrollTo({ top: s0, behavior: 'instant' });   // la página no se acorta: el navegador no la sube
      const d = ppb.getBoundingClientRect().top - y0; if (d) scrollBy({ top: d, behavior: 'instant' });
      ppb.focus({ preventScroll: true });
      if (esp) requestAnimationFrame(() => requestAnimationFrame(() => { if (esp) { addEventListener('scroll', alEsp, { passive: true }); alEsp(); } })); };
  }
}

// ---------- Datos de la canción (intérprete, tono original, BPM), globales: si está vacío lo completa cualquiera
// (sin nombre ni clave); si ya tiene valor, solo el admin con la sesión iniciada. Historial con fecha y hora. ----------
// Links para "▶ Escuchar" (v126, pedido por el Dueño): YouTube (s.link) y Spotify (s.spotify).
// v127 (el Dueño: "cualquiera puede agregar, no cualquiera puede modificar"): cargar un link pide la sesión de Google y queda a
// nombre de esa cuenta. El motor le dice a cada cuenta cuáles son los suyos (CTA.links, v366). Solo esa cuenta o un admin lo cambia;
// los demás tocan "Pedir cambio" y el pedido le llega a quien lo cargó (Ajustes) y a los admins (Revisiones pendientes).
// v128: todo eso desde el botón "▶ Escuchar" / "+ Link" del encabezado. v366: quién lo cargó no se muestra.
const CAMPOS = { interprete: 'Intérprete', tonoOriginal: 'Tono original', bpm: 'BPM', link: 'YouTube', spotify: 'Spotify' };
const ES_LINK = c => c === 'link' || c === 'spotify';
const valorDato = (s, c) => c === 'interprete' ? interp(s) : s[c] == null ? '' : String(s[c]);
const sesionG = () => DEMO || (!!ADMIN && ADMIN.exp * 1000 > Date.now() + 60000);
const esMioLink = (s, c) => DEMO ? ((s.linkDe || {})[c] || {}).h === 'demo' : (ctaMia().links || []).includes(((s.linkId || {})[c] || rid(s)) + '|' + c);
/** Un link que la cuenta acaba de cargar (si) o que dejó de ser suyo. */
const ponerMioLink = (id, c, si) => { if (DEMO || !ctaMia().email) return; const k = id + '|' + c; CTA.links = (CTA.links || []).filter(x => x !== k).concat(si ? k : []); guardarCta(); };
// Dato propio en Revisiones pendientes (05-12-2026): el Usuario lo puede corregir. AUTOR marca este dispositivo (sin cuenta).
const AUTOR = (() => { try { let a = localStorage.getItem('cancionero-autor'); if (!a) localStorage.setItem('cancionero-autor', a = Math.random().toString(36).slice(2, 14)); return a; } catch (e) { return ''; } })();
const MIS_PEND = (() => { try { return JSON.parse(localStorage.getItem('cancionero-mis-datos') || '{}'); } catch (e) { return {}; } })();
// v353: INFO.datosPend (motor) dice qué datos siguen en revisión; aprobado, el ✎ se va. Un motor anterior no lo manda: alcanza con la marca.
const esMioPend = (s, c) => !!valorDato(s, c) && MIS_PEND[s.id + '|' + c] === valorDato(s, c) && (!INFO.datosPend || INFO.datosPend.includes(rid(s) + '|' + c));
const puedeLink = (s, c) => !valorDato(s, c) || esAdmin() || esMioLink(s, c);
function botonDato(s, c, n) {
  const v = valorDato(s, c);
  if (v && !esAdmin() && !esMioPend(s, c)) return '';
  return `<button type="button" class="edd" data-dato="${c}" aria-haspopup="dialog" aria-label="${v ? 'Cambiar' : 'Completar'} ${n.toLowerCase()}" title="${v ? (esAdmin() ? 'Cambiar (admin)' : 'Corregir') : 'Completar'}">✎</button>`;
}
function fichaDatos(s) {
  const h = s.datosCambios || [];
  const nw = esAdmin() && puedeEditarWord(s) ? `<div class="dato"><dt>Nombre</dt><dd>${esc(baseWord(s))}</dd><button type="button" class="edd" data-nombre aria-haspopup="dialog" aria-label="Cambiar el nombre" title="Cambiar el nombre (admin)">✎</button></div>` : '';
  // Una sola versión por canción: los Word en otros tonos quedan solo en el Drive, no se ofrecen acá (sin la fila "Word" de la v148).
  return `<section class="datos" aria-label="Datos de la canción"><h3>Datos de la canción</h3><dl>${nw}${Object.entries(CAMPOS).filter(([c]) => !ES_LINK(c)).map(([c, n]) =>
    `<div class="dato"><dt>${n}</dt><dd>${valorDato(s, c) ? esc(valorDato(s, c)) : '<i>sin cargar</i>'}</dd>${botonDato(s, c, n)}</div>`).join('')}${s.medley ? '' : ['link', 'spotify'].map(c => { const v = valorDato(s, c), n = CAMPOS[c];
    return `<div class="dato"><dt>${n}</dt><dd class="dlink">${v ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v)}</a>` : '<i>sin cargar</i>'}</dd><button type="button" class="edd" data-dlink="${c}" aria-haspopup="dialog" aria-label="${v ? (puedeLink(s, c) ? 'Cambiar' : 'Pedir cambio del') : 'Cargar'} link de ${n}" title="${v ? (puedeLink(s, c) ? 'Cambiar' : 'Pedir cambio') : 'Cargar'}">✎</button></div>`; }).join('')}</dl>
    ${h.length ? `<details class="ach"><summary>Historial de cambios (${h.length})</summary><ul>${h.map(x => `<li>${esc(fechaHora(x.fecha))}${x.admin ? ' · admin' : ''}:${esc(CAMPOS[x.campo] || (x.campo === 'word' ? 'Archivo de Word' : x.campo))} «${esc(x.antes ?? '') || '—'}» → «${esc(x.despues ?? '') || '—'}»</li>`).join('')}</ul></details>` : ''}</section>`;
}
function editarDato(s, c) {
  // Una versión de la planilla (mismo Word): sus datos están en su fila; los cambia el Dueño o un Admin y van ahí (05-12-2026).
  if (s.verDe && !esAdmin()) { toast(/*1r T*/'Los cambia un administrador'); return; }
  const n = CAMPOS[c], antes = valorDato(s, c);
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="dd-t"><div class="bar"></div>
    <h3 id="dd-t">${n} de ${esc(s.titulo)}</h3>
    <p data-1r>${ES_LINK(c) ? (!antes ? /*1r S*/'Queda a tu nombre: solo vos o un admin lo cambian' : esMioLink(s, c) ? /*1r S*/'Es tuyo: lo podés cambiar o borrar' : /*1r S*/'Queda en el historial') : c === 'tonoOriginal' ? /*1r S*/'El del intérprete. Si modula: E-F'
        : !antes ? /*1r S*/'Es para todos y queda en el historial' : esAdmin() ? /*1r S*/'Queda en el historial' : /*1r S*/'Es tuyo y sigue en revisión'}</p>
    <label class="acn">${n}<input id="dd-v" value="${esc(antes)}" ${c === 'bpm' ? 'inputmode="numeric" maxlength="3"' : ES_LINK(c) ? 'type="url" inputmode="url" maxlength="300"' : 'maxlength="80"'} autocomplete="off"></label>
    <p class="err" id="dd-err" hidden></p><p id="dd-c" hidden></p>
    <div class="cbtn"><button type="button" class="neutro" id="dd-x">Cancelar</button><button type="button" class="primary" id="dd-ok">Guardar</button></div></div>`;
  app.append(w);
  const q = x => w.querySelector(x), err = q('#dd-err'), v = q('#dd-v'), ok = q('#dd-ok'), conf = q('#dd-c');
  const fallo = m => { err.textContent = m; err.hidden = false; };
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); const b = $(ES_LINK(c) ? `[data-dlink="${c}"]` : `[data-dato="${c}"]`); if (b) b.focus({ preventScroll: true }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  q('.veil').onclick = cerrar; q('#dd-x').onclick = cerrar; v.focus(); abrirHoja(w);
  let paso = 0;
  ok.onclick = async () => {
    err.hidden = true;
    const val = v.value.trim();
    if (c === 'bpm' && val && !(+val >= 20 && +val <= 400)) return fallo('El BPM va de 20 a 400.');
    if (c === 'tonoOriginal' && val && !/^[A-G][#b]?m?(\s*[-–]\s*[A-G][#b]?m?)*$/.test(val)) return fallo(/*1r E*/'Usá cifrado americano (Eb, F#m, E-F)');
    if (c === 'link' && val && !LINK_YT.test(val)) return fallo(/*1r E*/'No es un link de YouTube (youtu.be/…)');
    if (c === 'spotify' && val && !LINK_SP.test(val)) return fallo(/*1r E*/'No es un link de canción de Spotify');
    if (val === antes) { cerrar(); toast('No cambiaste nada.'); return; }
    if (antes && !esAdmin() && !(ES_LINK(c) && esMioLink(s, c)) && !esMioPend(s, c)) { fallo(ES_LINK(c) ? 'Ese link lo cargó otra persona: podés pedir que lo cambien.' : 'Ese dato ya está cargado: solo el admin lo puede cambiar.'); return; }
    // Confirmación antes de guardar (lo ven todos).
    const nom = c === 'bpm' ? 'BPM' : ES_LINK(c) ? 'link de ' + n : n.toLowerCase();
    if (!paso) { paso = 1; v.disabled = true; ok.hidden = q('#dd-x').hidden = true;
      conf.hidden = false; conf.innerHTML = confirmHTML(antes ? `¿Cambiar el ${nom} de <b>${esc(antes)}</b> a <b>${esc(val || '(vacío)')}</b>?` : `¿Guardar <b>${esc(val)}</b> como ${nom}?`, 'Sí, guardar');
      q('#n').onclick = cerrar; q('#y').onclick = ok.onclick; q('#y').focus(); abrirAviso(conf); return; }
    w.querySelectorAll('button').forEach(b => b.disabled = true); ok.textContent = 'Guardando…'; if (q('#y')) q('#y').textContent = 'Guardando…';
    try {
      // Dueño/Admin siempre con su sesión: lo que guardan va también a la planilla (motor, Planilla.js).
      const x = await ds.editarDatos({ cancion: rid(s), campos: { [c]: c === 'bpm' ? (val ? +val : null) : val }, idToken: (antes || ES_LINK(c) || esAdmin()) && ADMIN ? ADMIN.token : undefined, version: s.verDe ? s.verI : undefined, autor: AUTOR });
      const nuevo = s.verDe ? { [c]: c === 'bpm' ? (val ? +val : null) : val } : { interprete: x.interprete, tonoOriginal: x.tonoOriginal, bpm: x.bpm, link: x.link, spotify: x.spotify, linkDe: x.linkDe, linkId: undefined, datosCambios: x.datosCambios };
      if (ES_LINK(c)) ponerMioLink(rid(s), c, !!val);
      if (!esAdmin()) { MIS_PEND[s.id + '|' + c] = valorDato(Object.assign({}, s, nuevo), c); try { localStorage.setItem('cancionero-mis-datos', JSON.stringify(MIS_PEND)); } catch (e) {}
        if (INFO.datosPend) { INFO.datosPend.push(rid(s) + '|' + c); ds._write?.('info', INFO); } }
      Object.assign(s, nuevo); if (!s.verDe) recordarDatos(s.id, nuevo); else if (c === 'interprete') s.verI = val;
      if (c === 'tonoOriginal' || c === 'interprete') armarGrupos();
      cerrar(); if (ES_LINK(c)) { const y = scrollY; render(); scrollTo(0, y); } else pickMode(s); toast((ES_LINK(c) ? 'Link de ' + n : n) + ' guardado.'); listo();
    } catch (x) { w.querySelectorAll('button').forEach(b => b.disabled = false); if (q('#y')) q('#y').textContent = 'Sí, guardar'; fallo(x.message || 'No se pudo guardar.'); }
  };
}

// Cambiar el nombre (04-12-2026; Dueño y Administrador): lo que va antes del [tono] en el nombre del Word. La canción
// conserva su id, reuniones e historial; el motor reescribe el Word y copia a la canción los datos de la fila de la planilla.
const baseWord = s => { const f = String(s.fuente || '').replace(/\.docx$/i, ''), i = f.indexOf('['); return (i > 0 ? f.slice(0, i) : f).trim(); };
function renombrar(s) {
  const antes = baseWord(s), cw = cambiosAlGuardar(s.lineas);
  const resto = String(s.fuente || '').replace(/\.docx$/i, '').slice(antes.length).trim();
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="rn-t"><div class="bar"></div>
    <h3 id="rn-t">Cambiar el nombre</h3>
    <p><span data-1r="S">También cambia el nombre del Word</span>${resto ? ` (${esc(resto)} queda igual)` : ''}.${cw.length ? ' Ojo, el Word cambia además en: ' + esc(cw.join(' ')) : ''}</p>
    <label class="acn">Nombre<input id="rn-v" value="${esc(antes)}" maxlength="120" autocomplete="off"></label>
    <p class="err" id="rn-err" role="alert" hidden></p>
    <div class="cbtn"><button type="button" class="neutro" id="rn-x">Cancelar</button><button type="button" class="primary" id="rn-ok">Guardar</button></div></div>`;
  app.append(w);
  const q = x => w.querySelector(x), v = q('#rn-v'), ok = q('#rn-ok'), err = q('#rn-err');
  const fallo = m => { err.textContent = m; err.hidden = false; };
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); $('[data-nombre]')?.focus({ preventScroll: true }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  q('.veil').onclick = cerrar; q('#rn-x').onclick = cerrar; v.focus(); abrirHoja(w);
  ok.onclick = async () => {
    err.hidden = true;
    const val = v.value.replace(/\s+/g, ' ').trim();
    if (!val) return fallo('Escribí el nombre.');
    if (/[[\]/\\:*?"<>|]/.test(val)) return fallo('El nombre no puede tener [ ] / \\ : * ? " < > |.');
    if (val === antes) { cerrar(); toast('No cambiaste nada.'); return; }
    w.querySelectorAll('button,input').forEach(b => b.disabled = true); ok.textContent = 'Guardando…';
    try {
      const r = await ds.renombrarCancion(ADMIN.token, rid(s), val);
      cerrar(); actualizarCancion(r); pickMode(songBy(s.id) || s); toast('Nombre cambiado.'); listo();
    } catch (x) { w.querySelectorAll('button,input').forEach(b => b.disabled = false); ok.textContent = 'Guardar'; if (x.code === 'admin') setAdmin(null); fallo(x.message || 'No se pudo cambiar el nombre.'); }
  };
}

/** "Pedir cambio" de un link que cargó otra persona: el link nuevo (o vacío = que lo quiten) y por qué. */
function pedirCambioLink(s, c) {
  const n = CAMPOS[c];
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="pc-t"><div class="bar"></div>
    <h3 id="pc-t">Pedir cambio del link de ${n}</h3>
    <p data-1r>No cambia hasta que lo acepten</p>
    <label class="acn">Link nuevo (vacío = que lo quiten)<input id="pc-v" type="url" inputmode="url" maxlength="300" autocomplete="off"></label>
    <label class="acn">¿Por qué? (opcional)<textarea autocomplete="off" id="pc-m" rows="2" maxlength="300" placeholder="Por ejemplo: es otra versión"></textarea></label>
    <p class="err" id="pc-err" hidden></p>
    <div class="cbtn"><button type="button" class="neutro" id="pc-x">Cancelar</button><button type="button" class="primary" id="pc-ok">Enviar pedido</button></div></div>`;
  app.append(w);
  const q = x => w.querySelector(x), err = q('#pc-err'), v = q('#pc-v'), ok = q('#pc-ok');
  const fallo = m => { err.textContent = m; err.hidden = false; };
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); const b = $(`[data-dlink="${c}"]`); if (b) b.focus({ preventScroll: true }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  q('.veil').onclick = cerrar; q('#pc-x').onclick = cerrar; v.focus(); abrirHoja(w);
  ok.onclick = async () => {
    err.hidden = true; const val = v.value.trim();
    if (c === 'link' && val && !LINK_YT.test(val)) return fallo(/*1r E*/'No es un link de YouTube (youtu.be/…)');
    if (c === 'spotify' && val && !LINK_SP.test(val)) return fallo(/*1r E*/'No es un link de canción de Spotify');
    if (val === valorDato(s, c)) return fallo('Es el mismo link que ya está.');
    if (DEMO || !ds.pedirCambioLink) { cerrar(); toast('En el modo demo no se mandan pedidos.'); return; }
    ok.disabled = true; ok.textContent = 'Enviando…';
    try { const r = await ds.pedirCambioLink(ADMIN.token, rid(s), c, val, q('#pc-m').value);
      cerrar(); toast(r && r.ya ? 'Ya lo habías pedido: está esperando respuesta.' : 'Pedido enviado.'); }
    catch (x) { ok.disabled = false; ok.textContent = 'Enviar pedido'; if (x.code === 'cuenta') setAdmin(null); fallo(x.message || 'No se pudo enviar.'); }
  };
}

/** Confirmación única de la app: pregunta arriba; abajo, juntos y a la derecha, "No" (neutro) y el "Sí, …" (rojo si borra). */
const confirmHTML = (preg, si, peligro) => `<div class="askf confirm${peligro ? ' peligro' : ''}" role="alertdialog" aria-label="Confirmar"><p class="cq">${preg}</p><div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="${peligro ? 'danger' : 'primary'}" id="y">${esc(si)}</button></div></div>`;
const stamp = (k, label) => `<div class="stamp" title="${esc(label)}"><span class="stamp-k">${esc(k)}</span><span class="stamp-l">${esc(label)}</span></div>`;

// ---------- Hoja (músico / cantante) ----------
function openSheet(s, mode, ctx) {
  setTabs(null);
  // Al redibujar con datos nuevos (redibujar()), la misma canción conserva el tono elegido; si en la reunión le
  // cambiaron el tono o la canción, arranca en el nuevo.
  const keep = MANTENER && MANTENER.hash === location.hash && MANTENER.k === claveVista(s, ctx) ? MANTENER : null; MANTENER = null;
  view = { song: s, mode: mode === 'c' ? 'c' : 'm', shift: keep ? keep.shift : ctx ? ctx.shift : (view.song === s && !view.ctx ? view.shift : shOrig(s)), ctx };   // v336: el tono de una reunión no pasa a la canción suelta
  drawSheet();
}

// v232: marca (\u0001…\u0002) el "(Sube a X)" / "(Modula a X)" cuyo X es el tono del cartel de la parte (dest); los demás quedan.
// Marcado, no borrado: en pantalla se oculta (.sube); en la impresión se ve, como en el Word.
const subeMarcada = (v, dest) => !dest ? v : v.replace(/\s*\(\s*(\S+)\s+(?:a|al)\s+([A-G][#b♯♭]?m?)\s*\)/gi, (m, verbo, x) => /^(sube|baja|modula)$/i.test(verbo.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) && x.replace(/♯/g, '#').replace(/♭/g, 'b') === dest.replace(/♯/g, '#').replace(/♭/g, 'b') ? '\u0001' + m + '\u0002' : m);
/**
 * Grupo de cada acorde de una línea: 'p' = acordes puente (paréntesis al final de la parte), 'm' = [ ] (modular),
 * 'r' = { } (repetir), null = acorde común. Los paréntesis dentro de la línea, como (C - G), son comunes.
 */
function gruposAcordes(toks, puente) {
  const g = [], par = []; let cur = null, ini = -1;
  toks.forEach((t, i) => {
    if (cur == null && t) { const c = t[0]; if (c === '[') cur = 'm'; else if (c === '{') cur = 'r'; else if (c === '(') { cur = '('; ini = i; } }
    g.push(cur);
    if (cur && t && t.includes({ m: ']', r: '}', '(': ')' }[cur])) { if (cur === '(') par.push([ini, i]); cur = null; }
  });
  if (cur === '(') par.push([ini, toks.length - 1]);
  const ult = par[par.length - 1];
  const esPuente = !!(puente && ult) && g.slice(ult[1] + 1).every((x, j) => x === 'm' || x === 'r' || !/[A-G]/.test(toks[ult[1] + 1 + j] || ''));
  return g.map((x, i) => x === '(' ? (esPuente && i >= ult[0] && i <= ult[1] ? 'p' : null) : x);
}

/**
 * Hoja de un ítem (canción o medley) en HTML: cada parte en su tono (SPEC §7, tono por parte), con puentes,
 * transiciones, [ ] / { } e indicador de cambio de tono. Lo usan la vista y la impresión.
 * item: { id | tipo: 'medley', canciones, tono, arr?, modulante? }.
 */
// Dinámicas del director (prueba-guia), sin nombre; se ven siempre (Cantante y Músico) y se imprimen:
// - en el título de una parte (e.din);
// - renglones propios, todos los que haga falta: antes de una parte (e.dinAntes[]) o al final de la canción (item.dinFin[]).
const dinH = (t, cls = '') => t ? `<p class="din${cls}">▸ ${esc(t)}</p>` : '';
const dlH = L => (L || []).map(t => dinH(t, ' dl')).join('');
const INTRO_INTER = /^(intro|introducci[oó]n|inter|interludio|instrumental|solo|riff)\b/i;
function sheetRows(item, mus, vari, ed, imp) {   // imp: para la copia impresa
  const songs = {}; (item.tipo === 'medley' ? (item.canciones || []).map(c => c.id) : [item.id]).forEach(id => { const s = songBy(id); if (s) songs[id] = s; });
  const R = tonosDelItem(item, songs), medley = item.tipo === 'medley';
  const nm = k => medley ? k : escrito(songs[item.id], k);   // el tono, con el nombre de la ficha
  const TR = (tono, sh) => transposer({ tono: tono || item.tono || 'C' }, sh || 0, P.not, nm);
  const p0 = R.partes.find(p => !p.transicion), kd = showKey(nm(((k) => !medley && menorRel(songs[item.id]) ? enMenor(k) : k)(p0 ? TR(p0.escrito, p0.sh).key : item.tono)), P.not);
  const acSolo = l => l.t === 'ch' || (l.t === 'mix' && l.at == null && !melodia(l.v));
  const acMel = l => acSolo(l) || (l.t === 'mix' && melodia(l.v));   // v361: la melodía de una Intro o Inter también se repite
  const seen = new Set(), info = [], acInter = {}; let antCancion = null;

  const rows = R.partes.map((p, k) => dlH(R.arr[k] && R.arr[k].dinAntes) + ((p, k) => {
    const e = R.arr[k], s = songs[p.cancion]; if (!s) return '';
    let sep = '';
    if (medley && p.cancion !== antCancion) sep = `<div class="medsep">${esc(s.titulo)}</div>`;
    antCancion = p.cancion;
    if (p.transicion && !p.ver) return sep;                    // transición oculta (no cambia el tono)
    // Un bloque que solo trae "(Baja a F#)" repite el anterior con el mismo nombre: sus líneas, en el tono de esta parte.
    const b = e.src != null ? contenidoDe(s, e.src) : null, escr = b && b.sec && b.sec.tono || p.escrito;
    const shT = escr === p.escrito ? p.sh : intervalo(escr, p.tono), T = TR(escr, shT);
    const TG = { p: TR(p.puente.escrito, p.puente.sh), m: TR(p.modula.escrito, p.modula.sh), r: T };
    const VER = { p: p.puente.ver, m: p.modula.ver, r: p.repite.ver };
    // En Músico, una parte repetida en el mismo tono va solo con su título; en otro tono, completa.
    // Acordes editados por los músicos para esta reunión (e.lineas, en el tono escrito); si no, los del Word.
    const base_ = e.lineas || (b && b.lines);
    const clave = p.cancion + '#' + (b ? b.id : e.src) + (e.lineas ? '~' + JSON.stringify(e.lineas) : '') + '@' + tonoMas(p.tono, 0);
    let ls = base_ && !(mus && seen.has(clave)) ? base_ : [];
    // v205: Intro o Inter (y Solo, Instrumental, Riff) repetido: al lado del título, sus acordes de la primera vez (solo vista).
    if (mus && base_ && seen.has(clave) && INTRO_INTER.test(labOf(e) || '')) ls = base_.filter(acMel);
    // El "(x4)" es de la parte que lo tiene escrito: su repetición (Cantante) lleva la letra, no esas veces.
    if (!mus && base_ && seen.has(clave)) { const iv = ls.findIndex(l => l.t !== 'blank'); if (iv >= 0 && ls[iv].t === 'ly' && /^\(\s*(?:[x×]\s*\d+|\d+\s*[x×])\s*\)$/i.test(String(ls[iv].v).trim())) ls = ls.filter((l, i) => i !== iv); }
    if (base_) seen.add(clave);
    // v214: si igual queda sin acordes (la reunión la guarda como otra parte vacía), los de la primera con el mismo nombre.
    if (mus && INTRO_INTER.test(labOf(e) || '')) {
      const kI = p.cancion + '|' + String(labOf(e)).trim().toLowerCase(), ac = acSolo;
      if (ls.some(ac)) acInter[kI] = acInter[kI] || ls.filter(acMel); else if (acInter[kI] && !ls.some(l => l.t !== 'blank')) ls = acInter[kI];
    }
    info[k] = { escr, sh: shT, tono: p.tono, lines: base_ || [] };
    ls = ls.filter(l => (mus || (l.t !== 'ch' && l.t !== 'mix')) && !(l.t === 'ly' && SUBA.test(l.v.trim())));
    // data-l: número de renglón de letra dentro de la parte, igual en Cantante y en Músico (para acomodarlos al cambiar).
    const nl = new Map(); ls.forEach(l => { if (l.t === 'pair' || l.t === 'ly') nl.set(l, nl.size); });
    const dl = l => ` data-l="${k}.${nl.get(l)}"`;
    // v339, Cantante: sin las indicaciones para músicos, y el cambio de tono con texto, "(Sube a F)", una sola vez (la flecha queda en Músico).
    const cambio = !mus && p.indicador;
    if (!mus) ls = ls.filter(l => { const v = l.t === 'pair' ? l.segs.map(x => x[1]).join('') : String(l.v || ''), t = v.replace(/\s{2,}/g, ' ').trim(); return l.t === 'blank' || !(conAcordes(t) || (cambio && SUBE_SOLO.test(t))); });
    ls = ls.filter((l, i, a) => l.t !== 'blank' || (i > 0 && a[i - 1].t !== 'blank'));
    while (ls.length && ls[0].t === 'blank') ls.shift();
    while (ls.length && ls[ls.length - 1].t === 'blank') ls.pop();

    // v232: "(Sube a E)" al final de un renglón de acordes sobra si la parte ya lleva el cartel "↑ E": se oculta si el tono
    // coincide (ya transportado); si no coincide, queda. El Word, el PDF y la impresión de la copia del motor no cambian.
    const dest = p.indicador ? showKey(T.key, P.not) : '';
    const sinSube = v => subeMarcada(v, dest);
    const conSube = h => h.replace(/\u0001/g, '<span class="sube">').replace(/\u0003/g, '<span class="nota">').replace(/\u0005/g, '<span class="nac">').replace(/[\u0002\u0004\u0006]/g, '</span>');
    // v356: una indicación con palabras ("(2da vez A/B – B)"), marcada para verse distinta (.nota) y con sus acordes, transportados,
    // en azul (.nac). "A" y "E" solas, entre palabras, no son acordes ("(A la segunda vez)").
    const nota = (m, X = T) => !conAcordes(m) && !melodia(m) ? m : m.replace(/[^\s()[\]{},;:–\-|]+/g, (x, k) => CHORD.test(x) && !(/^[AE]$/.test(x) && /^\s+(?![yeo]\s)[a-zà-ÿ]/.test(m.slice(k + 1))) ? '\u0005' + X.chord(x) + '\u0006' : x);
    const notaM = (m, X) => '\u0003' + nota(m, X) + '\u0004';
    // Línea de acordes (ch / mix) con grupos puente, [ ] o { }: cada grupo se transporta o se oculta.
    // Las notas se apartan antes de transportar (un solo carácter cada una) y vuelven marcadas a su lugar.
    const textoCh = l => { const N = [], v = conNotas(l.v, m => { N.push(notaM(m)); return '\uE000'; }); return sinSube(textoCh_({ ...l, v })).replace(/\uE000/g, () => N.shift()); };
    const textoCh_ = l => {
      if (!(l.puente || l.modula || l.repite)) return T.line(l.v, l.t === 'mix');
      const parts = l.v.split(/(\s+)/), toks = parts.map(x => /^\s*$/.test(x) ? '' : x), g = gruposAcordes(toks, l.puente);
      let out = '', pend = 0;
      parts.forEach((x, i) => {
        if (!x) return;
        if (/^\s+$/.test(x)) { out += ' '.repeat(Math.max(1, x.length - pend)); pend = 0; return; }
        if (g[i] && !VER[g[i]]) { pend = 0; return; }
        const n = l.t === 'mix' && !g[i] ? T.line(x, true) : (g[i] ? TG[g[i]] : T).chord(x);
        pend = Math.max(0, n.length - x.length); out += n;
      });
      return out.replace(/\s+$/, '');
    };
    // v250: renglón de solo acordes debajo de una letra, con su lugar en esa letra (cols): cada acorde va debajo de su letra
    // (en el mismo renglón de la hoja, así baja con su palabra si la letra no entra). Si no se puede, queda como siempre.
    const bajos = new Set(), barras = t => (t || '').replace(/^\s*\/\/ +| +\/\/\s*$/g, m => m.replace(/ /g, '\u00a0'));   // "//" suelto: con espacio que no corta
    const abajo = (l, nx) => { if (!mus || !nx || nx.t !== 'ch' || !Array.isArray(nx.cols)) return null;
      const tk = textoCh(nx).split(/\s+/).filter(Boolean); if (tk.length !== nx.cols.length) return null; bajos.add(nx); return tk.map((c, n) => [nx.cols[n], c]); };
    // v361: la melodía, como una parte más: "[Melodía]" y sus notas al lado. Los acordes del renglón de arriba (ac), cada uno sobre su nota;
    // tit: el título de la parte, a la altura de esos acordes.
    const sobreMel = (ch, m) => { if (!ch || !m || !acSolo(ch) || indicacion(ch.v) || m.t !== 'mix' || !melodia(m.v) || !Array.isArray(m.cols)) return null;
      const x = textoCh(ch), tk = x.split(/\s+/).filter(Boolean), n = notasMel(m.v).length; return !/[\u0001-\u0006]/.test(x) && tk.length && tk.length === m.cols.length && m.cols.every(c => c < n) ? tk : null; };
    const melH = (l, ac, tit = '') => {
      const v = String(l.v).normalize('NFC'), N = notasMel(v), d = rotuloMel(v).length;
      const ws = [...v.slice(d).matchAll(/(\S+)(\s*)/g)].map(([, x, e], q) => { const k = N.findIndex(o => o.i === d + [...v.slice(d).matchAll(/\S+/g)][q].index), c = ac ? ac.filter((a, j) => l.cols[j] === k).join(' ') : '';
        const t = k >= 0 ? esc(x.replace(/[^\s()[\]{},;:–\-|/]+/g, y => CHORD.test(y) ? T.chord(y) : y)) : /[A-Za-zÀ-ÿ<>]/.test(x) ? `<span class="nota">${esc(x)}</span>` : esc(x);
        return `<span class="w"><span class="sg">${ac ? `<b>${esc(c)}</b>` : ''}<span>${t}${e}</span></span></span>`; });
      return `<div class="melo"><span class="mt">${ac ? `<b>${tit}</b>` : ''}<span>[Melodía]</span></span><div class="pair">${ws.join('')}</div></div>`;
    };
    const line = (l, nx, pv) => {
      if (l.t === 'blank') return '<div class="gap"></div>';
      if (sobreMel(l, nx)) return '';
      if (l.t === 'mix' && melodia(l.v)) return melH(l, sobreMel(pv, l));
      if (l.t === 'pair') {
        if (!mus) return `<div${dl(l)}>${esc(barras(l.segs.map(x => x[1]).join('').trim()))}</div>`;
        const g = l.puente || l.modula || l.repite ? gruposAcordes(l.segs.map(x => x[0]), l.puente) : [];
        // Una nota con palabras ("(Para repetir coro: C#/F)") va entera; se transportan solo sus acordes.
        const ac = (X, c) => { const n = conNotas(c, m => notaM(m, X)); return n !== c ? n : X.chord(c); };
        let segs = l.segs.map(([c, t], i) => [!c ? '' : g[i] ? (VER[g[i]] ? ac(TG[g[i]], c) : '') : ac(T, c), t]);
        const ab = abajo(l, nx);
        if (ab) {   // cada acorde de abajo parte la letra en su lugar; después de la última letra va con la última
          const nu = []; let b = 0;
          segs.forEach(([c, t], q) => { const fin = b + t.length, cs = ab.filter(([p]) => p >= b && (p < fin || (q === segs.length - 1)));
            let a = 0, cur = [c, '', ''];
            cs.forEach(([p, u]) => { const o = Math.min(t.length, p - b); if (o > a) { cur[1] = t.slice(a, o); nu.push(cur); cur = ['', '', '']; a = o; } cur[2] = cur[2] ? cur[2] + ' ' + u : u; });
            cur[1] = t.slice(a); nu.push(cur); b = fin; });
          segs = nu;
        }
        const it = []; segs.forEach(([c, t, u]) => t.split(/(\s+)/).forEach((x, j) => { if (j === 0 || x) it.push({ c: j === 0 ? c : '', t: x, u: j === 0 ? u || '' : '' }); }));
        const words = []; let cur = [];
        // v246: un acorde después de la última letra (la letra se completó con espacios, solo en las cargadas desde la app)
        // o en medio de varios espacios va pegado a esos espacios: no baja solo.
        it.forEach(o => { if (/^\s+$/.test(o.t) && !o.c) { if (cur.length) words.push(cur); words.push([o]); cur = []; }
          else if ((o.c || o.u) && !o.t && !cur.length && words.length && /^\s{2,}$/.test(words[words.length - 1][0].t)) words[words.length - 1].push(o); else cur.push(o); });
        if (cur.length) words.push(cur);
        // v358: un "//" suelto al final (o al principio) del renglón va pegado a su palabra: no baja solo.
        const tw = n => (words[n] || []).map(o => o.t).join(''), esp = n => n >= 0 && n < words.length && !tw(n).trim();
        const unir = (a, z) => { if (a >= 0 && z < words.length) words.splice(a, z - a + 1, [].concat(...words.slice(a, z + 1))); };
        const u = words.length - 1; let n = u - 1; if (tw(u) === '//') { while (esp(n)) n--; unir(n, u); }
        n = 0; while (esp(n)) n++; if (tw(n) === '//') { const a = n++; while (esp(n)) n++; unir(a, n); }
        const sg =o => `<span class="sg"><b>${conSube(esc(o.c))}</b><span>${esc(o.t)}</span>${ab ? `<i>${conSube(esc(o.u))}</i>` : ''}</span>`;
        return `<div class="pair${ab ? ' bajo' : ''}"${dl(l)}>${words.map(w => `<span class="w">${w.map(sg).join('')}</span>`).join('')}</div>`;
      }
      if (l.t === 'ch' && bajos.has(l)) return '';
      if (l.t === 'ch') { const v = textoCh(l); return v.trim() ? `<div class="ch">${conSube(esc(v))}</div>` : ''; }
      if (l.t === 'mix' && indicacion(l.v)) return `<div class="ind"${l.at != null ? ` data-anchor="${esc(l.at)}"` : ''}>${conSube(esc(nota(l.v)))}</div>`;
      if (l.t === 'mix') { const v = textoCh(l); return v.trim() ? `<div class="mix${l.at != null ? ' at' : ''}"${l.at != null ? ` data-anchor="${esc(l.at)}"` : ''}>${conSube(esc(v))}</div>` : ''; }
      return `<div${l.t === 'ly' ? ' class="ly"' + dl(l) : ''}>${esc(barras(mus ? l.v : l.v.trim()))}</div>`;
    };
    // Aclaración del título ("(Primera vez menos acordes)", primer renglón de la parte): va en el renglón del título.
    const iA = ls.findIndex(l => l.t !== 'blank'), acl0 = iA >= 0 && ls[iA].t === 'ly' && /^\(.*\)$/.test(String(ls[iA].v).trim()) && labOf(e) ? String(ls[iA].v).trim() : '';
    const L = ls.filter((l, i) => !acl0 || i !== iA).map((l, i, a) => line(l, a[i + 1], a[i - 1])).filter(Boolean);
    // Indicador en el renglón del título: "Coro  ↑ A (+1½)".
    const ind = mus && p.indicador ? `<span class="modi">${p.indicador.dir} ${esc(showKey(T.key, P.not))} (${enTonos(p.indicador.dif)})</span>` : '';
    // Un título que nombra un tono ("Inter para subir a A") lo transporta igual que los acordes.
    const label = tituloTransportado(labOf(e), p.sh, k => showKey(nm(k), P.not));
    const sube = cambio && !/(sube|baja) a/i.test(label || '') ? `(${p.indicador.dir === '↓' ? 'Baja' : 'Sube'} a ${showKey(T.key, P.not)})` : '';
    const acl = [acl0, sube].filter(Boolean).join(' '), aclH = acl ? `<span class="acl">${mus ? conSube(esc(nota(acl))) : esc(acl)}</span>` : '';
    if (!label && !ind && !acl && !L.length) return sep;
    // Dinámica de la parte (una sola): al lado del título, con su mismo formato. En Intro, Inter y Final (los acordes van
    // al lado del título) va en el renglón de abajo, también con formato de título (pedido por el Dueño, 08-12-2026).
    const instr = /^(intro|inter|interludio|instrumental|final|outro)\b/i.test(labOf(e) || '');
    const dinT = e.din && label && !instr ? `<span class="dint">▸ ${esc(e.din)}</span>` : '';
    const dinB = e.din && !dinT ? `<div class="sec dinsec">▸ ${esc(e.din)}</div>` : '';
    // Modo edición (✎ junto al nombre de la canción): cada parte con acordes se toca para editarlos.
    // Fuera de ese modo la hoja no muestra nada nuevo.
    const edP = ed && base_ && base_.some(l => l.t !== 'blank');
    const tag = edP && e.lineas ? `<span class="edtag">editada${e.editado && e.editado.quien ? ' · ' + esc(e.editado.quien) : ''}</span>` : '';
    const nc = NO_CORTAR(p.cancion, labOf(e), imp) ? ' data-nc' : '';
    const sec = edP ? `<section class="parte edp" data-k="${k}"${nc} data-ac="${k}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Editar letra y acordes de ${esc(label || 'la parte')}${e.lineas ? ' (editada)' : ''}">` : `<section class="parte" data-k="${k}"${nc}>`;
    // Una parte de un solo renglón de acordes (Intro, Inter, Final) los muestra al lado del título; con 2 o más, abajo.
    // Con la flecha de cambio de tono no: los acordes van abajo, para no mezclarse con "↑ E (+½)" (pedido por el Dueño, v117).
    // v356: con 2 o más, si en el Word el primero va al lado del título (lado), también: los demás, debajo del primer acorde. La impresión no cambia.
    // v361: los renglones de melodía no cuentan; van debajo, desde el primero en adelante (resto), con sus acordes encima.
    const lsA = ls.filter(l => !melodia(l.v)), juntos = lsA.length === 1 && (ls.length > 1 || L.length === 1) || !imp && ls.length > 1 && !!ls[0].lado;
    if (label && !ind && juntos && lsA.length && !melodia(ls[0].v) && lsA.every(l => (l.t === 'ch' || (l.t === 'mix' && l.at == null)) && !indicacion(l.v))) {
      const k = ls.findIndex(l => melodia(l.v)), z = k < 0 ? ls.length : k, ac = k > 0 && sobreMel(ls[k - 1], ls[k]), al = ls.slice(0, ac ? z - 1 : z), resto = ls.slice(z);
      const cab = al.length ? `<div class="sec inl"><span>${corch(label)}</span>${ind}<span class="${al.some(l => l.t === 'mix') ? 'mix' : 'ch'}">${al.map(l => conSube(esc(textoCh(l)))).filter(Boolean).join('\n')}</span></div>` : '';
      const [m1, ...mas] = resto.map((l, i, a) => i ? line(l, a[i + 1], a[i - 1]) : melH(l, ac, al.length ? '' : corch(label)));
      return `${sep}${sec}${cab || m1}${dinB}${tag}${cab && m1 || ''}${mas.join('')}</section>`;
    }
    // Variantes (Músico, en una reunión): el nombre de la parte es un chip para elegir otra ("es el Coro 2"). No en modo edición.
    const nv = vari && !ed && e.src != null && !e.nueva ? variantesDe(s, e.src).length : 0;
    const nomP = nv ? `<button type="button" class="varc" data-var="${k}" aria-haspopup="dialog" aria-label="${esc(label || 'Parte')}: elegir otra variante (hay ${nv})">${label ? corch(label) : 'Parte'} <span class="vart" aria-hidden="true">▾</span></button>` : label ? `<span>${corch(label)}</span>` : '';
    const head = label || ind || acl || nv ? `<div class="sec${acl ? ' cacl' : ind ? ' inl' : ''}">${acl ? `<span class="tit">${nomP}${ind}${dinT}</span>` : nomP + ind + dinT}${aclH}</div>` : '';
    return `${sep}${L.length ? sec : sec.replace('class="parte', 'class="parte solo')}${head}${dinB}${tag}${L.join('')}</section>`;
  })(p, k)).join('') + dlH(item.dinFin);
  return { rows, kd, info, arr: R.arr };
}

/** HTML de la pantalla de una canción (v: { song, mode, shift, ctx, editAc }); atras: la flecha de arriba. */
function hojaHTML(v, atras = back()) {
  autoSalir();   // fase 6: la canción siguiente (o anterior) se dibuja sin pasar por render()
  const { song: s, mode, shift, ctx } = v, mus = mode === 'm';
  const c = ctx && ctx.item;
  const item = c ? conDelta(c, shift - shiftTo(s, c.tono)) : { id: rid(s), tono: keyAt(s, shift), arr: defArr(s) };
  // Variantes: solo en Músico dentro de una reunión, si el orden difiere del Word o es un medley.
  const vari = !!(mus && c && (c.tipo === 'medley' || ((c.arr || []).length && !mismoOrden(s, c.arr))));
  // Acordes compartidos: en Músico, dentro de una reunión, el ✎ junto al nombre de la canción abre el modo edición
  // (vale solo para esta canción de esta reunión: al pasar a otra, se sale).
  const puedeEd = !!(mus && c && ctx.ses), claveEd = puedeEd ? ctx.ses.id + '#' + ctx.i : '';
  // Editar la canción desde la lista (v143, pedido por el Dueño): en Cantante y Músico (v223), con una cuenta iniciada y si la canción tiene Word.
  // Los cambios se juntan acá (v.edW: { bloque: líneas }) y al final se guardan en el Word (Dueño, Admin) o se sugieren (Usuario).
  const puedeW = !c && puedeEditarWord(s), claveW = 'w#' + s.id, edW = puedeW && v.editAc === claveW && !!v.edW;
  const ed = (puedeEd && v.editAc === claveEd) || edW;
  if (edW) item.arr = item.arr.map(e => { const b = contenidoDe(s, e.src), L = b && v.edW[b.id]; return L ? { ...e, lineas: L } : e; });
  const { rows, kd, info, arr: arrUsado } = sheetRows(item, mus, vari, ed);
  const nW = edW ? Object.keys(v.edW).length : 0;

  // Grupos (.grp) solo para cómo se ven: −½ · tono · +½ y A− · A+ van juntos. Todo en una fila, también a 360 px (v83).
  const ctl = (mus ? `<span class="grp"><button type="button" id="dn" aria-label="Bajar medio tono">−½</button>
      <span class="now" id="now" title="Tono actual" aria-live="polite">${esc(kd)}</span>
      <button type="button" id="up" aria-label="Subir medio tono">+½</button></span>
      <button type="button" id="orig" title="Volver al tono original"${(c ? difTeclado(shift - shOrig(s)) : shift !== shOrig(s)) ? '' : ' disabled'}>Orig.</button>
      <button type="button" id="not" title="Cambiar cifrado: C / Do / grados">${['C', 'Do', 'I'][P.not]}</button><span class="sp"></span>` : '<span class="sp"></span>')
    + `<span class="grp"><button type="button" id="sm" aria-label="Achicar letra">A−</button><button type="button" id="bg" aria-label="Agrandar letra">A+</button></span>
       <button type="button" id="sw" title="Ver en ${mus ? 'Cantante' : 'Músico'}">${mus ? ICON.mic : ICON.piano}<span class="sr">Ver en ${mus ? 'Cantante' : 'Músico'}</span></button>
       <button type="button" id="auto" class="autob${AUTO.id ? ' on' : ''}" aria-pressed="${!!AUTO.id}" aria-label="Desplazamiento automático">▶</button>
       <button type="button" id="libre" title="Pantalla libre" aria-label="Pantalla libre"${ed ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>`;

  const r = ctx && ctx.ses, i = ctx && ctx.i;
  let nav = '';
  if (r && i != null) {
    const Pv = r.canciones[vecino(r, i, -1)], Nx = r.canciones[vecino(r, i, 1)], t = c => esc(tituloItem(c));
    // Pie (v169, prototipo "App actual v2"): "2 de 3", anterior y siguiente con su tono en la reunión.
    const ok = r.canciones.map((x, k) => esNota(x) ? -1 : k).filter(k => k >= 0), pos = ok.indexOf(i) + 1;
    const tonoIt = c => { const k = c.tono || ((c.canciones || [])[0] || {}).tono; return k ? `<span class="snk">${esc(showKey(nomTono(c, k), P.not))}</span>` : ''; };
    const fl = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    nav = `<nav class="snav" aria-label="Canciones de la reunión">${Pv ? `<button type="button" id="pv" class="pv" aria-label="Anterior: ${t(Pv)}">${fl('M15 5l-7 7 7 7')}</button>` : '<button type="button" class="pv" disabled aria-label="No hay anterior">' + fl('M15 5l-7 7 7 7') + '</button>'}
      <span class="pos">${pos > 0 ? `${pos} de ${ok.length}` : ''}</span>
      ${Nx ? `<button type="button" id="nx" class="nx" aria-label="Siguiente: ${t(Nx)}"><b>${t(Nx)}</b>${tonoIt(Nx)}${fl('M9 6l6 6-6 6')}</button>`
           : `<button type="button" id="fin" class="nx"><b>Volver a la lista</b>${fl('M9 6l6 6-6 6')}</button>`}</nav>`;
  }
  const fin = '<div class="sheetend"><button type="button" id="pr">Imprimir o guardar PDF</button></div>';
  // Recuadro del tono en una reunión: "Reunión" si está en el tono del director; si se transportó, botón "↺ Volver a X".
  const shReu = c ? shiftTo(s, c.tono) : 0, enReu = !!c && shift === shReu, kReu = c ? showKey(nomTono(c), P.not) : '';
  // Encabezado: intérprete · BPM en un renglón (sin tono: lo dice el cuadro); ▶ Escuchar abajo; "Dirige X" abajo, solo si hay director.
  // v319: en una reunión que la hace en otro tono, también el original (si está cargado); si no entra, baja entero y sin el "·".
  const ton0 = c && !s.medley && difTeclado(shOrig(s) - shReu) ? String(s.tonoOriginal || '').split(/\s*[-→]\s*/)[0].trim() : '';
  const rm = renglonMeta(s, s.medley ? 'Medley' : '');
  const meta = (ton0 ? `<span class="mlin">${rm} <span class="mto">Tono Original: ${esc(showKey(ton0, P.not))}</span></span>` : rm) + '</p>' + lineaEscuchar(s)
    + (ctx && ctx.quien ? `<p class="meta"><b>Dirige ${esc(ctx.quien)}</b>` : '<p hidden>');
  // v136 (el Dueño): al bajar en la canción, la flecha de volver queda flotando arriba (sin subir hasta el tope).
  const flot = atras ? atras.replace('class="back"', 'class="back flot" id="volverf" hidden') : '';
  const html = `${atras}${flot}
  <article class="sheet">
    <header class="songhead"><div><h2 class="title">${esc(s.titulo)}${puedeEd || puedeW ? `<button type="button" class="edm${ed ? ' on' : ''}" id="edm" aria-pressed="${ed}" aria-label="${ed ? 'Salir del modo edición' : 'Editar letra y acordes'}" title="Editar letra y acordes">✎</button>` : ''}</h2><p class="meta">${meta}</p>${s.estado === 'nueva' ? `<p class="meta nueva-m"><span class="nueva">Nueva · sin revisar</span>${mus && s.sinAcordes ? ' Sin acordes todavía.' : ''}</p>` : ''}</div>
      ${!mus ? '' : !c ? stamp(kd, shift !== shOrig(s) ? 'Ahora' : 'Tono') : enReu ? stamp(kd, 'Reunión')
        : `<button type="button" class="stamp volver" id="vreu" aria-label="Leés en ${esc(kd)}: transportá el teclado ${esc(enTonos(difTeclado(shReu - shift)))} y suena en ${esc(kReu)}. Tocá para volver al tono de la reunión"><span class="stamp-k">${esc(kd)}</span><span class="stamp-l">${esc(enTonos(difTeclado(shReu - shift)))} → ${esc(kReu)}</span></button>`}</header>
    <div class="ctl ctl-c" role="toolbar" aria-label="Controles">${ctl}</div>
    ${edW ? `<div class="edbar edw" role="status"><span><b>Editar la canción</b>${nW ? `${nW === 1 ? 'Cambiaste 1 parte' : `Cambiaste ${nW} partes`}. Podés seguir tocando otras.` : 'Tocá una parte para cambiar letra y acordes.'}</span>
      <span class="edbt"><button type="button" class="neutro" id="edx">Cancelar</button><button type="button" class="primary" id="edok">${!nW ? 'Listo' : esAdmin() ? 'Guardar en el Word' : 'Sugerir cambio'}</button></span></div><div id="edz"></div>`
      : ed ? '<div class="edbar" role="status"><span><b>Modo edición</b>Tocá una parte para cambiar letra y acordes.</span><button type="button" class="primary" id="edok">Listo</button></div>' : ''}
    <div class="lines ${mus ? '' : 'singer'}${ed ? ' editando' : ''}">${rows}</div>
    ${fin}
  </article>${nav}`;
  return { html, s, mus, c, item, vari, puedeEd, claveEd, ed, info, arrUsado, r, i, shReu, kd, puedeW, claveW, edW, nW };
}

function drawSheet(anim) {
  const shift = view.shift;
  const selloViejo = anim && !reduced() ? $('.stamp') : null, selloRect = selloViejo?.getBoundingClientRect();
  const { html, s, mus, c, item, vari, puedeEd, claveEd, ed, info, arrUsado, r, i, shReu, kd, puedeW, claveW, edW, nW } = hojaHTML(view);
  app.innerHTML = html;
  TOPE = mus ? fitSheet() : fitSinger();
  anchorMixes();
  // Transportar: los acordes que se ven cambian con un fundido rápido.
  if (anim && !reduced()) {
    cruzarSello(selloViejo, selloRect, $('.stamp'), anim);
    fundirVisibles($$(ACORDES), [{ opacity: .25 }, { opacity: 1 }]);
  }

  const keep = f => () => { const y = scrollY; f(); scrollTo(0, y); };
  if (mus) {
    const mover = (sh, a) => { view.shift = sh; if (r && c) tonoCambiar(tonoPropioK(r, c), difTeclado(sh - shReu)); drawSheet(a); };
    $('#dn').onclick = keep(() => mover(view.shift - 1, -1));
    $('#up').onclick = keep(() => mover(view.shift + 1, 1));
    $('#orig').onclick = keep(() => mover(shOrig(s), 1));
    if ($('#vreu')) $('#vreu').onclick = keep(() => mover(shReu, 1));
    $('#not').onclick = keep(() => { P.not = (P.not + 1) % 3; savePrefs(); drawSheet(); });
  }
  const tam = d => keep(() => { const t = TOPE; if (!t) return; const v = Math.max(t.lo, Math.min(t.hi, t.ef + d)); if (v === t.ef) return;
    if (enLibre()) libreTam(v); else { if (mus) P.adj = v; else P.sadj = v; savePrefs(); } drawSheet(); });
  $('#sm').onclick = tam(-1);
  $('#bg').onclick = tam(1);
  $('#auto').onclick = () => AUTO.id ? autoParar(true) : autoPrender(s.id);   // v196: prende o cierra (pausa: en la barra / pastilla)
  if (AUTO.id) autoPintar();
  $('#libre').onclick = libreEntrar;
  marcarAncha();
  if (LIBRE.sigue) { LIBRE.sigue = false; autoPrender(s.id); }
  $('#sw').onclick = () => {
    view.mode = mus ? 'c' : 'm';
    if (r) { P.modos[r.id] = view.mode; savePrefs(); } else replaceHash(`#/cancion/${s.id}/${view.mode}`);
    morphModo(() => drawSheet(), !mus);
  };
  $('#pr').onclick = () => { const dif = c ? difTeclado(shReu - shift) : 0;
    imprimirPdf({ canciones: [item.tipo === 'medley' ? item : Object.assign({}, item, { id: s.id, extra: dif ? enTonos(dif) : '' })], nombre: `${s.titulo} [${kd}]`, modo: mus ? 'm' : 'c' },
      () => imprimir(hojaImpresa(item, mus, '', dif), `${s.titulo} [${kd}]`, r ? encabezadoSes(r) : '')); };
  if (vari) $$('[data-var]').forEach(b => b.onclick = () => hojaVariante(r, i, +b.dataset.var));
  if (puedeEd) {
    const modo = on => { view.editAc = on ? claveEd : null; const y = scrollY; drawSheet(); scrollTo(0, y); if (!on) $('#edm')?.focus({ preventScroll: true }); };
    $('#edm').onclick = () => modo(!ed);
    if (ed) {
      $('#edok').onclick = () => modo(false);
      $$('[data-ac]').forEach(b => {
        const abrir = () => hojaAcordes(r, i, +b.dataset.ac, info[+b.dataset.ac], arrUsado);
        b.onclick = abrir;
        b.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } };
      });
    }
  }
  if (puedeW) {
    const redib = () => { const y = scrollY; drawSheet(); scrollTo(0, y); };
    const salir = () => { view.editAc = null; view.edW = null; redib(); $('#edm')?.focus({ preventScroll: true }); };
    // EDITAR = CARGAR (08-12-2026, el Dueño): el ✎ abre el editor de la carga (agregar, renombrar, mover y sacar partes,
    // y qué renglón es título, acordes o letra), con la canción ya reconocida. Guardar sigue las reglas de siempre.
    $('#edm').onclick = () => { if (edW) return $('#edx').click(); editarConCarga(s); };
    if (edW) {
      $('#edx').onclick = () => {
        if (!nW) return salir();
        const z = $('#edz'); z.innerHTML = confirmHTML('¿Descartar los cambios que hiciste?', 'Sí, descartar', true); abrirAviso(z);
        z.querySelector('#n').onclick = () => cerrarAviso(z); z.querySelector('#y').onclick = salir;
      };
      $('#edok').onclick = () => nW ? guardarEdicion(s) : salir();
      $$('[data-ac]').forEach(b => {
        const abrir = () => hojaParteW(s, +b.dataset.ac, info[+b.dataset.ac], arrUsado);
        b.onclick = abrir;
        b.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } };
      });
    }
  }
  if (r) {
    const ir = d => { const h = `#/reunion/${r.id}/${vecino(r, i, d)}`, dir = d < 0 ? 'back' : 'fwd';
      if (!enLibre()) return go(h, dir);
      LIBRE.sigue = AUTO.on; NAVDIR = dir; replaceHash(h); render(); };   // v337: sin salir de Pantalla libre; el desplazamiento sigue en la nueva
    $('#pv') && ($('#pv').onclick = () => ir(-1));
    $('#nx') && ($('#nx').onclick = () => ir(1));
    $('#fin') && ($('#fin').onclick = () => go(`#/reunion/${r.id}`, 'back'));
  }
}

// v353: otra persona cambió los acordes de la misma parte mientras se editaba. Se guardan sin nombre: no se puede decir quién.
const verParte = e => e.v || e.editado?.fecha || e.variante?.fecha || '';
const firmaParte = x => JSON.stringify([x.parte.src, x.parte.lineas || null]);
/** Muestra cómo quedó la parte del otro → ¿sobrescribir? visto: lo que ya se aceptó pisar (las demás veces que aparece esa parte). */
function avisoParte(r, c, i, k, x, visto) {
  if (firmaParte(x) === visto) return Promise.resolve(true);
  const { lineas, variante, ...e } = c.arr[k], box = document.createElement('div'); box.innerHTML = sheetRows({ ...c, arr: c.arr.map((p, j) => j === k ? { ...e, ...x.parte } : p) }, true).rows;
  const sec = box.querySelector(`section[data-k="${k}"]`);
  return new Promise(ok => { preguntarHoja('Alguien cambió estos acordes', 'Cancelar', 'Sobrescribir', () => ok(true), () => ok(false), `<p>Así quedaron mientras editabas:</p><div class="acpv"><div class="lines wrap">${sec ? sec.outerHTML : ''}</div></div>`);
    fixChords(document.querySelector('body > .tsheetw:last-child .acpv .lines')); });
}
/**
 * Hoja para que el músico elija otra variante de una parte (sin clave). El cambio queda en el arreglo de la reunión,
 * con su nombre, y lo ven todos los dispositivos.
 */
function hojaVariante(r, i, k) {
  const c = r.canciones[i], e = c && c.arr[k]; if (!e) return;
  const s = songBy(c.tipo === 'medley' ? e.cancion : c.id); if (!s) return;
  const V = variantesDe(s, e.src); if (!V.length) return;
  // Acordes de cada variante desde el primero en que se diferencian (así se reconoce cuál es).
  const acs = b => [].concat(...b.lines.map(l => l.t === 'pair' ? l.segs.map(y => y[0]).filter(Boolean) : l.t === 'ch' || l.t === 'mix' ? l.v.split(/\s+/).filter(Boolean) : []));
  const AC = V.map(acs); let n0 = 0; while (n0 < AC[0].length && AC.every(a => a[n0] === AC[0][n0])) n0++;
  const primerAcorde = b => { const a = AC[V.indexOf(b)]; return a.length ? (n0 ? '… ' : '') + a.slice(n0, n0 + 6).join(' ') + (a.length > n0 + 6 ? ' …' : '') : ''; };
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="vh-t"><div class="bar"></div>
    <h3 id="vh-t">¿Qué ${esc(labOf(e) || 'parte')} es?</h3><p data-1r>Otros acordes. Cambia para todos.</p>
    <div class="vars">${V.map(b => `<button type="button" data-vs="${b.id}" aria-pressed="${b.id === e.src}"><b>${esc(b.label || '(inicio)')}</b><small>${esc(primerAcorde(b)) || 'sin acordes'}</small></button>`).join('')}</div>
    <button type="button" class="ok">Cancelar</button></div>`;
  app.append(w);
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); const b = $(`[data-var="${k}"]`); if (b) b.focus({ preventScroll: true, focusVisible: false }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok').onclick = cerrar;
  w.querySelectorAll('[data-vs]').forEach(b => b.onclick = async () => {
    const src = +b.dataset.vs; if (src === e.src) return cerrar();
    const nb = blocksOf(s)[src], antes = { src: e.src, label: e.label, variante: e.variante };
    // Se ve enseguida; si el servidor no lo guarda, vuelve como estaba.
    const de = e.variante ? e.variante.de : e.src; let ver = verParte(e);
    e.src = src; e.label = nb.label; if (src === de) delete e.variante; else e.variante = { de, fecha: new Date().toISOString() };
    cerrarHoja(w); document.removeEventListener('keydown', tecla); const y = scrollY; drawSheet(); scrollTo(0, y);
    try { let p, visto = null;
      while ((p = await ds.elegirVariante({ id: r.id, i, k, item: c.pid, parte: e.pid, src, label: nb.label, ver })) && p.choque) {
        if (await avisoParte(r, c, i, k, p, visto)) { visto = firmaParte(p); ver = p.v; } else { p = p.parte; break; } }   // Cancelar: queda la del otro
      if (p) { e.v = p.v; if (p.lineas) e.lineas = p.lineas; else delete e.lineas; e.cambios = p.cambios; if (p.editado) e.editado = p.editado; else delete e.editado; e.src = p.src; e.label = p.label; if (p.variante) e.variante = p.variante; else delete e.variante; const y1 = scrollY; drawSheet(); scrollTo(0, y1); } listo(); }
    catch (x) { Object.assign(e, antes); if (!antes.variante) delete e.variante; const y2 = scrollY; drawSheet(); scrollTo(0, y2); toastError(x.message || 'No se pudo guardar.'); }
  });
  (w.querySelector('[aria-pressed="true"]') || w.querySelector('.ok')).focus({ preventScroll: true });
  abrirHoja(w);
}

/**
 * Acordes de una parte del arreglo (Músico, sin clave; SPEC §7 "Arreglo compartido"). Se editan en el tono en que
 * se toca, renglón por renglón, encima de la letra (que no se toca), y se guardan en el tono escrito.
 * También: historial de la parte y "Restaurar acordes" (versión base o como la última vez).
 */
const fechaHora = iso => { const d = new Date(iso); if (isNaN(d)) return '';
  const h = isoOf(d) === isoOf(new Date()) ? 'hoy' : fmt(isoOf(d)).slice(0, 5);
  return `${h} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** La misma parte (canción y bloque) en la última reunión anterior donde se tocó: { lineas, fecha } o null. */
function ultimaVezParte(r, c, e) {
  const id = c.tipo === 'medley' ? e.cancion : c.id;
  const prev = SES.filter(x => x !== r && !x.borrada && x.fecha && x.fecha < r.fecha).sort((a, b) => b.fecha.localeCompare(a.fecha));
  for (const x of prev) for (const it of x.canciones || []) {
    if (!(it.tipo === 'medley' ? (it.canciones || []).some(y => y.id === id) : it.id === id)) continue;
    const p = (it.arr || []).find(q => (it.tipo === 'medley' ? q.cancion === id : true) && q.src === e.src && !q.nueva);
    return { lineas: p && p.lineas || null, fecha: x.fecha };
  }
  return null;
}
/** Última vez que se tocó la canción sola (no en medley), en una reunión anterior: { r, it } o null. */
function ultimaVezItem(r, id) {
  const prev = SES.filter(x => x !== r && x.id !== r.id && !x.borrada && x.fecha && x.fecha < r.fecha).sort((a, b) => b.fecha.localeCompare(a.fecha));
  for (const x of prev) { const it = (x.canciones || []).find(c => c.tipo !== 'medley' && c.id === id); if (it) return { r: x, it }; }
  return null;
}
/** Hoja al agregar una canción que ya se tocó: "Como la última vez" o "Versión base". */
function hojaComoUltima(s, ult, base, agregar, tono) {
  const { r: x, it } = ult;
  // Copia del arreglo: partes, orden, xN, tonos, "mostrar", partes nuevas y acordes editados (sin pids ni historial).
  const copia = { id: rid(s), tono: it.tono || base.tono, quien: base.quien, desde: x.id + '#' + (it.pid || ''),
    arr: ((it.arr || []).length ? it.arr : defArr(s)).map(p => {
      const o = { label: p.label, rep: p.rep }; if (p.nueva) o.nueva = true; else o.src = p.src;
      ['tono', 'mostrar', 'lineas'].forEach(kk => { if (p[kk] != null && p[kk] !== false) o[kk] = p[kk]; });
      return o;
    }) };
  if (it.modulante != null) copia.modulante = it.modulante;
  if (tono && copia.tono !== tono) cambiarInicio(copia, tono);   // tono sugerido por la persona que dirige
  let sec = ''; try { sec = tonosDelItem(copia, { [s.id]: s }).secuencias[0].tonos.join('→'); } catch (e) { sec = copia.tono; }
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="cu-t"><div class="bar"></div>
    <h3 id="cu-t">${esc(s.titulo)}</h3><p>¿Cómo la agregás?</p>
    <div class="vars"><button type="button" data-cu="u"><b>Como la última vez</b><small>${esc(nombreSes(x))}${it.quien ? ' · dirigió ' + esc(it.quien) : ''} · ${esc(escrito(s, sec))}</small></button>
      <button type="button" data-cu="b"><b>Versión base</b><small>Como está en la carpeta, en ${esc(escrito(s, base.tono))}</small></button></div>
    <button type="button" class="ok">Cancelar</button></div>`;
  app.append(w);
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok').onclick = cerrar;
  w.querySelectorAll('[data-cu]').forEach(b => b.onclick = () => { cerrar(); agregar(b.dataset.cu === 'u' ? copia : base); });
  w.querySelector('[data-cu]').focus({ preventScroll: true });
  abrirHoja(w);
}

/** Para editar una parte: [escrito → tocado (cifrado americano, con el nombre del tono de la ficha), tocado → escrito]. */
const idaYVuelta = (inf, nm) => { const e = inf.escr || 'C', sh = inf.sh || 0, t = nm(sh ? tonoMas(e, sh) : e);
  return [transposer({ tono: e }, sh, 0, nm), transposer({ tono: t }, -sh, 0, sh || t === e ? undefined : () => e)]; };
function hojaAcordes(r, i, k, inf, arrUsado) {
  const c = r.canciones[i]; if (!c || !inf) return;
  const e0 = (c.arr || []).length ? c.arr[k] : arrUsado[k]; if (!e0) return;
  const nm = k => nomTono(c, k), [TD, TB] = idaYVuelta(inf, nm);
  const ac = X => X.chord;
  const ln = X => (v, mix) => X.line(v, mix);
  const texto0 = lineasATexto(inf.lines, ac(TD), ln(TD));
  const conPuente = inf.lines.some(l => l.puente);
  // La misma parte en todo el arreglo (Coro que vuelve): el cambio va a todas sus apariciones.
  const arrA = (c.arr || []).length ? c.arr : arrUsado;
  const mismas = arrA.map((x, j) => j).filter(j => j === k || (!e0.nueva && !arrA[j].nueva && arrA[j].src === e0.src && (arrA[j].cancion || null) === (e0.cancion || null)));
  const nombre = labOf(e0) || 'la parte', ult = ultimaVezParte(r, c, e0);
  const igualA = L => JSON.stringify(L || null) === JSON.stringify(e0.lineas || null);
  // Versiones anteriores: solo las que quedaron al guardar un cambio (la actual está en el cuadro).
  const prev = (e0.cambios || []).filter(h => !igualA(h.lineas));
  const nomV = h => h.lineas ? 'Editada' : 'Versión base';
  const filas = Math.min(18, Math.max(6, texto0.split('\n').length + 1));
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet acsheet" role="dialog" aria-modal="true" aria-labelledby="ah-t"><div class="bar"></div>
    <h3 id="ah-t">${esc(nombre)}</h3>
    <p><span data-1r="S">En ${esc(nm(inf.tono || ''))}. Solo en esta reunión, para todos.</span>${mismas.length > 1 ? ` Cambia las ${mismas.length} veces que aparece.` : ''}${P.not ? ' Acordes en cifrado americano (C, D, E…).' : ''}</p>
    <textarea class="actx" id="ac-t" rows="${filas}" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Letra y acordes de ${esc(nombre)}">${esc(texto0)}</textarea>
    <div id="ac-pv" hidden><h4>Vista previa</h4><div class="acpv"></div><ul class="acav" id="ac-av"></ul></div>
    <p class="err" id="ac-err" hidden></p>
    <div class="acbt"><button type="button" class="neutro" id="ac-x">Cancelar</button><button type="button" class="primary" id="ac-ok">Vista previa</button></div>
    ${(e0.lineas && !e0.nueva) || (ult && !igualA(ult.lineas)) ? `<h4>Restaurar</h4><div class="acr">
      ${e0.lineas && !e0.nueva ? '<button type="button" data-rs="base">Versión base</button>' : ''}
      ${ult && !igualA(ult.lineas) ? `<button type="button" data-rs="ult">Como la última vez (${esc(fmt(ult.fecha).slice(0, 5))})</button>` : ''}</div>` : ''}
    ${prev.length ? `<details class="ach"><summary>Versiones anteriores (${prev.length})</summary><ul>${prev.map((h, n) => `<li><span>${nomV(h)}${h.fecha ? ' · ' + esc(fechaHora(h.fecha)) : ''}</span><button type="button" data-hi="${n}">Restaurar</button></li>`).join('')}</ul></details>` : ''}
    </div>`;
  app.append(w);
  const q = x => w.querySelector(x), err = q('#ac-err'), tx = q('#ac-t'), ok = q('#ac-ok'), pv = q('#ac-pv');
  const fallo = m => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); const b = $(`[data-ac="${k}"]`); if (b) b.focus({ preventScroll: true, focusVisible: false }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  q('.veil').onclick = cerrar; q('#ac-x').onclick = cerrar;

  const guardar = async (lineas, btn) => {
    const sinArr = !(c.arr || []).length;
    // Ítem en el orden original: el arreglo base con pids (igual que el motor) para poder guardar una parte.
    if (sinArr) c.arr = arrUsado.map((x, j) => ({ ...x, pid: c.pid + 'p' + j }));
    w.querySelectorAll('button,textarea').forEach(b => b.disabled = true); if (btn) btn.textContent = 'Guardando…';
    const otraVez = () => { if (sinArr && !mismas.some(j => c.arr[j].editado)) c.arr = [];
      w.querySelectorAll('button,textarea').forEach(b => b.disabled = false); if (btn) btn.textContent = btn.dataset.t || btn.textContent; };
    try {
      let visto = null;
      for (const j of mismas) {
        const e = c.arr[j]; let p, ver = verParte(e);
        while ((p = await ds.editarAcordes({ id: r.id, i, k: j, item: c.pid, parte: e.pid, lineas, base: c.arr, ver })).choque) {
          if (!await avisoParte(r, c, i, j, p, visto)) return otraVez();   // Cancelar: sigue en la hoja con lo escrito
          visto = firmaParte(p); ver = p.v; }
        if (p.lineas) e.lineas = p.lineas; else delete e.lineas;
        e.cambios = p.cambios; e.editado = p.editado; if (p.v) e.v = p.v;
      }
      cerrar(); const y = scrollY; drawSheet(); scrollTo(0, y);
      toast(lineas ? 'Cambios guardados.' : 'Volvió a la versión base.'); listo();
    } catch (x) {
      otraVez(); fallo(x.message || 'No se pudo guardar.');
    }
  };
  // Primer toque: vista previa (como se verá en la hoja) y avisos. Segundo: guardar. Si se vuelve a escribir, otra vez vista previa.
  let listo = null;
  tx.oninput = () => { if (listo) { listo = null; pv.hidden = true; ok.textContent = 'Vista previa'; } err.hidden = true; };
  ok.onclick = () => {
    if (listo) return guardar(listo, ok);
    if (tx.value.replace(/\s+$/gm, '').trim() === texto0.replace(/\s+$/gm, '').trim()) { cerrar(); toast('No cambiaste nada.'); return; }
    const { lineas, avisos } = textoALineas(tx.value, ac(TB), ln(TB), conPuente);
    if (!lineas.length) { fallo('La parte quedó vacía.'); return; }
    conLado(inf.lines, lineas);
    // Vista previa: la canción entera con el cambio, y se muestra solo esta parte.
    const it = { ...c, arr: arrA.map((x, j) => mismas.includes(j) ? { ...x, lineas } : x) };
    const box = document.createElement('div'); box.innerHTML = sheetRows(it, true).rows;
    const sec = box.querySelector(`section[data-k="${k}"]`);
    q('.acpv').innerHTML = `<div class="lines wrap">${sec ? sec.outerHTML : ''}</div>`;
    q('#ac-av').innerHTML = avisos.map(a => `<li>${esc(a)}</li>`).join('');
    pv.hidden = false; fixChords(q('.acpv .lines')); listo = lineas; ok.dataset.t = ok.textContent = 'Guardar';
    pv.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  };
  w.querySelectorAll('[data-rs]').forEach(b => { b.dataset.t = b.textContent; b.onclick = () => guardar(b.dataset.rs === 'ult' ? ult.lineas : null, b); });
  w.querySelectorAll('[data-hi]').forEach(b => { b.dataset.t = b.textContent; b.onclick = () => guardar(prev[+b.dataset.hi].lineas, b); });
  tx.focus({ preventScroll: true });
  abrirHoja(w);
}

// ---------- Editar la canción desde la lista (v143) ----------
/** Con una cuenta iniciada (cualquier rol) y si la canción viene de un Word de "Letra y Acordes". */
const puedeEditarWord = s => !DEMO && !!ADMIN && !!ADMIN.rol && ADMIN.exp * 1000 > Date.now() + 60000 && !s.medley && /\.docx$/i.test(s.fuente || '');
/** La canción entera con las partes cambiadas (en el tono del Word), para mandar al motor. */
function lineasConCambios(s, C) {
  const B = blocksOf(s), pre = !!B[0] && !B[0].sec, out = [];
  const ini = L => { let c = 0; while (c < L.length && L[c].t === 'blank') c++; return c; };
  const fin = L => { let c = 0; for (let j = L.length - 1; j >= 0 && L[j].t === 'blank'; j--) c++; return c; };
  let k = -1, grupo = [];
  // Las líneas de cada parte, o las cambiadas; los renglones en blanco del principio y del final se conservan.
  const volcar = () => {
    const b = k < 0 ? (pre ? B[0] : null) : B[k + (pre ? 1 : 0)], L = b && C[b.id];
    if (!L) grupo.forEach(l => out.push(l));
    else {
      for (let j = ini(grupo) - ini(L); j > 0; j--) out.push({ t: 'blank' });
      L.forEach(l => out.push(l));
      for (let j = fin(grupo) - fin(L); j > 0; j--) out.push({ t: 'blank' });
    }
    grupo = [];
  };
  s.lineas.forEach(l => { if (l.t === 'sec') { volcar(); k++; out.push({ t: 'sec', v: l.v, ...(l.mod ? { mod: l.mod } : {}) }); } else grupo.push(l); });
  volcar();
  return out;
}
/** Hoja para cambiar letra y acordes de una parte (como en la reunión). El cambio queda pendiente hasta guardar o sugerir. */
function hojaParteW(s, k, inf, arr) {
  const e0 = arr[k], b = e0 && contenidoDe(s, e0.src); if (!b || !inf) return;
  const nm = k => escrito(s, k), [TD, TB] = idaYVuelta(inf, nm);
  const ac = X => X.chord, ln = X => (v, mix) => X.line(v, mix);
  const texto0 = lineasATexto(inf.lines, ac(TD), ln(TD)), conPuente = b.lines.some(l => l.puente);
  const mismas = arr.map((x, j) => j).filter(j => { const o = contenidoDe(s, arr[j].src); return o && o.id === b.id; });
  const nombre = labOf(e0) || 'la parte', cambiada = !!view.edW[b.id];
  const filas = Math.min(18, Math.max(6, texto0.split('\n').length + 1));
  const w = document.createElement('div'); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet acsheet" role="dialog" aria-modal="true" aria-labelledby="ah-t"><div class="bar"></div>
    <h3 id="ah-t">${esc(nombre)}</h3>
    <p>En ${esc(nm(inf.tono || ''))}, como en el Word: acordes arriba de la letra.${mismas.length > 1 ? ` Cambia las ${mismas.length} veces que aparece.` : ''}${P.not ? ' Acordes en cifrado americano (C, D, E…).' : ''}</p>
    <textarea class="actx" id="ac-t" rows="${filas}" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Letra y acordes de ${esc(nombre)}">${esc(texto0)}</textarea>
    <div id="ac-pv" hidden><h4>Vista previa</h4><div class="acpv"></div><ul class="acav" id="ac-av"></ul></div>
    <p class="err" id="ac-err" hidden></p>
    <div class="acbt"><button type="button" class="neutro" id="ac-x">Cancelar</button><button type="button" class="primary" id="ac-ok">Vista previa</button></div>
    ${cambiada ? '<h4>Restaurar</h4><div class="acr"><button type="button" id="ac-rs">Como está en el Word</button></div>' : ''}
    </div>`;
  app.append(w);
  const q = x => w.querySelector(x), err = q('#ac-err'), tx = q('#ac-t'), ok = q('#ac-ok'), pv = q('#ac-pv');
  const fallo = m => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); const x = $(`[data-ac="${k}"]`); if (x) x.focus({ preventScroll: true, focusVisible: false }); };
  const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tecla);
  q('.veil').onclick = cerrar; q('#ac-x').onclick = cerrar;
  const poner = L => { if (L) view.edW[b.id] = L; else delete view.edW[b.id]; cerrar(); const y = scrollY; drawSheet(); scrollTo(0, y); };
  if (q('#ac-rs')) q('#ac-rs').onclick = () => poner(null);
  let listo = null;
  tx.oninput = () => { if (listo) { listo = null; pv.hidden = true; ok.textContent = 'Vista previa'; } err.hidden = true; };
  ok.onclick = () => {
    if (listo) return poner(listo);
    if (tx.value.replace(/\s+$/gm, '').trim() === texto0.replace(/\s+$/gm, '').trim()) { cerrar(); toast('No cambiaste nada.'); return; }
    const { lineas, avisos } = textoALineas(tx.value, ac(TB), ln(TB), conPuente);
    if (!lineas.some(l => l.t !== 'blank')) { fallo('La parte quedó vacía.'); return; }
    conLado(inf.lines, lineas);
    const it = { id: rid(s), tono: keyAt(s, view.shift), arr: arr.map((x, j) => mismas.includes(j) ? { ...x, lineas } : x) };
    const box = document.createElement('div'); box.innerHTML = sheetRows(it, true).rows;
    const sec = box.querySelector(`section[data-k="${k}"]`);
    q('.acpv').innerHTML = `<div class="lines wrap">${sec ? sec.outerHTML : ''}</div>`;
    q('#ac-av').innerHTML = avisos.map(a => `<li>${esc(a)}</li>`).join('');
    pv.hidden = false; fixChords(q('.acpv .lines')); listo = lineas; ok.textContent = 'Aplicar';
    pv.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  };
  tx.focus({ preventScroll: true });
  abrirHoja(w);
}
/** Editar una canción con el editor de la carga: la canción pasa a texto como en los Word y se reconoce sola. */
const corrigeCancion = s => abrirCorrige({ edita: s.id, datos: { titulo: s.titulo || '', interprete: s.interprete || '', tono: s.tono || '', bpm: s.bpm ? String(s.bpm) : '', link: '' },
    partes: [], modo: 'm', forma: 'pegar', reconocido: false, deTexto: !!s.deTexto,
    // v245: cargada desde la app → el texto pegado tal cual (lo guarda el motor); si no, la canción pasada a texto.
    pegado: typeof s.pegado === 'string' ? s.pegado : lineasATexto(s.lineas, c => c, l => l).replace(/^\s*\n+/, '').replace(/\s+$/, '') });
function editarConCarga(s) { CORRIGE = corrigeCancion(s); go('#/canciones/corregir'); }
/** Guardar en el Word (Dueño y Administrador; el Dueño recibe un aviso si fue un Administrador) o sugerir el cambio (Usuario). */
function guardarEdicion(s) {
  const z = $('#edz'), adm = esAdmin(), n = Object.keys(view.edW).length, cw = cambiosAlGuardar(lineasConCambios(s, view.edW));
  z.innerHTML = adm ? confirmHTML(`<span data-1r="Q">¿Guardar ${n === 1 ? 'el cambio' : `los ${n} cambios`} en el Word?</span>${cw.length ? ' Ojo, el Word cambia además en: ' + cw.join(' ') : ''}`, 'Sí, guardar')
    : `<div class="askf confirm" role="alertdialog" aria-label="Sugerir cambio"><p class="cq" data-1r>La revisa un administrador</p>
      <label class="acn">Comentario (opcional)<textarea autocomplete="off" id="sgn" rows="2" maxlength="300" placeholder="Por ejemplo: en el coro el acorde es Em"></textarea></label>
      <div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="primary" id="y">Sugerir cambio</button></div></div>`;
  abrirAviso(z);
  const err = m => { let e = z.querySelector('.err'); if (!e) { e = document.createElement('p'); e.className = 'err'; e.setAttribute('role', 'alert'); z.querySelector('.askf').append(e); } e.textContent = m; };
  z.querySelector('#n').onclick = () => cerrarAviso(z);
  z.querySelector('#y').onclick = async ev => {
    const bt = ev.target, t0 = bt.textContent; bt.disabled = true; bt.textContent = adm ? 'Guardando…' : 'Enviando…';
    try {
      const r = await ds.editarCancion(ADMIN.token, rid(s), lineasConCambios(s, view.edW), adm ? '' : ($('#sgn')?.value || ''), s.pegado !== undefined ? null : undefined);   // v245: ya no es lo pegado
      const hecho = confirmada(r); view.editAc = null; view.edW = null;
      if (hecho === 'word') { actualizarCancion(r); view.song = songBy(s.id) || s; toast('Guardado en el Word.'); }
      else toast(/*1r T*/'Sugerencia enviada');
      const y = scrollY; drawSheet(); scrollTo(0, y); listo();
    } catch (x) { bt.disabled = false; bt.textContent = t0; if (x.code === 'admin') setAdmin(null); err(x.message || 'No se pudo guardar.'); }
  };
  (z.querySelector('#sgn') || z.querySelector('#y')).focus({ preventScroll: true });
}

/** Al editar una parte cuyos acordes van al lado del título en el Word, siguen ahí (v356). */
const conLado = (antes, L) => { const p = (antes || []).find(l => l.t !== 'blank'), n = L.find(l => l.t !== 'blank');
  if (p && p.lado && n && (n.t === 'ch' || (n.t === 'mix' && n.at == null))) n.lado = true; };
function anchorMixes(raiz = app) {
  raiz.querySelectorAll('[data-anchor]').forEach(m => {
    const p = m.previousElementSibling; if (!p) return;
    // v220: la letra de arriba sin los acordes (<b>); el ancla es la letra desde la columna donde cae (la última vez que aparece).
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, { acceptNode: x => x.parentElement.closest('b') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const N = []; let txt = '', n;
    while ((n = w.nextNode())) { N.push([n, txt.length]); txt += n.textContent; }
    const norm = x => x.replace(/\s+/g, ' '), a = norm(m.dataset.anchor).trim();
    let i = norm(txt).lastIndexOf(a); if (i < 0) i = norm(txt).indexOf(a.slice(0, 3)); if (i < 0) return;
    // norm no cambia largos salvo espacios seguidos: se busca el carácter i en el texto original.
    let k = 0, q = 0; while (q < i && k < txt.length) { if (!(/\s/.test(txt[k]) && /\s/.test(txt[k + 1] || ''))) q++; k++; }
    const nd = N.filter(x => x[1] <= k).pop(); if (!nd) return;
    const rg = document.createRange(), off = Math.min(k - nd[1], nd[0].textContent.length - 1); rg.setStart(nd[0], off); rg.setEnd(nd[0], off + 1);
    m.style.paddingLeft = Math.max(0, rg.getBoundingClientRect().left - p.getBoundingClientRect().left) + 'px';
  });
}

// Separa acordes que chocan. La letra nunca se toca (v356, el Dueño): se corre solo el segundo acorde. Los que van después de la
// última letra se separan con un margen: ahí no hay letra que mover.
function fixChords(box) {
  const caja = box.getBoundingClientRect().left + box.clientWidth;
  box.querySelectorAll('.pair .salto').forEach(x => x.remove());
  box.querySelectorAll('.pair').forEach(p => {
    const sgs = [...p.querySelectorAll('.sg')], fin = sgs.reduce((u, s, k) => s.querySelector(':scope > span').textContent.trim() ? k : u, -1);
    const correr = () => {
      sgs.forEach(s => { s.style.marginLeft = ''; s.querySelectorAll(':scope > b, :scope > i').forEach(b => b.removeAttribute('style')); });
      ['b', 'i'].forEach(tag => {   // v250: también los acordes de abajo (i)
        let prev = null;
        sgs.forEach((s, k) => {
          const b = s.querySelector(':scope > ' + tag); if (!b || !b.textContent) return;
          if (prev) {
            const a = prev.getBoundingClientRect(), c = b.getBoundingClientRect(), need = a.left + prev.scrollWidth + 6 - c.left;
            if (Math.abs(a.top - c.top) < 4 && need > 0) { if (k > fin) s.style.marginLeft = (parseFloat(s.style.marginLeft || 0) + need) + 'px'; else b.style.left = need + 'px'; }
          }
          prev = b;
        });
      });
    };
    correr(); if (getComputedStyle(p).flexWrap !== 'wrap') return;
    // Con la letra cortada entre palabras: un acorde que se sale del ancho baja con su palabra; si ya es la primera del renglón y
    // es una indicación larga, sigue en otro renglón.
    const x0 = p.getBoundingClientRect().left;
    for (let v = 0; v < 40; v++) {
      const b = [...p.querySelectorAll('.sg > b, .sg > i')].find(b => b.textContent && !b.style.width && b.getBoundingClientRect().left + b.scrollWidth > caja + 1); if (!b) break;
      const w = b.closest('.w');
      if (w.getBoundingClientRect().left > x0 + 2 && !w.previousElementSibling?.classList.contains('salto')) {
        const s = document.createElement('span'); s.className = 'salto'; w.before(s); correr(); continue; }
      const a = caja - b.getBoundingClientRect().left; if (!b.querySelector('.nota') || a < 60) break;
      b.style.whiteSpace = 'normal'; b.style.width = a + 'px'; b.style.marginRight = -a + 'px';
    }
  });
  filasSinAcordes(box);
}
// v250: con la letra cortada en varios renglones, uno que no tiene acordes arriba (o abajo) no deja ese lugar vacío.
// Antes cada palabra guardaba el alto de los acordes y "Jesús." bajaba con un renglón en blanco encima.
function filasSinAcordes(box) {
  box.querySelectorAll('.pair .w.sinb, .pair .w.sini').forEach(w => w.classList.remove('sinb', 'sini'));
  box.querySelectorAll('.pair').forEach(p => {
    const ws = [...p.querySelectorAll(':scope > .w')], F = [];
    ws.forEach(w => { const y = w.getBoundingClientRect().bottom, f = F.find(x => Math.abs(x.y - y) < 3); f ? f.w.push(w) : F.push({ y, w: [w] }); });
    if (F.length < 2) return;
    F.forEach(f => ['b', 'i'].forEach(tag => { if (!f.w.some(w => [...w.querySelectorAll('.sg>' + tag)].some(x => x.textContent))) f.w.forEach(w => w.classList.add('sin' + tag)); }));
  });
}
// Renglones de solo acordes que no entran en el ancho (SPEC §0, 29-11-2026), en la app y en la impresión: pasan al
// renglón de abajo, cortados después de una "|" que ya está en el Word (la "|" se sigue viendo, al final del de arriba).
// El primer acorde de abajo queda alineado con el primero de arriba. Solo la "|" corta: un guion nunca (v355,
// el Dueño: los usa para otra cosa). Sin "|", el renglón queda entero y se desliza.
// El Dueño revisa a mano Al que está sentado en el trono (Edgar) [INTRO] (no se corta). Alabaré al Señor [Inter 2], solo en la impresión (v356).
// v356: un bloque "// … //" queda siempre junto, y lo que baja se alinea con el primer acorde. Una indicación que no entra también baja.
const NO_CORTAR = (id, label, imp) => imp && /^alabare-al-senor-anastasis/.test(id || '') && label === 'Inter 2'
  || id === 'al-que-esta-sentado-en-el-trono-edgar' && /^intro$/i.test(label || '');
function cortarAcordes(L, soloVolver) {
  const lim = L.getBoundingClientRect().left + L.clientWidth - (L.classList.contains('editando') ? 12 : 0);
  // v354: también los de acordes con una nota ("… B4 B7 (Sube a E)", .mix), solo en pantalla: la impresión no cambia. Los que van
  // debajo de su frase (.at) no: ya bajan solos. El "(Sube a E)" oculto no cuenta ni aparece al cortar.
  const pant = !L.closest('#print');
  L.querySelectorAll(pant ? '.ch, .mix:not(.at)' : '.ch').forEach(el => {
    if (el.dataset.orig != null) { el.innerHTML = el.dataset.orig; delete el.dataset.orig; el.style.whiteSpace = ''; }
    if (soloVolver || el.closest('[data-nc]')) return;
    const t = [...el.childNodes].filter(n => !pant || !n.classList?.contains('sube')).map(n => n.textContent).join(''); if (!t.includes('|') && !(pant && el.querySelector('.nota'))) return;
    el.style.whiteSpace = 'pre';                                  // medir sin que el navegador lo parta solo
    const rg = document.createRange(); rg.selectNodeContents(el); const R = rg.getBoundingClientRect();
    if (R.right <= lim + 1) { el.style.whiteSpace = ''; return; }
    // Ancho de una letra: el del primer carácter (las indicaciones van más chicas y no sirven para el promedio).
    const n1 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode(); rg.setStart(n1, 0); rg.setEnd(n1, 1);
    const R0 = t.split('\n'), cw = (!n1.parentElement.closest('.nota') && rg.getBoundingClientRect().width) || R.width / Math.max(...R0.map(x => x.length)), cols = Math.floor((lim - R.left) / cw);
    const notas = pant ? [...el.querySelectorAll('.nota')].map(x => [x.textContent, x.outerHTML]) : [];
    // Dónde se puede cortar: después de una "|" que no esté en medio de un "// … //", y antes de una indicación.
    const enBloque = (r, i) => r.slice(0, i).split('//').length % 2 === 0 && r.indexOf('//', i) >= 0;
    const cortes = r => { const C = []; for (let i = 0; i < r.length; i++) if (r[i] === '|' && r.slice(0, i).trim() && r.slice(i + 1).trim() && !enBloque(r, i)) C.push(i + 1);
      notas.forEach(([x]) => { const i = r.indexOf(x); if (i > 0 && r.slice(0, i).trim()) C.push(i); }); return C.sort((a, b) => a - b); };
    const out = R0.flatMap(t => {
      const ind = Math.max(0, t.search(pant ? /[^\s|/]/ : /\S/)), out = []; let rest = t;
      for (let pre = ''; ; pre = ' '.repeat(ind)) {
        if ((pre + rest).trimEnd().length <= cols) { out.push(pre + rest); break; }
        const C = cortes(rest), c = C.filter(i => pre.length + rest.slice(0, i).trimEnd().length <= cols).pop() ?? C[0];   // ninguno entra: el primero
        if (c == null) { out.push(pre + rest); break; }
        out.push((pre + rest.slice(0, c)).trimEnd()); rest = rest.slice(c).trimStart();
      }
      return out;
    });
    if (out.length === R0.length) { el.style.whiteSpace = ''; return; }
    el.dataset.orig = el.innerHTML; let h = '', q = esc(out.join('\n'));
    notas.forEach(([x, html]) => { const n = esc(x), i = q.indexOf(n); h += q.slice(0, i) + html; q = q.slice(i + n.length); });
    el.innerHTML = h + q;
  });
}
// Un token del tema en px (css/app.css, :root), con un valor por si falta.
const tokenPx = (n, d, el = document.documentElement) => parseFloat(getComputedStyle(el).getPropertyValue(n)) || d;
// Topes de A− / A+ (v82): el tamaño final queda entre min y max px. El ajuste guardado se acota a lo que ESTA hoja puede
// mostrar (depende del tamaño que entra a lo ancho, distinto en cada canción), así ningún toque queda "muerto": desde un
// tope, el botón contrario cambia el tamaño al primer toque. En el tope, el botón queda desactivado.
const TAM = { m: { min: 9, max: 40 }, c: { min: 10, max: 44 } };
let TOPE = null;   // { lo, hi, ef } de la hoja abierta (ef: el ajuste que se está viendo)
const topesTam = (modo, fs, adj) => { const t = TAM[modo], lo = Math.ceil(t.min - fs - 1e-6), hi = Math.floor(t.max - fs + 1e-6);
  return { lo, hi, ef: Math.max(lo, Math.min(hi, Math.round(adj))) }; };
// v337: un renglón que no entra se corre de costado también en Pantalla libre.
const marcarAncha = () => { const L = $('.lines'); L.classList.toggle('ancha', L.scrollWidth > L.clientWidth + 2); };
function marcarTopes(box, t) {
  const h = box.closest('.sheet'); if (!h) return;
  const sm = h.querySelector('#sm'), bg = h.querySelector('#bg');
  if (sm) sm.disabled = t.ef <= t.lo; if (bg) bg.disabled = t.ef >= t.hi;
  librePintar();   // v342: los de Pantalla libre pueden seguir a la vista al deslizar a otra canción
}
// Ajuste automático: achica hasta que entre la línea más larga (mín. 11 px); un renglón de solo acordes que aun así
// no entra pasa abajo cortado en una "|"; si sigue sin entrar, la letra se corta entre palabras.
function fitSheet(box = $('.lines')) {
  if (!box) return null; box.classList.remove('wrap'); cortarAcordes(box, true);
  // En modo edición cada parte tiene 10 px de sangría a la izquierda (más 2 de margen).
  const avail = box.clientWidth - (box.classList.contains('editando') ? 12 : 0);
  // Los renglones de acordes con "|" no cuentan para el tamaño: después se cortan en los "|" (cortarAcordes). Antes
  // contaban enteros y un interludio largo achicaba toda la hoja (v111).
  const cortable = r => { const c = r.matches('.ch, .mix:not(.at)') ? r : r.querySelector(':scope > .ch, :scope > .mix'); return !!c && c.textContent.includes('|'); };
  const widest = () => { let w = 0; box.querySelectorAll('.pair,.ch:not(.sec .ch),.mix:not(.sec .mix),.sec.inl').forEach(r => { if (!cortable(r)) w = Math.max(w, r.scrollWidth); }); return w; };
  const set = f => { box.style.setProperty('--fs', f + 'px'); fixChords(box); };
  let fs = tokenPx('--fs-hoja', 17, box);
  for (let k = 0; k < 12; k++) { set(fs); const w = widest(); if (w <= avail + 1 || fs <= 11) break; fs = Math.max(11, Math.floor(fs * Math.min(.97, avail / w) * 10) / 10); }
  const t = topesTam('m', fs, ajusteTam('m'));
  set(Math.round((fs + t.ef) * 10) / 10);
  cortarAcordes(box);
  if (widest() > avail + 1) { box.classList.add('wrap'); fixChords(box); }
  marcarTopes(box, t); return t;
}
function fitSinger(box = $('.lines.singer')) {
  if (!box) return null; box.classList.add('measure');
  const avail = box.clientWidth, widest = () => { let w = 0; box.querySelectorAll('div').forEach(r => { w = Math.max(w, r.scrollWidth); }); return w; };
  let fs = tokenPx('--fs-cantante', 26, box);
  for (let k = 0; k < 14; k++) { box.style.setProperty('--fs', fs + 'px'); const w = widest(); if (w <= avail + 1 || fs <= 12) break; fs = Math.max(12, Math.floor(fs * Math.min(.97, avail / w) * 10) / 10); }
  const t = topesTam('c', fs, ajusteTam('c'));
  box.style.setProperty('--fs', Math.round((fs + t.ef) * 10) / 10 + 'px'); box.classList.remove('measure');
  marcarTopes(box, t); return t;
}
let rz; const reajustar = () => { clearTimeout(rz); rz = setTimeout(() => { if (view.song && $('.lines')) { TOPE = view.mode === 'm' ? fitSheet() : fitSinger(); anchorMixes(); } VISTA_AJUSTE?.(); }, 150); };
addEventListener('resize', reajustar);
// Si una fuente termina de llegar después de medir (primera vez, o al cambiar de tema), se vuelve a medir la hoja.
document.fonts?.addEventListener?.('loadingdone', reajustar);

// ---------- Reuniones ----------
const filaSes = r => `<li><button type="button" class="row cal" data-r="${esc(r.id)}">${dateBlock(r.fecha)}<span class="row-main"><b>${esc(nombreSes(r))}</b>
    <small>Dirige ${esc(r.director)} · ${sinNotas(r.canciones).length} ${sinNotas(r.canciones).length === 1 ? 'canción' : 'canciones'}</small></span>${ICON.chev}</button></li>`;
function sesList() {
  setTabs('r');
  const today = isoOf(new Date());
  const up = SES.filter(r => r.fecha >= today).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')), nPast = SES.filter(r => !(r.fecha >= today)).length;
  app.innerHTML = `<h2 class="title">Reuniones</h2><button type="button" class="primary wide" id="nw">+ Nueva reunión</button>
  ${up.length ? `<h3 class="group">Próximas</h3><ul class="list">${up.map(filaSes).join('')}</ul>` : '<p class="empty" data-1r>No hay reuniones próximas.</p>'}
  ${DEMO ? '<p class="note" data-1r>Modo demo · clave de ejemplo: 1234</p>' : ''}
  ${nPast ? `<a class="fab" id="fab-hist" href="#/historial" aria-label="Historial" title="Historial">${ICON.hist}</a>` : ''}`;
  app.classList.toggle('con-fab', !!nPast);
  $('#nw').onclick = () => go('#/reuniones/nueva');
  $$('[data-r]').forEach(b => b.onclick = () => { desdeInicio(''); go('#/reunion/' + b.dataset.r); });
}
function historial() {
  setTabs(null);
  const today = isoOf(new Date());
  const past = SES.filter(r => !(r.fecha >= today)).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  app.innerHTML = `${back()}<h2 class="title">Historial</h2>
  ${past.length ? `<ul class="list">${past.map(filaSes).join('')}</ul>` : '<p class="empty">Todavía no hay reuniones pasadas.</p>'}`;
  $$('[data-r]').forEach(b => b.onclick = () => { desdeInicio(''); go('#/reunion/' + b.dataset.r); });
}

let NUEVA = null;   // el borrador del formulario abierto (vigilarReu)
function newSes() {
  if (faltaPerfil()) { toast('Primero completá tu perfil.'); setTimeout(() => go('#/completar')); return; }   // v281
  setTabs(null);
  app.innerHTML = `${back()}<h2 class="title">Nueva reunión</h2>
  <form id="f" class="form solo" novalidate>
    <label>Fecha<input autocomplete="off" name="d" id="fd" type="date" required></label>
    <label>Nombre<input name="n" id="fn" required autocomplete="off"></label>
    <label>Dirige${personSelect('name="p" id="fp"', '')}</label>
    <label>Clave del director<input name="k" id="fk" type="text" class="pin" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="4 números"></label>
    <p class="hint" data-1r>Para editar o borrar. No se recupera.</p>
    <p class="err" id="er" role="alert"></p>
    <button class="primary">Crear reunión</button></form>`;
  const fd = $('#fd'), fn = $('#fn'), fk = $('#fk'), fp = $('#fp'), f = $('#f'); let touched = false;
  const b = reuPendiente('nueva'), rec = REU_IR === 'nueva'; REU_IR = '';
  if (b && !rec) { f.hidden = true; ofrecerReu('nueva', b, () => { REU_IR = 'nueva'; pantalla(); }); return; }   // primero, recuperar o descartar
  const auto = () => { if (touched || !fd.value) return; const [y, m, d] = fd.value.split('-').map(Number);
    fn.value = DIAS[new Date(y, m - 1, d).getDay()] + ' ' + String(d).padStart(2, '0') + '-' + String(m).padStart(2, '0') + '-' + y; };
  const t = new Date(); t.setDate(t.getDate() + ((7 - t.getDay()) % 7)); fd.value = isoOf(t); auto();
  const lee = () => ({ fecha: fd.value, nombre: fn.value, director: fp.value === '__new' ? dir : dir = fp.value });
  let dir = fp.value; const vacia = JSON.stringify(lee());
  if (b) { if (b.d.director && ![...fp.options].some(o => o.value === b.d.director)) fp.prepend(new Option(b.d.director));
    fd.value = b.d.fecha; fn.value = b.d.nombre; fp.value = b.d.director; touched = b.d.touched; }
  const V = NUEVA = vigilarReu('nueva', () => { const d = lee(); return JSON.stringify(d) === vacia ? null : { d: { ...d, touched } }; }, () => NUEVA === V && f.isConnected);
  V.cambios = () => V.sucio() || !!fk.value;   // la clave no va al borrador, pero también se pierde al salir
  wirePerson(fp, () => {}); fd.oninput = auto;
  fn.oninput = () => { touched = fn.value.trim() !== ''; };
  fk.oninput = () => { fk.value = fk.value.replace(/\D/g, '').slice(0, 4); };
  // Un solo envío a la vez (v90): tocar "Crear reunión" otra vez mientras se guarda no crea otra reunión.
  let creando = false;
  f.onsubmit = async e => {
    e.preventDefault(); if (creando) return; const er = $('#er');
    if (!fd.value) return er.textContent = 'Elegí una fecha.';
    if (!fn.value.trim()) return er.textContent = 'Escribí un nombre para la reunión.';
    if (!/^\d{4}$/.test(fk.value)) return er.textContent = 'La clave tiene que ser de 4 números.';
    const btn = f.querySelector('.primary'); creando = true; btn.disabled = true; btn.textContent = 'Creando…'; er.textContent = '';
    try {
      const r = await ds.createReunion({ nombre: fn.value.trim(), fecha: fd.value, director: $('[name=p]').value, clave: fk.value });
      V.fin(); NUEVA = null;
      SES.unshift(r); unlocked[r.id] = fk.value; P.modos[r.id] = P.modos[r.id] || 'm'; savePrefs();
      replaceHash('#/reunion/' + r.id); go('#/reunion/' + r.id + '/editar'); listo();
    } catch (x) { er.textContent = x.message; creando = false; btn.disabled = false; btn.textContent = 'Crear reunión'; }
  };
}

/** v336: un renglón "Banda · 6 integrantes ▾", siempre cerrado al entrar; al tocarlo se despliega ahí mismo. */
const bandaPlegada = (r, n, html) => `<details class="bandad" data-r="${esc(r.id)}"><summary>Banda · ${n} ${n === 1 ? 'integrante' : 'integrantes'}</summary>${html}</details>`;
/** Lo desplegado: Voces (nombres) e Instrumentos (nombre · instrumento). Sin banda, nada. */
function bandaVista(r) {
  // v286: registrada con foto → la banda tal como fue (no cambia aunque después cambien nombres o la banda). v337: se ve igual que las otras.
  const B = r.bandaFoto || r.banda || []; if (!B.length) return '';
  const sinVoz = p => p.i.filter(x => x !== 'Voz');
  const voces = B.filter(p => p.i.includes('Voz')), inst = B.filter(p => sinVoz(p).length || !p.i.length);
  return bandaPlegada(r, B.length, `<div class="bandav">${voces.length ? `<p><b>Voces</b><span>${voces.map(p => `<span class="bvi">${esc(p.n)}</span>`).join('')}</span></p>` : ''}
    ${inst.length ? `<p><b>Instrumentos</b><span>${inst.map(p => `<span class="bvi">${esc(p.n)}${sinVoz(p).length ? ' · ' + esc(sinVoz(p).join(', ')) : ''}</span>`).join('')}</span></p>` : ''}</div>`);
}
// Menús chicos (repeticiones y ⋯ de una parte, ⋯ de la reunión): flotan junto al botón; se cierran al tocar afuera, con Escape o al desplazar.
// v266: los espacios que calcula el JS salen de la misma escala del CSS (--s-1 4 px, --s-2 8 px…).
// Se lee una sola vez por paso (la escala no cambia con el tema): sin getComputedStyle en cada desplazamiento.
const ESP = {}, esp = n => ESP[n] ??= parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s-' + n)) || 0;
let cerrarPop = null, popDe = null;
const pop = (btn, cls, html, wire) => {
  const mismo = popDe === btn; if (cerrarPop) cerrarPop(); if (mismo) return;
  const p = document.createElement('div'); p.className = 'pop ' + cls; p.innerHTML = html; app.append(p);
  const b = btn.getBoundingClientRect(), W = document.documentElement.clientWidth;
  const s1 = esp(1), s2 = esp(2), izq = cls === 'step' ? b.left - s2 : b.right - p.offsetWidth;
  p.style.left = Math.max(s2, Math.min(izq, W - p.offsetWidth - s2)) + 'px';
  p.style.top = (b.bottom + p.offsetHeight + s2 > innerHeight ? b.top - p.offsetHeight - s1 : b.bottom + s1) + 'px';
  const fuera = ev => { if (!p.contains(ev.target) && !btn.contains(ev.target)) cerrar(); };
  const tecla = ev => { if (ev.key === 'Escape') { cerrar(); btn.focus(); } };
  const cerrar = () => { p.remove(); btn.setAttribute('aria-expanded', 'false'); cerrarPop = popDe = null;
    document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('keydown', tecla); removeEventListener('scroll', cerrar); };
  document.addEventListener('pointerdown', fuera, true); document.addEventListener('keydown', tecla); addEventListener('scroll', cerrar, { passive: true });
  btn.setAttribute('aria-expanded', 'true'); cerrarPop = cerrar; popDe = btn;
  wire(p, cerrar); const f = p.querySelector('button:not(:disabled), input'); if (f) f.focus({ preventScroll: true });
};
/** HTML de la pantalla de una reunión ya con modo elegido (modo: 'm' | 'c'); atras: la flecha de arriba. */
function sesHTML(r, modo, atras = back()) {
  let nv = 0; const rows = r.canciones.map((c, i) => { if (esNota(c)) return P.verNotas === false ? '' : notaPlegada(c.nota, c.priv);
    if (!SONGS.length) return ''; nv++;
    if (!itemOk(c)) { const n = nombreBorrada(c); return `<li><div class="row borrada"><span class="num">${nv}</span><span class="row-main"><b>${BORRADA}</b>${n ? `<small>${esc(n)}</small>` : ''}</span></div></li>`; }
    const sc = songBy(c.id), arr = c.arr || [];
    // v202: solo el orden o la estructura (partes repetidas, quitadas o agregadas); ni letra/acordes corregidos ni tonos.
    const extra = c.tipo === 'medley' ? ' · medley' : ordenCambiado(sc, c) ? ' · orden modificado' : '';
    return `<li><button type="button" class="row" data-o="${i}"><span class="num">${nv}</span><span class="row-main"><b>${esc(tituloItem(c))}</b>
      <small>Dirige ${esc(c.quien)}${extra}</small></span><span class="key">${esc(nomTono(c))}</span></button></li>`; }).join('');
  const hayN = r.canciones.some(esNota), ver = P.verNotas !== false;
  const ojo = hayN ? `<button type="button" id="ojo" class="ojo" aria-pressed="${!ver}" aria-label="${ver ? 'Ocultar' : 'Mostrar'} las notas de la reunión" title="${ver ? 'Ocultar' : 'Mostrar'} notas">${ver ? OJO : OJO_NO}</button>` : '';
  return `${atras}<div class="edtit"><h2 class="title">${esc(nombreSes(r))}</h2>${ojo}</div><p class="meta">Dirige ${esc(r.director)}</p>${ensayoHTML(r)}${botonPlaylist(r)}${avisoFaltan(r)}
  <div class="ctl"><button type="button" id="sm2" class="modebtn" title="Cambiar modo">${modo === 'm' ? ICON.piano : ICON.mic}Modo: ${modo === 'm' ? 'Músico' : 'Cantante'} ⇄</button><span class="sp"></span>
    <button type="button" id="pr" title="Imprimir o guardar como PDF"${sinNotas(r.canciones).length ? '' : ' disabled'}>Imprimir</button><button type="button" id="ed">Editar</button><button type="button" id="rmas" class="mas" aria-haspopup="menu" aria-expanded="false" aria-label="Más opciones de la reunión">⋯</button></div>
  <div id="ask" class="askwrap"></div>
  ${bandaVista(r)}
  <ol class="list setlist">${rows || '<li class="empty">Sin canciones todavía. Tocá “Editar” para agregarlas.</li>'}</ol>
  ${r.registrada ? '<p class="hint reg">✓ Anotada en el historial de la planilla.</p>' : ''}`;
}
function openSes(r) {
  setTabs(null);
  const head = `${back()}<h2 class="title">${esc(nombreSes(r))}</h2><p class="meta">Dirige ${esc(r.director)}</p>${ensayoHTML(r)}${botonPlaylist(r)}`;
  if (!P.modos[r.id]) {
    app.innerHTML = `${head}<p class="ask">¿Cómo vas a estar en esta reunión?</p>${modeChooser()}
      <p class="hint" data-1r>Vale para toda la reunión.</p>`;
    $$('[data-mode]').forEach(b => b.onclick = () => { P.modos[r.id] = b.dataset.mode; savePrefs(); transition(() => openSes(r)); });
    return;
  }
  const abierta = $('.bandad[open]')?.dataset.r === r.id;   // v336: redibujar la misma reunión no cierra la banda
  app.innerHTML = sesHTML(r, P.modos[r.id]); if (abierta) $('.bandad')?.setAttribute('open', '');
  $$('[data-o]').forEach(b => b.onclick = () => go(`#/reunion/${r.id}/${b.dataset.o}`));
  $('#pr').onclick = () => {
    const mus = P.modos[r.id] === 'm';
    // Solo las canciones (v190, SPEC §0): las notas de la reunión no se imprimen nunca, con el ojito abierto o cerrado.
    // Las dinámicas de cada canción sí (son parte de la canción, van en hojaImpresa).
    const its = r.canciones.filter(c => !esNota(c) && itemOk(c)).map(c => { const d = tonoPropio(r, c); return { it: conDelta(c, d), dif: difTeclado(-d) }; });
    imprimirPdf({ canciones: its.map(({ it, dif }) => Object.assign({}, it, { extra: dif ? enTonos(dif) : '' })), fecha: r.fecha, nombre: r.nombre, modo: mus ? 'm' : 'c' },
      () => imprimir(its.map(({ it, dif }) => hojaImpresa(it, mus, '', dif)).join(''), encabezadoSes(r), encabezadoSes(r)));
  };
  $('#ojo') && ($('#ojo').onclick = () => { P.verNotas = P.verNotas === false; savePrefs(); const y = scrollY; openSes(r); scrollTo(0, y); $('#ojo')?.focus(); });
  $('#sm2').onclick = () => { P.modos[r.id] = P.modos[r.id] === 'm' ? 'c' : 'm'; savePrefs(); const y = scrollY; openSes(r); scrollTo(0, y); fundir($('.setlist'), 'k-in'); };
  // soloDuenio: borrar sin clave es solo del Dueño (SPEC §13.1); un Administrador escribe la clave como cualquiera.
  const ask = (what, run, soloDuenio) => {
    if (!navigator.onLine) { $('#ask').innerHTML = '<p class="err">Para editar o borrar hace falta conexión.</p>'; return; }
    const sinClave = esAdmin() && (!soloDuenio || ADMIN.rol === 'duenio');
    const u = unlocked[r.id];
    if (u && (typeof u !== 'object' || sinClave)) return run(u);
    // Admin con sesión de Google: edita cualquier reunión sin la clave (queda en el historial de la reunión).
    if (sinClave) { unlocked[r.id] = { idToken: ADMIN.token }; return run(unlocked[r.id]); }
    const a = $('#ask');
    a.innerHTML = `<form class="askf" id="af" aria-labelledby="aft"><div><p class="dlgt" id="aft">Clave del director</p><p class="dlga" data-1r>Los 4 números de esta reunión.</p></div>
      <label class="acn">Clave<input id="kk" type="text" class="pin" inputmode="numeric" maxlength="4" autocomplete="off" autocorrect="off" spellcheck="false"></label><span id="er" class="err" role="alert"></span>
      <div class="cbtn"><button type="button" class="neutro" id="cx">Cancelar</button><button class="primary">${what}</button></div></form>`;
    abrirAviso(a);
    const kk = $('#kk'); kk.focus(); kk.oninput = () => { kk.value = kk.value.replace(/\D/g, '').slice(0, 4); };
    $('#cx').onclick = () => cerrarAviso(a);
    $('#af').onsubmit = async e => { e.preventDefault();
      try { await ds.checkClave(r.id, kk.value); if (!unlocked[r.id] || typeof unlocked[r.id] !== 'object') unlocked[r.id] = kk.value; run(kk.value); }
      catch (x) { $('#er').textContent = x instanceof ClaveError ? x.message : 'No se pudo verificar la clave.'; kk.select(); } };
  };
  // v305: sin Mi perfil completo el motor no acepta lo de un Dueño o Admin: se avisa antes de editar y no al guardar.
  const editar = rec => { if (esAdmin() && faltaPerfil()) { toast('Primero completá tu perfil.'); go('#/completar'); return; } ask('Editar', () => { REU_IR = rec === true ? r.id : ''; go(`#/reunion/${r.id}/editar`); }); };
  $('#ed').onclick = editar;
  const b = reuPendiente(r.id); if (b) ofrecerReu(r.id, b, () => editar(true));
  if (REU_IR === r.id) { REU_IR = ''; if (b) setTimeout(() => $('#cg-recu')?.click()); }   // desde "Seguir editando" (clave si hace falta)
  if (BANDA_IR === r.id) { BANDA_IR = ''; BANDA_VER = r.id; setTimeout(() => $('#ed')?.click()); }   // v282: desde el aviso, a la banda (clave si hace falta)
  // v266: "Borrar" va en el menú ⋯ (con Modo, Imprimir y Editar no entraba en un renglón a 375 px).
  $('#rmas').onclick = e => pop(e.currentTarget, 'menu', '<button type="button" class="del" id="del">Borrar reunión</button>', (m, cerrar) => {
    m.querySelector('#del').onclick = () => { cerrar(); borrarReu(); }; });
  const borrarReu = () => ask('Borrar', clave => {
    const a = $('#ask');
    a.innerHTML = confirmHTML(`¿Borrar “${esc(nombreSes(r))}”?`, 'Sí, borrar', true);
    abrirAviso(a);
    // v287: un solo toque (el segundo respondía "La reunión ya no existe.").
    $('#y').onclick = async e => { e.currentTarget.disabled = true;
      try { await ds.deleteReunion(r.id, clave); reuBorrada(r.id); go('#/reuniones', 'back'); toast('Reunión borrada.'); }
      catch (x) { a.innerHTML = `<p class="err">${esc(x.message)}</p>`; } };
    $('#n').onclick = () => cerrarAviso(a);
  }, true);
}
// ---------- Imprimir / PDF ----------
// Arma una copia limpia (sin botones) en #print y abre el diálogo del sistema; en el celular ofrece "Guardar como PDF".
// Hoja como los documentos de la iglesia: "Nombre [Tono]" centrado, en una línea; sin otros datos.
// Encabezado de cada hoja al imprimir una reunión: su nombre; si no trae la fecha, " - dd-mm-aaaa".
// v297: en un renglón. "al Domingo 27-12-2026", "a Reunión de jóvenes…"; y el día de la reunión, que el motor a veces manda solo en el nombre.
const alSes = r => /^(domingo|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado)/i.test(nombreSes(r)) ? 'al' : 'a';
const enBandaTxt = (r, ya) => { const d = (/\d{1,2}-\d{1,2}-\d{4}/.exec(r.nombre || '') || [r.fecha ? fmt(r.fecha) : ''])[0], dia = d ? 'del ' + d : 'de ' + nombreSes(r);
  return ya ? /*1r T*/`Ya estás en la banda ${dia}` : /*1r T*/`Estás en la banda ${dia}`; };
const encabezadoSes = (r, sep = ' - ') => { const n = nombreSes(r); return /\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(n) ? n : `${n}${sep}${fmt(r.fecha)}`; };
function hojaImpresa(item, mus, pre = '', dif = 0) {
  const { rows, kd } = sheetRows(item, mus, false, false, true);
  // dif: el teclado transportado respecto del tono de la reunión (v211): "Lavado [B] (+½)".
  return `<article class="phoja">${pre}<h2>${esc(tituloItem(item))} [${esc(kd)}]${dif ? ` (${enTonos(dif)})` : ''}</h2><div class="lines ${mus ? '' : 'singer'}">${rows}</div></article>`;
}
// Alto de la hoja: A4 o carta (se usa el menor de los dos para que entre en ambos). El margen de 9 mm lo pone
// el padding de .phoja, que ya está incluido en scrollHeight.
const HOJA_MM = 279.4;
// IMPRESIÓN MÁS GRANDE (a prueba, SPEC §0 29-11-2026): cada canción que entra cómoda en una hoja se agranda hasta
// ocupar la hoja entera (también cada canción de una reunión, por separado). Las que ya ocupan la hoja o se pasan
// quedan como estaban. Para volver atrás: false.
const IMPRESION_GRANDE = true;
const PT_MAX = 20;
/** Achica la letra de cada canción (hasta 7,5 pt) para que entre en una hoja; si aun así no entra, sigue en la siguiente. */
function ajustarHojas(box) {
  const mm = 96 / 25.4, alto = HOJA_MM * mm;
  box.querySelectorAll('.phoja').forEach(h => {
    const L = h.querySelector('.lines'), base = L.classList.contains('singer') ? 12 : 11;
    const poner = pt => { L.style.fontSize = pt + 'pt'; fixChords(L); cortarAcordes(L); anchorMixes(h); };
    let pt = base;
    for (; pt >= 7.5; pt -= .5) { poner(pt); if (h.scrollHeight <= alto) break; }
    // Agrandar: de a medio punto mientras siga entrando en la hoja sin partir renglones que antes entraban.
    if (IMPRESION_GRANDE && pt === base && h.scrollHeight <= alto) {
      const d0 = desbordes(L);
      while (pt + .5 <= PT_MAX) { poner(pt + .5); if (h.scrollHeight > alto || desbordes(L) > d0) { poner(pt); break; } pt += .5; }
    }
    // Un renglón de aire entre el título y la primera parte, solo si con él sigue entrando en una hoja (misma letra).
    const extra = parseFloat(getComputedStyle(L).fontSize) * 1.15;
    if (h.scrollHeight + extra <= alto) h.querySelector('h2').style.marginBottom = `calc(4mm + ${extra}px)`;
  });
}
/** Renglones que no entran en el ancho sin partirse (en la copia impresa se parten solos): para no agrandar de más. */
function desbordes(L) {
  L.classList.add('medir'); const w = L.clientWidth; let n = 0;
  L.querySelectorAll('.pair, .ch, .mix, .sec, :scope > .parte > div:not([class])').forEach(r => { if (r.scrollWidth > w + 1) n++; });
  L.classList.remove('medir'); return n + L.querySelectorAll('.ch[data-orig]').length;   // un renglón de acordes cortado cuenta
}
// La copia limpia queda armada (oculta en pantalla, visible solo al imprimir: body.pcopia) hasta cambiar de pantalla.
// No se borra en 'afterprint': Safari de iPad/iPhone y Firefox lo disparan apenas se abre el diálogo, antes de armar
// las hojas, y entonces salía la pantalla (el listado de la reunión) en vez de las canciones.
let tituloPrevio = null;
function limpiarImpresion() {
  const box = document.getElementById('print'); if (box) box.innerHTML = '';
  document.body.classList.remove('imprimiendo', 'pcopia');
  if (tituloPrevio !== null) { document.title = tituloPrevio; tituloPrevio = null; }
}
// Imprimir (v233 en el celular; v321 en todos los aparatos): el motor arma el PDF en A4 (el mismo que guarda de la reunión) y se
// descarga. Solo si el motor falla o no hay conexión (o es el demo), el diálogo del navegador con la copia de la app, y se avisa.
let PDF_EN_CURSO = false;
async function imprimirPdf(pedido, dialogo) {
  const respaldo = () => { toast('No se pudo armar el PDF. Se abre la impresión del navegador, con otro formato.', true); dialogo(); };
  if (!ds.pdfImprimir || !navigator.onLine) return respaldo();
  if (PDF_EN_CURSO) return; PDF_EN_CURSO = true;
  const av = document.createElement('div'); av.className = 'impav'; av.setAttribute('role', 'status'); av.textContent = 'Preparando PDF…'; document.body.append(av);
  try {
    let r; try { r = await ds.pdfImprimir(pedido); } catch (e) { if (e.server || (e.code && e.code !== 'red')) throw e; r = await ds.pdfImprimir(pedido); }   // un reintento si se cortó
    const bin = atob(r.pdf), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
    const a = document.createElement('a'); a.href = url; a.download = r.nombre; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { console.warn('pdfImprimir', e); respaldo(); }
  finally { av.remove(); PDF_EN_CURSO = false; }
}
function imprimir(html, titulo, arriba) {
  limpiarImpresion();
  let box = document.getElementById('print');
  if (!box) { box = document.createElement('div'); box.id = 'print'; document.body.appendChild(box); }
  // Nombre de la reunión: fijo en el margen superior, se repite en cada hoja impresa y no ocupa lugar de la canción.
  box.innerHTML = (arriba ? `<p class="pses">${esc(arriba)}</p>` : '') + html;
  // Nombre sugerido del PDF. Se deja hasta cambiar de pantalla (limpiarImpresion): no se vuelve atrás en 'afterprint',
  // que Safari y Firefox disparan antes de armar el PDF (por eso se guardaba como "Cancionero").
  tituloPrevio = document.title; document.title = titulo || tituloPrevio;
  // Se mide en pantalla con el ancho de la hoja ('imprimiendo') y después la copia queda lista para el diálogo ('pcopia').
  document.body.classList.add('imprimiendo');
  fuentesHoja().then(() => {
    ajustarHojas(box);
    document.body.classList.replace('imprimiendo', 'pcopia');
    setTimeout(() => print(), 50);
  });
}
// Las fuentes de la hoja tienen que estar cargadas antes de medir: con un tema de prueba que no usa Inter en pantalla
// todavía no bajaron, y los acordes se separaban midiendo con otra letra. Si tardan (sin conexión), a los 1,5 s sigue igual.
const FUENTES_HOJA = ['400 11pt Inter', '600 11pt Inter', '700 11pt Inter', '600 15pt Fraunces', '500 11pt "JetBrains Mono"', '700 11pt "JetBrains Mono"'];
function fuentesHoja() {
  const f = document.fonts;
  if (!f || FUENTES_HOJA.every(x => f.check(x))) return Promise.resolve();
  return Promise.race([Promise.all(FUENTES_HOJA.map(x => f.load(x))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
}

const openAnim = el => { if (!reduced()) el.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: EASE }); };

function openSesSong(r, i) {
  const c = r.canciones[i];
  if (!c || !itemOk(c)) return openSes(r);
  const s = c.tipo === 'medley' ? { titulo: tituloItem(c), tono: c.tono, interprete: '', medley: true } : songBy(c.id);
  if (!P.modos[r.id]) { P.modos[r.id] = 'm'; savePrefs(); }
  openSheet(s, P.modos[r.id], { ses: r, i, item: c, quien: c.quien, shift: shiftTo(s, c.tono) + tonoPropio(r, c) });
}

// ---------- Editar reunión ----------
// Se conservan los objetos locales (la pantalla los sigue usando) y solo se copian los pid que asignó el motor.
function tomarIds(r, saved) {
  const { canciones, ...resto } = saved || {}; Object.assign(r, resto);
  (canciones || []).forEach((x, k) => {
    const c = r.canciones[k]; if (!c || c.id !== x.id) return;
    if (!c.pid) c.pid = x.pid;
    (x.arr || []).forEach((p, j) => { if (c.arr && c.arr[j] && !c.arr[j].pid) c.arr[j].pid = p.pid; });
  });
}
// ---------- Banda de la reunión (fase 4, v182) ----------
// Quién toca: personas con cuenta (elegidas de las cuentas, sin emails; arrancan con su perfil) o escritas por nombre.
// Los instrumentos se cambian solo para esta reunión. 
let BANDA_OPC = null;   // cuentas para elegir: se piden una vez por visita a Editar
/** Playlist en Editar (v189): lo escrito queda en el apartado; devuelve por qué no sirve, o ''. */
function playlistEd(r) {
  const yt = $('#plyt'), sp = $('#plsp');
  yt.oninput = sp.oninput = () => { const a = yt.value.trim(), b = sp.value.trim();
    if (a || b) r.playlist = Object.assign({}, a ? { yt: a } : {}, b ? { sp: b } : {}); else delete r.playlist; };
  return () => { const { yt: a, sp: b } = r.playlist || {};
    return a && !plYt(a) ? /*1r E*/'El de YouTube no es video ni playlist' : b && !LINK_SP.test(b) ? /*1r E*/'El de Spotify no es un link válido' : ''; };
}
const claveB = x => x.c ? 'c:' + x.c : 'n:' + String(x.n || '').trim().toLowerCase();
function bandaEd(r) {
  const box = $('#bnd'); if (!box) return;
  r.banda = r.banda || [];
  let abierta = -1, pk = null, otro = false;   // abierta: persona con la lista de instrumentos a la vista; pk: { k } eligiendo cuenta para la k, o { } agregando
  // v207: al agregar una cuenta, sus instrumentos del perfil son opciones para marcar (ninguno marcado; con uno solo, marcado).
  const perf = {};   // cuenta → instrumentos de su perfil (solo de las agregadas ahora)
  const conCuenta = (k, o) => { const P = orden(o.instrumentos || []);
    if (P.length === 1) { r.banda[k].i = r.banda[k].i.length ? r.banda[k].i : P; return; }
    if (P.length > 1) perf[o.c] = P;
    if (!r.banda[k].i.length) { abierta = k; otro = !P.length; } };
  const orden = L => INSTRUMENTOS.filter(x => L.includes(x));
  const faltan = p => INSTRUMENTOS.filter(x => !p.i.includes(x));
  if (!BANDA_OPC || BANDA_OPC.id !== r.id) { BANDA_OPC = { id: r.id, L: null };
    (ds.bandaOpciones ? ds.bandaOpciones(r.id, unlocked[r.id]) : Promise.resolve([])).then(L => { BANDA_OPC.L = L; if (pk) buscar(); else if (r.banda.some(p => fuera(p.c)) && $('#bnd')) dibujar(); }).catch(() => { BANDA_OPC.L = []; }); }
  // v269: no disponible u oculta: no se puede elegir; si ya estaba, sigue, y en una reunión que no pasó se le avisa al director.
  const fuera = c => !!c && !!(BANDA_OPC.L || []).find(o => o.c === c && o.fuera), futura = r.fecha >= isoOf(new Date());
  // v285: elegir persona en una hoja (como Dirige): la lista a la vista y el buscador SIN foco (el teclado, solo si se toca).
  // Al final, "Escribir otro nombre…" (diálogo "Agregar un nombre") e "Invitar a la app". pk.k: eligiendo la cuenta de esa persona.
  let hojaP = null;
  const buscar = () => {
    const q = $('#bpq'), ul = $('#bps'); if (!q || !ul || !pk) return;
    const t = q.value.replace(/\s+/g, ' ').trim(), nt = norm(t), ya = new Set(r.banda.map(p => p.c).filter(Boolean));
    const L = (BANDA_OPC.L || []).filter(o => o.instrumentos.length && (ya.has(o.c) ? pk.k != null : !o.fuera) && (!nt || norm(o.nombre).includes(nt)));
    const nuevo = pk.k == null && t && !L.some(o => norm(o.nombre) === nt);
    ul.innerHTML = L.map(o => `<li><button type="button" class="row" data-pc="${esc(o.c)}"><span class="row-main"><b>${esc(o.nombre)}</b><small>${ya.has(o.c) ? 'Ya está en la banda: se unen' : esc(o.instrumentos.join(', '))}</small>${o.email ? `<small class="mail">${esc(o.email)}</small>` : ''}</span></button></li>`).join('')
      + (nuevo ? `<li><button type="button" class="row" data-pn><span class="row-main"><b>Agregar «${esc(t)}»</b><small>Sin cuenta: solo el nombre</small></span></button></li>` : '')
      + (!L.length && !nuevo ? `<li class="empty">${BANDA_OPC.L ? (t ? 'No hay cuentas con ese nombre.' : 'No hay cuentas para sumar.') : 'Cargando cuentas…'}</li>` : '');
    ul.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => {
      const o = BANDA_OPC.L.find(x => x.c === b.dataset.pc);
      let k = pk.k;
      if (k != null) { const p = r.banda[k], j = r.banda.findIndex(x => x.c === o.c);
        r.banda[j < 0 ? k : j] = { n: o.nombre, c: o.c, i: j < 0 ? p.i : orden(r.banda[j].i.concat(p.i)) };
        if (j >= 0) { r.banda.splice(k, 1); k = j > k ? j - 1 : j; } }   // v291: ya estaba con su cuenta: una sola persona
      else { r.banda.push({ n: o.nombre, c: o.c, i: [] }); k = r.banda.length - 1; }
      conCuenta(k, o);
      cerrarP(true); dibujar(); (box.querySelector(`[data-bt="${k}"]`) || box.querySelector(`[data-ba="${k}"]`) || $('#bad'))?.focus();
    });
    const n = ul.querySelector('[data-pn]');
    if (n) n.onclick = () => { sumarNombre(t); };
  };
  const sumarNombre = t => { r.banda.push({ n: t.slice(0, 40), c: '', i: [] }); abierta = r.banda.length - 1; cerrarP(true); dibujar(); box.querySelector(`[data-ba="${abierta}"]`)?.focus(); };
  const cerrarP = sinFoco => { if (!hojaP) return; const w = hojaP; hojaP = null; pk = null; cerrarHoja(w); document.removeEventListener('keydown', teclaP, true); if (!sinFoco) $('#bad')?.focus({ preventScroll: true }); };
  const teclaP = ev => { if (ev.key === 'Escape' && !ev.target.closest?.('#binv .cbtn')) { ev.preventDefault(); ev.stopImmediatePropagation(); cerrarP(); } };
  const hojaPersona = k => {
    if (hojaP) return; pk = k == null ? {} : { k }; abierta = -1;
    const inv = k == null && ADMIN && !DEMO && futura && ds.crearInvitacion, w = document.createElement('div'); w.className = 'tsheetw';
    w.innerHTML = `<div class="veil"></div><div class="tsheet elegirh bpkh" role="dialog" aria-modal="true" aria-labelledby="bp-t"><div class="bar"></div>
      <h3 id="bp-t">${k != null ? 'Cuenta de ' + esc(r.banda[k].n) : 'Persona'}</h3>
      <input id="bpq" class="bpq" type="search" autocomplete="off" placeholder="Buscar…" aria-label="Buscar una cuenta" value="">
      <ul class="list bpl" id="bps"></ul>
      ${k == null ? `<div class="vars elegirl bpx"><button type="button" data-pon>Escribir otro nombre…</button>${inv ? '<button type="button" data-pinv>Invitar a la app<small>Link por 7 días</small></button>' : ''}</div>` : ''}
      <div class="askwrap" id="binv"></div><button type="button" class="ok">Cancelar</button></div>`;
    app.append(w); hojaP = w; abrirHoja(w); document.addEventListener('keydown', teclaP, true);
    w.querySelector('.veil').onclick = () => cerrarP(); w.querySelector('.ok').onclick = () => cerrarP();
    $('#bpq').oninput = buscar; buscar();
    const on = w.querySelector('[data-pon]');
    if (on) on.onclick = () => { cerrarP(true); otroNombre(); };
    const iv = w.querySelector('[data-pinv]');
    if (iv) iv.onclick = () => { const a = $('#binv'); if (!a) return;
      a.innerHTML = confirmHTML(/*1r Q*/`¿Invitar ${alSes(r)} <b>${esc(encabezadoSes(r))}</b>?`, 'Sí, crear'); abrirAviso(a); a.querySelector('#y').focus({ preventScroll: true }); a.scrollIntoView({ block: 'nearest' });
      a.querySelector('#n').onclick = () => { cerrarAviso(a); iv.focus(); };
      a.querySelector('#y').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Creando…';
        try { await compartirInvitacion(sesBy(r.id) || r); cerrarAviso(a); cerrarP(); } catch (x) { if (x.code === 'perfil') return; a.innerHTML = `<p class="err">${esc(x.message || 'No se pudo crear la invitación.')}</p>`; } }; };
    (w.querySelector('#bps [data-pc]') || w.querySelector('[data-pon]') || w.querySelector('.ok')).focus({ preventScroll: true });   // nunca el buscador: abriría el teclado
  };
  // "Agregar un nombre" (molde de diálogos, como Dirige): acá sí el campo se enfoca, es lo único que hay.
  const otroNombre = () => { const ad = $('#bad'); if (!ad) return;
    const d = document.createElement('div'); d.className = 'askf newp'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Agregar un nombre');
    d.innerHTML = '<p class="dlgt">Agregar un nombre</p><span class="acn">Nombre<input autocomplete="off" aria-label="Nombre nuevo" maxlength="40"></span><div class="cbtn"><button type="button" class="neutro">Cancelar</button><button type="button" class="primary">Agregar</button></div>';
    ad.replaceWith(d); const inp = d.querySelector('input'), [cx, ok] = d.querySelectorAll('.cbtn button'); inp.focus();
    const volver = () => { dibujar(); $('#bad')?.focus(); };
    cx.onclick = volver; ok.onclick = () => { const t = inp.value.replace(/\s+/g, ' ').trim(); if (t) sumarNombre(t); else volver(); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } else if (e.key === 'Escape') { e.preventDefault(); cx.click(); } }; };
  const dibujar = () => {
    const B = r.banda;
    box.innerHTML = `${B.length ? '' : '<p class="hint" data-1r>Quién toca en esta reunión.</p>'}
      <ul class="bnd">${B.map((p, k) => `<li><div class="bndh"><b>${esc(p.n)}</b>${p.c ? '' : '<small>sin cuenta</small>'}<span class="sp"></span>
        ${p.c ? '' : `<button type="button" class="bndv" data-bv="${k}">Elegir su cuenta</button>`}
        <button type="button" class="bndx" data-bq="${k}" aria-label="Quitar a ${esc(p.n)} de la banda">×</button></div>
        ${futura && fuera(p.c) ? `<p class="bndav">${esc(p.n)} ya no está disponible para bandas.</p>` : ''}
        <div class="instl">${p.i.map(o => `<span class="ichip">${esc(o)}<button type="button" class="ix" data-bk="${k}" data-bo="${esc(o)}" aria-label="Quitar ${esc(o)} a ${esc(p.n)}">×</button></span>`).join('')}
        ${faltan(p).length ? `<button type="button" class="iadd" data-ba="${k}" aria-expanded="${abierta === k}"><span aria-hidden="true">+</span>${p.i.length ? `<span class="sr">Agregar instrumento a ${esc(p.n)}</span>` : ' Voz o instrumento'}</button>` : ''}</div>
        ${abierta === k ? (perf[p.c] ? `<div class="iopc iperf" role="group" aria-label="Instrumentos de ${esc(p.n)} en esta reunión"><p class="hint">De su perfil: marcá lo que toca en esta reunión</p>
          ${perf[p.c].map(o => `<button type="button" class="iop ichk" data-bt="${k}" data-bn="${esc(o)}" aria-pressed="${p.i.includes(o)}">${esc(o)}</button>`).join('')}
          ${otro ? faltan(p).filter(o => !perf[p.c].includes(o)).map(o => `<button type="button" class="iop" data-bk="${k}" data-bn="${esc(o)}">${esc(o)}</button>`).join('') : `<button type="button" class="iop iotro" data-bo2="${k}">Otro</button>`}
          <button type="button" class="ilisto" data-bl="${k}">Listo</button></div>`
          : `<div class="iopc">${faltan(p).map(o => `<button type="button" class="iop" data-bk="${k}" data-bn="${esc(o)}">${esc(o)}</button>`).join('')}</div>`) : ''}</li>`).join('')}</ul>
      <button type="button" class="iadd bnda" id="bad" aria-haspopup="dialog"><span aria-hidden="true">+</span> Agregar persona</button>`;
    box.querySelectorAll('[data-bq]').forEach(b => b.onclick = () => { const k = +b.dataset.bq, p = r.banda[k];
      r.banda.splice(k, 1); abierta = -1; dibujar(); avisoDeshacer(p.n + ' salió de la banda', () => { if (r.banda.some(x => claveB(x) === claveB(p))) return; r.banda.splice(k, 0, p); dibujar(); }); });
    box.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { const p = r.banda[+b.dataset.bk]; p.i = p.i.filter(x => x !== b.dataset.bo); dibujar(); box.querySelector(`[data-ba="${b.dataset.bk}"]`)?.focus(); });
    box.querySelectorAll('[data-ba]').forEach(b => b.onclick = () => { const k = +b.dataset.ba; abierta = abierta === k ? -1 : k; otro = false; dibujar(); box.querySelector(abierta === k ? `[data-bn][data-bk="${k}"]` : `[data-ba="${k}"]`)?.focus(); });
    box.querySelectorAll('[data-bn]:not([data-bt])').forEach(b => b.onclick = () => { const k = +b.dataset.bk, p = r.banda[k]; p.i = orden(p.i.concat(b.dataset.bn));
      if (!perf[p.c]) abierta = -1; dibujar(); (abierta === k ? box.querySelector(`[data-bl="${k}"]`) : box.querySelector(`[data-ba="${k}"]`))?.focus(); });
    // Marcar / desmarcar un instrumento del perfil (queda abierta para marcar varios)
    box.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { const k = +b.dataset.bt, p = r.banda[k], o = b.dataset.bn;
      p.i = p.i.includes(o) ? p.i.filter(x => x !== o) : orden(p.i.concat(o)); dibujar(); box.querySelector(`[data-bt="${k}"][data-bn="${CSS.escape(o)}"]`)?.focus(); });
    box.querySelectorAll('[data-bo2]').forEach(b => b.onclick = () => { otro = true; dibujar(); box.querySelector(`[data-bk="${b.dataset.bo2}"][data-bn]`)?.focus(); });
    box.querySelectorAll('[data-bl]').forEach(b => b.onclick = () => { const k = +b.dataset.bl; abierta = -1; otro = false; dibujar(); box.querySelector(`[data-ba="${k}"]`)?.focus(); });
    box.querySelectorAll('[data-bv]').forEach(b => b.onclick = () => { if (abierta !== -1) { abierta = -1; dibujar(); } hojaPersona(+b.dataset.bv); });
    const ad = $('#bad'); if (ad) ad.onclick = () => { if (abierta !== -1) { abierta = -1; dibujar(); } hojaPersona(null); };
  };
  dibujar();
}
// v287: la reunión borrada sale de todo lo que podría volver a abrirla: lista, posiciones guardadas, "volver a" y lo pendiente.
const BORRADAS = new Set();
const reuBorrada = id => { BORRADAS.add(id); borrarReuB(id); SES = SES.filter(x => x.id !== id);
  for (const k of Object.keys(SCROLLS)) if (k.startsWith('#/reunion/' + id)) delete SCROLLS[k];
  if (DESDE_INICIO === id) desdeInicio(''); if (DESDE_MR === 'r:' + id) desdeMr(''); if (BANDA_IR === id) BANDA_IR = '';
  try { if ((sessionStorage.getItem(RUTA_KEY) || '').startsWith('#/reunion/' + id)) sessionStorage.removeItem(RUTA_KEY); } catch (e) {} };
// v225: el aviso de versión nueva (VER_NUEVA) vuelve apenas termina otro mensaje; queda hasta tocar Actualizar.
let toastT, toastF, VER_NUEVA = null, INSTALAR = null;   // INSTALAR: activa la versión que espera (cartel o Actualizar)
// v230: el aviso se va con un fundido corto (css .toast.va) y recién ahí se oculta; uno nuevo cancela la salida.
// v287: un solo aviso a la vez (el nuevo reemplaza al anterior); se va solo a los ~4 s (hasta ~6 s si es largo); los de
// error quedan hasta cerrarlos. Se cierra con "OK" o deslizándolo a un costado o hacia abajo. Va siempre arriba de lo que
// está pegado abajo (barra de pestañas, barra de versión de Ajustes, botones flotantes, hojas): nunca los tapa.
const finToast = t => { const fin = () => { t.hidden = true; t.classList.remove('va'); t.style.translate = t.style.opacity = ''; if (VER_NUEVA) VER_NUEVA(); };
  clearTimeout(toastF); if (reduced() || t.hidden) return fin(); t.classList.add('va'); toastF = setTimeout(fin, 180); };
const ABAJO = '#tabbar, #status, .fab, .snav, .tsheet, .autop';
const ubicarToast = () => { const t = document.getElementById('toast'); if (t.hidden) return; let top = innerHeight;
  document.querySelectorAll(ABAJO).forEach(e => { const r = e.getBoundingClientRect();
    if (r.height && r.top < top && r.top > innerHeight * .25 && r.top < innerHeight && r.bottom > innerHeight - 120) top = r.top; });
  t.style.bottom = Math.max(innerHeight - top + 8, 20) + 'px'; };
addEventListener('scroll', ubicarToast, { passive: true }); addEventListener('resize', ubicarToast);
new MutationObserver(() => { ubicarToast(); requestAnimationFrame(ubicarToast); }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'], childList: true });   // cambia la pantalla o se abre una hoja
const cerrarToast = () => { const t = document.getElementById('toast'); clearTimeout(toastT); if (t.dataset.ver) { VER_NUEVA = null; delete t.dataset.ver; } finToast(t); };
const verToast = (t, html, ms) => { clearTimeout(toastF); clearTimeout(toastT); t.classList.remove('va'); t.style.translate = t.style.opacity = ''; delete t.dataset.ver;
  t.innerHTML = `<span class="tm">${html}</span><button type="button" class="tok" aria-label="Cerrar aviso">OK</button>`;
  t.querySelector('.tok').onclick = cerrarToast; t.hidden = false; ubicarToast(); if (ms) toastT = setTimeout(() => finToast(t), ms); };
const durToast = msg => Math.min(6000, 4000 + Math.max(0, String(msg).length - 60) * 40);
function toast(msg, error) { verToast(document.getElementById('toast'), esc(msg), error ? 0 : durToast(msg)); }
const toastError = msg => toast(msg, true);
{ // deslizar: se sigue el dedo; pasado el umbral se cierra, si no vuelve a su lugar
  const t = document.getElementById('toast'); let x0, y0, dx = 0, dy = 0, va = false;
  t.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; va = true; t.setPointerCapture(e.pointerId); });
  t.addEventListener('pointermove', e => { if (!va) return; dx = e.clientX - x0; dy = Math.max(0, e.clientY - y0);
    const h = Math.abs(dx) > dy; t.style.translate = h ? `${dx}px 0` : `0 ${dy}px`; t.style.opacity = String(1 - Math.min(.8, (h ? Math.abs(dx) / 160 : dy / 80))); });
  const suelta = () => { if (!va) return; va = false; if (Math.abs(dx) > 60 || dy > 30) cerrarToast(); else t.style.translate = t.style.opacity = ''; };
  t.addEventListener('pointerup', suelta); t.addEventListener('pointercancel', suelta);
}
/** Aviso con "Deshacer" (sin diálogo de confirmación): unos segundos para volver atrás. */
function avisoDeshacer(msg, deshacer) {
  const t = document.getElementById('toast'); verToast(t, `${esc(msg)} · <button type="button" class="tac">Deshacer</button>`, 5000);
  t.querySelector('.tac').onclick = () => { cerrarToast(); deshacer(); };
}

// ---------- Editar reunión en apartados (v294, SPEC §0) ----------
// Mismo patrón que Ajustes: un índice y cada apartado en su pantalla (#/reunion/<id>/editar/<apartado>). El editor de
// partes cuelga de Canciones (…/editar/canciones/<n>).
// v305: se guarda en DOS niveles y nada se guarda solo. Se trabaja sobre copias: ED.base (la reunión al entrar a Editar), ED.r
// (lo aceptado con el Guardar de cada apartado) y ED.sec.r (el apartado abierto). Recién el Guardar del índice manda al motor
// lo que cambió, en un solo pedido; la banda va con su base, así el motor junta los cambios de dos personas (v291).
const ED_SEC = { datos: 'Datos', canciones: 'Canciones', banda: 'Banda', playlist: 'Playlist' };
let ED = null;            // { id, base, r, privOk, sec: { k, r } | null, va: guardando }
const rutaEd = (r, s) => `#/reunion/${r.id}/editar${s != null ? '/' + s : ''}`;
const copiaEd = x => JSON.parse(JSON.stringify(x));
/** Lo que se compara (y se manda) de cada apartado. claveN: la clave nueva escrita por un admin. */
const ED_DATOS = { datos: r => [String(r.nombre || '').trim(), r.fecha || '', r.director || '', r.claveN || '', ensK(r.ensayo)], canciones: r => r.canciones || [], banda: r => r.banda || [],
  playlist: r => { const p = r.playlist || {}; return [p.yt || '', p.sp || '']; } };
const difEd = (k, a, b) => JSON.stringify(ED_DATOS[k](a)) !== JSON.stringify(ED_DATOS[k](b));
const secSucia = (E = ED) => !!E && !!E.sec && difEd(E.sec.k, E.sec.r, E.r);
function edSucio(E = ED) { return !!E && (secSucia(E) || Object.keys(ED_SEC).some(k => difEd(k, E.r, E.base))); }
// v316: Editar reunión y Nueva reunión dejan borrador en este navegador (uno por reunión), sin guardar nada en el motor. Se mira cada
// medio segundo lo que hay en pantalla: no depende de qué se tocó ni de los eventos de salida. Se borra cuando el motor confirma, al
// Descartar o si todo volvió a quedar como estaba; y (v317) con Cancelar o Salir igual. Las claves no se guardan nunca (v317).
const REU_K = 'cancionero.reunion.';
const sinClave = x => JSON.parse(JSON.stringify(x, (k, v) => k === 'clave' || k === 'claveN' ? undefined : v));
// Los borradores que dejó la v316 pueden tener la clave escrita: se les saca.
try { misClaves().filter(k => k.startsWith(REU_K)).forEach(k => localStorage.setItem(k, JSON.stringify(sinClave(JSON.parse(localStorage.getItem(k)))))); } catch (e) {}
const leerReu = id => { try { return DEMO ? null : JSON.parse(localStorage.getItem(REU_K + id)); } catch (e) { return null; } };
const borrarReuB = id => { try { localStorage.removeItem(REU_K + id); } catch (e) {} };
/** estado(): lo que hay que guardar, o null si no hay cambios. vivo(): si la pantalla sigue (al salir se escribe una última vez). */
function vigilarReu(id, estado, vivo) {
  let ult = 'null', t = 0;
  const V = { sucio: () => !!estado(),
    /** Escribe si algo cambió; false si el teléfono no tiene lugar. */
    paso() { const e = estado(), s = JSON.stringify(e); if (DEMO || s === ult) return true;
      try { if (e) localStorage.setItem(REU_K + id, JSON.stringify({ f: Date.now(), yo: ADMIN ? ADMIN.email : '', ...e })); else borrarReuB(id); ult = s; return true; } catch (x) { return false; } },
    /** El motor confirmó, o se decidió descartar. */
    fin() { clearInterval(t); borrarReuB(id); } };
  t = setInterval(() => { V.paso(); if (!vivo()) clearInterval(t); }, 500);
  return V;
}
/** El borrador de esa reunión ('nueva': el formulario) si es de esta cuenta y todavía cambia algo de lo guardado. */
function reuPendiente(id) {
  const b = leerReu(id); if (!b || b.yo && b.yo !== (ADMIN || {}).email) return null;
  if (id === 'nueva') return b.d ? b : null;
  const r = sesBy(id); if (!r || !b.r || !b.base) return null;
  return secSucia(b) || Object.keys(ED_SEC).some(k => difEd(k, b.r, b.base) && difEd(k, b.r, r)) ? b : null;
}
const pendHTML = (f, peligro) => `<div class="askf confirm cgpend" role="alert"><p class="cq" data-1r>Cambios sin guardar del ${esc(fechaHora(new Date(f).toISOString()))}</p>
      <div class="cbtn"><button type="button" class="${peligro ? 'danger' : 'neutro'}" id="cg-desc">Descartar</button><button type="button" class="primary" id="cg-recu">Recuperar</button></div></div>`;
/** "Cambios sin guardar del… / Descartar / Recuperar" debajo del título. */
function ofrecerReu(id, b, recuperar) {
  ($('.edtit') || $('.title')).insertAdjacentHTML('afterend', pendHTML(b.f, true));
  $('#cg-recu').onclick = recuperar;
  $('#cg-desc').onclick = () => preguntarHoja('¿Descartar los cambios?', 'Cancelar', 'Descartar', () => { borrarReuB(id); pantalla(); });
}
let REU_IR = '';   // reunión (o 'nueva') que se abre con su borrador ya recuperado
/** ¿La ruta es de Editar esta reunión? Devuelve el apartado ('' = índice) o null. */
const seccionEd = h => { const m = /^#\/reunion\/([^/]+)\/editar(?:\/([^/]+))?/.exec(h || ''); return m && ED && m[1] === ED.id ? m[2] || '' : null; };
function edDe(h) { return seccionEd(h) != null; }
// v318: Corregir canción y Nueva reunión preguntan igual al salir con cambios. PREV: la pantalla que se está viendo.
const editorSucio = () => NUEVA ? NUEVA.cambios() : !!CORRIGE && /corregir/.test(PREV) && cambiada(CORRIGE);
const editorGuarda = () => !!$('#f .primary:disabled, #cg-pub:disabled');
/** ¿Ir a esa ruta pierde cambios sin guardar? (O se está guardando: no se va a ningún lado.) */
function frenaEd(h) { if (!ED) return h !== PREV && editorSucio(); if (ED.va) return true; const s = seccionEd(h);
  return s == null ? edSucio() : !!ED.sec && s !== ED.sec.k && secSucia(); }
/** "Si salís, no se guardan los cambios.": Salir igual descarta lo que esa ruta deja atrás y sigue; Cancelar no hace nada. */
function retenerEd(h, seguir) {
  if ((ED ? ED.va : editorGuarda()) || document.querySelector('#ed-t')) return;
  const w = document.createElement('div'), foco = document.activeElement; w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="alertdialog" aria-modal="true" aria-labelledby="ed-t"><div class="bar"></div>
    <h3 id="ed-t">Si salís, no se guardan los cambios.</h3><div class="cbtn"><button type="button" class="neutro" id="edq">Cancelar</button><button type="button" class="danger" id="eds">Salir igual</button></div></div>`;
  document.body.append(w); abrirHoja(w);
  const cerrar = () => { cerrarHoja(w); w.querySelector('#ed-t').removeAttribute('id'); document.removeEventListener('keydown', tecla, true); };
  const queda = () => { cerrar(); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); };
  const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); queda(); } };
  document.addEventListener('keydown', tecla, true);
  w.querySelector('.veil').onclick = w.querySelector('#edq').onclick = queda;
  w.querySelector('#eds').onclick = () => { cerrar(); if (edDe(h)) { ED.sec = null; ED.guarda.paso(); } else if (ED) { ED.guarda.fin(); ED = null; }
    else if (NUEVA) { NUEVA.fin(); NUEVA = null; } else if (CORRIGE) { borrarCorrige(CORRIGE); CORRIGE = null; } seguir(); };
  w.querySelector('#edq').focus({ preventScroll: true });
}
function editarSec(r0, sec, n) {
  if (document.querySelector('#toast .tac') && !document.querySelector('#toast').dataset.ver) cerrarToast();   // un "Deshacer" de la pantalla anterior ya no corresponde
  // privOk: si las notas "Solo para mí" todavía no llegaron, el motor conserva las que tiene.
  if (!ED) {
    const b = reuPendiente(r0.id), rec = REU_IR === r0.id; REU_IR = '';
    // Con un borrador sin resolver no se edita encima: primero, recuperarlo o descartarlo.
    if (b && !rec) { setTabs(null); app.innerHTML = `${back()}<h2 class="title">Editar reunión</h2>`;
      return ofrecerReu(r0.id, b, () => { REU_IR = r0.id; pantalla(); }); }
    const E = ED = b ? { id: r0.id, base: b.base, r: b.r, privOk: b.privOk, sec: b.sec, va: false } : { id: r0.id, base: copiaEd(r0), r: copiaEd(r0), privOk: !ADMIN || !!NOTAS_M, sec: null, va: false };
    E.guarda = vigilarReu(E.id, () => { const e = sinClave({ base: E.base, r: E.r, privOk: E.privOk, sec: E.sec }); return edSucio(e) ? { ...e, sec: secSucia(e) ? e.sec : null } : null; }, () => ED === E);
    if (E.sec && !ED_SEC[sec]) { sec = E.sec.k; history.pushState(st(++NIVEL), '', rutaEd(r0, sec)); guardarRuta(); PREV = location.hash; }   // en el apartado donde estaba
  }
  if (!ED_SEC[sec]) { ED.sec = null;
    // Desde el aviso "se unió a la banda": derecho a Banda, con el índice debajo para la flecha y el atrás.
    if (BANDA_VER !== r0.id) return editSes(ED.r);
    BANDA_VER = ''; sec = 'banda'; history.pushState(st(++NIVEL), '', rutaEd(r0, 'banda')); guardarRuta(); PREV = location.hash; }
  if (!ED.sec || ED.sec.k !== sec) ED.sec = { k: sec, r: copiaEd(ED.r) };
  const r = ED.sec.r;
  if (sec === 'canciones') return n != null ? parts(r, +n) : edCanciones(r);
  if (sec === 'datos') return edDatos(r);
  if (sec === 'banda') return edBanda(r);
  edPlaylist(r);
}
const cabEd = k => { setTabs(null); return `${back()}<h2 class="title">${ED_SEC[k]}</h2>`; };
/** Al pie de cada apartado y del índice: Cancelar | Guardar. */
const pieEd = () => `<div class="edpie"><p class="err" id="ede" role="alert"></p><div class="cbtn"><button type="button" class="neutro" id="edno">Cancelar</button><button type="button" class="primary" id="edsi">Guardar</button></div></div>`;
/** Guardar pasa el apartado a la reunión en edición (si revisar() no dice qué está mal) y vuelve al índice; Cancelar lo descarta. */
function activarPieEd(r, revisar) {
  const volver = () => { ED.sec = null; ED.guarda.paso(); go(rutaEd(r), 'back'); };
  $('#edno').onclick = volver;
  $('#edsi').onclick = () => { const mal = revisar ? revisar() : ''; $('#ede').textContent = mal; if (mal) return; ED.r = r; volver(); };
}
/** Línea de resumen de cada fila del índice: entra en un renglón a 360 px. */
function resumenEd(r, k) {
  const cant = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  if (k === 'datos') return `${r.fecha ? fmt(r.fecha).slice(0, 5) + ' · ' : ''}Dirige ${r.director}`;
  if (k === 'canciones') { const N = r.canciones.filter(esNota).length, C = sinNotas(r.canciones).length;
    return (C ? cant(C, 'canción', 'canciones') : 'Sin canciones') + (N ? ' · ' + cant(N, 'nota', 'notas') : ''); }
  if (k === 'banda') { const n = (r.banda || []).length; return n ? cant(n, 'integrante', 'integrantes') : 'Sin integrantes'; }
  const l = r.playlist || {}; return [l.yt && 'YouTube', l.sp && 'Spotify'].filter(Boolean).join(' y ') || 'Sin playlist';
}
/** Índice de Editar reunión. */
function editSes(r) {
  setTabs(null);
  app.innerHTML = `${back()}<h2 class="title">Editar reunión</h2><p class="meta">${esc(nombreSes(r))}</p>
    <nav class="ajidx" aria-label="Apartados de Editar reunión">${Object.keys(ED_SEC).map(k => `<a class="ajrow" href="${esc(rutaEd(r, k))}"><span><b>${ED_SEC[k]}</b><small data-1r data-re="${k}">${esc(resumenEd(r, k))}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>`).join('')}</nav>
    ${pieEd()}`;
  $('#edno').onclick = salirEd; $('#edsi').onclick = () => guardarEd();
}
const salirEd = () => { const id = ED.id; ED.guarda.fin(); ED = null; go('#/reunion/' + id, 'back'); };
// ---------- Dos editando la misma reunión (v353) ----------
/** Qué cambió de la lista de canciones entre a y d, en palabras: ["sumó Tal", "Tal: G → A"…]. */
function difCanciones(a, d) {
  const nom = c => esNota(c) ? 'una nota' : tituloItem(c) || 'una canción', sinP = L => (L || []).filter(c => !c.priv), K = L => new Map(L.map((c, i) => [c.pid || (c.id || 'n') + i, c]));
  const A = K(sinP(a)), D = K(sinP(d)), Q = [], comunes = [...D.keys()].filter(k => A.has(k));
  const arr = c => JSON.stringify([((c.arr || []).length || c.tipo === 'medley' || !songBy(c.id) ? c.arr || [] : defArr(songBy(c.id))).map(p => [p.variante ? p.variante.de : p.src ?? null, p.variante ? '' : p.label || '', p.rep || 1, p.tono || '', !!p.nueva, !!p.mostrar, p.din || '', p.dinAntes || []]), c.dinFin || []]);
  D.forEach((c, k) => { if (!A.has(k)) Q.push('sumó ' + nom(c)); });
  A.forEach((c, k) => { if (!D.has(k)) Q.push('sacó ' + nom(c)); });
  comunes.forEach(k => { const x = A.get(k), y = D.get(k), n = nom(y);
    if (esNota(y)) { if (x.nota !== y.nota) Q.push('cambió una nota'); return; }
    if (x.tono !== y.tono) Q.push(`${n}: ${nomTono(x)} → ${nomTono(y)}`);
    if ((x.quien || '') !== (y.quien || '')) Q.push(`${n}: dirige ${y.quien || 'nadie'}`);
    if (arr(x) !== arr(y)) Q.push(`${n}: cambió las partes`); });
  if ([...A.keys()].filter(k => D.has(k)).join() !== comunes.join()) Q.push('cambió el orden');
  return Q.length ? Q : ['cambió la lista'];
}
/** Los renglones del aviso: uno por persona y apartado. b: la reunión al abrir Editar; x: la respuesta del motor (choqueReunion_). */
function renglonesChoque(b, x) {
  const d = x.reunion, de = (t, a, y) => `${t}: ${a || '—'} → ${y || '—'}`, ens = e => e ? fmt(e.f).slice(0, 5) + ' ' + e.h : 'sin ensayo';
  const banda = P => P.map(k => { const f = L => (L || []).find(y => claveB(y) === k), a = f(b.banda), y = f(d.banda); return !y ? 'sacó a ' + (a ? a.n : 'alguien') : `${y.n}: ${y.i.join(', ') || 'sin instrumento'}`; });
  const Q = { nombre: () => [de('nombre', b.nombre, d.nombre)], fecha: () => [de('fecha', fmt(b.fecha), fmt(d.fecha))], director: () => [de('dirige', b.director, d.director)],
    ensayo: () => [ens(b.ensayo) === ens(d.ensayo) ? 'cambió los avisos del ensayo' : de('ensayo', ens(b.ensayo), ens(d.ensayo))], yt: () => ['cambió la playlist de YouTube'], sp: () => ['cambió la playlist de Spotify'],
    canciones: () => difCanciones(b.canciones, d.canciones), banda: c => banda(c.personas || []) };
  const G = new Map(); x.choque.forEach(c => { const q = c.yo ? 'Vos, en otro aparato' : c.quien || 'Alguien con la clave'; G.set(q, [...(G.get(q) || []), ...Q[c.campo](c)]); });
  return [...G].map(([q, L]) => {
    return `<li><b>${esc(q)}</b>${L.slice(0, 6).map(t => `<span>${esc(t)}</span>`).join('')}${L.length > 6 ? `<span>y ${L.length - 6} ${L.length === 7 ? 'cambio' : 'cambios'} más</span>` : ''}</li>`; }).join('');
}
/** Guarda en el motor, en un solo pedido, solo lo que cambió. Si falla, avisa y todo sigue como estaba para volver a tocar.
 *  Va con la base (lo que había al abrir Editar): si otro cambió lo mismo, el motor no guarda y se pregunta. enc: ese choque, ya aceptado. */
async function guardarEd(enc) {
  const E = ED; if (!E || E.va) return; const { r, base } = E, c = {};
  if (difEd('datos', r, base)) { if (r.nombre !== base.nombre) c.nombre = r.nombre; if (r.fecha !== base.fecha) c.fecha = r.fecha;
    if (r.director !== base.director) c.director = r.director; if (r.claveN) c.clave = r.claveN; if (ensK(r.ensayo) !== ensK(base.ensayo)) c.ensayo = r.ensayo || null; }
  if (difEd('canciones', r, base)) { c.canciones = r.canciones; c.privOk = E.privOk; }
  if (difEd('banda', r, base)) { c.banda = r.banda; c.bandaBase = base.banda || []; }
  if (difEd('playlist', r, base)) c.playlist = r.playlist || null;
  if (!Object.keys(c).length) return salirEd();
  c.base = enc ? enc.base : { ver: base.ver || {}, playlist: base.playlist || null };
  if (enc && enc.bandaBase && c.banda) c.bandaBase = enc.bandaBase;
  const si = $('#edsi'), no = $('#edno'), er = $('#ede');
  E.va = true; si.disabled = no.disabled = true; si.textContent = 'Guardando…'; er.textContent = '';
  try {
    const s = await ds.updateReunion(E.id, c, esAdmin() ? { idToken: ADMIN.token } : unlocked[E.id]), v = sesBy(E.id);
    if (s.choque) { E.va = false; si.disabled = no.disabled = false; si.textContent = 'Guardar'; if (ED !== E) return;
      return preguntarHoja('Cambió mientras editabas', 'Cancelar', 'Sobrescribir', () => guardarEd(s), null, `<ul class="chq">${renglonesChoque(base, s)}</ul><p>Si sobrescribís, en eso queda lo tuyo.</p>`); }
    // Las canciones que guardó otro mientras tanto entran acá: si no, la próxima edición saldría de una lista vieja con la versión nueva.
    if (v) { if (c.canciones) v.canciones = r.canciones; else if ((s.ver || {}).canciones !== (v.ver || {}).canciones) v.canciones = s.canciones; tomarIds(v, s); if (!s.playlist) delete v.playlist; if (!s.ensayo) delete v.ensayo; if (!s.banda) v.banda = [];
      if (c.canciones && NOTAS_M) NOTAS_M[E.id] = privDe(v.canciones); }
    if (c.clave && typeof unlocked[E.id] === 'string') unlocked[E.id] = c.clave;
    E.va = false; salirEd(); listo(); toast('Reunión guardada.');
  } catch (x) { E.va = false; si.disabled = no.disabled = false; si.textContent = 'Guardar'; er.textContent = x.message || 'No se pudo guardar.'; if (!er.isConnected) toastError(er.textContent); }
}
function edBanda(r) {
  app.innerHTML = `${cabEd('banda')}<section class="banda-ed" id="bnd" aria-label="Banda"></section>${pieEd()}`;
  bandaEd(r); activarPieEd(r);
}
function edPlaylist(r) {
  app.innerHTML = `${cabEd('playlist')}<section class="banda-ed pled" aria-label="Playlist"><p class="hint" data-1r>YouTube, Spotify o los dos.</p>
      <label class="acn pfn">YouTube<input id="plyt" type="url" inputmode="url" maxlength="300" autocomplete="off" placeholder="https://youtube.com/playlist?list=…" value="${esc((r.playlist || {}).yt || '')}"></label>
      <label class="acn pfn">Spotify<input id="plsp" type="url" inputmode="url" maxlength="300" autocomplete="off" placeholder="https://open.spotify.com/playlist/…" value="${esc((r.playlist || {}).sp || '')}"></label></section>${pieEd()}`;
  activarPieEd(r, playlistEd(r));
}
/**
 * Datos: fecha, nombre y director (con la misma clave), conservando canciones, tonos y arreglos. El id no cambia: links,
 * historial y Registro siguen igual. Si hay sesión de admin, abajo: clave nueva y el historial de lo que hizo el admin.
 */
function edDatos(r) {
  const adm = esAdmin();
  app.innerHTML = `${cabEd('datos')}
    <form id="dr" class="form" novalidate>
      <label>Fecha<input autocomplete="off" id="drd" type="date" value="${esc(r.fecha)}" required${r.registrada ? ' disabled' : ''}></label>
      ${r.registrada ? '<p class="hint" data-1r>Ya está en el Registro: fecha fija</p>' : ''}
      <label>Nombre<input id="drn" value="${esc(r.nombre)}" autocomplete="off" required></label>
      <label>Dirige${personSelect('id="drp"', r.director)}</label>
      ${adm ? `<label class="adk">Clave nueva<input id="adk" type="text" class="pin" inputmode="numeric" maxlength="4" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Solo si cambia (4 números)" value="${esc(r.claveN || '')}"></label>` : ''}</form>
    <section class="ens" aria-labelledby="ens-t"><h3 id="ens-t">Ensayo <small>(opcional)</small></h3>
      <div class="form ensf"><label>Día<input autocomplete="off" id="ensd" type="date" aria-label="Día del ensayo"></label><label>Hora<input autocomplete="off" id="ensh" type="time" aria-label="Hora del ensayo"></label></div>
      <div id="ensa"></div></section>
    ${adm ? '<details class="adh"><summary>Historial del admin</summary><ul id="adh"><li>Cargando…</li></ul></details>' : ''}${pieEd()}`;
  const drd = $('#drd'), drn = $('#drn'), adk = $('#adk');
  wirePerson($('#drp'), v => { r.director = v; }); ensayoEd(r);
  const auto = f => { const [y, m, d] = f.split('-').map(Number); return DIAS[new Date(y, m - 1, d).getDay()] + ' ' + String(d).padStart(2, '0') + '-' + String(m).padStart(2, '0') + '-' + y; };
  // Si el nombre era el automático de la fecha, sigue a la fecha nueva.
  let sigue = !!drd.value && drn.value.trim() === auto(drd.value);
  drn.oninput = () => { sigue = false; r.nombre = drn.value; };
  drd.oninput = () => { if (drd.value && sigue) r.nombre = drn.value = auto(drd.value); r.fecha = drd.value; };
  if (adk) adk.oninput = () => { r.claveN = adk.value = adk.value.replace(/\D/g, '').slice(0, 4); };
  if (adm) { const ul = $('#adh');
    ds.adminReunion(r.id, ADMIN.token).then(x => { const h = x.historial || [];
      ul.innerHTML = h.length ? h.map(x => `<li>${esc(new Date(x.fecha).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }))} · ${esc(x.quien)}: ${esc(x.que)}</li>`).join('') : '<li>Sin cambios del admin.</li>'; })
      .catch(x => { ul.innerHTML = `<li>${esc(x.message)}</li>`; }); }
  activarPieEd(r, () => { r.nombre = String(r.nombre || '').trim();
    return !r.fecha ? 'Elegí una fecha.' : !r.nombre ? 'Escribí un nombre para la reunión.' : r.ensayo && !r.ensayo.f ? 'Elegí el día del ensayo.' : r.ensayo && !r.ensayo.h ? 'Elegí la hora del ensayo.' : r.claveN && !/^\d{4}$/.test(r.claveN) ? 'La clave tiene que ser de 4 números.' : ''; });
  $('#dr').onsubmit = ev => { ev.preventDefault(); $('#edsi').click(); };
}

/** Datos → Ensayo (v307): día, hora y avisos. Los tres de siempre vienen marcados; hasta ENS_MAX marcados. */
function ensayoEd(r) {
  const d = $('#ensd'), h = $('#ensh'), a = $('#ensa'), e0 = r.ensayo; let L;   // L: los avisos que se ven, marcados (on) o no
  const armar = av => { L = ENS_AV.map(x => ({ ...x, on: av.some(y => avK(y) === avK(x)) })); av.forEach(x => { if (!L.some(y => avK(y) === avK(x))) L.push({ ...x, on: true }); }); };
  const anotar = () => { r.ensayo.av = L.filter(x => x.on).map(({ on, ...x }) => x); };
  const pinta = () => {
    if (!r.ensayo) { a.innerHTML = ''; return; }
    a.innerHTML = `<h4>Avisos</h4><p class="hint" data-1r>A la banda y a quien dirige. Hasta 5 avisos.</p>
      ${L.map((x, i) => `<label class="fila-aj"><input type="checkbox" role="switch" data-av="${i}"${x.on ? ' checked' : ''}><span><b>${avTxt(x)}</b></span></label>`).join('')}
      <button type="button" class="ensb" id="ensm">+ Aviso personalizado</button><button type="button" class="ensb" id="ensq">Quitar el ensayo</button>`;
    const tope = () => { const lleno = r.ensayo.av.length >= ENS_MAX; $('#ensm').disabled = lleno; a.querySelectorAll('[data-av]').forEach(x => { x.disabled = lleno && !x.checked; }); };
    a.querySelectorAll('[data-av]').forEach(x => { x.onchange = () => { L[+x.dataset.av].on = x.checked; anotar(); tope(); }; }); tope();
    $('#ensm').onclick = () => hojaAviso($('#ensm'), x => { const ya = L.find(y => avK(y) === avK(x)); if (ya) ya.on = true; else L.push({ ...x, on: true }); anotar(); pinta(); $('#ensm').focus({ preventScroll: true }); });
    $('#ensq').onclick = () => { delete r.ensayo; armar(ENS_AV); d.value = h.value = ''; pinta(); d.focus({ preventScroll: true }); };
  };
  d.oninput = h.oninput = () => { const nuevo = !r.ensayo; if (nuevo) r.ensayo = { av: [] }; r.ensayo.f = d.value; r.ensayo.h = h.value; $('#ede').textContent = ''; if (nuevo) { anotar(); pinta(); } };
  armar(e0 ? e0.av : ENS_AV); if (e0) { d.value = e0.f; h.value = e0.h; } pinta();
}
/** "Aviso personalizado" (ruedas, v308): días antes a una hora, o horas antes. En horas, la hora se esconde sin dejar su lugar: la hoja no cambia de alto. */
function hojaAviso(b, fn) {
  b._elegir = b; b.setAttribute('aria-label', 'Aviso personalizado');
  const { w, cerrar } = hojaCampo(b, `<div class="ruedas">${HTML_R('n', 'Cuántos')}<span aria-hidden="true"></span>${HTML_R('u', 'Días u horas antes')}</div><div id="avho">${HTML_HORA}</div>`, 'calh avh', PIE_HOJA('Agregar'));
  const q = s => w.querySelector(s), U = ['días antes', 'horas antes']; let n = () => '3', u = () => U[0];
  const rotular = () => { const uno = n() === '1', D = q('[data-r="u"]').children; if (D.length) { D[0].textContent = uno ? 'día antes' : U[0]; D[1].textContent = uno ? 'hora antes' : U[1]; } };
  const cuantos = () => { const max = u() === U[0] ? 30 : 48, v = String(Math.min(max, +n())); n = rueda(q('[data-r="n"]'), Array.from({ length: max }, (_, i) => String(i + 1)), v, false, rotular); };
  const hora = ruedasHora(w, '10:00'); cuantos();
  u = rueda(q('[data-r="u"]'), U, U[0], false, x => { q('#avho').style.visibility = x === U[0] ? '' : 'hidden'; u = () => x; cuantos(); });
  q('[data-listo]').onclick = () => { cerrar(); fn(u() === U[0] ? { d: +n(), h: hora() } : { hs: +n() }); };
  q('.rueda').focus({ preventScroll: true });
}

/** Admin con sesión de Google vigente (no en el modo demo). */
// Dueño o Administrador (SPEC §13.1). El rol lo dice el motor (miRol) al ingresar; un Usuario con cuenta no es admin.
const esAdmin = () => !DEMO && !!ADMIN && ADMIN.exp * 1000 > Date.now() + 60000 && (ADMIN.rol === 'duenio' || ADMIN.rol === 'admin');
/** Canciones: orden, tono, quién dirige cada una, partes (dinámicas), agregar, medley y notas. */
function edCanciones(r) {
  // En un medley, la sugerencia es la de su primera canción (la del tono de inicio).
  const sugItem = c => txtPersona(tonoPersona(r, c.tipo === 'medley' ? ((c.canciones || [])[0] || {}).id : c.id, c.quien || r.director));
  // Medley: un renglón por canción ("Digno de adorar  Medley" / "+ Hermoso nombre"); los nombres largos se cortan con "…".
  const nombreFila = c => {
    if (c.tipo !== 'medley') return `<span class="edt">${esc(tituloItem(c))}</span>`;
    const N = (c.canciones || []).map(x => (songBy(x.id) || {}).titulo).filter(Boolean);
    return `<span class="edt med">${N.map((n, k) => `<span class="nm">${k ? '+ ' : ''}${esc(n)}</span>`).join('')}<small class="medtag">Medley</small></span>`;
  };
  const herr = i => `<span class="tools"><button type="button" data-up="${i}" aria-label="Subir"${i ? '' : ' disabled'}>▲</button><button type="button" data-dn="${i}" aria-label="Bajar"${i < r.canciones.length - 1 ? '' : ' disabled'}>▼</button><button type="button" data-rm="${i}" aria-label="Quitar">✕</button></span>`;
  let nv = 0; const rows = r.canciones.map((c, i) => {
    if (esNota(c)) return `<li class="ed ednota"><div class="edh"><button type="button" class="edn" data-ni="${i}" aria-label="Editar nota: ${esc(tituloNota(c.nota))}"><span class="num">📝</span><span class="edt">${esc(tituloNota(c.nota))}${c.priv ? ' ' + CANDADO : ''}</span></button>${herr(i)}</div></li>`;
    if (!SONGS.length) return ''; nv++;
    if (!itemOk(c)) { const n = nombreBorrada(c); return `<li class="ed"><div class="edh borrada"><span class="edn"><span class="num">${nv}</span><span class="edt">${BORRADA}${n ? `<small>${esc(n)}</small>` : ''}</span></span>${herr(i)}</div></li>`; }
    // Tocar el nombre abre el editor de partes (el renglón de tono y Dirige no abre nada).
    return `<li class="ed"><div class="edh"><button type="button" class="edn" data-pa="${i}" aria-label="${esc(tituloItem(c))}: ordenar partes"><span class="num">${nv}</span>${nombreFila(c)}${ICON.chev}</button><span class="tools">
      <button type="button" data-up="${i}" aria-label="Subir"${i ? '' : ' disabled'}>▲</button><button type="button" data-dn="${i}" aria-label="Bajar"${i < r.canciones.length - 1 ? '' : ' disabled'}>▼</button><button type="button" data-rm="${i}" aria-label="Quitar">✕</button></span></div>
      <div class="edr una"><label>Tono<select data-k="${i}">${KEYS.map(k => `<option value="${k}"${k === c.tono ? ' selected' : ''}>${nomTono(c, k)}</option>`).join('')}</select></label>
      <label>Dirige${personSelect(`data-q="${i}"`, c.quien)}</label></div><p class="sugp" data-sp="${i}">${sugItem(c)}</p></li>`; }).join('');
  app.innerHTML = `${cabEd('canciones')}${avisoFaltan(r)}
  <ol class="list">${rows || '<li class="empty">Agregá la primera canción con el buscador.</li>'}</ol>
  <div class="form"><label>Agregar canción<input id="ad" type="search" autocomplete="off" placeholder="Buscar por nombre, intérprete o frase"></label>
    <ul class="list sugg" id="sg"></ul>
    <div class="edr"><button type="button" id="mb" aria-expanded="false">Crear medley</button><button type="button" id="nn">+ Nota</button></div>
    <div class="medbox" id="mbx" hidden>
      <p class="hint" data-1r>Elegí dos o más. Se ordenan con ≡.</p>
      <ol class="medsel" id="mbl"></ol>
      <label>Agregar canción al medley<input id="mbq" type="search" autocomplete="off" placeholder="Buscar por nombre o frase"></label>
      <ul class="list sugg" id="mbs"></ul>
      <div class="edr"><label>Tono de inicio<select id="mbt"></select></label>
        <button type="button" class="primary" id="mbok" disabled>Crear y ordenar partes</button><button type="button" id="mbc">Cancelar</button></div>
    </div></div>${pieEd()}`;
  activarPieEd(r);
  // Al redibujar, cada fila se desliza desde donde estaba (ver moverFilas). filas = las canciones tal como se dibujaron.
  const filas = r.canciones.slice(), idx = li => { const b = li.querySelector('[data-rm]'); return b ? +b.dataset.rm : -1; };
  const re = () => {
    const A = medirFilas($('ol.list'), li => filas[idx(li)]), fr = $('.form')?.getBoundingClientRect();
    const y = scrollY; edCanciones(r); scrollTo(0, y);
    moverFilas(A, $('ol.list'), li => r.canciones[idx(li)], [[$('.form'), fr]]);
  };
  const swap = (a, b) => { [r.canciones[a], r.canciones[b]] = [r.canciones[b], r.canciones[a]]; re(); };
  $$('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up - 1, +b.dataset.up));
  $$('[data-dn]').forEach(b => b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1));
  $$('[data-rm]').forEach(b => b.onclick = () => { r.canciones.splice(+b.dataset.rm, 1); re(); });
  $$('[data-k]').forEach(x => x.onchange = () => { cambiarInicio(r.canciones[+x.dataset.k], x.value); });
  $$('[data-q]').forEach(x => wirePerson(x, v => { const c = r.canciones[+x.dataset.q]; c.quien = v;
    const p = $(`[data-sp="${x.dataset.q}"]`); if (p) p.innerHTML = sugItem(c); }));
  $$('[data-pa]').forEach(b => b.onclick = () => go(rutaEd(r, 'canciones/' + b.dataset.pa)));
  // Notas de la reunión: se escriben en una hoja; vacía = se quita. "+ Nota" la agrega al final (se mueve con ▲ ▼).
  $$('[data-ni]').forEach(b => b.onclick = () => { const c = r.canciones[+b.dataset.ni];
    hojaTexto('Nota de la reunión', c.nota, 1000, /*1r SH*/'La primera línea es el título', (t, pv) => { if (t) { c.nota = t; if (pv) c.priv = true; else delete c.priv; } else r.canciones.splice(+b.dataset.ni, 1); re(); }, !!c.priv); });
  $('#nn').onclick = () => hojaTexto('Nota de la reunión', '', 1000, /*1r SH*/'La primera línea es el título', (t, pv) => { if (t) { r.canciones.push(pv ? { nota: t, priv: true } : { nota: t }); re(); } }, false);
  const ad = $('#ad'), sg = $('#sg');
  // Al tocar el buscador aparece la lista completa; al escribir se va filtrando.
  const showSg = () => {
    const f = buscar(ad.value.trim());
    sg.innerHTML = f.map(x => songItem(x, 'data-a')).join('') || '<li class="empty">Sin resultados. Probá con otra palabra.</li>';
  };
  ad.oninput = showSg;
  ad.onfocus = ad.onclick = () => { if (sg.innerHTML) return; showSg(); openAnim(sg); };
  ad.onblur = () => setTimeout(() => { if (document.activeElement !== ad) sg.innerHTML = ''; }, 150);
  sg.onmousedown = e => e.preventDefault(); // que tocar una opción no cierre la lista antes del click
  // Al elegirla: "Como la última vez" (copia el arreglo de la última reunión donde se tocó) o "Versión base".
  sg.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return;
    const s = songBy(b.dataset.a); if (!s) return;
    const g = tonoPersona(r, s.id, r.director);
    const agregar = it => { if (g && it.tono !== g.t) cambiarInicio(it, g.t); r.canciones.push(it); re(); $('#ad')?.focus(); };
    const base = { id: rid(s), tono: g ? g.t : tonoInicial(s), quien: r.director, desde: 'base', arr: defArr(s), ordenPropio: false };
    const ult = ultimaVezItem(r, s.id);
    if (!ult) return agregar(base);
    ad.blur(); sg.innerHTML = '';
    hojaComoUltima(s, ult, base, agregar, g && g.t);
  };
  // ---- Crear medley: canciones (búsqueda en vivo) y tono de inicio; después se abre el editor de partes.
  const med = [], mbx = $('#mbx'), mbq = $('#mbq'), mbs = $('#mbs'), mbt = $('#mbt');
  let tonoElegido = false;
  let pintados = [];
  const pintaMed = sinAnim => {
    const A = sinAnim ? new Map() : medirFilas($('#mbl'), (li, k) => pintados[k]);
    $('#mbl').innerHTML = med.map((s, k) => `<li>${med.length > 1 ? `<button type="button" class="sh" data-mh="${k}" aria-label="Mover ${esc(s.titulo)} (flechas arriba y abajo)"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12M3 9h12M3 13h12"/></svg></button>` : ''}<span class="num">${k + 1}</span>${(g => `<span class="mbn"><b>${esc(s.titulo)}</b>${g ? `<small class="sugp">${txtPersona(g)}</small>` : ''}</span><span class="key">${esc(escrito(s, g ? g.t : tonoInicial(s)))}</span>`)(tonoPersona(r, s.id, r.director))}</li>`).join('');
    moverFilas(A, $('#mbl'), (li, k) => med[k]); pintados = med.slice();
    const L = [...$('#mbl').children];
    // Deslizar a la izquierda (o Suprimir en la manija) la quita; "Deshacer" la vuelve a su lugar.
    const quitar = k => { const [x] = med.splice(k, 1); pintaMed(); avisoDeshacer('Canción quitada', () => { med.splice(k, 0, x); pintaMed(); }); };
    deslizar(L, quitar);
    L.forEach((li, k) => { const h = li.querySelector('[data-mh]'); if (h) h.addEventListener('keydown', e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); quitar(k); } }); });
    arrastrar($('#mbl'), L.map(li => [li]), L.map(li => li.querySelector('[data-mh]')), (a, b, tecla) => {
      const [x] = med.splice(a, 1); med.splice(b, 0, x); pintaMed(tecla); if (tecla) { const f = $(`[data-mh="${b}"]`); if (f) f.focus(); }
    });
    if (!tonoElegido) { const t = med[0] ? ((tonoPersona(r, med[0].id, r.director) || {}).t || tonoInicial(med[0])) : ''; mbt.innerHTML = KEYS.map(k => `<option${k === t ? ' selected' : ''}>${k}</option>`).join(''); }
    $('#mbok').disabled = med.length < 2;
  };
  $('#mb').onclick = () => { const abre = mbx.hidden; mbx.hidden = !abre; $('#mb').setAttribute('aria-expanded', String(abre)); if (abre) pintaMed(); };   // v285: sin foco en el buscador (el teclado, solo si se toca)
  $('#mbc').onclick = () => { med.length = 0; tonoElegido = false; mbq.value = ''; mbs.innerHTML = ''; mbx.hidden = true; $('#mb').setAttribute('aria-expanded', 'false'); };
  mbt.onchange = () => { tonoElegido = true; };
  const showMb = () => {
    const f = buscar(mbq.value.trim());
    mbs.innerHTML = f.map(x => songItem(x, 'data-mb')).join('') || '<li class="empty">Sin resultados. Probá con otra palabra.</li>';
  };
  mbq.oninput = showMb;
  mbq.onfocus = mbq.onclick = () => { if (mbs.innerHTML) return; showMb(); openAnim(mbs); };
  mbq.onblur = () => setTimeout(() => { if (document.activeElement !== mbq) mbs.innerHTML = ''; }, 150);
  mbs.onmousedown = e => e.preventDefault();
  mbs.onclick = e => { const b = e.target.closest('[data-mb]'); if (!b) return; const s0 = songBy(b.dataset.mb); if (!s0) return;
    med.push(s0); mbq.value = ''; showMb(); pintaMed(); };
  $('#mbok').onclick = () => {
    if (med.length < 2) return;
    // Un medley es siempre modulante; sus partes son las de todas las canciones, en orden, cada una con su canción.
    r.canciones.push({ tipo: 'medley', tono: mbt.value, quien: r.director, canciones: med.map(s => ({ id: rid(s) })),
      arr: [].concat(...med.map(s => defArr(s).map(e => ({ ...e, cancion: s.id })))) });
    go(rutaEd(r, 'canciones/' + (r.canciones.length - 1)));
  };
}

// ---------- Arrastre de grupos ----------
/**
 * Reordenar arrastrando: grupos[k] = elementos que se mueven juntos (una canción del medley con todas sus partes,
 * o un renglón); handles[k] = su manija. También con las flechas arriba/abajo cuando la manija tiene el foco.
 * onDrop(desde, hasta, conTeclado) recibe índices de grupo.
 */
/**
 * Deslizar hacia la izquierda para borrar: items[k] es el elemento; al soltar pasado un tercio del ancho, onBorrar(k).
 * La manija de arrastre (.h, .sh) no desliza. Si hubo deslizamiento, el toque no cuenta como click.
 */
function deslizar(items, onBorrar) {
  items.forEach((li, k) => {
    li.addEventListener('pointerdown', ev => {
      if (ev.button || ev.target.closest('.h, .sh, select, input')) return;
      const x0 = ev.clientX, y0 = ev.clientY; let dx = 0, activo = false;
      const mueve = e => {
        dx = Math.min(0, e.clientX - x0);
        if (!activo) { if (Math.abs(e.clientY - y0) > 12) return fin(); if (dx > -12) return; activo = true; li.setPointerCapture(e.pointerId); li.classList.add('swipe'); }
        li.style.translate = `${dx}px 0`; li.style.opacity = String(1 + dx / li.offsetWidth);
      };
      const fin = () => {
        li.removeEventListener('pointermove', mueve); li.removeEventListener('pointerup', suelta); li.removeEventListener('pointercancel', fin);
        if (!activo) return; li.classList.remove('swipe'); li.style.translate = ''; li.style.opacity = '';
        // El click que sigue al deslizamiento no abre nada.
        const tapa = e => { e.stopPropagation(); e.preventDefault(); };
        li.addEventListener('click', tapa, { capture: true, once: true }); setTimeout(() => li.removeEventListener('click', tapa, { capture: true }), 400);
      };
      const suelta = () => { const borra = activo && -dx > li.offsetWidth / 3;
        if (borra && !reduced()) { const t0 = li.style.translate, o0 = +li.style.opacity || 1; li.classList.add('ido'); fin();
          li.animate([{ translate: t0, opacity: o0 }, { translate: '-100% 0', opacity: 0 }], { duration: T.filaFuera, easing: EASE, fill: 'forwards' }).finished.then(() => onBorrar(k), () => {});
          return; }
        fin(); if (borra) onBorrar(k); };
      li.addEventListener('pointermove', mueve); li.addEventListener('pointerup', suelta); li.addEventListener('pointercancel', fin);
    });
  });
}

function arrastrar(lista, grupos, handles, onDrop) {
  handles.forEach((h, k) => {
    if (!h) return;
    h.addEventListener('keydown', ev => {
      const n = ev.key === 'ArrowUp' ? k - 1 : ev.key === 'ArrowDown' ? k + 1 : -1;
      if (n < 0 || n >= grupos.length) return; ev.preventDefault(); onDrop(k, n, true);
    });
    h.addEventListener('pointerdown', ev => {
      if (ev.button || grupos.length < 2) return; ev.preventDefault();
      const caja = g => ({ t: g[0].getBoundingClientRect().top + scrollY, b: g[g.length - 1].getBoundingClientRect().bottom + scrollY });
      const G = grupos.map(caja), mid = G.map(g => (g.t + g.b) / 2);
      const gap = k + 1 < G.length ? G[k + 1].t - G[k].b : G[k].t - G[k - 1].b, alto = G[k].b - G[k].t + gap;
      const y0 = ev.clientY + scrollY; let py = ev.clientY, dest = k, raf = 0;
      h.setPointerCapture(ev.pointerId); grupos[k].forEach(x => x.classList.add('lift')); lista.classList.add('drag'); lista.classList.toggle('grupo', grupos[k].length > 1);
      const pinta = () => {
        const dy = py + scrollY - y0, centro = mid[k] + dy;
        grupos[k].forEach(x => { x.style.translate = `0 ${dy}px`; });
        dest = k;
        for (let n = k + 1; n < G.length && centro > mid[n]; n++) dest = n;
        for (let n = k - 1; n >= 0 && centro < mid[n]; n--) dest = n;
        grupos.forEach((g, n) => { if (n === k) return; const d = n > k && n <= dest ? -alto : n < k && n >= dest ? alto : 0; g.forEach(x => { x.style.translate = d ? `0 ${d}px` : ''; }); });
      };
      // Cerca del borde de la pantalla se desplaza solo.
      const auto = () => { const v = py < 80 ? -10 : py > innerHeight - 80 ? 10 : 0; if (v) { scrollBy(0, v); pinta(); } raf = requestAnimationFrame(auto); };
      raf = requestAnimationFrame(auto);
      h.onpointermove = e2 => { py = e2.clientY; pinta(); };
      h.onpointerup = h.onpointercancel = () => {
        cancelAnimationFrame(raf); h.onpointermove = h.onpointerup = h.onpointercancel = null;
        // Primero se redibuja (así las filas se miden donde quedaron y se deslizan desde ahí) y después se limpia.
        if (dest !== k) onDrop(k, dest, false);
        grupos.forEach(g => g.forEach(x => { x.style.translate = ''; x.classList.remove('lift'); })); lista.classList.remove('drag', 'grupo');
      };
    });
  });
}

// ---------- Partes ----------
function parts(r, i, abrirTono) {
  const c = r.canciones[i]; if (!c || !itemOk(c)) return edCanciones(r);
  setTabs(null);
  // Canción o medley: SG = id → canción. En un medley cada parte dice de qué canción es (e.cancion).
  const medley = c.tipo === 'medley', ids = medley ? (c.canciones || []).map(x => x.id) : [c.id];
  const SG = {}; ids.forEach(id => { const x = songBy(id); if (x) SG[id] = x; });
  const idDe = e => medley ? e.cancion : c.id, AB_ = {}, ABde = id => AB_[id] || (AB_[id] = SG[id] ? blocksOf(SG[id]) : []);
  const blq = e => ABde(idDe(e))[e.src];
  const primera = SG[ids.find(id => SG[id])];
  // Letra de una parte para el resumen: sin "(Sube a X)"; si el bloque solo trae esa indicación, la del bloque que repite.
  const letraDe = (id, src) => SG[id] ? blockText(contenidoDe(SG[id], src)).filter(t => !SUBA.test(t)) : [];
  const letra = e => letraDe(idDe(e), e.src);
  const baseArr = () => medley ? [].concat(...ids.filter(id => SG[id]).map(id => defArr(SG[id]).map(e => ({ ...e, cancion: id })))) : defArr(SG[c.id]);
  // Tono de cada parte, calculado igual que en la hoja (tonosDelItem).
  const TD = tonosDelItem(c, SG), modul = TD.modulante, PT = TD.partes;
  const antI = j => { for (let k = j - 1; k >= 0; k--) if (!PT[k].transicion) return k; return -1; };
  const ant = j => { const k = antI(j); return k < 0 ? null : PT[k]; };
  const sig = j => { for (let k = j + 1; k < PT.length; k++) if (!PT[k].transicion) return PT[k]; return null; };
  // Con Modulante, un título que nombra un tono ("Inter para subir a A") va con el tono transportado.
  const nom = e => { const j = c.arr.indexOf(e), o = j >= 0 && modul ? PT[j] : null;
    return tituloTransportado(base(e.label || ''), o ? o.sh : 0, k => nomTono(c, k)) || '(inicio)'; };
  const opts = (t, extra) => extra + [...Array(12)].map((_, n) => tonoMas(/m$/.test(t) ? 'Cm' : 'C', n))
    .map(k => `<option value="${k}"${extra || intervalo(k, t) ? '' : ' selected'}>${esc(nomTono(c, k))}</option>`).join('');
  const DIF = [[0, '='], [1, '+½'], [2, '+1'], [-1, '−½']];
  // Chip de tono: "E" si sigue igual que la parte anterior, "↑ A" / "↓ G" si cambia. Solo con Modulante.
  const chip = j => {
    const o = PT[j]; if (!modul || o.transicion) return '';
    if (antI(j) < 0) return `<span class="k" title="Tono de inicio">${esc(nomTono(c, o.tono))}</span>`;
    const d = intervalo(ant(j).tono, o.tono), fl = d > 0 ? '↑ ' : d < 0 ? '↓ ' : '';
    return `<button type="button" class="k${d > 0 ? ' up' : d < 0 ? ' dn' : ''}" data-k="${j}" aria-haspopup="dialog" aria-label="Tono ${esc(nomTono(c, o.tono))}${d ? (d > 0 ? ', sube' : ', baja') : ''}. Cambiar el tono de ${esc(nom(c.arr[j]))}">${fl}${esc(nomTono(c, o.tono))}</button>`;
  };
  const nota = j => { const o = PT[j]; return o.transicion && modul ? `<div class="x">Toma el tono de la parte siguiente${o.ver ? ` · <i>${esc(nomTono(c, o.tono))}</i>` : ''}</div>` : ''; };
  // "Mostrar igual": en las transiciones y en las partes con [ ], cuando la siguiente queda en el mismo tono
  // (los ( ) se ven siempre).
  const conPuente = e => { const b = blq(e); return !!(b && b.lines.some(l => l.modula)); };
  const mostrarDe = (e, j) => {
    const o = PT[j]; if (!sig(j) || !(o.transicion || conPuente(e)) || (o.cambia && !e.mostrar)) return '';
    return `<label><input type="checkbox" data-mi="${j}"${e.mostrar ? ' checked' : ''}> Mostrar igual ${o.transicion ? 'esta transición' : 'los acordes [ ]'}</label>`;
  };
  const secciones = c.arr.map((e, j) => [e, j]).filter(([e, j]) => !PT[j].transicion && blq(e))
    .filter(([e], k, a) => a.findIndex(([x]) => x.src === e.src && idDe(x) === idDe(e)) === k);
  // En un medley, el nombre de la canción va arriba de su primera parte (y cada vez que cambia de canción).
  const tituloDe = id => (SG[id] || {}).titulo || '';
  // Tramos seguidos de partes de una misma canción: se mueven juntos desde la manija del nombre de la canción.
  const tramos = []; c.arr.forEach((e, j) => { if (medley && j && idDe(c.arr[j - 1]) === idDe(e)) tramos[tramos.length - 1].b = j; else tramos.push({ a: j, b: j }); });
  const cancionDe = j => { if (!medley) return ''; const k = tramos.findIndex(t => t.a === j); if (k < 0) return ''; const tt = tituloDe(idDe(c.arr[j]));
    return `<div class="so">${tramos.length > 1 ? `<button type="button" class="sh" data-sh="${k}" aria-label="Mover ${esc(tt)} con todas sus partes (flechas arriba y abajo)"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12M3 9h12M3 13h12"/></svg></button>` : ''}<span>${esc(tt)}</span></div>`; };
  const agregar = medley
    ? ids.filter(id => SG[id]).map(id => `<optgroup label="${esc(tituloDe(id))}">${ABde(id).filter(b => b.has).map(b => `<option value="${esc(id)}|${b.id}">${esc((b.label || '(inicio)') + ' — ' + (letraDe(id, b.id)[0] || 'instrumental'))}</option>`).join('')}</optgroup>`).join('')
    : ABde(c.id).filter(b => b.has).map(b => `<option value="${esc(c.id)}|${b.id}">${esc((b.label || '(inicio)') + ' — ' + (letraDe(c.id, b.id)[0] || 'instrumental'))}</option>`).join('');
  // Renglones de dinámica: slot j = antes de la parte j (e.dinAntes); slot n = al final (c.dinFin). ▲ ▼ los mueven de a un
  // lugar, cruzando partes; tocarlos los edita o quita.
  const slot = (j, crear) => { const o = j < c.arr.length ? c.arr[j] : c, k = j < c.arr.length ? 'dinAntes' : 'dinFin';
    if (crear && !o[k]) o[k] = []; return o[k] || []; };
  const limpiarSlot = j => { const o = j < c.arr.length ? c.arr[j] : c, k = j < c.arr.length ? 'dinAntes' : 'dinFin'; if (o[k] && !o[k].length) delete o[k]; };
  const nDl = () => { let n = 0; for (let j = 0; j <= c.arr.length; j++) n += slot(j).length; return n; };
  let pos = 0;
  const dlEd = j => { const L = slot(j); if (!j) pos = 0; return L.length ? `<div class="dled">${L.map((t, k) => { const q = pos++;
    return `<div class="dlr"><button type="button" class="dinb dlt" data-dl="${j}.${k}">▸ ${esc(t)}</button><button type="button" data-dlu="${j}.${k}" aria-label="Subir"${q ? '' : ' disabled'}>▲</button><button type="button" data-dld="${j}.${k}" aria-label="Bajar"${q < nDl() - 1 ? '' : ' disabled'}>▼</button></div>`; }).join('')}</div>` : ''; };
  const moverDl = (j, k, d) => { const L = slot(j, true), [t] = L.splice(k, 1);
    if (d < 0) { if (k > 0) L.splice(k - 1, 0, t); else slot(j - 1, true).push(t); }
    else { if (k < L.length) L.splice(k + 1, 0, t); else slot(j + 1, true).unshift(t); }
    for (let x = 0; x <= c.arr.length; x++) limpiarSlot(x); re(); };
  const MANIJA = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12M3 9h12M3 13h12"/></svg>';
  app.innerHTML = `${back()}<h2 class="title">${esc(tituloItem(c))}</h2><p class="meta">${medley ? 'Medley · ' : ''}Orden de las partes</p>
  <div class="modbox"><label class="sw"><input type="checkbox" id="mo"${modul ? ' checked' : ''}${medley ? ' disabled' : ''}> Modulante</label><p class="hint" data-1r>${medley ? /*1r H*/'En un medley, siempre permitido' : 'Permite cambiar de tono entre partes'}</p>
    <div class="edr"><label>Tono de inicio<select id="ti">${opts(c.tono || tonoInicial(primera), '')}</select></label></div></div>
  <ol class="pl">${c.arr.map((e, j) => `<li class="pc${PT[j].transicion ? ' tr' : ''}">${dlEd(j)}${cancionDe(j)}
    <button type="button" class="h" data-h="${j}" aria-label="Mover ${esc(nom(e))} (flechas arriba y abajo)">${MANIJA}</button>
    <div class="t"><b>${esc(nom(e))}</b><button type="button" class="rp${rOf(e) > 1 ? ' mas' : ''}" data-r="${j}" aria-haspopup="true" aria-expanded="false" aria-label="Repeticiones: ${rOf(e)}">x${rOf(e)}</button></div>
    ${chip(j)}<button type="button" class="m" data-o="${j}" aria-haspopup="true" aria-expanded="false" aria-label="Más opciones de ${esc(nom(e))}">⋯</button>
    <button type="button" class="pv" data-v="${j}" aria-expanded="false">${esc(letra(e)[0] || 'Sin letra (instrumental)')}</button>
    ${nota(j)}${e.din ? `<button type="button" class="dinb dinp" data-dn2="${j}">▸ ${esc(e.din)}</button>` : ''}
    <div class="pvb" hidden><div class="pvb-in">${letra(e).map(t => `<div>${esc(t)}</div>`).join('') || '<div>Sin letra (instrumental)</div>'}</div></div></li>`).join('')}</ol>
  ${dlEd(c.arr.length)}
  <div class="form"><label>Agregar parte<select id="ap"><option value="">Elegir…</option>${agregar}</select></label>
    ${modul ? `<label>+ Agregar sección (copia de una parte, con tono nuevo)<select id="as"><option value="">Elegir…</option>${secciones.map(([e, j]) => `<option value="${j}">${esc(nom(e) + ' — ' + nomTono(c, PT[j].tono))}</option>`).join('')}</select></label>` : ''}
    <button type="button" id="rs">Volver al orden original</button><button type="button" class="primary" id="ok">Listo</button></div>`;
  // En un medley, el orden de las canciones (y el nombre "A + B + C") sigue a la primera parte de cada una.
  const ordenar = () => { if (!medley) return; const pos = id => { const k = c.arr.findIndex(e => e.cancion === id); return k < 0 ? 1e9 : k; };
    c.canciones = c.canciones.map((x, n) => [x, n]).sort((a, b) => pos(a[0].id) - pos(b[0].id) || a[1] - b[1]).map(a => a[0]); };
  // v206: el orden queda marcado como propio solo si la estructura difiere de la del Word ("Volver al orden original" lo quita).
  const re = abrir => { ordenar(); if (!medley) c.ordenPropio = !mismaEstructura(SG[c.id], c.arr); const y = scrollY; parts(r, i, abrir); scrollTo(0, y); };
  if (medley && tramos.length > 1) {
    const L = [...$('.pl').children];
    arrastrar($('.pl'), tramos.map(t => L.slice(t.a, t.b + 1)), tramos.map((t, k) => $(`[data-sh="${k}"]`)), (a, b, tecla) => {
      const bl = tramos.map(t => c.arr.slice(t.a, t.b + 1)), [x] = bl.splice(a, 1); bl.splice(b, 0, x); c.arr = [].concat(...bl); re();
      if (tecla) { const f = $(`[data-sh="${b}"]`); if (f) f.focus(); }
    });
  }
  $('#rs').onclick = () => { c.arr = baseArr(); re(); };
  $('#ok').onclick = () => go(rutaEd(r, 'canciones'), 'back');
  // La copia va sin pid: el motor le da uno nuevo (y la app lo toma al guardar).
  const copia = j => { const x = { ...c.arr[j] }; delete x.pid; delete x.din; delete x.dinAntes; return x; };
  // Dinámicas (prueba-guia): en el título de una parte, o renglón propio; vacía = se quita.
  const dinDe = (o, nomb) => hojaTexto(`Dinámica de ${nomb}`, o.din || '', 140,
    /*1r SH*/'Va junto al título. La ven todos.', t => { if (t) o.din = t; else delete o.din; re(); });
  const renglon = (j, k) => hojaTexto('Renglón de dinámica', k == null ? '' : slot(j)[k], 140,
    k == null ? /*1r SH*/'En su propio renglón. Se mueve con ▲ ▼.' : 'La ven todos, en Cantante y Músico.',
    t => { const L = slot(j, true); if (k == null) { if (t) L.push(t); } else if (t) L[k] = t; else L.splice(k, 1); limpiarSlot(j); re(); });
  $('#mo').onchange = e => { if (medley) return; c.modulante = e.target.checked; re(); };
  $('#ti').onchange = e => { cambiarInicio(c, e.target.value); re(); };
  const jk = b => b.split('.').map(Number);
  $$('[data-dl]').forEach(b => b.onclick = () => renglon(...jk(b.dataset.dl)));
  $$('[data-dlu]').forEach(b => b.onclick = () => moverDl(...jk(b.dataset.dlu), -1));
  $$('[data-dld]').forEach(b => b.onclick = () => moverDl(...jk(b.dataset.dld), 1));
  $$('[data-dn2]').forEach(b => b.onclick = () => { const e = c.arr[+b.dataset.dn2]; dinDe(e, nom(e)); });
  // "+ Agregar sección": copia de la parte elegida al final, medio tono arriba de la última parte.
  if ($('#as')) $('#as').onchange = e => { const j = +e.target.value; if (e.target.value === '' || !c.arr[j]) return;
    const x = copia(j), ult = [...PT].reverse().find(o => !o.transicion); delete x.mostrar;
    x.tono = tonoMas(ult ? ult.tono : c.tono, 1); c.arr.push(x); re(); };
  $$('[data-v]').forEach(b => b.onclick = () => {
    const li = b.closest('li'), box = li.querySelector('.pvb'), open = li.classList.toggle('open');
    b.setAttribute('aria-expanded', String(open));
    // Se abre y se cierra en el acto (sin animar el alto, que recalcula la página); al abrir, la vista previa aparece con un fundido corto.
    box.hidden = !open;
    if (open && !reduced()) box.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: EASE });
  });
  $('#ap').onchange = e => { const [id, n] = e.target.value.split('|'), b = ABde(id)[+n];
    if (b) { const x = { src: b.id, label: b.label, rep: 1 }; if (medley) x.cancion = id; c.arr.push(x); re(); } };

  // Repeticiones: − x2 +, sin volver a dibujar la página (no cambia ningún tono).
  $$('[data-r]').forEach(btn => btn.onclick = () => {
    const e = c.arr[+btn.dataset.r];
    pop(btn, 'step', `<button type="button" data-s="-1" aria-label="Menos repeticiones">−</button><b aria-live="polite"></b><button type="button" data-s="1" aria-label="Más repeticiones">+</button>`, p => {
      const pinta = () => { const n = rOf(e); p.querySelector('b').textContent = 'x' + n; btn.textContent = 'x' + n;
        btn.classList.toggle('mas', n > 1); btn.setAttribute('aria-label', 'Repeticiones: ' + n);
        p.querySelector('[data-s="-1"]').disabled = n <= 1; p.querySelector('[data-s="1"]').disabled = n >= 9; };
      p.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { e.rep = Math.max(1, Math.min(9, rOf(e) + +x.dataset.s)); pinta(); });
      pinta();
    });
  });
  // Borrar una parte (deslizando a la izquierda o desde ⋯): sin confirmación, con "Deshacer".
  // Los renglones de dinámica de una parte borrada pasan a la siguiente (o al final); Deshacer los devuelve.
  const borrarParte = j => { const [x] = c.arr.splice(j, 1), m = (x.dinAntes || []).length; if (m) slot(j, true).unshift(...x.dinAntes); re();
    avisoDeshacer('Parte borrada', () => { if (m) { slot(j).splice(0, m); limpiarSlot(j); } c.arr.splice(j, 0, x); re(); }); };
  deslizar($$('.pl > .pc'), borrarParte);
  // ⋯: Duplicar, Mostrar igual (solo donde corresponde) y Quitar.
  $$('[data-o]').forEach(btn => btn.onclick = () => {
    const j = +btn.dataset.o, e = c.arr[j], mi = mostrarDe(e, j);
    pop(btn, 'menu', `<button type="button" data-a="din">Dinámica…</button><button type="button" data-a="dup">Duplicar</button>${mi}<div class="sep"></div><button type="button" class="del" data-a="del">Quitar</button>`, (p, cerrar) => {
      p.querySelector('[data-a="din"]').onclick = () => { cerrar(); dinDe(e, nom(e)); };
      p.querySelector('[data-a="dup"]').onclick = () => { cerrar(); c.arr.splice(j + 1, 0, copia(j)); re(); };
      p.querySelector('[data-a="del"]').onclick = () => { cerrar(); borrarParte(j); };
      const x = p.querySelector('[data-mi]'); if (x) x.onchange = () => { if (x.checked) e.mostrar = true; else delete e.mostrar; cerrar(); re(); };
    });
  });

  // ---- Hoja de tono: =, +½, +1, −½ respecto de la parte anterior, o un tono de los 12. Se aplica al tocar; "Listo" cierra.
  const hoja = (j, sinAnim) => {
    const o = PT[j], k = antI(j); if (k < 0 || !modul || o.transicion) return;
    const a = PT[k], e = c.arr[j], d = intervalo(a.tono, o.tono);
    // Tono original: el que tendría la parte sin tono elegido.
    const sinTono = c.arr.map((x, n) => { if (n !== j) return x; const y = { ...x }; delete y.tono; return y; });
    const orig = tonosDelItem({ ...c, arr: sinTono }, SG).partes[j].tono;
    const doce = [...Array(12)].map((_, n) => tonoMas(/m$/.test(o.tono) ? 'Cm' : 'C', n));
    const w = document.createElement('div'); w.className = 'tsheetw';
    w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="bar"></div>
      <h3 id="sh-t">Tono de ${esc(nom(e))}</h3><p>Respecto de la parte anterior (${esc(nom(c.arr[k]))}, en ${esc(nomTono(c, a.tono))})</p>
      <div class="rel">${DIF.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="${d === n}">${t}<small>${n ? esc(nomTono(c, tonoMas(a.tono, n))) : 'igual'}</small></button>`).join('')}</div>
      <h4>O elegí el tono</h4>
      <div class="keys">${doce.map(t => `<button type="button" data-tk="${t}"${intervalo(t, orig) ? '' : ' class="orig"'} aria-pressed="${!intervalo(t, o.tono)}">${esc(nomTono(c, t))}</button>`).join('')}</div>
      <div class="orig-n">Tono original: ${esc(nomTono(c, orig))}</div>
      <button type="button" class="primary ok">Listo</button></div>`;
    app.append(w);
    const chipBtn = () => $(`[data-k="${j}"]`);
    const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla); const b = chipBtn(); if (b) b.focus({ preventScroll: true }); };
    const tecla = ev => { if (ev.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', tecla);
    // Elegir el tono original quita el tono elegido (vuelve a seguir a la parte anterior como en la canción).
    const poner = t => { if (!intervalo(t, orig)) delete e.tono; else e.tono = t; document.removeEventListener('keydown', tecla); re(j); };
    w.querySelector('.veil').onclick = cerrar; w.querySelector('.ok').onclick = cerrar;
    w.querySelectorAll('[data-n]').forEach(b => b.onclick = () => poner(tonoMas(a.tono, +b.dataset.n)));
    w.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => poner(b.dataset.tk));
    (w.querySelector('.tsheet [aria-pressed="true"]') || w.querySelector('.ok')).focus({ preventScroll: true });
    abrirHoja(w, sinAnim);
  };
  $$('[data-k]').forEach(b => b.onclick = () => hoja(+b.dataset.k));
  if (abrirTono != null) hoja(abrirTono, true);

  // ---- Mover: arrastrando la manija ≡, o con las flechas arriba/abajo cuando la manija tiene el foco.
  const lista = $('.pl');
  const mover = (a, b) => { const [x] = c.arr.splice(a, 1); c.arr.splice(b, 0, x); re(); };
  $$('[data-h]').forEach(h => {
    h.onkeydown = ev => {
      const j = +h.dataset.h, n = ev.key === 'ArrowUp' ? j - 1 : ev.key === 'ArrowDown' ? j + 1 : -1;
      if (n < 0 || n >= c.arr.length) return; ev.preventDefault(); mover(j, n); const f = $(`[data-h="${n}"]`); if (f) f.focus();
    };
    h.onpointerdown = ev => {
      if (ev.button || c.arr.length < 2) return; ev.preventDefault();
      const j = +h.dataset.h, li = h.closest('li'), items = [...lista.children];
      const top = x => x.getBoundingClientRect().top + scrollY;
      const tops = items.map(top), mid = items.map((x, k) => tops[k] + x.offsetHeight / 2);
      const paso = li.offsetHeight + (items.length > 1 ? (j ? tops[j] - tops[j - 1] - items[j - 1].offsetHeight : tops[1] - tops[0] - items[0].offsetHeight) : 0);
      const y0 = ev.clientY + scrollY; let py = ev.clientY, dest = j, raf = 0;
      h.setPointerCapture(ev.pointerId); li.classList.add('lift'); lista.classList.add('drag');
      const pinta = () => {
        const dy = py + scrollY - y0, centro = mid[j] + dy; li.style.translate = `0 ${dy}px`;
        dest = j;
        for (let k = j + 1; k < items.length && centro > mid[k]; k++) dest = k;
        for (let k = j - 1; k >= 0 && centro < mid[k]; k--) dest = k;
        items.forEach((x, k) => { if (k === j) return; const s = k > j && k <= dest ? -paso : k < j && k >= dest ? paso : 0; x.style.translate = s ? `0 ${s}px` : ''; });
      };
      // Cerca del borde de la pantalla se desplaza solo, para poder llevar la parte lejos.
      const auto = () => { const v = py < 80 ? -10 : py > innerHeight - 80 ? 10 : 0; if (v) { scrollBy(0, v); pinta(); } raf = requestAnimationFrame(auto); };
      raf = requestAnimationFrame(auto);
      h.onpointermove = e2 => { py = e2.clientY; pinta(); };
      h.onpointerup = h.onpointercancel = () => {
        cancelAnimationFrame(raf); h.onpointermove = h.onpointerup = h.onpointercancel = null;
        items.forEach(x => { x.style.translate = ''; }); li.classList.remove('lift'); lista.classList.remove('drag');
        if (dest !== j) mover(j, dest);
      };
    };
  });
}

// ---------- Ajustes (cuenta de Google y administración) ----------
// { token, email, exp, rol, llave }: rol = 'duenio' | 'admin' | 'usuario', lo dice el motor (miRol, SPEC §13.1).
// Fase 1 de PLAN-usuarios.md (09-12-2026): token es la LLAVE del motor (llave: true; 60 días desde el último uso,
// tope 1 año; la vence o cierra el motor, no la app). Una sesión de antes, sin llave, no vale desde el 25-12-2026.
const ADM_KEY = 'cancionero.admin', LLAVE_MS = 60 * 864e5;
let ADMIN = (() => { try { const a = JSON.parse(localStorage.getItem(ADM_KEY));
  // Con llave se queda adentro siempre (también sin conexión); el motor dice si se cerró (evento 'sesion-cerrada').
  if (!a || !a.llave) return null;
  a.exp = Math.floor((Date.now() + LLAVE_MS) / 1000); return a; } catch (e) { return null; } })();
const guardarAdmin = () => { try { localStorage.setItem(ADM_KEY, JSON.stringify(ADMIN)); } catch (e) {} };
// setAdmin(null) desde un error ('admin', 'cuenta'): con llave NO cierra (ese código también quiere decir "esta cuenta no
// es admin"); la llave solo se pierde con 'sesion-cerrada' o "Cerrar sesión" (forzar = true).
const setAdmin = (_, forzar) => {
  if (ADMIN && !forzar) return;
  ADMIN = null; try { localStorage.removeItem(ADM_KEY); localStorage.removeItem('cancionero.cuentas'); localStorage.removeItem('cancionero.cuentasVincular'); localStorage.removeItem('cancionero.mias'); localStorage.removeItem(CTA_K); misClaves().filter(k => k.startsWith('cancionero.v:')).forEach(k => localStorage.removeItem(k)); } catch (e) {} CTA = {}; CTA_P = null;
  tonosPoner({}); NOTAS_M = null; NOTAS_T = 0; if (!DEMO) SES.forEach(r => { r.canciones = (r.canciones || []).filter(x => !x.priv); });
  try { MIAS = []; MIAS_PEDIDAS = false; } catch (e) {}   // las cargas propias se vuelven a pedir al ingresar
};
const dispositivo = () => { const u = navigator.userAgent;
  const so = /iPhone|iPad|iPod/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Otro';
  const nav = /CriOS|Chrome/.test(u) && !/Edg/.test(u) ? 'Chrome' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : '';
  return so + (nav ? ' · ' + nav : '') + (matchMedia('(display-mode: standalone)').matches || navigator.standalone ? ' · app' : ''); };
/** Cambia un ID token de Google (válido) por una llave del motor. */
async function canjearGoogle(cred) {
  const x = await ds.entrar(cred, dispositivo(), invPend());
  ADMIN = { token: x.llave, llave: true, sid: x.sid || '', email: x.email, nombre: x.nombre || '', rol: x.rol, perfilOk: x.perfilOk !== false, exp: Math.floor((Date.now() + LLAVE_MS) / 1000) };
  guardarAdmin(); NOTAS_T = 0; tonosSync(); pedirNotas(); despuesDeEntrar(x);
}
// v281: con el link, 'ya' = la cuenta ya existía (no se suma; abre la reunión si existe); 'invalida' = el link no sirve.
// Sin Mi perfil completo (cuenta nueva), lo primero es completarlo.
function despuesDeEntrar(x) {
  if (x.inv === 'ya' || x.inv === 'invalida') invQuitar();
  if (x.inv === 'invalida') toast('Esta invitación ya no sirve.');
  if (x.perfilOk === false) { go('#/completar'); return; }
  if (x.inv === 'ya') { toast('Ya tenés cuenta.'); if (x.reunion && sesBy(x.reunion)) go('#/reunion/' + x.reunion); else if (location.hash === '#/invitacion') go(INICIO); }
}
const faltaPerfil = () => !DEMO && !!ADMIN && ADMIN.perfilOk === false;
// El motor frena una acción con la cuenta sin Mi perfil completo ('perfil'): se lleva a completarlo.
addEventListener('perfil-falta', () => { if (!ADMIN) return; ADMIN.perfilOk = false; guardarAdmin(); toast('Primero completá tu perfil.'); if (location.hash !== '#/completar') go('#/completar'); });
// El motor dice que la llave ya no vale (60 días sin usar, 1 año, o el Dueño la cerró): se sale y se avisa.
addEventListener('sesion-cerrada', () => { if (!ADMIN) return; setAdmin(null, true);
  toast(/*1r T*/'Sesión cerrada: entrá en Ajustes'); if (enAjustes()) pantalla(); });
// Al abrir con conexión (y al volver la conexión) se revisa la sesión y el rol con el motor, sin esperar.
// Lo guardado en el teléfono al instante y lo nuevo por detrás (v181): Revisiones, Mis canciones cargadas y pedidos de
// links. pintar(d) solo se vuelve a llamar si lo nuevo es distinto. Se borra al cerrar sesión (claves "cancionero.v:").
function alInstante(k, pedir, pintar, error) {
  const K = 'cancionero.v:' + k + ':' + (ADMIN ? ADMIN.email : '');
  let viejo = null; try { viejo = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  if (viejo != null) pintar(viejo);
  return pedir().then(d => { const s = JSON.stringify(d);
    if (s !== JSON.stringify(viejo)) { try { localStorage.setItem(K, s); } catch (e) {} viejo = d; pintar(d); } return d; })
    .catch(x => { if (viejo == null) error(x); });
}
// ---------- Datos de la cuenta (v180) ----------
// Rol, perfil, revisiones, avisos y sesiones abiertas llegan en UN pedido al motor (a=cuenta) y se guardan en el
// teléfono: Ajustes muestra al instante lo último guardado y lo actualiza por detrás. Pedidos seguidos (abrir la app,
// Inicio, Ajustes) dentro de 30 s comparten el mismo pedido.
const INSTRUMENTOS = ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica', 'Bajo', 'Batería', 'Saxo', 'Trompeta', 'Otro'];
const CTA_K = 'cancionero.cta';
let CTA = (() => { try { return JSON.parse(localStorage.getItem(CTA_K)) || {}; } catch (e) { return {}; } })(), CTA_P = null, CTA_T = 0;
const guardarCta = () => { try { localStorage.setItem(CTA_K, JSON.stringify(CTA)); } catch (e) {} };
const ctaMia = () => ADMIN && CTA.email && CTA.email === ADMIN.email ? CTA : {};
function datosCuenta(fuerza) {
  if (!ADMIN || !ds.cuenta) return Promise.reject(new Error('Sin sesión.'));
  if (!fuerza && CTA_P && Date.now() - CTA_T < 30000) return CTA_P;
  CTA_T = Date.now(); const nTonos = TONOS_N, yo = ADMIN.email;
  const p = CTA_P = ds.cuenta(ADMIN.token, ['revisiones', 'avisos', 'sesiones', 'notas', 'borradores', 'tonos']).then(x => {
    if (!ADMIN) return x;
    if (x.revisiones) x.revisiones = sinAprobadas(x.revisiones);   // v365
    if (x.tonos && nTonos === TONOS_N && ADMIN.email === yo) tonosPoner(x.tonos);   // v326: si mientras tanto se cambió o se mandó alguno, este ya es viejo
    x.rolCambio = ADMIN.rol !== x.rol;
    ADMIN.rol = x.rol; ADMIN.email = x.email || ADMIN.email; if (x.sid) ADMIN.sid = x.sid; if (x.perfil) { ADMIN.nombre = x.perfil.nombre; ADMIN.perfilOk = x.perfil.ok !== false; } guardarAdmin();
    CTA = { email: ADMIN.email, c: x.c, links: x.links, perfil: x.perfil, avisos: x.avisos, sesiones: x.sesiones, celulares: x.celulares }; guardarCta(); avisoPush();
    // v237: las revisiones de la cuenta quedan guardadas para que Revisiones pendientes abra al instante (misma clave que alInstante).
    if (x.revisiones) try { localStorage.setItem('cancionero.v:revisiones:' + ADMIN.email, JSON.stringify(x.revisiones)); } catch (e) {}
    if (x.borradores) ponerBorradores(x.borradores);
    if (x.perfil && x.perfil.elegir && location.hash !== '#/completar' && !document.querySelector('#bv-t')) hojaTocar(x.perfil.elegir);   // v282; con la bienvenida abierta, espera
    preguntarAvisos();   // v293
    if (x.revisiones) { const r = x.revisiones; REV_N = r.cargas.length + r.pedidos.length + (r.sugerencias || []).length; REV_AT = Date.now(); pintarNumerito();
      const b = $('#rvb'); if (b) b.innerHTML = `Revisiones pendientes${REV_N ? ` <span class="rvn">${REV_N}</span>` : ''}`; }
    return x;
  }).catch(e => { if (CTA_P === p) CTA_P = null; if (e.code === 'cuenta' || e.code === 'sesion') setAdmin(null, e.code === 'sesion'); throw e; });
  return p;
}
const revisarSesion = () => { if (DEMO || !ADMIN || !navigator.onLine) return;
  datosCuenta().then(x => { if (x.rolCambio && enAjustes()) pantalla(); }).catch(() => {}); };
addEventListener('online', revisarSesion);
// ---------- Tono personal de la cuenta (v326) ----------
// Al cambiarlo queda en el aparato al instante y en la cola (TONOS_Q), que se manda al motor; sin conexión espera. La cola va por
// cuenta: { "<email>": { clave: [d, hora del cambio] } }; en '' está lo de sin sesión, que sube al entrar (y, la primera vez, lo que
// el aparato ya tenía: sin hora, 0). El motor decide los conflictos (motor/TonosCuenta.js) y devuelve los de la cuenta.
const TONOS_K = 'cancionero.tonosCola';
const TONOS_Q = (() => { try { const q = JSON.parse(localStorage.getItem(TONOS_K)); if (q) return q; } catch (e) {}
  return { '': Object.fromEntries(Object.entries(P.tonos).map(([k, d]) => [k, [difTeclado(d), 0]])) }; })();
let TONOS_N = 0, TONOS_T = 0, TONOS_P = null;
const guardarTonosQ = () => { try { localStorage.setItem(TONOS_K, JSON.stringify(TONOS_Q)); } catch (e) {} };
if (!DEMO) guardarTonosQ();
const tonosFaltan = () => ['', ADMIN ? ADMIN.email : ''].some(e => Object.keys(TONOS_Q[e] || {}).length);
function tonoCambiar(k, d) {
  if ((P.tonos[k] || 0) === d) return;
  if (d) P.tonos[k] = d; else delete P.tonos[k]; savePrefs(); if (DEMO) return;
  const e = ADMIN ? ADMIN.email : ''; (TONOS_Q[e] = TONOS_Q[e] || {})[k] = [d, Date.now()]; guardarTonosQ(); TONOS_N++;
  tonosLuego(1200);   // varios toques seguidos, un solo pedido
}
const tonosLuego = ms => { clearTimeout(TONOS_T); TONOS_T = setTimeout(tonosSync, ms); };
/** Los de la cuenta, con lo que todavía no subió arriba. La canción abierta se transporta en el lugar. */
function tonosPoner(M) {
  const T = {}, poner = o => Object.entries(o || {}).forEach(([k, v]) => { if (v[0]) T[k] = v[0]; else delete T[k]; });
  poner(M); poner(TONOS_Q['']); if (ADMIN) poner(TONOS_Q[ADMIN.email]);
  P.tonos = T; savePrefs();
  const x = view.ctx; if (!x || !x.ses || !x.item || view.editAc || !/^#\/reunion\/[^/]+\/\d+/.test(location.hash) || !$('#sw')) return;
  const sh = shiftTo(view.song, x.item.tono) + tonoPropio(x.ses, x.item); if (!difTeclado(sh - view.shift)) return;
  const y = scrollY; view.shift = sh; drawSheet(); scrollTo(0, y);
}
/** Manda lo pendiente y trae los de la cuenta. De a uno: lo que cambia mientras tanto sale después. */
function tonosSync() {
  clearTimeout(TONOS_T);
  if (DEMO || !ADMIN || !ds.misTonos || !navigator.onLine) return Promise.resolve();
  if (TONOS_P) return TONOS_P.then(() => tonosFaltan() ? tonosSync() : undefined);
  const yo = ADMIN.email, copia = e => ({ ...TONOS_Q[e] }), subir = copia(''), cambios = copia(yo);
  return TONOS_P = ds.misTonos(ADMIN.token, { subir, cambios, movil: esIOS() || /Android/.test(navigator.userAgent), ahora: Date.now() }).then(M => {
    [['', subir], [yo, cambios]].forEach(([e, L]) => { const Q = TONOS_Q[e] || {}; Object.keys(L).forEach(k => { if (Q[k] && Q[k][1] === L[k][1] && Q[k][0] === L[k][0]) delete Q[k]; }); if (e && !Object.keys(Q).length) delete TONOS_Q[e]; });
    guardarTonosQ(); TONOS_N++; if (ADMIN && ADMIN.email === yo) tonosPoner(M);
  }).catch(e => { if (['red', 'ocupado'].includes(e.code)) tonosLuego(60000); })   // queda en la cola: también sale al volver la conexión, al abrir y con Actualizar
    .finally(() => { TONOS_P = null; });
}
addEventListener('online', tonosSync);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && tonosFaltan()) tonosSync(); });
setTimeout(() => { if (tonosFaltan()) tonosSync(); }, 1500);
setTimeout(revisarSesion, 1500);
// v240: las fuentes que Ajustes usaba recién al entrar (Inter negrita y JetBrains Mono 500) se bajan apenas termina de
// abrir la app y sin apuro; así la primera visita no recalcula la página. El service worker las guarda (andan sin conexión).
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => ['700 1em Inter', '500 1em "JetBrains Mono"'].forEach(f => document.fonts?.load(f).catch(() => {}))));
/** Cerrar sesión: borra la llave en el motor (si hay red) y en el teléfono. */
const cerrarSesionMia = () => { const a = ADMIN; if (a && navigator.onLine) ds.salir?.(a.token).catch(() => {});
  pushApagar(a, true);
  setAdmin(null, true); window.google?.accounts?.id?.disableAutoSelect(); };
/** Pregunta importante con el molde de diálogos (v313): no a la izquierda, sí en rojo. El no, el velo, Escape o el atrás no hacen nada. */
function preguntarHoja(titulo, no, si, alSi, alNo, cuerpo = '') {   // cuerpo (v353): HTML entre el título y los botones
  const w = document.createElement('div'), foco = document.activeElement; w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="alertdialog" aria-modal="true" aria-labelledby="cs-t"><div class="bar"></div>
    <h3 id="cs-t">${titulo}</h3>${cuerpo}<div class="cbtn"><button type="button" class="neutro" id="csno">${no}</button><button type="button" class="danger" id="cssi">${si}</button></div></div>`;
  document.body.append(w); abrirHoja(w);
  const cerrar = () => { cerrarHoja(w); document.removeEventListener('keydown', tecla, true); };
  const queda = () => { cerrar(); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); alNo?.(); };
  const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); queda(); } };
  document.addEventListener('keydown', tecla, true);
  w.querySelector('.veil').onclick = w.querySelector('#csno').onclick = queda;
  w.querySelector('#cssi').onclick = () => { cerrar(); alSi(); };
  w.querySelector('#csno').focus({ preventScroll: true });
}
const ROLES = { duenio: 'Dueño', admin: 'Administrador', usuario: 'Usuario' };
const GLOG_HTML = '<div class="glog"><button type="button" class="primary" id="glog" tabindex="-1" aria-hidden="true">Iniciar sesión</button><div id="gbtn" class="gbtn"></div></div><p class="err" id="er" role="alert"></p>';
const anchoGoogle = g => Math.max(200, Math.min(400, Math.round(g.parentElement.getBoundingClientRect().width)));
/** Arma el ingreso de Google sobre GLOG_HTML (ya en la página); al entrar guarda la sesión y llama a alEntrar. */
function botonGoogle(alEntrar, decir = m => { const er = $('#er'); if (er) er.textContent = m; }) {
  loadGsi().then(() => {
    google.accounts.id.initialize({ client_id: CONFIG.googleClientId, callback: r => { decir('Entrando…');
      canjearGoogle(r.credential).then(alEntrar, e => decir(e.message || 'No se pudo entrar.')); } });
    const g = $('#gbtn'); if (!g) return;
    google.accounts.id.renderButton(g, { type: 'standard', size: 'large', text: 'signin', locale: 'es', width: anchoGoogle(g) });
  }).catch(e => decir(e.message, true));
}
/** Pide al motor el rol de la cuenta y lo guarda con la sesión. Si el token no sirve, cierra la sesión. */
async function pedirRol() {
  if (!ADMIN || !ds.miRol) return;
  try { const x = await ds.miRol(ADMIN.token); if (!ADMIN) return; ADMIN.rol = x.rol; ADMIN.email = x.email || ADMIN.email; if (x.sid) ADMIN.sid = x.sid; if (x.perfilOk != null) ADMIN.perfilOk = x.perfilOk; guardarAdmin(); }
  catch (x) { if (x.code === 'cuenta' || x.code === 'sesion') setAdmin(null, x.code === 'sesion'); else throw x; }
}
const GSI = 'https://accounts.google.com/gsi/client';
const loadGsi = () => window.google?.accounts?.id ? Promise.resolve() : new Promise((ok, ko) => {
  const s = document.createElement('script'); s.src = GSI; s.async = true; s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar el ingreso de Google.')); document.head.appendChild(s);
});

// Versión cargada (v85): la dice el service worker que sirvió la página (VERSION de sw.js), así se actualiza sola con
// cada versión nueva. Sin service worker, se lee sw.js. Se muestra corta: "v85".
// Instalar la app (v86): solo en el navegador; abierta como app instalada no se muestra. Chrome / Edge avisan con
// "beforeinstallprompt" cada vez que se puede instalar (aunque antes se haya cerrado su cartel): se guarda y el botón de
// Ajustes lo usa. Sin ese aviso (iPhone, Firefox, o ya instalada) el botón explica cómo hacerlo a mano.
let PEDIR_INSTALAR = null;
const comoApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { PEDIR_INSTALAR = e; });
addEventListener('appinstalled', () => { PEDIR_INSTALAR = null; const b = $('#inst'); if (b) { b.closest('section').querySelector('.hint').textContent = /*1r A*/'Instalada: abrila desde tu inicio'; b.remove(); } });
// ---------- Notificaciones (fase 5, v185) ----------
// Firebase Cloud Messaging: el SDK (de gstatic, solo al activarlas) saca el token de este celular con nuestro sw.js;
// el motor lo guarda por cuenta y avisa al cambiar una reunión donde estás. sw.js muestra el aviso y abre la reunión.
// v290: lo guardado en el celular es por iglesia y cuenta, y el interruptor muestra lo que dice el motor (PUSH_OK):
// al abrir con sesión se vuelve a pedir el token a Firebase y se manda siempre (si se perdió o cambió, se arregla solo).
const PUSH_V = 'cancionero.push', FB_V = '13.5.0';
const pushK = (a = ADMIN) => a && a.email ? PUSH_V + ':' + (ds.c || '') + ':' + a.email.toLowerCase() : '';
const pushTok = (a = ADMIN) => { const k = pushK(a); return k ? localStorage.getItem(k) : null; };
let PUSH_OK = null;   // null: todavía no contestó el motor; true / false: el token de este celular está (o no) en el motor
(() => { try { const v = localStorage.getItem(PUSH_V); if (v && pushK()) { localStorage.setItem(pushK(), v); } if (v) localStorage.removeItem(PUSH_V); } catch (e) {} })();
const pushSoporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const esIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let FB_M = null;
async function fbMessaging() {
  if (FB_M) return FB_M;
  const [{ initializeApp }, m] = await Promise.all([import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-app.js`), import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-messaging.js`)]);
  FB_M = { m, msg: m.getMessaging(initializeApp(CONFIG.firebase)) };
  return FB_M;
}
// v293: el permiso del sistema se pide solo después de este diálogo. Se muestra una vez por cuenta (lo recuerda el motor);
// si no, solo aparece cuando la persona prende el interruptor o toca Activar y el permiso todavía no está dado.
const pregK = () => 'cancionero.avisosPreg:' + (ds.c || '') + ':' + ADMIN.email.toLowerCase();
function avisosPreguntado() {
  localStorage.setItem(pregK(), '1');
  if (ctaMia().perfil?.preguntarAvisos) { delete CTA.perfil.preguntarAvisos; guardarCta(); }
  ds.avisosPreguntado(ADMIN.token).catch(() => {});   // si falla, al volver a abrir se manda de nuevo sin preguntar
}
let PREG_AVISOS = false;
function dialogoAvisos() {
  return new Promise(res => {
    PREG_AVISOS = true;
    const w = document.createElement('div'), foco = document.activeElement; w.className = 'tsheetw';
    w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="av-t" aria-describedby="av-d"><div class="bar"></div>
      <h3 id="av-t">¿Activar notificaciones?</h3><p id="av-d" data-1r>Te avisamos cuando te sumen a una banda.</p>
      <div class="cbtn"><button type="button" class="neutro" id="avno">Ahora no</button><button type="button" class="primary" id="avsi">Activar</button></div></div>`;
    document.body.append(w); abrirHoja(w);
    const cerrar = si => { PREG_AVISOS = false; avisosPreguntado();   // recién al contestar: si la app se recarga con el diálogo abierto, no se pierde
      cerrarHoja(w); document.removeEventListener('keydown', tecla, true); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); res(si); };
    const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); cerrar(false); } };
    document.addEventListener('keydown', tecla, true);
    w.querySelector('.veil').onclick = w.querySelector('#avno').onclick = () => cerrar(false);
    w.querySelector('#avsi').onclick = () => cerrar(true);
    w.querySelector('#avsi').focus({ preventScroll: true });
  });
}
/** Activar con el resultado en el aviso de abajo. preguntado: ya tocó "Activar" en el diálogo. */
async function activarAvisos(preguntado) {
  try { await pushPrender(preguntado); toast('Notificaciones activadas.'); }
  catch (e) { if (e.code !== 'ahora-no') Notification.permission === 'granted' ? toastError(e.message || 'No se pudo.') : toast('Podés activarlas desde Ajustes.'); }
  avisoPush(); if (enAjustes()) pushPintar();
}
/** La pregunta de una sola vez: al terminar de crear la cuenta o, si ya existía sin celulares registrados, al abrir la app. */
async function preguntarAvisos() {
  if (BIENV) return bienvenida();   // primero la bienvenida, que después pregunta
  if (DEMO || !ADMIN || PREG_AVISOS || !ds.avisosPreguntado || !CONFIG.firebase || !ctaMia().perfil?.preguntarAvisos) return;
  if (localStorage.getItem(pregK())) return avisosPreguntado();
  if (!pushSoporta() || Notification.permission === 'denied' || pushTok()) return;
  if (/^#\/(completar|invitacion)/.test(location.hash) || document.querySelector('.tsheetw:not(.cierra)')) return;   // con otra hoja abierta espera
  if (await dialogoAvisos()) await activarAvisos(true);
}
// Pase a estable: bienvenida a la alpha, una sola vez por aparato y solo mientras sea la v1.0.0 (el Dueño, 28-12-2026). No es "Novedades".
// Al tocar "Entendido" se ofrecen las notificaciones a quien entró y no las tiene acá, aunque antes haya dicho "Ahora no".
// El email es del Dueño: única excepción autorizada a "sin emails en el repo".
const BIENV_K = 'cancionero.bienvenida';
let BIENV = CONFIG.entorno === 'estable' && !DEMO && !localStorage.getItem(BIENV_K) ? 'espera' : '';   // 'espera' la versión → 'falta' mostrarla → ''
if (BIENV) versionApp().then(v => { BIENV = nombreV(v) === 'v1.0.0' ? 'falta' : ''; preguntarAvisos(); addEventListener('hashchange', bienvenida); });
function bienvenida() {
  if (BIENV !== 'falta' || /^#\/(completar|invitacion)/.test(location.hash) || document.querySelector('.tsheetw')) return;   // con otra hoja abierta espera
  tarjeta('Cancionero v1.0.0', `<p>Les damos la bienvenida a la versión oficial del Cancionero. Gracias a todos los que formaron parte de la beta y ayudaron a llegar hasta acá.</p>
    <p>Cualquier comentario, error o idea suma. Comunicarse a: lautaro.arias14@outlook.com o por WhatsApp.</p>`, () => {
    BIENV = ''; try { localStorage.setItem(BIENV_K, '1'); } catch (e) {}
    setTimeout(async () => {
      if (ADMIN && ds.push && CONFIG.firebase && pushSoporta() && Notification.permission !== 'denied' && !(pushTok() && Notification.permission === 'granted') && !document.querySelector('.tsheetw:not(.cierra)') && await dialogoAvisos()) await activarAvisos(true);   // la tarjeta que se está yendo no cuenta (v353)
      const el = ctaMia().perfil?.elegir; if (el && location.hash !== '#/completar') hojaTocar(el);
    }, 400); });
}
// v349: nota de una versión grande de la alpha (CONFIG.notas). Sale una sola vez, con la versión nueva ya abierta, a quien usaba una anterior.
const NOTA_K = 'cancionero.nota';
let NOTA = 0;
async function prepararNota(habia) {   // habia: este aparato ya usaba la app
  if (CONFIG.entorno !== 'estable' || DEMO) return;
  const v = numV(await versionApp()), n = Math.max(0, ...Object.keys(CONFIG.notas).map(numV).filter(x => x <= v));
  if (!n || +localStorage.getItem(NOTA_K) >= n) return;
  if (!habia) { try { localStorage.setItem(NOTA_K, n); } catch (e) {} return; }
  NOTA = n; addEventListener('hashchange', notaVersion); notaVersion();
}
function notaVersion() {
  if (!NOTA || /^#\/(completar|invitacion)/.test(location.hash) || document.querySelector('.tsheetw')) return;   // con otra hoja abierta espera
  const k = 'v' + NOTA;
  tarjeta('Cancionero ' + nombreV(k), CONFIG.notas[k].map(p => `<p>${esc(p)}</p>`).join(''), () => {
    try { localStorage.setItem(NOTA_K, NOTA); } catch (e) {} NOTA = 0;
    setTimeout(() => { const el = ctaMia().perfil?.elegir; if (el && location.hash !== '#/completar') hojaTocar(el); preguntarAvisos(); }, 400); });
}
/** Tarjeta de la bienvenida y de la nota de versión. */
function tarjeta(titulo, cuerpo, alCerrar) {
  const w = document.createElement('div'), foco = document.activeElement; w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet bienv" role="dialog" aria-modal="true" aria-labelledby="bv-t" aria-describedby="bv-d"><div class="bar"></div>
    <h3 id="bv-t">${esc(titulo)}</h3><div id="bv-d">${cuerpo}</div>
    <button type="button" class="primary ok" id="bvok">Entendido</button></div>`;
  document.body.append(w); abrirHoja(w); w.querySelector('#bvok').focus({ preventScroll: true });
  // Se cierra solo con "Entendido": el atrás del celular gasta su entrada del historial y se vuelve a poner, así no mueve la pantalla de abajo.
  const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); VISTOS = new Set(); revisarCapas(); } };
  document.addEventListener('keydown', tecla, true);
  w.querySelector('#bvok').onclick = () => { document.removeEventListener('keydown', tecla, true);
    cerrarHoja(w); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); alCerrar(); };
}
async function pushPrender(preguntado) {
  if (Notification.permission === 'default' && !preguntado && !(await dialogoAvisos())) throw Object.assign(new Error('Ahora no'), { code: 'ahora-no' });
  if (await Notification.requestPermission() !== 'granted') throw new Error(Notification.permission === 'denied' ? 'Las bloqueaste en este celular: habilitalas en los ajustes del navegador.' : 'No diste permiso.');
  // v347: con tope. La primera vez, el navegador a veces no contesta nunca y quedaba esperando sin decir nada.
  let t; const token = await Promise.race([
    fbMessaging().then(async ({ m, msg }) => m.getToken(msg, { vapidKey: CONFIG.vapid, serviceWorkerRegistration: await navigator.serviceWorker.ready })),
    new Promise((_, no) => { t = setTimeout(() => no(new Error(/*1r A*/'Tardó demasiado: reabrí la app y probá')), 20000); }),
  ]).finally(() => clearTimeout(t));
  if (!token) throw new Error('No se pudo activar en este celular.');
  const x = await ds.push(ADMIN.token, token);
  localStorage.setItem(pushK(), token);
  PUSH_OK = !!(x && x.activo); if (PUSH_OK) celulares(1);
  if (!PUSH_OK) throw new Error('El servidor no la guardó. Probá de nuevo.');
}
/** Al abrir: si este celular las tenía activadas, se vuelve a mandar el token (puede haber cambiado o perdido). */
async function pushRenovar() {
  if (DEMO || !ADMIN || !ds.push || !CONFIG.firebase || !pushSoporta() || !pushTok() || Notification.permission !== 'granted' || !navigator.onLine) return;
  try { const { m, msg } = await fbMessaging();
    const token = await m.getToken(msg, { vapidKey: CONFIG.vapid, serviceWorkerRegistration: await navigator.serviceWorker.ready });
    if (!token) throw new Error('sin token');
    const x = await ds.push(ADMIN.token, token); localStorage.setItem(pushK(), token); PUSH_OK = !!(x && x.activo);
  } catch (e) { PUSH_OK = false; }
  avisoPush();
  if (enAjustes()) { pushPintar(); const f = document.querySelector('a[href="#/ajustes/avisos"] small'); if (f) f.textContent = resumenAj('avisos'); }
}
setTimeout(pushRenovar, 1500);
/** "Enviar prueba": en palabras simples, si llegó al motor y qué respondió FCM. */
async function pushProbar() {
  const t = pushTok(); if (!t) return 'Primero activalas.';
  let x; try { x = await ds.pushPrueba(ADMIN.token, t); } catch (e) { return 'No llegó al servidor: ' + (e.message || 'sin conexión') + '.'; }
  if (!x.registrado) { PUSH_OK = false; return /*1r A*/'Sin anotar: apagá y prendé el interruptor'; }
  if (x.res === 'ok') return /*1r A*/'Enviada: en segundos tiene que sonar';
  if (x.borrado) { PUSH_OK = false; return /*1r A*/'Vencido: apagá y prendé el interruptor'; }
  return /*1r A*/`No salió: error de Firebase (${x.motivo || x.cod})`;
}
/** Apaga los avisos de este celular (también al cerrar sesión: a: la sesión que se cierra). */
async function pushApagar(a = ADMIN, callado) {
  const token = pushTok(a); if (!token) return;
  localStorage.removeItem(pushK(a)); PUSH_OK = null; celulares(-1);
  try { if (a && ds.push) await ds.push(a.token, token, true); } catch (e) { if (!callado) throw e; }
  try { const { m, msg } = await fbMessaging(); await m.deleteToken(msg); } catch (e) {}
}
const pushActivas = () => !!pushTok() && Notification.permission === 'granted' && PUSH_OK !== false;
const pushTxt = () => pushActivas() ? 'Notificaciones activadas' : pushTok() && PUSH_OK === false ? 'No están llegando: volvé a activarlas' : 'Activar notificaciones';
// v292: Dueño y Admins sin ningún celular registrado: un renglón en Inicio, con el botón para activarlas acá mismo.
const celulares = d => { const c = ctaMia(); if (c.celulares != null) { c.celulares = Math.max(0, c.celulares + d); guardarCta(); } };
function avisoPush() { const box = $('#npush'); if (!box) return;
  const va = !DEMO && ADMIN && esAdmin() && ctaMia().celulares === 0 && !pushActivas();
  if (!va) { box.innerHTML = ''; return; }
  if (box.firstChild) return;
  box.innerHTML = '<div class="npush" role="status"><span>No te llegan notificaciones.</span><button type="button" class="primary">Activar</button></div>';
  box.querySelector('button').onclick = async e => { const b = e.target; if (!pushSoporta()) return go('#/ajustes/avisos');   // ahí dice cómo
    b.disabled = true; await activarAvisos(); b.disabled = false; };
}
/** Pone el interruptor como dice el motor, sin tocar el mensaje de abajo. */
function pushPintar() { const sw = $('#ntsw'); if (!sw || sw.disabled) return;
  sw.checked = pushActivas(); $('#ntsw-d').textContent = pushTxt(); $('.ntpr').hidden = !sw.checked; }
function notifUI() {
  const box = $('#nt'); if (!box) return;
  // v270: sin interruptor, igual que una fila (título + ayuda), dentro de "Avisos y disponibilidad".
  const h = t => { box.innerHTML = `<div class="fila-aj"><span><b>Notificaciones</b><small>${t}</small></span></div>`; };
  if (DEMO || !ds.push || !CONFIG.firebase) return h('En modo demo no hay notificaciones.');
  if (!pushSoporta()) return h(esIOS() ? 'En iPhone hacen falta iOS 16.4 o más y la app agregada a la pantalla de inicio (abrila desde ese ícono).' : /*1r F*/'En Android, instalá la app desde Chrome');
  if (!ADMIN) return h(/*1r F*/'Para recibirlas, entrá en Mi perfil');
  const on = pushActivas(), txt = pushTxt;
  box.innerHTML = `<label class="fila-aj"><input type="checkbox" role="switch" id="ntsw" aria-labelledby="ntsw-t" aria-describedby="ntsw-d"${on ? ' checked' : ''}><span><b id="ntsw-t">Notificaciones</b><small id="ntsw-d">${txt()}</small></span></label>
    <div class="cbtn ntpr"${on ? '' : ' hidden'}><button type="button" class="neutro" id="ntpr">Enviar prueba</button></div><p class="hint" id="nth" role="status"></p>`;
  const sw = $('#ntsw'), msg = $('#nth'), pr = $('#ntpr');
  sw.onchange = async () => {
    sw.disabled = true; msg.textContent = sw.checked ? 'Activando…' : 'Desactivando…';
    try { if (sw.checked) await pushPrender(); else await pushApagar(); msg.textContent = ''; }
    catch (e) { sw.checked = !sw.checked; msg.textContent = e.code === 'ahora-no' ? '' : e.message || 'No se pudo.'; }
    finally { sw.disabled = false; $('#ntsw-d').textContent = txt(); pr.parentNode.hidden = !sw.checked; }
  };
  pr.onclick = async () => { pr.disabled = true; msg.textContent = 'Enviando…';
    msg.textContent = await pushProbar(); pr.disabled = false;
    pushPintar(); };
}
function activarInstalar() {
  const b = $('#inst'); if (!b) return;
  b.onclick = async () => {
    const h = $('#insth');
    if (PEDIR_INSTALAR) { const e = PEDIR_INSTALAR; PEDIR_INSTALAR = null; e.prompt();
      const r = await e.userChoice.catch(() => null); if (r && r.outcome !== 'accepted') h.textContent = /*1r A*/'No se instaló. Podés probar de nuevo.'; return; }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    h.innerHTML = ios ? /*1r A*/'Safari: <b>Compartir</b> → <b>Agregar a inicio</b>'
      : 'Abrí el menú del navegador (<b>⋮</b>) y tocá <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>. Si no aparece, puede que ya esté instalada: buscala en la pantalla de inicio.';
  };
}

function versionApp() {
  const corta = v => (String(v).match(/^v\d+/) || [''])[0];
  const leer = () => fetch('sw.js', { cache: 'no-store' }).then(r => r.text()).then(t => corta((t.match(/VERSION = 'v\d+/g) || [])[CONFIG.entorno === 'estable' ? 1 : 0]?.slice(11) || '')).catch(() => '');
  const c = navigator.serviceWorker?.controller; if (!c) return leer();
  return pedirSW(c, 'version', 800).then(v => v === null ? leer() : corta(v));
}
/** Le pregunta algo a un service worker; null si no contesta en ms. */
function pedirSW(w, que, ms) {
  return new Promise(ok => { const m = new MessageChannel(), t = setTimeout(() => ok(null), ms);
    m.port1.onmessage = e => { clearTimeout(t); ok(e.data); }; w.postMessage(que, [m.port2]); });
}

// ---------- Ajustes en apartados (v277, SPEC §0) ----------
// Ajustes es un índice (Instalar la app si no está instalada, Mi perfil, Avisos y disponibilidad, Pantalla, Administración
// solo Dueño/Admin); cada apartado es una pantalla propia. Abrirlos no pide nada al motor: se dibujan con lo guardado en
// el teléfono (los datos de la cuenta los trae datosCuenta al abrir la app y en Inicio; acá solo si no hay nada guardado).
const AJ_SEC = { instalar: 'Instalar la app', perfil: 'Mi perfil', avisos: 'Avisos y disponibilidad', pantalla: 'Pantalla', admin: 'Administración' };
const MODOS = { '': 'Automático', light: 'Claro', dark: 'Oscuro' };
const enAjustes = () => /^#\/ajustes(\/(perfil|avisos|admin))?$/.test(location.hash);
/** Línea de resumen de cada fila del índice. */
function resumenAj(k) {
  if (k === 'instalar') return 'En tu inicio, y abre sin internet';
  if (k === 'perfil') return ADMIN && ADMIN.rol ? `${ADMIN.nombre || ADMIN.email} · ${ROLES[ADMIN.rol] || ADMIN.rol}` : DEMO ? 'Modo demo' : ADMIN ? ADMIN.email : 'Sin iniciar sesión';
  if (k === 'avisos') { const pf = ctaMia().perfil, no = ADMIN && pf && pf.disponible === false, si = ADMIN && pushSoporta() && pushActivas();
    const r = no ? [si ? 'Activadas' : 'Desactivadas', 'No disponible'] : [si ? 'Notificaciones activadas' : 'Notificaciones desactivadas'];   // v297: con los dos datos, en corto: un renglón
    const nv = esAdmin() ? (ctaMia().avisos || []).filter(a => !a.leido && Date.now() - Date.parse(a.fecha) < 7 * 24 * 36e5).length : 0; if (nv) r.push(`${nv}${no ? '' : ` aviso${nv > 1 ? 's' : ''}`} nuevo${nv > 1 ? 's' : ''}`);
    return r.join(' · '); }
  if (k === 'pantalla') return [MODOS[P.tema || ''] || 'Automático', TEMAS[P.estilo] ? TEMAS[P.estilo].nombre : 'Zafiro', P.encendida && 'wakeLock' in navigator ? 'Siempre encendida' : ''].filter(Boolean).join(' · ');
  if (k === 'admin') return IMP.corre ? 'Importando…' : REV_N ? `${REV_N} revisi${REV_N > 1 ? 'ones' : 'ón'} pendiente${REV_N > 1 ? 's' : ''}` : 'Sin revisiones pendientes';
  return '';
}
function settings() {
  // v273: ya no se vacían las filas de Canciones al abrir Ajustes: dependen solo de los datos (se vacían en aplicar), no de
  // ningún ajuste (el tema es CSS). Vaciarlas acá hacía que Ajustes → Canciones armara de cero cientos de filas (1,7 s).
  setTabs(null); document.body.dataset.screen = 'ajustes';
  if (ADMIN && ADMIN.exp * 1000 < Date.now() + 60000) setAdmin(null);
  const ks = [...(comoApp() ? [] : ['instalar']), 'perfil', 'avisos', 'pantalla', ...(esAdmin() ? ['admin'] : [])];
  const sinCuenta = !ADMIN && !DEMO && !!CONFIG.googleClientId;
  app.innerHTML = `<h2 class="title">Ajustes</h2>
    <p class="meta" data-1r>${INFO.actualizado ? 'Canciones importadas el ' + esc(fmt(isoOf(new Date(INFO.actualizado)))) : esc(INFO.nombre || (DEMO ? 'Modo demo' : ''))}</p>
    <nav class="ajidx" aria-label="Apartados de Ajustes">${ks.map(k => k === 'perfil' && sinCuenta ? `<div class="ajgl" id="ajgl"><button type="button" class="ajrow" tabindex="-1" aria-hidden="true"><span><b>${AJ_SEC[k]}</b><small data-1r>${esc(resumenAj(k))}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button><div id="gbtn" class="gbtn"></div></div>` : `<a class="ajrow" href="#/ajustes/${k}"><span><b>${AJ_SEC[k]}</b><small data-1r>${esc(resumenAj(k))}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>`).join('')}
      ${ADMIN && !DEMO ? '<button type="button" class="ajrow" id="ajinv"><span><b>Invitar a la app</b><small data-1r>Link por 7 días</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/></svg></button><a class="ajrow" id="ajmis" href="#/ajustes/misinvitaciones"><span><b>Mis invitaciones</b><small data-1r>Compartir o anular las que creaste</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>' : ''}</nav>
    <p class="privl"><a href="privacidad.html">Política de privacidad</a></p>`;
  $('#ajinv') && ($('#ajinv').onclick = e => invitarAjustes(e.currentTarget));   // v281
  if (sinCuenta) perfilGoogle();
  if (!VER) versionApp().then(v => { VER = [nombreV(v), CONFIG.entorno !== 'estable' && CONFIG.versionMotor?.[CONFIG.entorno] && 'motor ' + CONFIG.versionMotor[CONFIG.entorno]].filter(Boolean).join(' · '); paintStatus(); });
}
/** v305: sin sesión, tocar "Mi perfil" abre directo el ingreso de Google: su botón, invisible, cubre toda la fila (es la única
 *  forma de que el toque lo reciba Google y pueda abrir su ventana). Si se cierra sin entrar no pasa nada: se sigue en Ajustes. */
function perfilGoogle() {
  const caja = $('#ajgl'), g = $('#gbtn'), linea = caja.querySelector('small');
  const armar = () => navigator.onLine && botonGoogle(() => { if (location.hash === '#/ajustes') go('#/ajustes/perfil'); },
    (m, carga) => { if (carga) return; if (m === 'Entrando…') { linea.textContent = m; return; } linea.textContent = resumenAj('perfil'); toastError(m); });
  g.style.setProperty('--gx', caja.offsetWidth / anchoGoogle(g)); g.style.setProperty('--gy', caja.offsetHeight / 40);   // el botón de Google mide como mucho 400 × 40
  caja.onclick = () => { if (!navigator.onLine) toast('Hace falta conexión.'); else if (!g.firstElementChild) { toast('Cargando Google: probá de nuevo.'); armar(); } };
  armar();
}
/** Un apartado de Ajustes. */
function ajustesSec(k) {
  if ((k === 'admin' && !esAdmin()) || (k === 'instalar' && comoApp())) { go('#/ajustes'); return; }
  setTabs(null); document.body.dataset.screen = 'ajsec';
  if (ADMIN && ADMIN.exp * 1000 < Date.now() + 60000) setAdmin(null);
  if (k === 'perfil' && !ADMIN && !DEMO && CONFIG.googleClientId) { go('#/ajustes'); return; }   // v305: se entra tocando la fila, sin pantalla intermedia
  const cab = `${back('#/ajustes')}<h2 class="title">${AJ_SEC[k]}</h2>`;
  if (k === 'instalar') { app.innerHTML = cab + `<section class="adm"><p class="hint">Queda en la pantalla de inicio y abre sin internet.</p>
    <button type="button" class="primary" id="inst">Instalar en este dispositivo</button><p class="hint" id="insth" role="status"></p></section>`; activarInstalar(); return; }
  if (k === 'pantalla') {
    app.innerHTML = cab + `<section class="adm"><p class="hint" data-1r>Solo en este dispositivo.</p>
      ${'wakeLock' in navigator ? `<label class="fila-aj"><input type="checkbox" role="switch" id="encendida" aria-labelledby="encendida-t" aria-describedby="encendida-d"${P.encendida ? ' checked' : ''}><span><b id="encendida-t">Pantalla siempre encendida</b><small id="encendida-d" data-1r>No se apaga con la app abierta</small></span></label>` : ''}
      <p class="aj-t" id="modot">Modo</p><div class="seg" role="radiogroup" aria-labelledby="modot">${Object.entries(MODOS).map(([v, t]) =>
        `<button type="button" role="radio" data-tema="${v}" aria-checked="${(P.tema || '') === v}">${t}</button>`).join('')}</div>
      ${Object.keys(TEMAS).length ? `<p class="aj-t" id="temat">Tema</p><p class="hint" data-1r>Al tocar otro, se ve antes de aplicarlo.</p>
      <div class="seg" role="radiogroup" aria-labelledby="temat">${[['', 'Zafiro'], ...Object.entries(TEMAS).map(([v, x]) => [v, x.nombre])].map(([v, t]) =>
        `<button type="button" role="radio" data-estilo="${v}" aria-checked="${(TEMAS[P.estilo] ? P.estilo : '') === v}">${esc(t)}</button>`).join('')}</div>` : ''}</section>`;
    $('#encendida') && ($('#encendida').onchange = e => { P.encendida = e.target.checked; savePrefs(); mantenerEncendida(); });
    $$('[data-tema]').forEach(b => b.onclick = () => { P.tema = b.dataset.tema; savePrefs(); aplicarTema();
      $$('[data-tema]').forEach(x => x.setAttribute('aria-checked', String(x === b))); });
    // Tema (v82): el que está puesto no hace nada; otro abre la vista previa, y "Aplicar" lo deja guardado en este dispositivo.
    $$('[data-estilo]').forEach(b => b.onclick = () => {
      const e = b.dataset.estilo; if (e === (TEMAS[P.estilo] ? P.estilo : '')) return;
      abrirVista(e, b, () => { P.estilo = e; savePrefs(); aplicarTema();
        $$('[data-estilo]').forEach(x => x.setAttribute('aria-checked', String(x.dataset.estilo === e))); listo(); });
    });
    return;
  }
  if (k === 'avisos') {
    app.innerHTML = cab + `<section class="adm"><div id="dsp" hidden></div><div id="nt"></div></section>
      ${esAdmin() ? '<section class="adm"><h3 class="ctah" id="avh">Avisos</h3><div id="avs"><p class="hint">Cargando…</p></div></section>' : ''}`;
    notifUI(); disponibleUI(); avisosDuenio(); return;
  }
  app.innerHTML = cab + `<section class="adm"><div id="adm"></div></section>${k === 'admin' && !DEMO && ADMIN && ADMIN.rol === 'duenio' ? medidorHTML() : ''}`;
  if (k === 'admin') medidorActivar();   // medidor TEMPORAL (v253)
  const box = $('#adm');
  if (DEMO || !ds.importar) { box.innerHTML = `<p class="hint">${k === 'admin' ? 'En modo demo no hay acciones de administrador.' : 'En modo demo no hay cuentas.'}</p>`; return; }
  if (!CONFIG.googleClientId) { box.innerHTML = '<p class="hint">El ingreso de administrador todavía no está configurado.</p>'; return; }
  // Sin rol todavía (recién ingresó, o sesión guardada de antes de los roles): se lo pide al motor y vuelve a armar.
  if (!ADMIN.rol) { box.innerHTML = '<p class="hint">Revisando tu cuenta…</p><p class="err" id="er" role="alert"></p>';
    datosCuenta().then(() => { if (location.hash === '#/ajustes/' + k) ajustesSec(k); }).catch(e => { const er = $('#er'); if (er) er.textContent = e.message; });
    return; }
  if (k === 'perfil') {
    const n = misBorradoresGuardados().length;
    app.innerHTML = cab + `<section class="adm"><div id="pf"></div></section>
      <section class="adm"><div id="mcbox"><button type="button" class="rvbtn" data-ir="#/ajustes/registro">Mi registro</button>
        <button type="button" class="rvbtn" id="bob">Borradores (${n})</button>
        <button type="button" class="rvbtn" data-ir="#/ajustes/cargadas">Mis canciones cargadas</button></div>
      <div class="sesion"><p class="hint">Ingresaste como <b>${esc(ADMIN.email)}</b> · ${esc(ROLES[ADMIN.rol] || ADMIN.rol)}</p><button type="button" id="out">Cerrar sesión</button><a class="misdisp" href="#/ajustes/dispositivos">Mis dispositivos${misSes() ? ` (${misSes().length})` : ''}</a></div></section>`;
    perfilUI();
    $$('[data-ir]').forEach(b => b.onclick = () => go(b.dataset.ir));
    $('#bob').onclick = () => go('#/ajustes/borradores');   // v277: desde Mi perfil, y vuelve a Mi perfil
    $('#out').onclick = () => preguntarHoja('¿Cerrar sesión?', 'Cancelar', 'Cerrar sesión', () => { cerrarSesionMia(); go('#/ajustes', 'back'); });
    return;
  }
  // Administración: primero Importar (lo que se usa), después las pantallas, una debajo de la otra.
  box.innerHTML = `<button type="button" class="primary" id="imp">Importar canciones de Drive</button>
    <p class="hint" data-1r>Trae los Word nuevos o modificados</p>
    <div id="res" role="status"></div>
    <button type="button" class="rvbtn" id="rvb">Revisiones pendientes${REV_N ? ` <span class="rvn">${REV_N}</span>` : ''}</button>
    <button type="button" class="rvbtn" id="usb">Usuarios</button>
    ${ADMIN.rol === 'duenio' ? '<button type="button" class="rvbtn" id="seb">Sesiones</button>' : ''}
    <button type="button" class="rvbtn" id="drb">Directores</button>
    ${ADMIN.rol === 'duenio' ? '<button type="button" class="rvbtn" id="ivb">Invitaciones</button>' : ''}`;
  $('#ivb') && ($('#ivb').onclick = () => go('#/ajustes/invitaciones'));   // v281
  $('#rvb').onclick = () => go('#/ajustes/revisiones');
  $('#usb').onclick = () => go('#/ajustes/usuarios');
  $('#drb').onclick = () => go('#/ajustes/directores');
  $('#seb') && ($('#seb').onclick = () => go('#/ajustes/sesiones'));
  // Importar corre en segundo plano (08-12-2026): se puede seguir usando la app; aviso de progreso arriba y otro al terminar.
  const pintarImp = () => { const b = $('#imp'), res = $('#res'); if (!b) return; b.disabled = !!IMP.corre;
    res.innerHTML = IMP.corre ? `<p class="hint">${esc(IMP.msg)} Podés seguir usando la app.</p>` : IMP.fin || ''; };
  pintarImp(); IMP.pintar = pintarImp;
  $('#imp').onclick = () => importarEnFondo();
}
// v277: la primera vez que se dibujan el índice y Mi perfil el navegador arma letras y medidas que todavía no usó (120 a
// 250 ms con CPU 6×). Se hace antes, sin apuro: una copia invisible (mismas clases, mismo ancho) se maqueta y se saca.
function calentarAjustes() {
  if (document.body.dataset.screen === 'ajustes' || document.body.dataset.screen === 'ajsec') return;
  const c = document.createElement('main'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
  c.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;view-transition-name:none;z-index:-1';
  c.innerHTML = `<h2 class="title">Ajustes · Mi perfil</h2><p class="meta">Iglesia · canciones importadas el 01-01-2026</p>
    <nav class="ajidx">${Object.values(AJ_SEC).map(t => `<a class="ajrow"><span><b>${t}</b><small>Notificaciones activadas · Oscuro · Zafiro · 2 revisiones pendientes</small></span><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></a>`).join('')}</nav>
    <a class="back"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg><span>Ajustes</span></a>
    <section class="adm"><div id="_pf"><label class="acn pfn">Nombre en la app<input autocomplete="off" value="Áéíóú ñ Leandro"></label><p class="hint">Así te ven los demás.</p>
      <div class="inst"><p class="instt">Instrumentos</p><div class="instl"><span class="ichip">Guitarra acústica<button type="button" class="ix">×</button></span><button type="button" class="iadd"><span>+</span> Agregar instrumento</button></div></div></div></section>
    <section class="adm"><div><button type="button" class="rvbtn">Mi registro</button><button type="button" class="rvbtn">Borradores (3)</button></div>
      <div class="sesion"><p class="hint">Ingresaste como <b>alguien@gmail.com</b> · Dueño</p><button type="button">Cerrar sesión</button><a class="misdisp">Mis dispositivos (2)</a></div></section>
    <section class="adm"><label class="fila-aj"><input type="checkbox" role="switch" checked><span><b>Notificaciones</b><small>Notificaciones activadas</small></span></label>
      <p class="aj-t">Modo</p><div class="seg"><button type="button" aria-checked="true">Automático</button><button type="button">Oscuro</button></div></section>
    <section class="adm"><h3 class="ctah">Avisos (1 nuevo)</h3><ul class="nov avs"><li class="nuevo"><div class="avi"><span><b>Ana cambió el BPM de Hay poder</b><small>«70» → «72»</small></span><time>hace 5 min</time></div></li></ul>
      <button type="button">Marcar como leídos</button></section>
    <section class="adm"><div id="_adm"><button type="button" class="primary">Importar canciones de Drive</button><p class="hint">Convierte los Word de “Letra y Acordes”.</p>
      <button type="button" class="rvbtn">Revisiones pendientes <span class="rvn">2</span></button><button type="button" class="rvbtn">Directores</button></div></section>
    <div class="searchbox">${ICON.search}<input autocomplete="off" type="search" placeholder="Buscar canción"></div>
    <nav class="ajidx mrl"><div class="mrc"><a class="ajrow"><span><b>Cordero de Dios (en vivo)</b><small>G→Ab→A · 01-07-2025</small></span></a><button type="button" class="mrx">⋯</button>
      <div class="mrinfo"><p class="mrit">Más info</p><ul><li><b class="kc">B</b><span>2 veces · la última el 01-06-2025</span></li></ul></div></div></nav>`;
  document.body.append(c); void c.offsetHeight; c.getBoundingClientRect();
  requestAnimationFrame(() => setTimeout(() => c.remove()));
}
addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(calentarAjustes, { timeout: 4000 }), 2500));
// ---------- Mi registro (v278, motor a=miRegistro) ----------
// Lo propio junto: canciones del Registro a nombre de la persona (la última vez; ⋯ → cada tono distinto) y las reuniones
// que dirigió como director principal o en las que tocó (v286, foto de la banda: "Dirigiste" / "Tocaste: Piano"). Lo guardado al instante y lo nuevo por detrás (alInstante). El Dueño elige persona.
let MR_PER = (() => { try { return sessionStorage.getItem('cancionero:mrPer') || ''; } catch (e) { return ''; } })();
const mrDatos = pintar => alInstante('miRegistro:' + MR_PER, () => ds.miRegistro(ADMIN.token, MR_PER), pintar,
  x => { const e = $('#mre'); if (e) e.textContent = x.message; });
const mrTono = t => t ? esc(t) : '—';
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
function miRegistro(sub) {
  setTabs(null); document.body.dataset.screen = 'ajsec';
  if (sub === 'canciones' || sub === 'reuniones') return mrLista(sub);
  const duenio = ADMIN && ADMIN.rol === 'duenio';
  app.innerHTML = `${back()}<h2 class="title">Mi registro</h2>
    ${duenio ? `<div class="form mrpl"><label>Persona<select id="mrp"><option value="">Yo</option>${PERS.map(n => `<option value="${esc(n)}"${n === MR_PER ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>` : ''}
    <div id="mrb"><button type="button" class="rvbtn" data-ir="#/ajustes/registro/canciones">Canciones</button><button type="button" class="rvbtn" data-ir="#/ajustes/registro/reuniones">Reuniones</button></div>
    <div id="mrsv"></div><div id="pfsoy" class="askwrap"></div><p class="err" id="mre" role="alert"></p>`;
  if (DEMO || !ADMIN) { $('#mrb').hidden = true; $('#mre').textContent = 'Iniciá sesión en Ajustes → Mi perfil.'; return; }
  app.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => go(b.dataset.ir));
  if ($('#mrp')) $('#mrp').onchange = e => { MR_PER = e.target.value; try { sessionStorage.setItem('cancionero:mrPer', MR_PER); } catch (x) {} miRegistro(); };
  mrDatos(d => { if (!$('#mrb')) return;
    const sv = !!d.sinVincular; $('#mrb').hidden = sv;
    if (!sv) { const [c, r] = app.querySelectorAll('#mrb .rvbtn'); c.textContent = `Canciones (${d.canciones.length})`; r.textContent = `Reuniones (${d.reuniones.length})`; $('#mrsv').innerHTML = ''; return; }
    $('#mrsv').innerHTML = `<p class="hint" data-1r>${d.parecidos.length ? /*1r H*/'Tu cuenta todavía no está vinculada' : /*1r H*/'Pedile al Dueño o a un Admin que te vinculen'}</p>`;
    if (d.parecidos.length) preguntaSoy(d.parecidos[0], () => { try { localStorage.removeItem('cancionero.v:miRegistro::' + ADMIN.email); } catch (e) {} if ($('#mrb')) miRegistro(); });
  });
}
function mrLista(sub) {
  const can = sub === 'canciones';
  app.innerHTML = `${back()}<h2 class="title">${can ? 'Canciones' : 'Reuniones'}</h2><p class="meta" id="mrm">Mi registro</p>
    ${can ? `<div class="searchbox">${ICON.search}<input type="search" id="mrq" placeholder="Buscar canción" aria-label="Buscar canción" autocomplete="off"></div>` : '<p class="hint" data-1r>Reuniones desde que se usa la app.</p>'}
    <nav class="ajidx mrl" id="mrl"></nav><p class="err" id="mre" role="alert"></p>`;
  if (DEMO || !ADMIN) { $('#mre').textContent = 'Iniciá sesión en Ajustes → Mi perfil.'; return; }
  let D = null, abierta = '';
  const pinta = () => { const L = $('#mrl'); if (!L || !D) return;
    if (D.sinVincular) { L.innerHTML = '<p class="hint" data-1r>Tu cuenta todavía no está vinculada</p>'; return; }
    $('#mrm').textContent = 'Mi registro' + (MR_PER ? ' · ' + D.persona : '');
    if (!can) { L.innerHTML = D.reuniones.length ? D.reuniones.map(r => `<a class="ajrow" href="#/reunion/${esc(r.id)}" data-mr="${esc(r.id)}"><span><b>${esc(r.nombre || fechaLarga(r.fecha))}</b><small>${esc(fechaLarga(r.fecha))}</small><small class="mrmk">${esc([r.dirigio !== false ? 'Dirigiste' : '', r.toco ? 'Tocaste' + (r.toco.length ? ': ' + r.toco.join(', ') : '') : ''].filter(Boolean).join(' · '))}</small></span>${CHEV}</a>`).join('')
        : '<p class="hint">Todavía no dirigiste ni tocaste en ninguna reunión.</p>'; return; }
    const w = norm($('#mrq').value).split(' ').filter(Boolean), C = D.canciones.filter(c => w.every(x => norm(c.titulo).includes(x)));
    L.innerHTML = C.length ? C.map((c, i) => { const k = c.id || 't:' + c.titulo, ab = abierta === k, ii = 'mri' + i;
      const txt = `<span><b>${esc(c.titulo)}</b><small>${mrTono(c.t)} · ${esc(fmt(c.f))}</small></span>`;
      return `<div class="mrc${c.id ? '' : ' nocarg'}">${c.id ? `<a class="ajrow" href="#/cancion/${esc(c.id)}" data-mc="${esc(c.id)}">${txt}</a>` : `<div class="ajrow">${txt}</div>`}
        <button type="button" class="mrx" data-k="${esc(k)}" aria-expanded="${ab}" aria-controls="${ii}" aria-label="Más info de ${esc(c.titulo)}">⋯</button>
        ${ab ? `<div class="mrinfo" id="${ii}"><p class="mrit">Más info</p><ul>${c.tonos.map(t => `<li><b class="kc">${mrTono(t.t)}</b><span>${t.veces} ${t.veces > 1 ? 'veces' : 'vez'} · la última el ${esc(fmt(t.f))}</span></li>`).join('')}</ul></div>` : ''}</div>`; }).join('')
      : `<p class="hint">${D.canciones.length ? 'No hay canciones con ese nombre.' : /*1r H*/'Todavía no hay canciones tuyas'}</p>`;
  };
  const L = $('#mrl');
  L.onclick = e => { const x = e.target.closest('.mrx'); if (x) { abierta = abierta === x.dataset.k ? '' : x.dataset.k; pinta(); const y = L.querySelector(`.mrx[data-k="${CSS.escape(x.dataset.k)}"]`); if (y && !e.detail) y.focus({ preventScroll: true }); return; }   // con el teclado, el foco sigue en ⋯
    const a = e.target.closest('[data-mc],[data-mr]'); if (!a) return; e.preventDefault();
    if (a.dataset.mc) { desdeRev(''); desdeInicio(''); desdeMr('c:' + a.dataset.mc); go('#/cancion/' + a.dataset.mc); }
    else { desdeRev(''); desdeInicio(''); desdeMr('r:' + a.dataset.mr); go('#/reunion/' + a.dataset.mr); } };
  // No cargada: solo texto (sin selección ni menú de copiar, ver CSS .nocarg).
  L.oncontextmenu = e => { if (e.target.closest('.nocarg .ajrow')) e.preventDefault(); };
  if (can) $('#mrq').oninput = pinta;
  mrDatos(d => { D = d; pinta(); });
}
/** Mi perfil → Mis canciones cargadas (v277): las cargas de la cuenta y, del Usuario, los pedidos sobre sus links. */
function misCargadas() {
  setTabs(null); document.body.dataset.screen = 'ajsec';
  app.innerHTML = `${back()}<h2 class="title">Mis canciones cargadas</h2><div id="mcs"><p class="hint">Cargando…</p></div><div id="mpl"></div>`;
  if (DEMO || !ADMIN) { $('#mcs').innerHTML = '<p class="hint">Iniciá sesión en Ajustes → Mi perfil.</p>'; return; }
  misCargasUI(); if (!esAdmin()) misPedidosLinkUI();
}
/** Avisos y disponibilidad → "Disponible para reuniones" (v277: antes adentro de perfilUI). v311: la ayuda dice cómo está. */
const dispTxt = v => v ? /*1r F*/'Te pueden sumar a bandas nuevas' : /*1r F*/'No te suman a bandas nuevas';
function disponibleUI() {
  const dsp = $('#dsp'); if (!dsp || DEMO || !ADMIN || !ADMIN.rol) return;
  const p0 = ctaMia().perfil;
  if (!p0) { datosCuenta().then(() => { if (ctaMia().perfil) disponibleUI(); }).catch(() => {}); return; }
  dsp.hidden = false;
  dsp.innerHTML = `<label class="fila-aj pfdisp"><input type="checkbox" role="switch" id="pfd" aria-labelledby="pfd-t" aria-describedby="pfd-d"${p0.disponible !== false ? ' checked' : ''}><span><b id="pfd-t">Disponible para reuniones</b><small id="pfd-d">${dispTxt(p0.disponible !== false)}</small></span></label><p class="err" id="dspe" role="alert"></p>`;
  // Se guarda al tocar. v332: va solo eso; antes iban también el nombre y los instrumentos de este celular, que podían ser viejos.
  const dice = v => { const d = $('#pfd-d'); if (d) d.textContent = dispTxt(v); };
  $('#pfd').onchange = e => { const v = e.target.checked, p = Object.assign({}, ctaMia().perfil || p0, { disponible: v }); CTA.perfil = p; guardarCta(); listo(); dice(v);
    ds.guardarPerfil(ADMIN.token, { disponible: v }).then(r => { CTA.perfil = r; guardarCta(); })
      .catch(x => { e.target.checked = !v; dice(!v); CTA.perfil = Object.assign({}, p, { disponible: !v }); guardarCta(); const m = $('#dspe'); if (m) m.textContent = 'No se guardó: ' + x.message; }); };
}

// Instrumentos como aptitudes (v177): se ven solo los elegidos; "+" abre la lista de los que faltan. Mi perfil y, desde v332, Usuarios.
const INST_HTML = '<div class="inst"><p class="instt" id="insth">Instrumentos</p><div class="instl" id="instl" aria-labelledby="insth"></div><div class="iopc" id="iopc" hidden></div></div>';
/** Activa INST_HTML dentro de box. alCambiar recibe los elegidos, también al empezar. */
function elegirInst(box, opciones, sel, alCambiar) {
  let abierta = false; const L = box.querySelector('#instl'), O = box.querySelector('#iopc'); L.dataset.ini = sel.join('|');
  const dibujar = foco => { L.dataset.sel = sel.join('|');
    const faltan = opciones.filter(o => !sel.includes(o));
    L.innerHTML = sel.map(o => `<span class="ichip">${esc(o)}<button type="button" class="ix" data-q="${esc(o)}" aria-label="Quitar ${esc(o)}">×</button></span>`).join('')
      + (faltan.length ? `<button type="button" class="iadd" id="iadd" aria-expanded="${abierta}" aria-controls="iopc">${sel.length ? '<span aria-hidden="true">+</span><span class="sr">Agregar instrumento</span>' : '<span aria-hidden="true">+</span> Agregar instrumento'}</button>` : '');
    O.hidden = !abierta || !faltan.length;
    O.innerHTML = faltan.map(o => `<button type="button" class="iop" data-a="${esc(o)}">${esc(o)}</button>`).join('');
    L.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { sel = sel.filter(x => x !== b.dataset.q); dibujar('#iadd'); });
    O.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { sel = opciones.filter(x => x === b.dataset.a || sel.includes(x)); abierta = false; dibujar('#iadd'); });
    const a = L.querySelector('#iadd'); if (a) a.onclick = () => { abierta = !abierta; dibujar(abierta ? '.iop' : '#iadd'); };
    if (foco) { const f = box.querySelector(foco) || box.querySelector('#pfn'); f && f.focus({ preventScroll: true }); }
    alCambiar(sel);
  };
  dibujar();
}
const PISO = /*1r T*/'Guardado. Pisó otro cambio reciente';   // v332: el perfil cambió desde otro lado mientras se editaba
// Mi perfil (fase 3, v174): nombre para mostrar e instrumentos; se guarda en el motor, por iglesia.
function perfilUI(completar) {
  const box = $('#pf'); if (!box) return;
  const pintar = p0 => {
    let p = p0, sel = p.instrumentos.slice();
    box.innerHTML = `<label class="acn pfn">Nombre en la app<input id="pfn" value="${esc(p.nombre)}" maxlength="40" autocomplete="off" placeholder="${esc(p.google)}"></label>
      <p class="hint" data-1r>Así te ven los demás.</p>${soyCorrigeHTML(p)}
      ${INST_HTML}
      <button type="button" class="primary" id="pfg" hidden>${completar ? 'Listo' : 'Guardar'}</button><p class="err" id="pfe" role="alert"></p>
      <div id="pfsoy" class="askwrap"></div>`;
    // v277: "Disponible para reuniones" está en el apartado Avisos y disponibilidad (disponibleUI).
    // Guardar aparece solo si algo cambió respecto de lo guardado.
    const cambio = () => { const n = $('#pfn').value.replace(/\s+/g, ' ').trim();
      $('#pfg').hidden = !completar && (n || p.google) === p.nombre && sel.join('|') === p.instrumentos.join('|'); };
    $('#pfn').oninput = cambio;
    elegirInst(box, p.opciones, sel, s => { sel = s; if (sel.length && $('#pfe')?.textContent.startsWith('Elegí ')) $('#pfe').textContent = ''; cambio(); });
    // Guardar sin esperar al motor (v180): se ve guardado al instante; si el motor falla, vuelve el botón con el error.
    // v269: la respuesta trae los directores parecidos (si cambió el nombre): recién ahí aparece "¿Sos Feli?".
    $('#pfg').onclick = () => {
      const nombre = $('#pfn').value.replace(/\s+/g, ' ').trim(), nuevo = Object.assign({}, p, { nombre: nombre || p.google, instrumentos: sel.slice() });
      if (!sel.length) { $('#pfe').textContent = /*1r E*/'Elegí un instrumento, o Voz si cantás'; $('#iadd')?.focus(); return; }   // v281
      if (completar) return completar(nombre, sel.slice(), pintar, p);
      const antes = p; p = nuevo; $('#pfe').textContent = ''; cambio();
      CTA.perfil = nuevo; ADMIN.nombre = nuevo.nombre; guardarCta(); guardarAdmin(); listo(); toast('Perfil guardado.');
      ds.guardarPerfil(ADMIN.token, { nombre, instrumentos: sel, base: { nombre: antes.nombre, instrumentos: antes.instrumentos } }).then(({ piso, ...r }) => { if (piso) toast(PISO); CTA.perfil = r; guardarCta(); ADMIN.perfilOk = r.ok !== false; guardarAdmin(); if ($('#pf') && !enEdicion()) pintar(r); })
        .catch(x => { p = antes; CTA.perfil = antes; guardarCta(); if ($('#pfe')) { $('#pfe').textContent = 'No se guardó: ' + x.message; cambio(); } });
    };
    // "Dijiste que no eras Feli. ¿Era un error?" → pedido a Revisiones.
    box.querySelectorAll('[data-soy]').forEach(b => b.onclick = () => { b.disabled = true;
      ds.pedirSoy(ADMIN.token, b.dataset.soy).then(r => { CTA.perfil = r; guardarCta(); toast(/*1r T*/'Pedido enviado'); if ($('#pf') && !enEdicion()) pintar(r); })
        .catch(x => { b.disabled = false; $('#pfe').textContent = x.message; }); });
    if (p.parecidos && p.parecidos.length) preguntaSoy(p.parecidos[0], pintar);
  };
  const enEdicion = () => $('#pfg') && !$('#pfg').hidden;
  const mio = ctaMia().perfil;
  pintar(mio || { nombre: ADMIN.nombre || '', instrumentos: [], opciones: INSTRUMENTOS, google: ADMIN.nombre || '' });
  if (mio) return;   // v277: con el perfil guardado, Mi perfil no pide nada al motor (datosCuenta lo trae al abrir la app y en Inicio)
  datosCuenta().then(x => { if ($('#pf') && !enEdicion() && JSON.stringify(x.perfil) !== JSON.stringify(mio)) pintar(x.perfil); })
    .catch(x => { if ($('#pf') && !mio) box.insertAdjacentHTML('beforeend', `<p class="err">${esc(x.message)}</p>`); });
}

// ---------- Invitaciones y primer ingreso (v281, motor/Invitaciones.js) ----------
// Completá tu perfil: la primera vez que se entra (o cuando el motor frena una acción por falta de perfil). Sin ‹ volver.
// Al guardar espera al motor: ahí se suma a la banda de la invitación y se avisa. "¿Sos Feli?" aparece después, como en Mi perfil.
function completarUI() {
  setTabs(null); document.body.dataset.screen = 'ajsec';
  if (DEMO || !ADMIN) { setTimeout(() => go(DEMO ? INICIO : '#/ajustes')); return; }
  app.innerHTML = `<h2 class="title">Completá tu perfil</h2><p class="hint" data-1r>Cómo te llamás y qué tocás (o Voz)</p>
    <section class="adm"><div id="pf"></div></section><div id="cpfin" role="status"></div>`;
  perfilUI(async (nombre, sel, pintar, p) => {
    const b = $('#pfg'); b.disabled = true; b.textContent = 'Guardando…'; $('#pfe').textContent = '';
    try { const { piso, ...r } = await ds.guardarPerfil(ADMIN.token, { nombre, instrumentos: sel, base: { nombre: p.nombre, instrumentos: p.instrumentos } });
      if (piso) toast(PISO); CTA.perfil = r; guardarCta(); ADMIN.nombre = r.nombre; ADMIN.perfilOk = r.ok !== false; guardarAdmin(); invQuitar();
      const u = r.union, el = (u && u.elegir) || r.elegir;
      if (el) { pintar(r); $('#pfg').hidden = true; $('#cpfin').innerHTML = ''; hojaTocar(el, R2 => {
        if (!$('#cpfin')) return; $('#cpfin').innerHTML = `<section class="adm"><p class="cpmsg" data-1r>${esc(R2 ? enBandaTxt(R2, R2.ya) : /*1r K*/'Listo. Después elegís qué vas a tocar.')}</p><button type="button" class="primary" id="cpseg">Seguir</button></section>`;
        $('#cpseg').onclick = () => { go(R2 ? '#/reunion/' + R2.id : INICIO); setTimeout(preguntarAvisos, 500); }; $('#cpseg').focus(); }); return; }
      const R = u && u.reunion, msg = R ? enBandaTxt(R) : u && u.paso ? /*1r K*/'La reunión ya pasó. Tu cuenta quedó.' : u ? 'Listo, ya sos parte.' : 'Perfil guardado.';
      if (R) traer(true).then(d => aplicar(...d)).catch(() => {});
      if (!$('#pf')) return toast(msg);
      pintar(r); $('#pfg').hidden = true;
      $('#cpfin').innerHTML = `<section class="adm"><p class="cpmsg" data-1r>${esc(msg)}</p><button type="button" class="primary" id="cpseg">Seguir</button></section>`;
      $('#cpseg').onclick = () => { go(R ? '#/reunion/' + R.id : INICIO); setTimeout(preguntarAvisos, 500); };
      if (!(r.parecidos && r.parecidos.length)) $('#cpseg').focus();
    } catch (x) { const e = $('#pfe'), g = $('#pfg'); if (g) { g.disabled = false; g.textContent = 'Listo'; } if (e) e.textContent = x.message; }
  });
}
// v282: "¿Qué vas a tocar en R?" (con varios instrumentos en el perfil): se tilda uno o varios y recién ahí entra a la banda.
// Cerrar sin elegir no lo suma; vuelve a preguntar la próxima vez que abre la app (el perfil trae elegir mientras sirva).
// fin(reunion | null): después de contestar (o null si cerró sin elegir).
let TOCAR_ABIERTA = false;
function hojaTocar(el, fin) {
  if (TOCAR_ABIERTA || !ADMIN || !ds.elegirBanda) return; TOCAR_ABIERTA = true;
  const w = document.createElement('div'), foco = document.activeElement, sel = new Set(); w.className = 'tsheetw';
  w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="tc-t"><div class="bar"></div>
    <h3 id="tc-t">¿Qué vas a tocar en ${esc(nombreSes(el.reunion))}?</h3><p class="hint" data-1r>Uno o varios. Tu perfil no cambia.</p>
    <div class="iopc iperf tocl" role="group" aria-labelledby="tc-t">${el.opciones.map(o => `<button type="button" class="iop ichk" data-tc="${esc(o)}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>
    <p class="err" id="tce" role="alert"></p><div class="cbtn"><button type="button" class="neutro" id="tcc">Ahora no</button><button type="button" class="primary" id="tcy" disabled>Listo</button></div></div>`;
  app.append(w); abrirHoja(w);
  const cerrar = r => { TOCAR_ABIERTA = false; cerrarHoja(w); document.removeEventListener('keydown', tecla, true); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); if (fin) fin(r); else setTimeout(preguntarAvisos, 400); };
  const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); cerrar(null); } };
  document.addEventListener('keydown', tecla, true);
  w.querySelector('.veil').onclick = () => cerrar(null); w.querySelector('#tcc').onclick = () => cerrar(null);
  w.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => { const o = b.dataset.tc; sel.has(o) ? sel.delete(o) : sel.add(o);
    b.setAttribute('aria-pressed', String(sel.has(o))); w.querySelector('#tcy').disabled = !sel.size; });
  w.querySelector('#tcy').onclick = async e => { if (!sel.size) return; e.target.disabled = true; e.target.textContent = 'Guardando…';
    try { const r = await ds.elegirBanda(ADMIN.token, el.opciones.filter(o => sel.has(o)));
      if (CTA.perfil) { delete CTA.perfil.elegir; guardarCta(); }
      traer(true).then(d => aplicar(...d)).catch(() => {});
      // v284 ya: el director la sumó mientras tenía la hoja abierta
      if (!fin) toast(enBandaTxt(r.reunion, r.ya)); cerrar({ ...r.reunion, ya: r.ya }); }
    catch (x) { e.target.disabled = false; e.target.textContent = 'Listo'; w.querySelector('#tce').textContent = x.message;
      if (x.code === 'invitacion') { if (CTA.perfil) { delete CTA.perfil.elegir; guardarCta(); } setTimeout(() => cerrar(null), 1500); } } };
  w.querySelector('[data-tc]').focus({ preventScroll: true });
}
// Quien abre el link: sin sesión, quién invita y "Iniciar sesión"; con sesión, el motor dice si es la suya pendiente o "ya".
function invitacionUI() {
  setTabs(null); document.body.dataset.screen = 'ajsec';
  app.innerHTML = `${back(INICIO)}<h2 class="title">Invitación</h2><section class="adm"><div id="ivx"><p class="hint">Revisando la invitación…</p></div></section>`;
  const tok = invPend(), box = $('#ivx'), mal = m => { if ($('#ivx')) box.innerHTML = `<p class="err">${esc(m)}</p>`; };
  if (DEMO || !ds.verInvitacion || !tok) return mal('Esta invitación ya no sirve.');
  const falla = e => { if (e.code === 'invitacion') invQuitar(); mal(e.message || 'No se pudo revisar la invitación.'); };
  if (ADMIN) { ds.usarInvitacion(ADMIN.token, tok).then(x => { if (location.hash !== '#/invitacion') return;
    if (x.inv === 'pendiente') { go('#/completar'); return; }
    despuesDeEntrar(Object.assign({}, x, { perfilOk: true })); }).catch(falla); return; }   // cuenta que ya existía: "Ya tenés cuenta"
  ds.verInvitacion(tok).then(x => { if (!$('#ivx')) return;
    box.innerHTML = `<p class="ivq"><b>${esc(x.de)}</b> te invitó al cancionero${x.reunion ? ` · banda de <b>${esc(nombreSes(x.reunion))}</b>` : ''}</p>
      <p class="hint" data-1r>Entrás una sola vez con Google</p>${GLOG_HTML}`;
    if (!CONFIG.googleClientId) { $('#er').textContent = 'El ingreso con Google todavía no está configurado.'; return; }
    botonGoogle(() => {});   // despuesDeEntrar (en canjearGoogle) lleva a Completá tu perfil o a la reunión
  }).catch(falla);
}
const textoInvitacion = (r, token) => { const u = new URL(location.pathname, location.origin), c = qs.get('c'); if (c) u.searchParams.set('c', c); u.searchParams.set('inv', token);
  return (r ? `Te invito a unirte a la reunión del ${encabezadoSes(r, ' ')} en el Cancionero.` : 'Te invito a unirte al Cancionero.') + ' ' + u; };
/** Abre el menú de Compartir del sistema (la excepción a "ningún control nativo", SPEC §0 v304); si no hay, copia. false: se
 *  cerró sin mandar. El sistema solo lo permite unos segundos después de un toque (iPhone y Android: 5 s): si el motor tardó
 *  más, una hoja con un botón lo abre con un toque nuevo. */
async function pasarInvitacion(texto, yaTocado) {
  if (navigator.share) try { await navigator.share({ text: texto }); return true; }
    catch (e) { if (e.name === 'AbortError' || e.name === 'InvalidStateError') return false;   // InvalidStateError: ya hay un menú abierto
      if (e.name === 'NotAllowedError' && !yaTocado) return hojaCompartir(texto); }
  try { await navigator.clipboard.writeText(texto); toast('Link copiado'); return true; }
  catch (e) { if (!yaTocado) return hojaCompartir(texto); toastError('No se pudo copiar el link.'); return false; }
}
function hojaCompartir(texto) {
  return new Promise(fin => {
    const w = document.createElement('div'), foco = document.activeElement; w.className = 'tsheetw';
    w.innerHTML = `<div class="veil"></div><div class="tsheet" role="dialog" aria-modal="true" aria-labelledby="ci-t"><div class="bar"></div>
      <h3 id="ci-t">La invitación está lista</h3><div class="cbtn"><button type="button" class="neutro" id="cin">Ahora no</button><button type="button" class="primary" id="ciy">${navigator.share ? 'Compartir' : 'Copiar'}</button></div></div>`;
    document.body.append(w); abrirHoja(w);
    const cerrar = r => { cerrarHoja(w); document.removeEventListener('keydown', tecla, true); if (foco && foco.isConnected) foco.focus({ preventScroll: true }); fin(r); };
    const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); cerrar(false); } };
    document.addEventListener('keydown', tecla, true);
    w.querySelector('.veil').onclick = () => cerrar(false); w.querySelector('#cin').onclick = () => cerrar(false);
    w.querySelector('#ciy').onclick = () => { const p = pasarInvitacion(texto, true); p.then(cerrar); };   // directo en el toque
    w.querySelector('#ciy').focus({ preventScroll: true });
  });
}
/** Crea el link y abre Compartir apenas el motor confirma. r: la reunión, o null (desde Ajustes). Si se cerró el menú sin mandar,
 *  volver a tocar "Invitar" usa esa misma invitación (10 minutos); además queda en Mis invitaciones. */
const INV_SIN = {};
async function compartirInvitacion(r) {
  const k = ADMIN.email + '|' + (r ? r.id : ''), ya = INV_SIN[k];
  const x = ya && ya.hasta > Date.now() ? ya : INV_SIN[k] = { token: (await ds.crearInvitacion(ADMIN.token, r ? r.id : '')).token, hasta: Date.now() + 6e5 };
  if (await pasarInvitacion(textoInvitacion(r, x.token))) delete INV_SIN[k];
}
const invitarAjustes = async b => { if (!ADMIN || DEMO) return; const s = b.querySelector('small'), t = s.textContent; b.disabled = true; s.textContent = 'Creando…';
  try { await compartirInvitacion(null); } catch (x) { if (x.code !== 'perfil') toastError(x.message || 'No se pudo crear la invitación.'); } finally { b.disabled = false; s.textContent = t; } };
// Administración → Invitaciones (solo el Dueño): cada link con quién lo creó, la reunión, el vencimiento y quién entró.
// v305 mias: Ajustes → Mis invitaciones, las que creó la cuenta (también desde una banda): para qué, vencimiento, usos y estado.
const fechaCorta = iso => { const d = new Date(iso); return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`; };
function invitacionesUI(mias) {
  setTabs(null); document.body.dataset.screen = 'directores';
  app.innerHTML = `${back()}<h2 class="title">${mias ? 'Mis invitaciones' : 'Invitaciones'}</h2><p class="meta" data-1r>Duran 7 días y sirven hasta 20 veces</p><div id="invs"><p class="hint">Cargando…</p></div>`;
  if (DEMO || !ADMIN || (!mias && ADMIN.rol !== 'duenio')) { $('#invs').innerHTML = `<p class="hint" data-1r>${mias ? 'Entrá con tu cuenta en Ajustes' : 'Solo las ve el Dueño'}</p>`; return; }
  // v289: anular y borrar se ven AL INSTANTE (el pedido va por detrás; si falla, vuelve atrás y avisa). Lo que llega del
  // motor de un pedido hecho antes del último cambio no se pinta: así una fila nunca vuelve de "Anulada" a "Anular".
  const box = $('#invs'), K = mias ? 'misinvitaciones' : 'invitaciones'; let L = null, gen = 0;
  const viva = x => x.estado === 'activa';
  const orden = M => M.slice().sort((a, b) => viva(b) - viva(a) || String(b.creada).localeCompare(a.creada));
  const linea = x => (x.estado === 'anulada' ? `Anulada el ${fechaCorta(x.anulada || x.vence)}` : `${viva(x) ? 'Vence' : 'Venció'} el ${fechaCorta(x.vence)}`)
    + ` · ${x.usos.length ? x.usos.length + (x.usos.length === 1 ? ' entró' : ' entraron') : 'Nadie entró todavía'}`;
  // v311: todas las tarjetas con el mismo orden: para qué es, quién la creó (Dueño), vencimiento y usos; los botones, siempre abajo a la derecha.
  const boton = (x, d, t, c = '') => `<button type="button" class="neutro invan${c}" data-${d}="${esc(x.id)}">${t}</button>`;
  const fila = x => `<li data-iv="${esc(x.id)}"><div class="invh"><b>${esc(x.reunion || 'Invitación a la app')}</b>${mias ? '' : `<p class="invd">Creada por ${esc(x.de)}</p>`}<p class="invm">${linea(x)}</p></div>
      ${x.usos.length && !mias ? `<ul class="invu">${x.usos.map(u => `<li>${esc(u.nombre)} · ${fechaCorta(u.cuando)}</li>`).join('')}</ul>` : ''}
      <div class="invbs">${viva(x) ? (x.token ? boton(x, 'com', 'Compartir') : '') + boton(x, 'anu', 'Anular') : boton(x, 'bor', 'Borrar', ' invbo')}</div><div class="askwrap" data-ivq="${esc(x.id)}"></div></li>`;
  // Solo cambia lo que cambió: cada fila se reemplaza si su HTML es otro; las que siguen igual quedan como están (y una
  // confirmación abierta en ellas, también).
  const pintar = M => { if (!$('#invs')) return; L = orden(M);
    const n = L.filter(x => !viva(x)).length;
    if (!L.length) { box.innerHTML = `<p class="hint">${mias ? 'Todavía no creaste invitaciones.' : 'Todavía nadie creó invitaciones.'}</p>`; return; }
    if (!box.querySelector('.invl')) box.innerHTML = '<div class="invtop"><button type="button" class="neutro invan invbo" id="invbt"></button><div class="askwrap" id="invbq"></div></div><ul class="invl"></ul>';
    const bt = $('#invbt'); bt.closest('.invtop').hidden = !n || !!mias; bt.textContent = `Borrar anuladas y vencidas (${n})`;
    const ul = box.querySelector('.invl'), viejas = new Map([...ul.children].map(li => [li.dataset.iv, li]));
    L.forEach((x, k) => { const h = fila(x); let li = viejas.get(x.id); viejas.delete(x.id);
      if (!li || li._h !== h) { const t = document.createElement('template'); t.innerHTML = h; const nu = t.content.firstElementChild; nu._h = h;
        if (li) { const q = li.querySelector('[data-ivq]'); if (q && q.firstElementChild && li.querySelector('[data-anu], [data-bor]')?.outerHTML === nu.querySelector('[data-anu], [data-bor]')?.outerHTML) nu.querySelector('[data-ivq]').replaceWith(q); li.replaceWith(nu); }
        li = nu; }
      if (ul.children[k] !== li) ul.insertBefore(li, ul.children[k] || null); });
    viejas.forEach(li => li.remove());
    activar(); };
  const guardar = () => { try { localStorage.setItem('cancionero.v:' + K + ':' + ADMIN.email, JSON.stringify(L)); } catch (e) {} };
  // Cambio al instante + pedido por detrás.
  const hacer = async (nuevo, pedir, msg) => { const antes = L; gen++; const g = gen; pintar(nuevo);
    try { const M = await pedir(); if (g === gen) { pintar(M); guardar(); } listo(); toast(msg); }
    catch (x) { if (g === gen) pintar(antes); if (x.code === 'admin') setAdmin(null); toastError(x.message || 'No se pudo.'); } };
  const confirmar = (a, b, html, si) => { box.querySelectorAll('[data-ivq], #invbq').forEach(z => { if (z !== a) z.innerHTML = ''; });
    a.innerHTML = html; abrirAviso(a); a.scrollIntoView({ block: 'nearest' });
    a.querySelector('#n').onclick = () => { cerrarAviso(a); b.focus(); };
    a.querySelector('#y').onclick = () => { a.innerHTML = ''; si(); }; };
  const activar = () => {
    box.querySelectorAll('[data-com]').forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.com); if (x) pasarInvitacion(textoInvitacion(x.rid && sesBy(x.rid), x.token)); });
    box.querySelectorAll('[data-anu]').forEach(b => b.onclick = () => { const id = b.dataset.anu;
      confirmar(box.querySelector(`[data-ivq="${CSS.escape(id)}"]`), b, confirmHTML(/*1r Q*/'¿Anular? El link deja de servir.', 'Sí, anular', true), () =>
        hacer(L.map(x => x.id === id ? { ...x, estado: 'anulada', anulada: new Date().toISOString() } : x), () => { Object.keys(INV_SIN).forEach(k => delete INV_SIN[k]); return ds.anularInvitacion(ADMIN.token, id, mias); }, 'Invitación anulada.')); });
    box.querySelectorAll('[data-bor]').forEach(b => b.onclick = () => { const id = b.dataset.bor;
      confirmar(box.querySelector(`[data-ivq="${CSS.escape(id)}"]`), b, confirmHTML(/*1r Q*/'¿Borrar? No se puede deshacer.', 'Sí, borrar', true), () =>
        hacer(L.filter(x => x.id !== id), () => ds.borrarInvitacion(ADMIN.token, id, mias), 'Invitación borrada.')); });
    const bt = $('#invbt'); if (bt) bt.onclick = () => { const n = L.filter(x => !viva(x)).length;
      confirmar($('#invbq'), bt, confirmHTML(/*1r Q*/`¿Borrar ${n === 1 ? 'una' : 'las ' + n}? No se puede deshacer.`, 'Sí, borrar', true), () =>
        hacer(L.filter(viva), () => ds.borrarInvitacion(ADMIN.token, '*'), n === 1 ? 'Invitación borrada.' : 'Invitaciones borradas.')); };
  };
  const g0 = gen;
  alInstante(K, () => mias ? ds.misInvitaciones(ADMIN.token) : ds.invitaciones(ADMIN.token), M => { if (gen === g0) pintar(M); }, x => { if ($('#invs') && !L) box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
}

// ---------- Director ↔ cuenta (v269, motor/Vinculos.js) ----------
// Después de guardar el nombre, si hay un director sin cuenta con un nombre parecido: "¿Sos Feli?" con dónde aparece.
// "No soy yo" pide confirmar ("¿Estás seguro?", en rojo); cerrar sin elegir no guarda nada y vuelve a preguntar.
const soyCorrigeHTML = p => (p.noSoy || []).map(n => (p.pidio || []).some(x => x.toLowerCase() === n.toLowerCase())
  ? `<p class="soyc" data-1r>Pedido para vincularte con ${esc(n)}: en revisión</p>`
  : `<p class="soyc" data-1r>¿Al final sos ${esc(n)}? <button type="button" class="soyp" data-soy="${esc(n)}">Soy ${esc(n)}</button></p>`).join('');
const apareceTxt = a => a.dirigio ? 'Dirigió la reunión' : 'Dirigió ' + a.canciones.join(', ');
function preguntaSoy(x, pintar) {
  const z = $('#pfsoy'); if (!z) return;
  const fin = r => { CTA.perfil = r; guardarCta(); if ($('#pfsoy')) pintar(r); };   // v278: también desde Mi registro
  const enviar = async (si, btn) => { z.querySelectorAll('button').forEach(b => b.disabled = true);
    try { const r = await ds.contestarParecido(ADMIN.token, x.n, si);
      if (si) { toast('Listo: ' + x.n + ' ahora es tu cuenta.'); traer(true).then(d => aplicar(...d)).catch(() => {}); }
      fin(r); }
    catch (e) { z.querySelectorAll('button').forEach(b => b.disabled = false); const m = z.querySelector('.err'); if (m) m.textContent = e.message; } };
  const pregunta = foco => {
    z.innerHTML = `<div class="askf soyq" role="group" aria-labelledby="soyt"><p class="soyt" id="soyt" tabindex="-1">¿Sos ${esc(x.n)}?</p>
      <p class="soya">Aparece en:</p>
      ${x.aparece.length ? `<ul class="soyl">${x.aparece.map(a => `<li><b>${esc(fechaLarga(a.fecha))}${a.nombre && nombreSes(a) === a.nombre ? ' · ' + esc(a.nombre) : ''}</b><span>${esc(apareceTxt(a))}</span></li>`).join('')}</ul>`
        : '<p class="hint">Todavía no aparece en ninguna reunión.</p>'}
      <button type="button" class="primary" id="soysi">Sí, soy yo</button>
      <div class="soyno"><button type="button" class="neutro" id="soyno">No soy yo</button></div><p class="err" role="alert"></p></div>`;
    abrirAviso(z); if (foco) z.querySelector(foco).focus();
    z.querySelector('#soysi').onclick = e => enviar(true, e.target);
    z.querySelector('#soyno').onclick = confirma;
  };
  const confirma = () => {
    z.innerHTML = `<div class="askf confirm peligro soyq" role="alertdialog" aria-labelledby="soyct" aria-describedby="soycd"><p class="soyt soyr" id="soyct" tabindex="-1">¿Estás seguro?</p>
      <p class="soyr" id="soycd" data-1r="Q">Se puede corregir desde Mi perfil</p>
      <div class="cbtn"><button type="button" class="neutro" id="soyv">Volver</button><button type="button" class="danger" id="soyok">Sí, no soy ${esc(x.n)}</button></div><p class="err" role="alert"></p></div>`;
    abrirAviso(z); z.querySelector('#soyct').focus();
    z.querySelector('#soyv').onclick = () => pregunta('#soyno');
    z.querySelector('#soyok').onclick = e => enviar(false, e.target);
  };
  pregunta('#soyt');
  z.scrollIntoView({ block: 'nearest' });
}

/** Importar los Word en segundo plano: tandas de hasta ~4,5 min en el motor; reintenta solo si está ocupado o se corta. */
const IMP = { corre: false, msg: '', fin: '', pintar: null };
async function importarEnFondo() {
  if (IMP.corre || !ADMIN) return;
  const av = document.createElement('div'); av.className = 'impav'; av.setAttribute('role', 'status'); document.body.append(av);
  const estado = m => { IMP.msg = m; av.textContent = m; IMP.pintar && IMP.pintar(); };
  IMP.corre = true; IMP.fin = ''; const t0 = Date.now();
  try {
    let r = null, n = 0, esperas = 0, prog = '';
    const espera = s => new Promise(ok => setTimeout(ok, s * 1000));
    while (n < 40 && esperas < 30) {
      estado(`Importando canciones${prog}…`);
      try { r = await ds.importar(ADMIN.token); esperas = 0; }
      catch (x) {
        if (x.code === 'admin' && ADMIN.exp * 1000 < Date.now()) throw Object.assign(new Error(/*1r E*/'Sesión vencida: entrá e importá de nuevo'), { code: 'admin' });
        if (x.code && x.code !== 'ocupado') throw x;
        esperas++; estado(`Esperando que termine la tanda anterior${prog}…`); await espera(30); continue;
      }
      n++;
      if (r.total) prog = ` · ${r.listos} de ${r.total}`;
      if (r.completo) break;
    }
    if (!r) throw new Error(/*1r E*/'No respondió. Probá en unos minutos.');
    const seg = Math.round((Date.now() - t0) / 1000), tp = r.tiempos ? Object.entries(r.tiempos).map(([k, v]) => k + ' ' + v + ' s').join(' · ') : '';
    IMP.fin = r.completo
      ? `<p class="ok">Listo: ${r.importadas} canciones${r.reescritas != null ? `, ${r.reescritas} con cambios` : ''} (${seg} s).${r.fallidas.length ? ' Con problemas:' : ''}</p>${r.fallidas.length ? '<ul class="fails">' + r.fallidas.map(f => `<li><b>${esc(f.archivo)}</b>: ${esc(f.error)}</li>`).join('') + '</ul>' : ''}${tp ? `<p class="hint">Tiempos del motor: ${esc(tp)}</p>` : ''}`
      : `<p class="err" data-1r>Quedaron ${r.pendientes} archivos: tocá de nuevo</p>`;
    if (r.completo) { await load(true); INFO = await ds.info().catch(() => INFO); paintStatus(); }
    toast(r.completo ? `Importación lista: ${r.reescritas != null ? r.reescritas + ' con cambios' : r.importadas + ' canciones'}.` : 'Importación sin terminar: tocá Importar de nuevo.');
  } catch (x) {
    if (x.code === 'admin') setAdmin(null);
    IMP.fin = `<p class="err">${esc(x.message)}</p>`; toastError('No se pudo importar: ' + x.message);
  } finally { IMP.corre = false; av.remove(); IMP.pintar && IMP.pintar(); }
}

// ---------- Borrar canción (01-12-2026, SPEC §13.1) ----------
// Dueño y Administrador: "Borrar canción". La cargada desde la app deja de verse; la de un Word manda el Word a la
// papelera del Drive (recuperable 30 días). Un Usuario con cuenta: "Pedir que la borren" (llega a Ajustes de los admins).
// Quien cargó una canción la puede borrar mientras siga sin revisar (01-12-2026): cargó mal y la quiere volver a cargar.
// Las suyas: las que publicó desde este teléfono, más las que dice el motor (misCargas, una vez por sesión).
const MIAS_KEY = 'cancionero.mias';
let MIAS = (() => { try { return JSON.parse(localStorage.getItem(MIAS_KEY)) || []; } catch (e) { return []; } })(), MIAS_PEDIDAS = false;
const guardarMias = () => { try { localStorage.setItem(MIAS_KEY, JSON.stringify(MIAS.slice(-200))); } catch (e) {} };
const esMia = s => /^n-/.test(s.id) && s.estado === 'nueva' && MIAS.includes(s.id);
function zonaBorrar(s) {
  if (DEMO || !ADMIN || ADMIN.exp * 1000 < Date.now() + 60000 || !ADMIN.rol) return '';
  return `<div class="borrarc" id="bzc">${esAdmin() || esMia(s)
    ? '<button type="button" class="danger-l" id="bzb">Borrar canción</button>'
    : '<button type="button" class="danger-l" id="bzp">Pedir que la borren</button>'}<div id="bza"></div></div>`;
}
function quitarCancion(id) {
  SONGS = SONGS.filter(x => x.id !== id); armarGrupos();
  porDetras(true).catch(() => {});                   // por detrás; v369: también a la pantalla, así las reuniones pasan a la versión que queda
}
function activarBorrar(s) {
  const a = $('#bza'); if (!a) return;
  // Usuario en una canción nueva que no figura como suya: se pregunta al motor una vez y, si es suya, aparece Borrar.
  if (!esAdmin() && !esMia(s) && /^n-/.test(s.id) && s.estado === 'nueva' && !MIAS_PEDIDAS && ds.misCargas) {
    MIAS_PEDIDAS = true;
    ds.misCargas(ADMIN.token).then(L => { MIAS = [...new Set(MIAS.concat(L || []))]; guardarMias();
      const z = $('#bzc'); if (z && esMia(s)) { z.outerHTML = zonaBorrar(s); activarBorrar(s); } }).catch(() => {});
  }
  const b = $('#bzb'), p = $('#bzp');
  if (b) b.onclick = () => {
    const word = !/^n-/.test(s.id);
    a.innerHTML = confirmHTML(word ? `¿Borrar “${esc(s.titulo)}”? El Word va a la papelera del Drive (se puede recuperar durante 30 días) y la canción deja de verse en la app.` : /*1r Q*/`¿Borrar “${esc(s.titulo)}” de la app?`, 'Sí, borrar', true);
    abrirAviso(a); a.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
    a.querySelector('#n').onclick = () => cerrarAviso(a);
    a.querySelector('#y').onclick = async e => {
      e.target.disabled = true; e.target.textContent = 'Borrando…';
      try { await ds.borrarCancion(ADMIN.token, rid(s)); await quitarCancion(rid(s)); toast('Canción borrada.'); go('#/canciones'); }
      catch (x) { if (x.code === 'admin' || x.code === 'cuenta') setAdmin(null); a.innerHTML = `<p class="err">${esc(x.message)}</p>`; }
    };
  };
  if (p) p.onclick = () => {
    a.innerHTML = `<div class="askf confirm" role="dialog" aria-label="Pedir que la borren"><p class="cq">Se lo pedimos a los administradores.</p>
      <label class="acn">¿Por qué habría que borrarla? (opcional)<textarea autocomplete="off" id="bzm" rows="2" maxlength="300" placeholder="Por ejemplo: está repetida"></textarea></label>
      <div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="primary" id="y">Enviar pedido</button></div></div>`;
    abrirAviso(a); $('#y').focus({ preventScroll: true });   // v285: el motivo es opcional; el teclado, solo si se toca
    a.querySelector('#n').onclick = () => cerrarAviso(a);
    a.querySelector('#y').onclick = async e => {
      e.target.disabled = true;
      try { const r = await ds.pedirBorrar(ADMIN.token, rid(s), $('#bzm').value); a.innerHTML = `<p class="hint">${r && r.ya ? /*1r H*/'Ya lo habías pedido: está en revisión' : 'Listo: un administrador lo va a revisar.'}</p>`; }
      catch (x) { if (x.code === 'cuenta') setAdmin(null); a.innerHTML = `<p class="err">${esc(x.message)}</p>`; }
    };
  };
}
// ---------- Revisiones pendientes (fase 7, SPEC §13.4) ----------
// Dueño y Administrador: las cargas sin revisar (publicadas, solo letra y no publicadas) y los pedidos de borrar.
// Cada carga: ver la canción, ver el texto como se pegó, Corregir (abre el armador con lo pegado), Aprobar o Rechazar
// (motivo opcional, que ve quien la cargó). Aprobar saca "Nueva · sin revisar"; rechazar la saca de la app.
// El numerito (cuántas hay) va en la pestaña Ajustes de la barra de abajo y en Ajustes.
let REV_N = 0, REV_AT = 0, CORRIGE = null;
// v365: después de aprobar no se vuelven a pedir las revisiones: la aprobada sale de la lista, de la copia guardada y de
// cualquier respuesta que haya salido antes. REV_YA: se vuelve a Revisiones recién corregida y aprobada.
let REV_YA = false; const APROBADAS = new Set(), sinAprobadas = r => r && r.cargas ? { ...r, cargas: r.cargas.filter(c => !APROBADAS.has(c.id)) } : r;
const revGuardadas = () => { try { return JSON.parse(localStorage.getItem('cancionero.v:revisiones:' + ADMIN.email)); } catch (e) { return null; } };
function revAprobada(id) {
  APROBADAS.add(id); const r = sinAprobadas(revGuardadas());
  if (r) try { localStorage.setItem('cancionero.v:revisiones:' + ADMIN.email, JSON.stringify(r)); } catch (e) {}
}
const ESTADO_CARGA = { publicada: 'Publicada', 'solo-letra': 'Publicada solo con la letra', guardada: 'No publicada (no se leyó la letra)' };
function pintarNumerito() {
  const g = document.querySelector('[data-tab="ajustes"]'); if (!g) return;   // v160: en la pestaña Ajustes de la barra (antes, el engranaje)
  let n = g.querySelector('.rvn');
  if (!REV_N) { n && n.remove(); g.removeAttribute('aria-label'); return; }
  if (!n) { n = document.createElement('span'); n.className = 'rvn'; g.append(n); }
  n.textContent = REV_N > 99 ? '99+' : REV_N;
  g.setAttribute('aria-label', `Ajustes (${REV_N} revisiones pendientes)`);
}
function contarRevisiones(ya) {
  if (DEMO || !ds.revisiones || !esAdmin() || !ADMIN || ADMIN.exp * 1000 < Date.now() + 60000) { REV_N = 0; pintarNumerito(); return; }
  if (!ya && Date.now() - REV_AT < 120000) { pintarNumerito(); return; }
  REV_AT = Date.now();
  datosCuenta(ya && Date.now() - CTA_T > 30000).catch(() => {});
}
// v251: Word y filas de la planilla que no se pudieron unir (por el link "Abrir"): se muestran sin datos de la planilla.
// Se corrigen en la planilla (link o fila); no cuentan en el numerito.
function planillaRevHTML(L) {
  if (!L || !L.length) return '';
  const it = x => `<li><div class="ctan"><b>${esc(x.titulo)}${x.fila ? ' · fila ' + esc(x.fila) : ''}</b><span>${esc(x.motivo)}</span>${(x.words || []).map(w => `<span>${esc(w)}</span>`).join('')}</div></li>`;
  const imp = L.filter(x => x.que !== 'sinfila'), sf = L.filter(x => x.que === 'sinfila');
  return `<h3 class="ctah">Planilla para revisar (${L.length})</h3><p class="hint" data-1r>Se corrige en la pestaña Canciones</p>
    ${imp.length ? `<ul class="ctas avs">${imp.map(it).join('')}</ul>` : ''}
    ${sf.length ? `<details class="rvorig"><summary>Word sin fila en la planilla (${sf.length})</summary><ul class="ctas avs">${sf.map(it).join('')}</ul></details>` : ''}`;
}
const cerrarNotif = tag => navigator.serviceWorker?.getRegistration().then(r => r && r.getNotifications({ tag })).then(L => (L || []).forEach(n => n.close())).catch(() => {});
function revisiones() {
  setTabs(null); document.body.dataset.screen = 'revisiones';
  cerrarNotif('rev');   // v260: vista, se limpia
  app.innerHTML = `${back()}<h2 class="title">Revisiones pendientes</h2><div id="rvs"><p class="hint">Cargando…</p></div>`;
  if (DEMO || !esAdmin() || !ADMIN || ADMIN.exp * 1000 < Date.now() + 60000) { $('#rvs').innerHTML = '<p class="hint">Iniciá sesión como administrador en Ajustes.</p>'; return; }
  const box = $('#rvs');
  const pintar = r0 => {
    const r = sinAprobadas(r0), Sg = r.sugerencias || [];
    REV_N = r.cargas.length + r.pedidos.length + Sg.length; REV_AT = Date.now(); pintarNumerito();
    const C = r.cargas, Pd = r.pedidos.filter(p => !['link', 'dato', 'soy'].includes(p.tipo)), Pl = r.pedidos.filter(p => p.tipo === 'link'), Pdt = r.pedidos.filter(p => p.tipo === 'dato');
    const Ps = r.pedidos.filter(p => p.tipo === 'soy');   // v269: "Felicitas dice que es Feli": aprobar vincula
    box.innerHTML = `<h3 class="ctah">Canciones cargadas${C.length ? ` (${C.length})` : ''}</h3>
      ${C.length ? `<ul class="ctas rvl">${C.map(c => `<li data-c="${esc(c.id)}"><div class="ctan">
        <b>${esc(c.titulo)}${c.datos && c.datos.interprete ? ' · ' + esc(c.datos.interprete) : ''}</b>
        <span>${esc(ESTADO_CARGA[c.estado] || c.estado)}${c.motivo && c.estado !== 'publicada' ? ' · ' + esc(c.motivo) : ''}</span>
        <span>${esc(c.nombre || c.email)}${c.nombre && c.email.includes('@') ? ' (' + esc(c.email) + ')' : ''} · ${esc(fechaHora(c.fecha))}</span>
        <details class="rvorig"><summary>Texto como se pegó</summary><pre>${esc(c.original || c.texto || '')}</pre></details>
        <span class="pdb">${c.estado !== 'guardada' ? `<button type="button" data-ver="${esc(c.id)}">Ver canción</button>` : ''}<button type="button" data-cor="${esc(c.id)}">Corregir</button>
          ${c.estado !== 'guardada' ? `<button type="button" class="primary" data-apr="${esc(c.id)}">Aprobar</button>` : ''}<button type="button" class="danger-l" data-rec="${esc(c.id)}">Rechazar</button></span>
        <div class="rva"></div></div></li>`).join('')}</ul>` : '<p class="hint">No hay canciones para revisar.</p>'}
      <h3 class="ctah">Pedidos de borrar${Pd.length ? ` (${Pd.length})` : ''}</h3>
      ${Pd.length ? `<ul class="ctas avs">${Pd.map(p => `<li class="nuevo"><div class="ctan">
        <b>${esc(p.titulo)}${p.interprete ? ' · ' + esc(p.interprete) : ''}</b>
        <span>${esc(p.nombre || p.quien)}${p.motivo ? ': «' + esc(p.motivo) + '»' : ''} · ${esc(fechaHora(p.fecha))}</span>
        <span class="pdb"><button type="button" class="danger-l" data-pb="${esc(p.cancion)}">Ver canción</button><button type="button" data-pd="${esc(p.id)}">Descartar</button></span></div></li>`).join('')}</ul>` : '<p class="hint">Sin pedidos.</p>'}
      ${Pdt.length ? `<h3 class="ctah">Datos cargados (${Pdt.length})</h3><ul class="ctas avs">${Pdt.map(p => `<li class="nuevo"><div class="ctan">
        <b>${esc(p.titulo)}${p.interprete ? ' · ' + esc(p.interprete) : ''}: ${esc(CAMPOS[p.campo] || p.campo)}</b>
        <span>«${esc(p.antes ?? '') || '—'}» → «${esc(p.valor ?? '') || '—'}»</span>
        <span>${esc(p.nombre || p.quien || 'Sin cuenta')} · ${esc(fechaHora(p.fecha))} · ya se ve en la app</span>
        <span class="pdb"><button type="button" data-pb="${esc(p.cancion)}">Ver canción</button><button type="button" class="danger-l" data-dr="${esc(p.id)}">Rechazar</button><button type="button" class="primary" data-da="${esc(p.id)}">Aprobar</button></span></div></li>`).join('')}</ul>` : ''}
      ${Ps.length ? `<h3 class="ctah">Pedidos de vincular (${Ps.length})</h3><ul class="ctas avs">${Ps.map(p => `<li class="nuevo"><div class="ctan">
        <b>${esc(p.nombre || p.quien)} dice que es ${esc(p.n)}</b>
        <span data-1r>Dijo que no · ${p.aparece === 1 ? '1 reunión' : (p.aparece || 0) + ' reuniones'} · ${esc(fechaHora(p.fecha))}</span>
        <span class="pdb"><button type="button" class="danger-l" data-sr="${esc(p.id)}">Rechazar</button><button type="button" class="primary" data-sa="${esc(p.id)}">Aprobar</button></span></div></li>`).join('')}</ul>` : ''}
      ${Pl.length ? `<h3 class="ctah">Pedidos de cambio de link (${Pl.length})</h3><ul class="ctas avs">${Pl.map(p => pedidoLinkHTML(p, 'rl')).join('')}</ul>` : ''}
      ${planillaRevHTML(r.planilla)}
      <h3 class="ctah">Cambios sugeridos${Sg.length ? ` (${Sg.length})` : ''}</h3>
      ${Sg.length ? `<ul class="ctas rvl">${Sg.map(g => `<li data-g="${esc(g.id)}" class="nuevo"><div class="ctan">
        <b>${esc(g.titulo)}</b>
        <span>${esc(g.nombre || g.email)}${g.nota ? ': «' + esc(g.nota) + '»' : ''} · ${esc(fechaHora(g.fecha))}</span>
        <details class="rvorig"><summary>Ver qué cambia (en ${esc(g.tono || '')}, el tono del Word)</summary>${difSugerencia(g)}</details>
        ${(cw => cw.length ? `<span class="nw">Ojo, el Word cambia además en: ${esc(cw.join(' '))}</span>` : '')(cambiosAlGuardar(g.lineas))}
        <span class="pdb"><button type="button" data-gv="${esc(g.cancion)}">Ver canción</button><button type="button" class="danger-l" data-gr="${esc(g.id)}">Rechazar</button><button type="button" class="primary" data-ga="${esc(g.id)}">Aceptar</button></span>
        <div class="rva"></div></div></li>`).join('')}</ul>` : '<p class="hint">Sin sugerencias.</p>'}
      <p class="err" id="rve" role="alert"></p>`;
    const err = m => { $('#rve').textContent = m; };
    const carga = id => C.find(x => x.id === id);
    const zona = id => box.querySelector(`li[data-c="${CSS.escape(id)}"] .rva`);
    $$('[data-ver]').forEach(b => b.onclick = () => { const s = songBy(b.dataset.ver); if (s) desdeRev(s.id); if (s) go('#/cancion/' + s.id); else err(/*1r E*/'Todavía no está: actualizá y probá'); });
    $$('[data-cor]').forEach(b => b.onclick = () => {
      CORRIGE = corrigeCarga(carga(b.dataset.cor));
      go('#/ajustes/revisiones/corregir');
    });
    $$('[data-apr]').forEach(b => b.onclick = async () => {
      b.disabled = true; err('');
      try { const r2 = await ds.aprobarCarga(ADMIN.token, b.dataset.apr); actualizarCancion(r2); toast(r2.word ? 'Aprobada. Word: ' + r2.word : 'Aprobada.'); revAprobada(b.dataset.apr); if (document.body.dataset.screen === 'revisiones') pintar(r); }
      catch (x) { b.disabled = false; if (x.code === 'admin') setAdmin(null); err(x.message); }
    });
    $$('[data-rec]').forEach(b => b.onclick = () => {
      const c = carga(b.dataset.rec), a = zona(c.id);
      a.innerHTML = `<div class="askf confirm peligro" role="dialog" aria-label="Rechazar"><p class="cq" data-1r>¿Rechazar “${esc(c.titulo)}”?</p>
        <label class="acn">¿Por qué? (opcional; lo ve quien la cargó)<textarea autocomplete="off" id="rvm" rows="2" maxlength="300" placeholder="Por ejemplo: ya estaba cargada"></textarea></label>
        <div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="danger" id="y">Rechazar</button></div></div>`;
      abrirAviso(a); a.querySelector('#y').focus({ preventScroll: true });   // v285: motivo opcional
      a.querySelector('#n').onclick = () => cerrarAviso(a);
      a.querySelector('#y').onclick = async e => {
        e.target.disabled = true;
        try { await ds.rechazarCarga(ADMIN.token, c.id, $('#rvm').value); SONGS = SONGS.filter(x => x.id !== c.id); armarGrupos(); ds.refresh && ds.refresh().catch(() => {}); toast('Rechazada.'); recargar(); }
        catch (x) { e.target.disabled = false; if (x.code === 'admin') setAdmin(null); err(x.message); }
      };
    });
    // Datos cargados por un Usuario (05-12-2026): Aprobar → van a la planilla; Rechazar → se borran de la app.
    $$('[data-da],[data-dr]').forEach(b => b.onclick = async () => { const acepta = !!b.dataset.da; b.disabled = true;
      try { const x = await ds.resolverPedidoDato(ADMIN.token, b.dataset.da || b.dataset.dr, acepta);
        if (x && x.cancion) { const s = songBy(x.cancion.id); if (s) { const nuevo = { interprete: x.cancion.interprete, tonoOriginal: x.cancion.tonoOriginal, bpm: x.cancion.bpm, link: x.cancion.link, spotify: x.cancion.spotify, datosCambios: x.cancion.datosCambios };
          Object.assign(s, nuevo); recordarDatos(s.id, nuevo); armarGrupos(); } }
        toast(acepta ? 'Dato aprobado.' : 'Dato rechazado: se borró de la app.'); recargar(); }
      catch (x) { b.disabled = false; err(x.message); } });
    $$('[data-sa],[data-sr]').forEach(b => b.onclick = async () => { const acepta = !!b.dataset.sa; b.disabled = true;
      try { await ds.resolverPedidoSoy(ADMIN.token, b.dataset.sa || b.dataset.sr, acepta); toast(acepta ? 'Vinculado.' : 'Pedido rechazado.');
        if (acepta) traer(true).then(d => aplicar(...d)).catch(() => {}); recargar(); }
      catch (x) { b.disabled = false; err(x.message); } });
    $$('[data-pd]').forEach(b => b.onclick = async () => { b.disabled = true;
      try { await ds.descartarPedido(ADMIN.token, b.dataset.pd); recargar(); } catch (x) { b.disabled = false; err(x.message); } });
    $$('[data-pb]').forEach(b => b.onclick = () => { const s = songBy(b.dataset.pb); if (s) { desdeRev(s.id); go('#/cancion/' + s.id); } else err('Esa canción ya no está.'); });
    activarPedidosLink(box, 'rl', Pl, recargar, err);
    // Cambios sugeridos (v143): Aceptar los guarda en el Word como si los hubiera hecho quien acepta.
    $$('[data-gv]').forEach(b => b.onclick = () => { const s = songBy(b.dataset.gv); if (s) { desdeRev(s.id); go('#/cancion/' + s.id); } else err('Esa canción ya no está.'); });
    $$('[data-ga]').forEach(b => b.onclick = async () => {
      b.disabled = true; b.textContent = 'Guardando…'; err('');
      try { const r2 = await ds.resolverSugerencia(ADMIN.token, b.dataset.ga, true); actualizarCancion(r2); toast('Guardado en el Word.'); recargar(); }
      catch (x) { b.disabled = false; b.textContent = 'Aceptar'; if (x.code === 'admin') setAdmin(null); err(x.message); }
    });
    $$('[data-gr]').forEach(b => b.onclick = () => {
      const g = Sg.find(x => x.id === b.dataset.gr), a = box.querySelector(`li[data-g="${CSS.escape(g.id)}"] .rva`);
      a.innerHTML = `<div class="askf confirm peligro" role="dialog" aria-label="Rechazar"><p class="cq" data-1r>¿Rechazar el cambio sugerido?</p>
        <div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="danger" id="y">Rechazar</button></div></div>`;
      abrirAviso(a);
      a.querySelector('#n').onclick = () => cerrarAviso(a);
      a.querySelector('#y').onclick = async e => { e.target.disabled = true;
        try { await ds.resolverSugerencia(ADMIN.token, g.id, false); toast('Sugerencia rechazada.'); recargar(); }
        catch (x) { e.target.disabled = false; if (x.code === 'admin') setAdmin(null); err(x.message); } };
    });
  };
  // v237: al abrir usa el pedido de la cuenta (el que ya está en camino o uno nuevo, que trae las revisiones); después de
  // aprobar, rechazar o corregir, pide las revisiones directo.
  let abierta = true;
  const recargar = () => alInstante('revisiones', () => abierta ? datosCuenta().then(x => { abierta = false; return x.revisiones || ds.revisiones(ADMIN.token); }) : ds.revisiones(ADMIN.token), r => { if (document.body.dataset.screen === 'revisiones') pintar(r); },
    x => { if (x.code === 'admin') setAdmin(null); box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
  const ya = REV_YA && revGuardadas(); REV_YA = false;
  if (ya) pintar(ya); else recargar();
}
/** Qué cambia una sugerencia: el texto de la canción (como en el Word) renglón por renglón; lo quitado tachado, lo nuevo resaltado. */
function difSugerencia(g) {
  const id = x => x, txt = L => lineasATexto(L || [], id, id).split('\n');
  const A = txt(g.actuales), B = txt(g.lineas), n = A.length, m = B.length;
  if (n * m > 400000) return `<pre>${esc(B.join('\n'))}</pre>`;
  const D = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = A[i] === B[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { out.push(['', A[i]]); i++; j++; }
    else if (j < m && (i >= n || D[i][j + 1] >= D[i + 1][j])) out.push(['+', B[j++]]);
    else out.push(['-', A[i++]]);
  }
  // Solo los cambios, con 2 renglones alrededor.
  const ver = out.map((x, k) => out.slice(Math.max(0, k - 2), k + 3).some(y => y[0]));
  let html = '', salto = false;
  out.forEach((x, k) => { if (!ver[k]) { if (!salto) html += '<span class="dfs">…</span>\n'; salto = true; return; } salto = false;
    html += x[0] === '+' ? `<ins>${esc(x[1]) || ' '}</ins>\n` : x[0] === '-' ? `<del>${esc(x[1]) || ' '}</del>\n` : esc(x[1]) + '\n'; });
  return `<pre class="dif">${html}</pre>`;
}
/** Canción aprobada o corregida: reemplaza a la de la lista (sin la marca "Nueva"). */
function actualizarCancion({ cancion: c, reuniones: R }) {
  if (!c) return;
  // También en el teléfono: si se recarga antes de que vuelva el refresh, no reaparece la versión vieja.
  ds.cancionDe && ds.cancionDe(c, R);
  // v359: y las reuniones que la usan (sus partes cambian con la canción).
  aplicar([...SONGS.filter(s => s.id !== c.id), c], REG, SES.map(r => structuredClone((R || []).find(x => x.id === r.id)) || r), PERS);
  porDetras(true).catch(() => {});   // v359: lo que vuelve también va a la pantalla (antes solo al teléfono)
}
// "Mis canciones cargadas" (Usuario, en Ajustes → Cuenta): estado de cada una y, si la rechazaron, el motivo.
const ESTADO_MIA = { publicada: 'Sin revisar', 'solo-letra': 'Sin revisar (solo la letra)', guardada: /*1r N*/'No publicada: en revisión', aprobada: 'Aprobada', rechazada: 'Rechazada' };
// Pedidos de cambio sobre los links que cargó esta cuenta (v127). Solo aparece si hay alguno.
const pedidoLinkHTML = (p, attr) => `<li class="nuevo"><div class="ctan">
  <b>${esc(p.nombre || p.quien || 'Alguien')} pide ${p.valor ? 'cambiar' : 'quitar'} el link de ${esc(CAMPOS[p.campo] || p.campo)} de ${esc(p.titulo)}${p.interprete ? ' · ' + esc(p.interprete) : ''}</b>
  ${p.valor ? `<span>Nuevo: <a href="${esc(p.valor)}" target="_blank" rel="noopener noreferrer">${esc(p.valor.replace(/^https?:\/\/(www\.)?/, ''))}</a></span>` : ''}
  <span>${p.motivo ? '«' + esc(p.motivo) + '» · ' : ''}${esc(fechaHora(p.fecha))}</span>
  <span class="pdb"><button type="button" data-${attr}b="${esc(p.cancion)}">Ver canción</button><button type="button" data-${attr}d="${esc(p.id)}">Descartar</button><button type="button" class="primary" data-${attr}a="${esc(p.id)}">Aceptar</button></span></div></li>`;
function activarPedidosLink(root, attr, L, recargar, err) {
  const resolver = async (b, acepta) => { b.disabled = true;
    try { const r = await ds.resolverPedidoLink(ADMIN.token, b.dataset[attr + (acepta ? 'a' : 'd')], acepta);
      if (r && r.cancion) { const s = songBy(r.cancion.id); if (s) Object.assign(s, { link: r.cancion.link, spotify: r.cancion.spotify, datosCambios: r.cancion.datosCambios });
        const p = L.find(x => x.id === b.dataset[attr + 'a']); if (p) ponerMioLink(r.cancion.id, p.campo, false); }   // aceptado: queda a nombre de quien lo pidió
      toast(acepta ? 'Link cambiado.' : 'Pedido descartado.'); recargar(); }
    catch (x) { b.disabled = false; err(x.message); } };
  root.querySelectorAll(`[data-${attr}a]`).forEach(b => b.onclick = () => resolver(b, true));
  root.querySelectorAll(`[data-${attr}d]`).forEach(b => b.onclick = () => resolver(b, false));
  root.querySelectorAll(`[data-${attr}b]`).forEach(b => b.onclick = () => { const s = songBy(b.dataset[attr + 'b']); if (s) go('#/cancion/' + s.id); else err('Esa canción ya no está.'); });
}
function misPedidosLinkUI() {
  const box = $('#mpl'); if (!box || !ds.misPedidosLink) return;
  const recargar = () => alInstante('pedidosLink', () => ds.misPedidosLink(ADMIN.token), L => { if (!$('#mpl')) return;
    box.innerHTML = L.length ? `<h3 class="ctah">Pedidos sobre tus links (${L.length})</h3><ul class="ctas avs">${L.map(p => pedidoLinkHTML(p, 'ml')).join('')}</ul><p class="err" id="mle" role="alert"></p>` : '';
    activarPedidosLink(box, 'ml', L, recargar, m => { const e = $('#mle'); if (e) e.textContent = m; });
  }, () => { box.innerHTML = ''; });
  recargar();
}
function misCargasUI() {
  const box = $('#mcs'); if (!box || !ds.misCargasDetalle) return;
  alInstante('mias', () => ds.misCargasDetalle(ADMIN.token), L => { if (!$('#mcs')) return;
    box.innerHTML = L.length ? `<ul class="ctas">${L.map(c => `<li><div class="ctan"><b>${esc(c.titulo)}</b>
      <span>${esc(ESTADO_MIA[c.estado] || c.estado)}${c.estado === 'rechazada' && c.rechazo ? ': «' + esc(c.rechazo) + '»' : ''} · ${esc(fechaHora(c.fecha))}</span></div></li>`).join('')}</ul>`
      : '<p class="hint">Todavía no cargaste canciones.</p>';
  }, x => { box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
}

// ---------- Avisos (Dueño y Administradores, v236; SPEC §13.5, fase 3) ----------
// Se ven los leídos de las últimas 48 h y los no leídos de los últimos 7 días (el motor guarda hasta 200, no se borran).
// Leído por persona (lo marca el motor). Mismo formato que Novedades; sin ninguno visible, la sección no aparece.
// Lo que hicieron los Administradores y el Dueño tiene que saber (hoy: cambiar un dato de canción que ya tenía valor).
const CAMPO_AVISO = { interprete: 'el intérprete', tonoOriginal: 'el tono original', bpm: 'el BPM', link: 'el link de YouTube', spotify: 'el link de Spotify' };
function avisosDuenio() {
  const box = $('#avs'); if (!box) return;
  const pintar = T => {
    const L = T.filter(a => Date.now() - Date.parse(a.fecha) < (a.leido ? 48 : 7 * 24) * 36e5), nuevos = L.filter(a => !a.leido).length;
    $('#avh').parentElement.hidden = $('#avh').hidden = box.hidden = !L.length;
    $('#avh').textContent = nuevos ? `Avisos (${nuevos} nuevo${nuevos > 1 ? 's' : ''})` : 'Avisos';
    box.innerHTML = `<ul class="nov avs">${L.map(a => `<li class="${a.leido ? '' : 'nuevo'}"><div class="avi"><span>
      ${a.que === 'letra' ? `<b>${esc(a.quien)} cambió la letra y los acordes de ${esc(a.titulo || a.cancion)}</b>
      <small>Guardado en el Word</small>` : a.que === 'cargo' ? `<b>${esc(a.quien)} cargó ${esc(a.titulo || a.cancion)}</b>
      <small>Guardado en el Word</small>` : a.que === 'nombre' ? `<b>${esc(a.quien)} cambió el nombre: ${esc(a.titulo || a.cancion)}</b>
      <small>Guardado en el Word</small>` : a.que === 'planilla' && a.borrada ? `<b>Se borró ${esc(a.titulo || a.cancion)}, pero falló su fila de la planilla</b>
      <small>Revisala en la planilla${a.error ? ' · ' + esc(a.error) : ''}</small>` : a.que === 'planilla' ? `<b>No se pudo escribir en la planilla: ${esc(a.titulo || a.cancion)}</b>
      <small>${esc((a.campos || []).map(c => CAMPO_AVISO[c] || c).join(', '))} · quedó guardado en la app${a.error ? ' · ' + esc(a.error) : ''}</small>` : a.que === 'borro' ? `<b>${esc(a.quien)} borró ${esc(a.titulo || a.cancion)}${a.interprete ? ' · ' + esc(a.interprete) : ''}</b>` : `<b>${esc(a.quien)} cambió ${esc(CAMPO_AVISO[a.campo] || a.campo)} de ${esc(a.titulo || a.cancion)}</b>
      <small>«${esc(a.antes ?? '') || '—'}» → «${esc(a.despues ?? '') || '—'}»</small>`}</span><time>${esc(haceCuanto(a.fecha))}</time></div></li>`).join('')}</ul>
      ${nuevos ? '<button type="button" id="avl">Marcar como leídos</button>' : ''}<p class="err" id="ave" role="alert"></p>`;
    const b = $('#avl');
    if (b) b.onclick = async () => { b.disabled = true;
      try { const L = await ds.avisosLeidos(ADMIN.token); CTA.avisos = L; guardarCta(); pintar(L); } catch (x) { b.disabled = false; $('#ave').textContent = x.message; } };
  };
  cerrarNotif('adm');
  const mio = ctaMia().avisos, ir = AVISOS_IR; AVISOS_IR = false; if (mio) { pintar(mio); if (!ir) return; }   // v277: con los guardados no pide nada al motor (v332: salvo desde la notificación)
  datosCuenta(ir).then(x => { if ($('#avs') && x.avisos && JSON.stringify(x.avisos) !== JSON.stringify(mio)) pintar(x.avisos); })
    .catch(x => { if (!mio && $('#avs')) { $('#avh').parentElement.hidden = $('#avh').hidden = box.hidden = false; box.innerHTML = `<p class="err">${esc(x.message)}</p>`; } });
}

// ---------- Cuentas (SPEC §13.5, fase 2) ----------
// Cada cuenta que inició sesión: nombre, mail, instrumentos y un resumen de lo que tiene asociado; se toca y abre el detalle.
// v295: la ven el Dueño y los Administradores. Marcar Administrador, ocultar, editar el perfil (v332) y eliminar: solo el Dueño.
/** "En 2 bandas · cargó 1 canción": un renglón a 360 px. */
const resumenCta = c => { const n = c.cargadas || 0, L = [c.bandas ? (c.bandas === 1 ? 'en 1 banda' : `en ${c.bandas} bandas`) : '', n ? (n === 1 ? 'cargó 1 canción' : `cargó ${n} canciones`) : ''].filter(Boolean).join(' · ');
  return L ? L[0].toUpperCase() + L.slice(1) : 'Sin bandas ni canciones'; };
const CTAS_K = 'cancionero.cuentas', guardarCtas = L => { try { localStorage.setItem(CTAS_K, JSON.stringify(L)); } catch (e) {} return L; };
// v300: una lista pedida antes de eliminar una cuenta y contestada después no la vuelve a mostrar.
let CTAS_BORRE = 0;
const guardarCta1 = d => { const L = ctasGuardadas(); if (L) guardarCtas(L.map(x => x.c === d.c ? d : x)); };
/** Elimina la cuenta y dice qué pasó de verdad (v300): si la respuesta se corta o tarda más de 12 s, le pregunta al motor si la
 *  cuenta sigue. "Ya no está" cuenta como hecho. Error, solo si el motor lo dice o si después de medio minuto la cuenta sigue. */
async function eliminarCta(c) {
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const seFue = async () => { for (let n = 0, fin = Date.now() + 30000; ; n++) { const L = await ds.cuentas(ADMIN.token).catch(() => null);
    if (L && !L.some(x => x.c === c)) return;
    if (n > 2 && Date.now() > fin) throw new Error(L ? /*1r E*/'No se eliminó. Probá de nuevo.' : /*1r E*/'Sin conexión: fijate si sigue en la lista'); await espera(2000); } };
  const p = ds.eliminarCuenta(ADMIN.token, c).then(() => 1, x => { if (x.code === 'no-existe') return 1; if (x.code === 'red') return seFue(); throw x; });
  let sigue = true; p.catch(() => {}).then(() => { sigue = false; });
  await Promise.race([p, espera(12000).then(async () => { if (sigue) await seFue().catch(() => p); else await p; })]);
  CTAS_BORRE = Date.now(); guardarCtas((ctasGuardadas() || []).filter(x => x.c !== c));
}
const ctasGuardadas = () => { try { const L = JSON.parse(localStorage.getItem(CTAS_K)); return Array.isArray(L) && L.every(x => x.c) ? L : null; } catch (e) { return null; } };   // las de antes de v295 no traen c
/** Pantalla Usuarios (v178): las cuentas que entraron, con su rol; antes era una lista dentro de Ajustes. */
function usuarios() {
  setTabs(null); document.body.dataset.screen = 'usuarios';
  app.innerHTML = `${back()}<h2 class="title">Usuarios</h2><p class="meta" data-1r>Tocá una cuenta para ver el detalle.</p><div id="ctas"><p class="hint">Cargando…</p></div>`;
  if (DEMO || !esAdmin()) { $('#ctas').innerHTML = '<p class="hint" data-1r>Solo para el Dueño y Administradores</p>'; return; }
  const box = $('#ctas'), duenio = ADMIN.rol === 'duenio';
  let pintar = L => {
    box.innerHTML = `<ul class="ctas usrs">${L.map(c => `<li><a class="ajrow" href="#/ajustes/usuarios/${esc(c.c)}"><span><b>${esc(c.nombre || c.email)}</b>${c.nombre ? `<small class="usin">${esc(c.email)}</small>` : ''}
      <small class="usin">${c.instrumentos.length ? esc(c.instrumentos.join(', ')) : 'Sin instrumentos'}</small><small class="usre" data-1r>${resumenCta(c)}</small></span>${CHEV}</a>
      ${!duenio ? (c.rol === 'usuario' ? '' : `<span class="ctas2"><span class="ctar">${esc(ROLES[c.rol])}</span></span>`) : `<span class="ctas2">${c.rol === 'duenio' ? '<span class="ctar">Dueño</span>' : `<label class="ctar"><input type="checkbox" data-cta="${esc(c.email)}"${c.rol === 'admin' ? ' checked' : ''}> Administrador</label>`}
      <label class="ctar"><input type="checkbox" data-oc="${esc(c.email)}"${c.oculto ? ' checked' : ''}> Ocultar en bandas</label></span>`}</li>`).join('')}</ul>
      <p class="err" id="ctae" role="alert"></p>`;
    // v269: ocultar de las bandas nuevas (solo el Dueño; el motor rechaza a cualquier otro). Sigue en las bandas donde ya está.
    $$('[data-oc]').forEach(i => i.onchange = () => { const email = i.dataset.oc, v = i.checked; $('#ctae').textContent = '';
      const marcar = x => { L.forEach(c => { if (c.email === email) c.oculto = x; }); guardar(L); };
      marcar(v); listo();
      ds.ocultarCuenta(ADMIN.token, email, v).catch(x => { marcar(!v); i.checked = !v; const e = $('#ctae'); if (e) e.textContent = x.message; }); });
    // Marcar sin esperar al motor (v180): queda marcado al instante; si el motor falla, se desmarca con el error.
    $$('[data-cta]').forEach(i => i.onchange = () => {
      const email = i.dataset.cta, admin = i.checked; $('#ctae').textContent = '';
      const marcar = v => { L.forEach(c => { if (c.email === email) c.rol = v ? 'admin' : 'usuario'; }); guardar(L); };
      marcar(admin); listo();
      ds.nombrarAdmin(ADMIN.token, email, admin).catch(x => { marcar(!admin); const j = $(`[data-cta="${CSS.escape(email)}"]`); if (j) j.checked = !admin; const e = $('#ctae'); if (e) e.textContent = x.message; });
    });
  };
  // Rapidez: se muestra al instante la última lista guardada en el teléfono y se pide la nueva por detrás.
  const guardar = guardarCtas, viejo = ctasGuardadas(), pedida = Date.now();
  if (viejo) pintar(viejo);
  const pintar0 = pintar; pintar = L => pintar0(guardar(L));
  ds.cuentas(ADMIN.token).then(L => { if (CTAS_BORRE > pedida) return; if ($('#ctas') && JSON.stringify(L) !== JSON.stringify(viejo)) pintar(L); else guardar(L); })
    .catch(x => { if (!viejo) box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
}
/** Detalle de una cuenta (v295, motor a=cuentaDetalle): reuniones, canciones y borradores que cargó, canciones que dirigió e
 *  invitaciones. El Dueño además edita el nombre y los instrumentos (v332) y elimina la cuenta (el motor lo vuelve a revisar). */
function usuario(id) {
  setTabs(null); document.body.dataset.screen = 'usuario';
  const g = (ctasGuardadas() || []).find(x => x.c === id), lleno = !!(g && g.reuniones);   // v300: la lista trae el detalle; las guardadas de antes, no
  app.innerHTML = `${back()}<h2 class="title" id="ust">${esc(g ? g.nombre || g.email : 'Usuario')}</h2><p class="meta" id="usm">${g ? esc(g.email) + ' · ' + esc(ROLES[g.rol]) : ''}</p><div id="us"><p class="hint">Cargando…</p></div>`;
  const pedida = Date.now(), box = $('#us'); if (DEMO || !esAdmin()) { box.innerHTML = '<p class="hint" data-1r>Solo para el Dueño y Administradores</p>'; return; }
  const duenio = ADMIN.rol === 'duenio';
  const lista = (t, L, fila, nada) => { const li = x => { const [a, b] = fila(x); return `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`; };
    return `<section class="usd"><h3>${t}${L.length ? ` (${L.length})` : ''}</h3>${!L.length ? `<p class="hint">${nada}</p>` : `<ul>${L.slice(0, 5).map(li).join('')}</ul>`
      + (L.length > 5 ? `<details><summary>Ver ${L.length === 6 ? 'una más' : `las otras ${L.length - 5}`}</summary><ul>${L.slice(5).map(li).join('')}</ul></details>` : '')}</section>`; };
  const pintar = d => { if (!box.isConnected) return;
    const quien = d.nombre || d.email; $('#ust').textContent = quien; $('#usm').textContent = d.email + ' · ' + ROLES[d.rol];
    const propia = d.email === (ADMIN.email || '').toLowerCase();
    box.innerHTML = `<section class="usd" id="usp"><h3>Instrumentos</h3>${d.instrumentos.length ? `<div class="instl">${d.instrumentos.map(i => `<span class="ichip solo">${esc(i)}</span>`).join('')}</div>` : '<p class="hint">Todavía no eligió ninguno.</p>'}${duenio && !propia ? '<button type="button" class="rvbtn" id="use">Editar perfil</button>' : ''}</section>
      ${lista('Reuniones', d.reuniones, r => [nombreSes(r), [nombreSes(r) === fechaLarga(r.fecha) ? '' : fechaLarga(r.fecha), r.dirigio ? 'Dirige' : '', r.toca ? 'En la banda' + (r.toca.length ? ': ' + r.toca.join(', ') : '') : ''].filter(Boolean).join(' · ')], 'No está en ninguna reunión.')}
      ${lista('Canciones y borradores que cargó', d.cargas, c => [c.titulo || 'Sin título', ({ borrador: 'Borrador', borrada: 'Borrada' }[c.estado] || ESTADO_MIA[c.estado] || c.estado) + ' · ' + fechaHora(c.fecha)], 'No cargó ninguna.')}
      ${lista('Canciones que dirigió', d.canciones, c => [c.titulo, [c.t, c.f ? 'la última el ' + fmt(c.f) : ''].filter(Boolean).join(' · ')], d.director ? 'Ninguna en el Registro.' : 'La cuenta no está vinculada a ningún director.')}
      ${lista('Invitaciones que creó', d.invitaciones, i => [i.reunion || 'A la app, sin reunión', ({ activa: 'Activa', anulada: 'Anulada', vencida: 'Vencida' }[i.estado]) + ' · ' + (i.usos === 1 ? 'entró 1 persona' : i.usos ? `entraron ${i.usos} personas` : 'no entró nadie')], 'No creó ninguna.')}
      ${!duenio || propia || d.rol === 'duenio' ? '' : `<section class="usd">${d.rol === 'admin' ? '<p class="hint" data-1r>Para eliminarla, destildá “Administrador”</p>'
        : '<button type="button" class="danger-l" id="usx">Eliminar cuenta</button><div id="usq"></div>'}</section>`}`;
    const enviar = async (a, y, txt, fn) => { const B = a.querySelectorAll('button'), antes = y.textContent; B.forEach(b => b.disabled = true); y.textContent = txt; a.querySelector('.err').textContent = '';
      try { await fn(); } catch (x) { B.forEach(b => b.disabled = false); y.textContent = antes; a.querySelector('.err').textContent = x.message || 'No se pudo.'; } };
    // v332: nombre e instrumentos de la app; nada se guarda hasta Guardar. base: lo que se veía, para que el motor avise si cambió mientras.
    if ($('#use')) $('#use').onclick = () => { const a = $('#usp'), base = { nombre: d.nombre || '', instrumentos: d.instrumentos }; let sel = base.instrumentos;
      a.innerHTML = `<h3 id="upt" tabindex="-1">Editar perfil</h3><form id="upf" aria-labelledby="upt" novalidate><label class="acn pfn">Nombre en la app<input id="pfn" value="${esc(base.nombre)}" maxlength="40" autocomplete="off"></label>${INST_HTML}
        <p class="err" role="alert"></p><div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="submit" class="primary" id="y">Guardar</button></div></form>`;
      const f = $('#upf'), nombre = () => $('#pfn').value.replace(/\s+/g, ' ').trim();
      const cambio = () => { f.querySelector('#y').disabled = nombre() === base.nombre && sel.join('|') === base.instrumentos.join('|'); f.querySelector('.err').textContent = ''; };
      $('#pfn').oninput = cambio; elegirInst(f, INSTRUMENTOS, sel, s => { sel = s; cambio(); }); $('#upt').focus({ preventScroll: true });
      f.querySelector('#n').onclick = () => { f.remove(); if (!alDia()) pintar(d); $('#use')?.focus({ preventScroll: true }); };
      f.onsubmit = e => { e.preventDefault(); if (f.querySelector('#y').disabled) return;
        const mal = !nombre() ? 'Escribí el nombre.' : !sel.length ? /*1r E*/'Elegí un instrumento, o Voz si canta' : ''; if (mal) { f.querySelector('.err').textContent = mal; return; }
        enviar(f, f.querySelector('#y'), 'Guardando…', async () => { const { piso, ...n } = await ds.editarPerfil(ADMIN.token, d.c, { nombre: nombre(), instrumentos: sel, base });
          guardarCta1(n); nuevo = null; pintar(n); toast(piso ? PISO : 'Perfil guardado.');
          if (BANDA_OPC) BANDA_OPC.id = ''; try { localStorage.removeItem('cancionero.cuentasVincular'); } catch (x) {}   // con el perfil completo ya se puede vincular
          traer(true).then(r => aplicar(...r)).catch(() => {}); }); }; };
    if ($('#usx')) $('#usx').onclick = () => { const a = $('#usq'), b = d.cargas.filter(c => c.estado === 'borrador').length, inv = d.invitaciones.filter(i => i.estado === 'activa').length, n = d.canciones.length;
      const T = [d.bandas ? `está en ${d.bandas === 1 ? '1 banda' : d.bandas + ' bandas'}` : '', d.cargadas ? `cargó ${d.cargadas === 1 ? '1 canción' : d.cargadas + ' canciones'}` : '', b ? `tiene ${b === 1 ? '1 borrador' : b + ' borradores'}` : '',
        n ? `dirigió ${n === 1 ? '1 canción' : n + ' canciones'}` : '', inv ? `tiene ${inv === 1 ? '1 invitación activa' : inv + ' invitaciones activas'}` : ''].filter(Boolean);
      const s = T.length > 1 ? T.slice(0, -1).join(', ') + ' y ' + T[T.length - 1] : T[0] || 'no tiene bandas ni canciones';
      a.innerHTML = `<div class="askf confirm peligro soyq" role="alertdialog" aria-labelledby="usxt" aria-describedby="usxd usxn"><p class="soyt soyr" id="usxt" tabindex="-1">¿Estás seguro?</p>
        <p class="soyr" id="usxd">${esc(s[0].toUpperCase() + s.slice(1))}.</p>
        <p class="usxn" id="usxn">Se elimina la cuenta de <b>${esc(quien)}</b>. En las reuniones queda con su nombre, sin cuenta, y lo que cargó queda. Se borran su perfil, sus avisos y sus invitaciones activas. Si vuelve a entrar, empieza de cero.</p>
        <div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="danger" id="y">Sí, eliminar</button></div><p class="err" role="alert"></p></div>`;
      abrirAviso(a); a.querySelector('#usxt').focus(); a.scrollIntoView({ block: 'nearest' });
      a.querySelector('#n').onclick = () => { cerrarAviso(a); alDia(); $('#usx')?.focus(); };
      a.querySelector('#y').onclick = e => enviar(a, e.target, 'Eliminando…', async () => { await eliminarCta(d.c);
        toast('Cuenta eliminada: ' + quien); if (box.isConnected) go('#/ajustes/usuarios', 'back'); traer(true).then(r => aplicar(...r)).catch(() => {}); }); };
  };
  // v300: al instante con lo que trajo la lista (si es de antes, los instrumentos y el resumen) y por detrás lo de hoy. Con una
  // pregunta abierta no se vuelve a dibujar: espera a que se cierre.
  let nuevo = null; const alDia = () => { if (!nuevo) return false; const d = nuevo; nuevo = null; pintar(d); return true; };
  if (lleno) pintar(g); else if (g) box.innerHTML = `<section class="usd"><h3>Instrumentos</h3>${(g.instrumentos || []).length ? `<div class="instl">${g.instrumentos.map(i => `<span class="ichip solo">${esc(i)}</span>`).join('')}</div>` : '<p class="hint">Todavía no eligió ninguno.</p>'}</section>
    <p class="hint">${resumenCta(g)}</p><p class="hint" role="status">Cargando el detalle…</p>`;
  ds.cuentaDetalle(ADMIN.token, id).then(d => { if (CTAS_BORRE > pedida || JSON.stringify(d) === JSON.stringify(g)) return; guardarCta1(d); if (!box.isConnected) return; nuevo = d; if (!$('#us .askf, #upf')) alDia(); })
    .catch(x => { if (!lleno && box.isConnected) box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
}

// ---------- Directores (v264, Dueño y Administradores; motor/Directores.js) ----------
// La lista para elegir quién dirige: agregar, renombrar (también en reuniones y Registro) y borrar (sale de la lista;
// las reuniones pasadas quedan). Cada cambio pide confirmación y dice a cuántas reuniones y filas del Registro toca.
const usosDir = x => [x.reuniones ? x.reuniones + (x.reuniones === 1 ? ' reunión' : ' reuniones') : '', x.registro ? x.registro + (x.registro === 1 ? ' fila' : ' filas') + ' del Registro' : '']
  .filter(Boolean).join(' · ') || 'Sin reuniones ni Registro';
// v271: el renglón de la fila, siempre igual: "1 reunión · 0 en el Registro" (· vinculado). usosDir queda para las confirmaciones.
const lineaDir = x => `${x.reuniones || 0} ${x.reuniones === 1 ? 'reunión' : 'reuniones'} · ${x.registro || 0} en el Registro${x.cuenta ? ' · vinculado' : ''}`;
function directoresUI() {
  setTabs(null); document.body.dataset.screen = 'directores';
  app.innerHTML = `${back()}<h2 class="title">Directores</h2><p class="meta" data-1r>Los nombres para elegir quién dirige.</p><div id="dirs"><p class="hint">Cargando…</p></div>`;
  if (DEMO || !esAdmin()) { $('#dirs').innerHTML = '<p class="hint" data-1r>Solo para el Dueño y Administradores</p>'; return; }
  const box = $('#dirs'), K = 'cancionero.directores';
  let L = null; try { L = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  const error = x => { const e = $('#dre'); if (e) e.textContent = x.message || 'No se pudo.'; };
  // Lista nueva del motor: se guarda, se dibuja y la app usa esos nombres para elegir. rehacer: cambió en reuniones o Registro.
  const listo = (N, rehacer) => { L = N; try { localStorage.setItem(K, JSON.stringify(N)); } catch (e) {} PERS = N.map(x => x.n); pintar();
    if (rehacer) traer(true).then(r => aplicar(...r)).catch(() => {}); };
  const pintar = () => {
    if (!$('#dirs')) return;
    box.innerHTML = `<form class="dira" id="dra"><input id="drn" maxlength="40" autocomplete="off" placeholder="Nombre" aria-label="Nombre nuevo"><button type="submit" class="primary">Agregar</button></form>
      <p class="err" id="dre" role="alert"></p>
      <ul class="ctas dirs">${L.map((x, i) => `<li><div class="ctan"><b>${esc(x.n)}</b><span${x.cuenta ? ` title="Cuenta: ${esc(x.cuenta)}"` : ''}>${lineaDir(x)}</span></div>
        <button type="button" class="mas" data-mas="${i}" aria-haspopup="menu" aria-expanded="false" aria-label="Más opciones de ${esc(x.n)}">⋯</button>
        <div class="askwrap" data-ask="${i}"></div></li>`).join('')}</ul>`;
    $('#dra').onsubmit = async ev => { ev.preventDefault(); const n = $('#drn').value.trim(); if (!n) return; const b = ev.target.querySelector('button'); b.disabled = true;
      try { listo(await ds.agregarDirector(ADMIN.token, n)); toast('Agregado: ' + n); } catch (x) { b.disabled = false; error(x); } };
    const abrir = (i, html) => { $$('[data-ask]').forEach(a => { if (a.dataset.ask !== String(i)) cerrarAviso(a); }); const a = $(`[data-ask="${i}"]`); a.innerHTML = html; abrirAviso(a); return a; };
    const enviar = async (a, fn, rehacer, aviso) => { const y = a.querySelector('#y'); y.disabled = true; $('#dre').textContent = '';
      try { listo(await fn(), rehacer); try { localStorage.removeItem('cancionero.cuentasVincular'); } catch (e) {} toast(aviso); } catch (x) { y.disabled = false; error(x); } };   // qué cuentas están libres cambió
    // v271: Renombrar, Vincular/Desvincular y Borrar van en el menú ⋯ de cada fila (el mismo de la reunión).
    const ACC = {};
    ACC.bor = b => { const x = L[+b.dataset.mas];
      const a = abrir(b.dataset.mas, confirmHTML(/*1r Q*/`¿Borrar a <b>${esc(x.n)}</b> de la lista?`
        + (x.registro ? `<label class="dirr"><input type="checkbox" id="drr"> Borrar también ${x.registro === 1 ? 'su fila' : 'sus ' + x.registro + ' filas'} del Registro</label>` : ''), 'Sí, borrar', true));
      a.querySelector('#n').onclick = () => cerrarAviso(a);
      a.querySelector('#y').onclick = () => { const r = a.querySelector('#drr'), reg = !!(r && r.checked); enviar(a, () => ds.borrarDirector(ADMIN.token, x.n, reg), reg, 'Borrado: ' + x.n); }; };
    // v269: vincular a una cuenta (el nombre pasa a ser el de la cuenta en reuniones y Registro) o desvincular.
    ACC.dsv = b => { const x = L[+b.dataset.mas];
      const a = abrir(b.dataset.mas, confirmHTML(/*1r Q*/`¿Desvincular a <b>${esc(x.n)}</b> de su cuenta?`, 'Sí, desvincular'));
      a.querySelector('#n').onclick = () => cerrarAviso(a);
      a.querySelector('#y').onclick = () => enviar(a, () => ds.desvincularDirector(ADMIN.token, x.n), false, 'Desvinculado: ' + x.n); };
    // v273: abre al instante con la última lista de cuentas guardada en este teléfono y la pide de nuevo por detrás (antes
    // esperaba al motor, varios segundos, sin mostrar nada). Sin lista guardada: "Cargando cuentas…" y Vincular apagado.
    ACC.vin = b => { const x = L[+b.dataset.mas], KC = 'cancionero.cuentasVincular';
      let C = null; try { C = JSON.parse(localStorage.getItem(KC)); } catch (e) {} if (!Array.isArray(C) || C.some(c => c.de == null)) C = null;   // sin `de` (guardada antes de v310) no se sabe cuáles están libres
      const a = abrir(b.dataset.mas, `<form class="askf" id="dvf" aria-labelledby="dvt"><div><p class="dlgt" id="dvt">Vincular a ${esc(x.n)}</p><p class="dlga">Elegí la cuenta de Google de esta persona.</p></div><label class="acn">Cuenta<select id="dvc"></select></label><p class="err" id="dve" role="alert"></p><div class="cbtn"><button type="button" class="neutro" id="dvx">Cancelar</button><button type="submit" class="primary" id="dvy">Vincular</button></div></form>`);
      const sel = a.querySelector('#dvc'), si = a.querySelector('#dvy');
      // v310: solo las libres y, si este director ya tiene una (la vinculó otro recién), la suya, elegida y como "actual".
      const mia = c => c.de && c.de.trim().toLowerCase() === x.n.trim().toLowerCase(); sel.dataset.vacio = 'No hay cuentas sin vincular.';
      const opciones = () => { const v = sel.value, V = C && C.filter(c => !c.de || mia(c)), y = V && (V.find(c => c.c === v) || V.find(mia));
        sel.innerHTML = V ? `<option value="">Elegí una cuenta</option>${V.map(c => `<option value="${esc(c.c)}">${esc(c.nombre)}${c.email ? ` (${esc(c.email)})` : ''}${mia(c) ? ' · actual' : ''}</option>`).join('')}` : '<option value="">Cargando cuentas…</option>';
        if (y) sel.value = y.c; sel.disabled = !V; si.disabled = !V || !V.length; };
      opciones(); sel.focus(); a.querySelector('#dvx').onclick = () => cerrarAviso(a);
      ds.cuentasVincular(ADMIN.token).then(N => { try { localStorage.setItem(KC, JSON.stringify(N)); } catch (e) {} if (!sel.isConnected) return; C = N; opciones(); })
        .catch(e => { const m = a.querySelector('#dve'); if (m && sel.isConnected) m.textContent = (C ? 'No se pudo actualizar la lista de cuentas: ' : 'No se pudo traer la lista de cuentas: ') + (e.message || 'probá de nuevo.'); });
      a.querySelector('#dvf').onsubmit = ev => { ev.preventDefault(); const c = C.find(o => o.c === a.querySelector('#dvc').value); if (!c) return; if (mia(c)) return cerrarAviso(a);
        const usos = x.reuniones || x.registro ? ` Cambia en ${usosDir(x).replace(' · ', ' y ')}.` : '';
        a.innerHTML = confirmHTML(`¿Vincular a <b>${esc(x.n)}</b> con la cuenta de <b>${esc(c.nombre)}</b>? ${c.nombre.trim().toLowerCase() !== x.n.toLowerCase() ? `El nombre pasa a ser <b>${esc(c.nombre)}</b>.${usos}` : ''}`, 'Sí, vincular');
        a.querySelector('#n').onclick = () => cerrarAviso(a);
        a.querySelector('#y').onclick = () => enviar(a, () => ds.vincularDirector(ADMIN.token, x.n, c.c), true, 'Vinculado: ' + c.nombre); }; };
    ACC.ren = b => { const x = L[+b.dataset.mas];
      const a = abrir(b.dataset.mas, `<form class="askf" id="drf" aria-labelledby="drt"><p class="dlgt" id="drt">Renombrar a ${esc(x.n)}</p><label class="acn">Nombre nuevo<input id="drv" maxlength="40" autocomplete="off" value="${esc(x.n)}"></label><div class="cbtn"><button type="button" class="neutro" id="drc">Cancelar</button><button type="submit" class="primary">Renombrar</button></div></form>`);
      const v = a.querySelector('#drv'); v.focus(); v.select(); a.querySelector('#drc').onclick = () => cerrarAviso(a);
      a.querySelector('#drf').onsubmit = ev => { ev.preventDefault(); const nuevo = v.value.trim(); if (!nuevo || nuevo === x.n) return cerrarAviso(a);
        const otro = L.find(o => o !== x && o.n.trim().toLowerCase() === nuevo.toLowerCase()), usos = x.reuniones || x.registro ? ` También cambia en ${usosDir(x).replace(' · ', ' y ')}.` : '';
        a.innerHTML = otro ? confirmHTML(`<b>${esc(otro.n)}</b> ya está en la lista. ¿Unir a <b>${esc(x.n)}</b> con <b>${esc(otro.n)}</b>? Queda uno solo, <b>${esc(otro.n)}</b>.${usos}`, 'Sí, unir')
          : confirmHTML(`¿Cambiar <b>${esc(x.n)}</b> por <b>${esc(nuevo)}</b>?${usos}`, 'Sí, cambiar');
        a.querySelector('#n').onclick = () => cerrarAviso(a);
        a.querySelector('#y').onclick = () => enviar(a, () => ds.renombrarDirector(ADMIN.token, x.n, otro ? otro.n : nuevo, !!otro), !!(x.reuniones || x.registro), otro ? 'Unidos en ' + otro.n : 'Ahora es ' + nuevo); }; };
    $$('[data-mas]').forEach(b => b.onclick = () => { const x = L[+b.dataset.mas];
      pop(b, 'menu', `<button type="button" data-a="ren">Renombrar</button>${x.cuenta ? `<button type="button" data-a="dsv">Desvincular de ${esc(x.cuenta)}</button>` : '<button type="button" data-a="vin">Vincular a una cuenta</button>'}<div class="sep"></div><button type="button" class="del" data-a="bor">Borrar</button>`,
        (m, cerrar) => m.querySelectorAll('[data-a]').forEach(o => o.onclick = () => { cerrar(); ACC[o.dataset.a](b); })); });
  };
  if (Array.isArray(L)) pintar();
  ds.directores(ADMIN.token).then(N => { if (JSON.stringify(N) !== JSON.stringify(L)) listo(N); })
    .catch(x => { if (!L && $('#dirs')) box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
}

// Sesiones del usuario (v215): las suyas, de lo último guardado; null si todavía no se sabe.
const misSes = () => { const L = ctaMia().sesiones; return L ? L.filter(x => x.email === ADMIN.email) : null; };
/** Pantallas de sesiones (v215): "Sesiones" (Dueño, todas, agrupadas por persona) y "Mis dispositivos" (cualquiera, solo las suyas). */
function pantallaSesiones(mias) {
  setTabs(null); document.body.dataset.screen = 'sesiones';
  app.innerHTML = `${back()}<h2 class="title">${mias ? 'Mis dispositivos' : 'Sesiones'}</h2><p class="meta" data-1r>${mias ? 'Donde entraste con tu cuenta.' : 'Dispositivos abiertos, por persona'}</p><div id="sess"><p class="hint">Cargando…</p></div>`;
  if (DEMO || !ADMIN || (!mias && ADMIN.rol !== 'duenio')) { $('#sess').innerHTML = `<p class="hint">${mias ? 'Entrá con tu cuenta en Ajustes.' : /*1r H*/'Solo las ve el Dueño'}</p>`; return; }
  sesionesDuenio(mias);
}
/** Sesiones abiertas (cada teléfono donde alguien entró) y botón para cerrar (PLAN-usuarios.md, fase 1). mias: solo las propias. */
const numV = v => +((/^v(\d+)/.exec(v || '') || [])[1] || 0);
function sesionesDuenio(mias) {
  const box = $('#sess'); if (!box || !ds.cerrarSesion) return;
  // La de este dispositivo va primero y marcada ("Este dispositivo"): su sid lo dio el motor al entrar (v172).
  const esta = x => !!ADMIN.sid && x.sid === ADMIN.sid;
  const pintar = L => {
    if (mias) L = L.filter(x => x.email === ADMIN.email);
    // Por persona: primero quien la usó más recientemente; adentro, este dispositivo y después la más reciente.
    const ult = {}; L.forEach(x => { if (!ult[x.email] || x.uso > ult[x.email]) ult[x.email] = x.uso; });
    L = L.slice().sort((a, b) => a.email === b.email ? esta(b) - esta(a) || String(b.uso).localeCompare(a.uso)
      : String(ult[b.email]).localeCompare(ult[a.email]) || a.email.localeCompare(b.email));
    const cab = (x, i) => !mias && (i === 0 || L[i - 1].email !== x.email) ? `<li class="sesp"><b>${esc(x.nombre || x.email)}</b>${x.nombre ? `<span>${esc(x.email)}</span>` : ''}</li>` : '';
    box.innerHTML = L.length ? `<ul class="ctas">${L.map((x, i) => cab(x, i) + `<li${esta(x) ? ' class="sesyo"' : ''}><div class="ctan"><b>${esc(x.disp || 'Dispositivo sin nombre')}${esta(x) ? ' <span class="sesyo-t">Este dispositivo</span>' : ''}</b>
      <span>Usada ${esc(fechaHora(x.uso))}${x.v ? ` · <span class="sesv${numV(x.v) < numV(ds.v) ? ' vieja' : ''}">${esc(nombreV(x.v))}${numV(x.v) < numV(ds.v) ? ' (vieja)' : ''}</span>` : ''}</span></div>
      <button type="button" class="neutro" data-ses="${esc(x.sid)}" aria-label="Cerrar la sesión de ${esc(x.nombre || x.email)} en ${esc(esta(x) ? 'este dispositivo' : x.disp || 'ese dispositivo')}">Cerrar</button></li>`).join('')}</ul><p class="err" id="sese" role="alert"></p>`
      : '<p class="hint">No hay sesiones abiertas.</p>';
    $$('[data-ses]').forEach(b => b.onclick = () => {
      const x = L.find(y => y.sid === b.dataset.ses), mia = esta(x);
      // v288: en la misma fila de la sesión, no al final de la página.
      const z = confirmEnFila(b.closest('li'), confirmHTML(mia ? /*1r Q*/'¿Cerrar la sesión en este dispositivo?'
        : x.email === ADMIN.email ? /*1r Q*/'¿Cerrar tu otra sesión?'
        : /*1r Q*/`¿Cerrar la sesión de ${esc(x.nombre || x.email)}?`, 'Sí, cerrar', true));
      z.querySelector('#n').onclick = () => { z.remove(); b.focus(); };
      z.querySelector('#y').onclick = async e => {
        e.target.disabled = true; $$('[data-ses]').forEach(y => y.disabled = true);
        if (mia) { cerrarSesionMia(); go('#/ajustes'); return; }
        try { const L = await ds.cerrarSesion(ADMIN.token, x.sid); CTA.sesiones = L; guardarCta(); pintar(L); listo(); }
        catch (er) { $$('[data-ses]').forEach(y => y.disabled = false); z.remove(); const m = $('#sese'); if (m) m.textContent = er.message; }
      };
    });
  };
  // Al instante lo guardado en el teléfono; el pedido combinado trae la lista nueva y el id de esta sesión.
  const mio = ctaMia().sesiones; if (mio) pintar(mio);
  datosCuenta().then(x => { if (!$('#sess')) return; if (!x.sesiones) box.innerHTML = '<p class="hint">Todavía no se puede ver la lista.</p>'; else if (JSON.stringify(x.sesiones) !== JSON.stringify(mio)) pintar(x.sesiones); }).catch(x => { box.innerHTML = `<p class="err">${esc(x.message)}</p>`; });
}

// ---------- Cargar canción: armador por partes (SPEC §13.2, fase 4) ----------
// Con sesión de Google. Cada parte se pega como en los Word (acordes arriba de la letra) y se convierte con las mismas
// reglas que el editor de partes (textoALineas). "Repetir parte" agrega solo el título ([Coro] x2), que en la app
// muestra el contenido de la primera parte con ese nombre. Vista previa en vivo con la pantalla real (hojaHTML).
// El borrador queda en este teléfono (localStorage) hasta publicarlo o borrarlo. Publicar (fase 6): ver textoCanonico.
const CARGA_KEY = 'cancionero.carga';
const TIPOS_PARTE = ['Intro', 'Estrofa', 'PreCoro', 'Coro', 'Puente', 'Inter', 'Final'];
// Lo último que sacó el limpiador al reconocer ("Saqué N renglones") y el capo, si la página lo traía.
let QUITADO = [], CAPO = null;
const cargaNueva = () => ({ datos: { titulo: '', interprete: '', tono: '', bpm: '', link: '' }, partes: [], modo: 'm', forma: 'pegar', pegado: '', reconocido: false });
let CARGA_LOCAL = null;
const leerCarga = () => { if (CORRIGE) return CORRIGE; if (CARGA_LOCAL) return CARGA_LOCAL; try { CARGA_LOCAL = conTitulos(JSON.parse(localStorage.getItem(CARGA_KEY))); } catch (e) {} if (!CARGA_LOCAL || !Array.isArray(CARGA_LOCAL.partes)) CARGA_LOCAL = cargaNueva(); return CARGA_LOCAL; };
const guardarCarga = () => { if (CORRIGE && location.hash.includes('/corregir')) return guardarCorrige(); try { localStorage.setItem(CARGA_KEY, JSON.stringify(CARGA_LOCAL)); } catch (e) {} };
// v248: Corregir con cambios sin guardar queda como borrador en este navegador (uno por canción o por carga en revisión)
// hasta que el motor confirma el guardado. Al volver a abrir Corregir: "Tenés cambios sin guardar de HH:MM".
const CORR_K = C => 'cancionero.corrige.' + (C.edita || 'r-' + C.revisa);
const firmaCorr = C => JSON.stringify([C.datos, C.reconocido ? C.partes.map(p => [p.tipo, p.nombre, p.texto, p.rep || 1, p.mod || '', p.de ? C.partes.findIndex(x => x.id === p.de) : '']) : C.pegado]);
// v316: abrir Corregir o tocar "Ver cómo queda" solo separa las partes: con el mismo texto no es un cambio (firma1: el original ya reconocido).
const cambiada = (C, o = C) => { const f = firmaCorr(C); return f !== o.firma0 && !(f === o.firma1 && [o.original, o.leido].includes(C.pegado)); };
function abrirCorrige(C) {
  C.firma0 = firmaCorr(C);
  const R = { ...C, datos: { ...C.datos } }; leerPegada(R, C.pegado); Object.assign(C, { firma1: firmaCorr(R), original: C.pegado, leido: R.pegado });
  try { const b = JSON.parse(localStorage.getItem(CORR_K(C))); if (b && b.C && cambiada(conTitulos(b.C), C)) C.pendiente = b; } catch (e) {}
  return C;
}
/** Corregir una carga en revisión. */
const corrigeCarga = c => { const d = c.datos || {};
  return abrirCorrige({ revisa: c.id, datos: { titulo: d.titulo || '', interprete: d.interprete || '', tono: d.tono || '', bpm: d.bpm ? String(d.bpm) : '', link: d.link || '' },
    partes: [], modo: 'm', forma: 'pegar', pegado: c.original || c.texto || '', reconocido: false }); };   // v245: lo pegado, tal cual
// v315: "Seguir editando X" en la pantalla en que abre la app y en Inicio, si quedó un borrador de Corregir (recarga, Actualizar,
// app cerrada…). Cerrarlo no borra nada: vuelve al abrir la app de nuevo o si hay cambios más nuevos.
let SEG_ABRE = '', SEG_CERRADO = 0;
/** Los borradores que hoy se pueden abrir y tienen algo distinto (los mismos que ofrecen "Recuperar"), el más nuevo primero. */
function corrigePendientes() {
  if (DEMO || !ADMIN) return [];
  let rev = null; const cargas = () => { if (!rev) try { rev = (JSON.parse(localStorage.getItem('cancionero.v:revisiones:' + ADMIN.email)) || {}).cargas || []; } catch (e) { rev = []; } return rev; };
  return misClaves().filter(k => k.startsWith('cancionero.corrige.')).map(k => { try {
    const id = k.slice('cancionero.corrige.'.length), s = songBy(id), c = !s && id.startsWith('r-') && esAdmin() && cargas().find(x => x.id === id.slice(2));
    return s && puedeEditarWord(s) ? corrigeCancion(s) : c ? corrigeCarga(c) : null; } catch (e) { return null; } })
    .filter(C => C && C.pendiente).sort((a, b) => b.pendiente.f - a.pendiente.f);
}
/** Lo mismo, de reuniones (v316). */
const reuPendientes = () => misClaves().filter(k => k.startsWith(REU_K)).map(k => { try {
  const id = k.slice(REU_K.length), b = reuPendiente(id), h = id === 'nueva' ? '#/reuniones/nueva' : '#/reunion/' + id;
  return b && { id, h, f: b.f, n: id === 'nueva' ? 'Nueva reunión' : nombreSes(sesBy(id)), abrir: () => { REU_IR = id; if (location.hash === h) pantalla(); else go(h); } }; } catch (e) { return null; } }).filter(Boolean);
function avisoSeguir() {
  const h = location.hash || INICIO;
  if (CORRIGE && /corregir/.test(h) || h !== INICIO && h !== SEG_ABRE || /^#\/(completar|invitacion|canciones\/cargar)/.test(h)) return;
  if (ED || NUEVA) return;   // ya se está editando una reunión
  const L = [...corrigePendientes().map(C => ({ f: C.pendiente.f, n: C.pendiente.C.datos.titulo || C.datos.titulo,
    abrir: () => { CORRIGE = recuperada(C); go(C.edita ? '#/canciones/corregir' : '#/ajustes/revisiones/corregir'); } })), ...reuPendientes()].sort((a, b) => b.f - a.f), C = L[0];
  if (!C || C.f <= SEG_CERRADO) return;
  const a = document.createElement('div'); a.className = 'faltan seguir'; a.setAttribute('role', 'status');
  a.innerHTML = `<button type="button" class="segir">Seguir editando <b>${esc(C.n)}</b>${L.length > 1 ? ` <span>y ${L.length - 1} más</span>` : ''}</button><button type="button" class="faltanx" aria-label="Cerrar aviso">✕</button>`;
  // En la pantalla de esa misma reunión, el aviso ocupa el lugar de "Recuperar" (que vuelve al cerrarlo).
  const p = C.id && h === C.h ? $('.cgpend') : null; if (p) p.hidden = true;
  a.querySelector('.segir').onclick = C.abrir;
  a.querySelector('.faltanx').onclick = () => { SEG_CERRADO = C.f; a.remove(); if (p) p.hidden = false; };
  app.prepend(a);
}
// v350: "Actualizar" pregunta siempre que haya algo sin guardar, no solo en reuniones y al corregir.
/** Cargar canción con algo escrito; en un borrador ya guardado en la cuenta, solo si se cambió algo. */
const cargaSucia = () => !!$('#cgf') && !CORRIGE && (leerCarga().borrador ? !$('#cg-und').disabled : cargaEscrita(leerCarga()));
function asegurarCarga() { guardarCarga(); try { return localStorage.getItem(CARGA_KEY) === JSON.stringify(CARGA_LOCAL); } catch (e) { return false; } }
/** Un campo escrito, instrumentos cambiados o un medley a medio armar en cualquier otra pantalla u hoja. Las búsquedas y las claves no cuentan. */
const campoSucio = () => { const n = t => t.replace(/\r\n?/g, '\n');
  return !!document.querySelector('#mbl li') || [...document.querySelectorAll('#instl')].some(l => l.dataset.sel !== l.dataset.ini)
    || !document.querySelector('#cgf, #fd') && [...document.querySelectorAll('textarea, input:not([type="search"], [type="checkbox"], .pin, #ensd, #ensh)')].some(e => n(e.value) !== n(e.defaultValue)); };
const corrigeSucio = () => !!CORRIGE && /corregir/.test(location.hash) && cambiada(CORRIGE);
const recuperada = ({ pendiente, firma0, firma1, original, leido }) => Object.assign(pendiente.C, { firma0, firma1, original, leido });
/** Escribe el borrador y comprueba que quedó (el teléfono puede estar lleno). */
function asegurarCorrige() { guardarCorrige(); try { return firmaCorr(JSON.parse(localStorage.getItem(CORR_K(CORRIGE))).C) === firmaCorr(CORRIGE); } catch (e) { return false; } }
function guardarCorrige() {
  const C = CORRIGE; if (!C || !C.firma0) return;
  try { if (cambiada(C)) { const { pendiente, firma0, firma1, original, leido, ...c } = C; localStorage.setItem(CORR_K(C), JSON.stringify({ f: Date.now(), C: c })); }
    else if (!C.pendiente) localStorage.removeItem(CORR_K(C)); } catch (e) {}
}
const borrarCorrige = C => { try { localStorage.removeItem(CORR_K(C)); } catch (e) {} };
// v248: "Guardado" solo si el motor confirma que escribió el Word (word: la fecha del Word nuevo) o dejó la sugerencia.
function confirmada(r) {
  if (r && r.guardada === true && r.cancion && r.word) return 'word';
  if (r && r.guardada === false && r.sugerencia) return 'sugerencia';
  throw new Error(/*1r E*/'No se guardó nada. Probá de nuevo.');
}
// ---------- Borradores (v243, SPEC §0) ----------
// La carga a medio escribir sigue en el teléfono (CARGA_LOCAL); "Guardar como borrador" la guarda en la cuenta (motor):
// solo la ve quien la cargó, desde cualquier dispositivo. C.borrador = id del borrador que se está editando.
const misBorradoresGuardados = () => { try { return JSON.parse(localStorage.getItem('cancionero.v:borradores:' + (ADMIN ? ADMIN.email : ''))) || []; } catch (e) { return []; } };
function ponerBorradores(L) {
  if (!ADMIN) return;
  try { localStorage.setItem('cancionero.v:borradores:' + ADMIN.email, JSON.stringify(L)); } catch (e) {}
  document.querySelectorAll('.borrs').forEach(a => { const f = document.createElement('div'); f.innerHTML = filaBorradores(); a.replaceWith(...f.childNodes); });
  if ($('#mcbox')) misCancionesUI();
}
/** Ajustes → "Mis canciones" (v244): el botón Borradores (N) si hay alguno; el Usuario, además, "Mis canciones cargadas".
 *  Dueño y Admin: la sección solo se ve con al menos un borrador. */
function misCancionesUI() {   // v277: Mi perfil → "Borradores (N)" al día
  const b = $('#bob'); if (b) b.textContent = `Borradores (${misBorradoresGuardados().length})`;
}
/** Fila "Borradores (N)": solo con sesión y si hay alguno. */
const filaBorradores = () => { const n = DEMO || !ADMIN ? 0 : misBorradoresGuardados().length;
  return `<a class="borrs" href="#/canciones/borradores"${n ? '' : ' hidden'}><span>Borradores</span><span class="borrn">${n}</span></a>`; };
/** Lo que se manda al motor: datos, texto y el estado del editor para seguir editándolo en otro dispositivo. */
function cargaParaMotor(C) {
  const { borrador, _tonoOk, ...app } = C;
  const original = C.forma === 'pegar' && C.reconocido && (C.pegado || '').trim() ? C.pegado : textoCanonico(C);
  // v245: las líneas como las ve la vista previa (acordes por carácter): el motor las guarda así, no las vuelve a medir.
  return { id: borrador, datos: { ...C.datos }, original, texto: textoCanonico(C), lineas: armarCancion(C).song.lineas, app };
}
function borradoresUI() {
  setTabs(null); document.body.dataset.screen = 'borradores';
  if (DEMO || !ADMIN) { go('#/canciones'); return; }
  app.innerHTML = `${back(padre(location.hash))}<h2 class="title">Borradores</h2><p class="hint" data-1r>Solo los ves vos hasta que los publiques</p>
    <ul class="list ctas" id="bl"></ul><p class="err" id="ble" role="alert"></p>`;
  const pintar = L => { const ul = $('#bl'); if (!ul) return;
    ul.innerHTML = L.length ? L.map(x => `<li><button type="button" class="borrb" data-b="${esc(x.id)}"><b>${esc(x.titulo)}</b><small>${x.interprete ? esc(x.interprete) + ' · ' : ''}guardado ${esc(fechaHora(x.fecha))}</small></button></li>`).join('')
      : '<li class="hint">No tenés borradores.</li>';
    ul.querySelectorAll('[data-b]').forEach(b => b.onclick = () => abrirBorrador(b.dataset.b, b)); };
  alInstante('borradores', () => ds.misBorradores(ADMIN.token), pintar, x => { const e = $('#ble'); if (e) e.textContent = x.message; });
}
async function abrirBorrador(id, b) {
  const L = CARGA_LOCAL || leerCarga(), e = $('#ble');
  const sinGuardar = !L.borrador && (L.partes.length || String(L.pegado || '').trim());
  if (sinGuardar && !b._si) {   // v275: con el molde de la app, no el cartel del sistema
    const a = confirmEnFila(b.closest('li'), confirmHTML(/*1r Q*/'¿Reemplazar la carga anterior?', 'Sí, reemplazar'));   // v288: en su fila
    a.querySelector('#n').onclick = () => { a.remove(); b.focus(); }; a.querySelector('#y').onclick = () => { cerrarAviso(a); b._si = true; abrirBorrador(id, b); };
    a.querySelector('#y').focus(); return; }
  b._si = false;
  b.disabled = true;
  try {
    const x = await ds.misBorradores(ADMIN.token, id);
    CARGA_LOCAL = Object.assign(cargaNueva(), conTitulos(x.app) || { datos: { ...cargaNueva().datos, ...x.datos, bpm: x.datos.bpm ? String(x.datos.bpm) : '' }, pegado: x.original || x.texto }, { borrador: x.id });
    guardarCarga(); go('#/canciones/cargar');
  } catch (x) { b.disabled = false; if (e) e.textContent = x.message;
    if (x.code === 'no-existe') ponerBorradores(misBorradoresGuardados().filter(y => y.id !== id)); }
}
const cargaEscrita = L => !!(L.partes.length || String(L.pegado || '').trim() || Object.values(L.datos || {}).some(v => String(v || '').trim()));
/** v252: "+ Cargar canción" abre siempre una carga nueva: un borrador se abre solo desde Borradores. Si en el teléfono
 *  quedó algo a medio escribir (que no es un borrador), se pregunta si seguir con eso o empezar una nueva. */
function cargarNueva() {
  CORRIGE = null; const L = leerCarga();
  if (L.borrador || L.edita) { CARGA_LOCAL = cargaNueva(); guardarCarga(); return go('#/canciones/cargar'); }
  if (!cargaEscrita(L) || $('#cg-seg')) return go('#/canciones/cargar');
  const a = document.createElement('div'); a.className = 'cgask'; a.id = 'cg-seg'; $('#cg').after(a);
  a.innerHTML = confirmHTML(/*1r Q*/'Tenés una carga sin terminar', 'Seguir con lo que estabas escribiendo'); abrirAviso(a);
  a.querySelector('#n').textContent = 'Empezar una nueva';
  a.querySelector('#y').onclick = () => go('#/canciones/cargar');
  a.querySelector('#n').onclick = () => { CARGA_LOCAL = cargaNueva(); guardarCarga(); go('#/canciones/cargar'); };
}
// v252: el borrador que apunta el teléfono ya no existe o ya se publicó (en otro dispositivo, o quedó de antes): se descarta solo.
let BORR_VISTO = '';
function revisarBorradorLocal(C) {
  if (!C.borrador || BORR_VISTO === C.borrador || !ADMIN) return; BORR_VISTO = C.borrador;
  ds.misBorradores(ADMIN.token).then(L => { ponerBorradores(L);
    if (L.some(x => x.id === C.borrador) || CARGA_LOCAL !== C) return;
    CARGA_LOCAL = cargaNueva(); guardarCarga();
    if (document.body.dataset.screen === 'cargar') { toast(/*1r T*/'Ese borrador ya no está'); cargar(); } }).catch(() => {});
}
let N_PARTE = 0;   // v330: con solo la hora y 3 letras al azar, dos partes podían salir con el mismo id y una tomaba el título de la otra
const idParte = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '-' + (N_PARTE++).toString(36);

/** Nombre de cada parte: el título escrito, con su equivalencia (equivalente en js/pegar.js, v330). Sin título (agregada a mano): su tipo, numerado si hay más de una;
 *  una repetición agregada a mano, el de su original. Vacío: lo de antes del primer título (v331), mientras siga primero. */
function nombresPartes(L) {
  const esc_ = p => (p.nombre || '').trim(), usados = new Set(L.map(p => esc_(p).toLowerCase())), cuenta = {}, n = {}, out = {};
  L.forEach(p => { if (!p.de) cuenta[p.tipo] = (cuenta[p.tipo] || 0) + 1; });
  L.forEach(p => { if (p.de) return;
    n[p.tipo] = (n[p.tipo] || 0) + 1;
    if (p.sin && p === L[0] && !esc_(p)) { out[p.id] = ''; return; }
    if (esc_(p) || p.tipo === 'Otro') { out[p.id] = esc_(p) || 'Otro'; return; }
    const base = p.tipo === 'Interludio' ? 'Inter' : p.tipo === 'Precoro' ? 'PreCoro' : p.tipo;   // borradores de antes de la v115 y de la v330
    while (cuenta[p.tipo] > 1 && usados.has((base + ' ' + n[p.tipo]).toLowerCase())) n[p.tipo]++;
    out[p.id] = cuenta[p.tipo] > 1 ? base + ' ' + n[p.tipo] : base; });
  L.forEach(p => { if (p.de) out[p.id] = esc_(p) || out[p.de] || '(parte borrada)'; });
  return out;
}
/** Borrador de antes de la v328 (partes sin su título escrito): se le devuelven los títulos y las veces de su texto. */
function conTitulos(C) {
  if (C && C.partes) C.partes.forEach(p => { if (p.tipo === 'Precoro') p.tipo = 'PreCoro'; });   // v330
  // v331: "Letra" lo ponía la app a lo de antes del primer título; ahora va sin título.
  const p0 = C && C.reconocido && (C.partes || [])[0];
  if (p0 && !p0.sin && p0.tipo === 'Otro' && p0.nombre === 'Letra' && (partirCancion(C.pegado || '').partes[0] || {}).sin) { p0.sin = true; p0.nombre = ''; }
  if (!C || !C.reconocido || !(C.pegado || '').trim() || !(C.partes || []).length || C.partes.some(p => p.tipo !== 'Otro' && p.nombre)) return C;
  const N = partirCancion(C.pegado).partes;
  if (N.length !== C.partes.length || N.some((x, k) => x.tipo !== C.partes[k].tipo)) return C;   // se agregaron, movieron o sacaron partes
  C.partes.forEach((p, k) => { const x = N[k]; if (p.tipo !== 'Otro' || p.de) p.nombre = x.nombre;
    if (!x.px || p.px) return;
    const t = String(p.texto || '').replace(/^\s*\(\s*(?:[xX×]\s*\d+|\d+\s*[xX×])\s*\)[ \t]*(?:\n|$)/, '');
    if (t !== p.texto || !p.texto) { p.texto = t; p.px = true; if ((p.rep || 1) === 1) p.rep = x.rep; } });
  return C;
}

/** Editar una canción (editarConCarga): guarda en el Word (Dueño, Admin: el Dueño recibe un aviso) o sugiere (Usuario). */
function guardarEditada(C, b, out) {
  const s = songBy(C.edita), adm = esAdmin(), lineas = armarCancion(C).song.lineas, cw = cambiosAlGuardar(lineas);
  if (!s) { out.innerHTML = '<p class="err">Esa canción ya no está en la lista.</p>'; return; }
  out.innerHTML = adm ? confirmHTML(`<span data-1r="Q">¿Guardar los cambios en el Word?</span>${cw.length ? ' Ojo, el Word cambia además en: ' + cw.join(' ') : ''}`, 'Sí, guardar')
    : `<div class="askf confirm" role="alertdialog" aria-label="Sugerir cambio"><p class="cq" data-1r>La revisa un administrador</p>
      <label class="acn">Comentario (opcional)<textarea autocomplete="off" id="sgn" rows="2" maxlength="300" placeholder="Por ejemplo: la intro es /Bsus2/"></textarea></label>
      <div class="cbtn"><button type="button" class="neutro" id="n">Cancelar</button><button type="button" class="primary" id="y">Sugerir cambio</button></div></div>`;
  abrirAviso(out); out.firstElementChild?.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });   // v248: a la vista
  out.querySelector('#n').onclick = () => cerrarAviso(out);
  out.querySelector('#y').onclick = async ev => {
    const bt = ev.target, t0 = bt.textContent; bt.disabled = b.disabled = true; bt.textContent = adm ? 'Guardando…' : 'Enviando…';
    try {
      const r = await ds.editarCancion(ADMIN.token, rid(s), lineas, adm ? '' : (out.querySelector('#sgn')?.value || ''), s.pegado !== undefined ? cargaParaMotor(C).original : undefined);
      const hecho = confirmada(r); borrarCorrige(C); CORRIGE = null;
      if (hecho === 'word') { actualizarCancion(r); toast('Guardado en el Word.'); } else toast(/*1r T*/'Sugerencia enviada');
      go('#/cancion/' + encodeURIComponent(s.id));
    } catch (x) { bt.disabled = b.disabled = false; bt.textContent = t0; if (x.code === 'admin') setAdmin(null);
      out.insertAdjacentHTML('beforeend', `<p class="err" role="alert">${esc(x.message || 'No se pudo guardar.')}</p>`); }
  };
}

/** v359: las partes como se guardan: "x2" al borde del único renglón de acordes de una parte con título pasa a ser las veces de la parte. */
function conVeces(C, nom) {
  return C.partes.map(p => { const v = !p.de && nom[p.id] !== '' && (p.rep || 1) === 1 && vecesDeParte(p.texto); return v ? { ...p, texto: v.texto, rep: v.n, px: false } : p; });
}
/** Canción armada (mismo formato que las importadas) y avisos de lo que no se pudo leer. */
function armarCancion(C) {
  const nom = nombresPartes(C.partes), lineas = [], avisos = [];
  C = { ...C, partes: conVeces(C, nom) };
  const tono0 = C.datos.tono.trim() || tonoSugerido(C) || 'C';
  // Tono de cada parte (canción que modula): el detectado, corrido si el Tono escrito es otro. Una repetición va en el
  // tono de su original. Con más de un tono la canción es Modulante y el título que cambia muestra "↑ Eb (+½)".
  const sg = tonoSugerido(C, true), dif = sg ? intervalo(sg.tono, tono0) : 0, tp = {};
  C.partes.filter(p => !p.de).forEach((p, k) => { tp[p.id] = sg && sg.porParte[k] ? tonoMas(sg.porParte[k], dif) : tono0; });
  const tonos = [...new Set(C.partes.map(p => tp[p.de || p.id]).filter(Boolean))];
  C.partes.forEach(p => {
    const sinT = nom[p.id] === '', px = (p.px || sinT) && p.rep > 1, v = nom[p.id] + (p.rep > 1 && !px ? ' x' + p.rep : '');   // v328: "[Coro 2] (x2)" se guarda igual que estaba
    lineas.push({ t: 'blank' }); if (!sinT) lineas.push({ t: 'sec', v, tono: tp[p.de || p.id] || tono0, ...(p.mod ? { mod: p.mod } : {}) });   // v246: (SUBE) / (BAJA)
    if (px) lineas.push({ t: 'ly', v: `(x${p.rep})` });
    // v245: los renglones vacíos después del título, los de lo pegado (antes siempre uno). Una repetición (solo el título),
    // ninguno: el de antes de la parte siguiente la separa, como en Word (v246).
    const vac = p.de ? 0 : ((p.texto || '').replace(/\r/g, '').match(/^(?:[ \t]*\n)*/)[0].match(/\n/g) || []).length;
    for (let k = 0; k < vac; k++) lineas.push({ t: 'blank' });
    if (p.de) return;
    const r = textoALineas(juntarAcordes(p.texto), c => c, l => l, false, !C.edita || !!C.deTexto);   // v246: exacto, salvo una canción de Word
    r.avisos.forEach(a => avisos.push((sinT ? '' : nom[p.id] + ': ') + a));
    r.lineas.forEach(l => lineas.push(l));
  });
  return { song: { id: 'vista-carga', titulo: C.datos.titulo.trim() || 'Canción nueva', interprete: C.datos.interprete.trim(), tono: tono0,
    tonoOriginal: C.datos.tono.trim(), bpm: +C.datos.bpm || null, lineas, tonos: tonos.length ? tonos : [tono0], modulante: tonos.length > 1 }, avisos };
}

/**
 * Texto con el formato de los Word (SPEC §6): "Título [Tono]", cada parte con su título entre corchetes ("[Coro] x2")
 * y los acordes arriba de la letra. Es lo que se publica: el motor lo convierte con el mismo conversor que los Word,
 * y en la fase 8 es el contenido del Word al aprobar. Las partes repetidas van solo con su título.
 */
function textoCanonico(C) {
  const nom = nombresPartes(C.partes), d = C.datos, t0 = d.tono.trim() || tonoSugerido(C);
  // Si modula, la secuencia en el título como en los Word ("[D - Eb]"): el motor la usa para marcar el tono de cada
  // parte y la canción como Modulante. Con un Tono escrito distinto, la secuencia se corre igual.
  const sg = tonoSugerido(C, true), dif = sg && t0 ? intervalo(sg.tono, t0) : 0;
  const tono = sg && sg.secuencia.length > 1 ? sg.secuencia.map(k => tonoMas(k, dif)).join(' - ') : t0;
  const out = [(d.titulo.trim() || 'Canción nueva') + (tono ? ' [' + tono + ']' : '')];
  conVeces(C, nom).forEach(p => {
    if (nom[p.id] === '') out.push('', ...(p.rep > 1 ? [`(x${p.rep})`] : [])); else out.push('', (p.mod ? '(' + p.mod + ') ' : '') + '[' + nom[p.id] + ']' + (p.rep > 1 ? (p.px ? ` (x${p.rep})` : ' x' + p.rep) : ''));
    if (!p.de) { const t = juntarAcordes(p.texto).replace(/\r/g, '').replace(/\s+$/, ''); if (t.trim()) out.push(t); }   // v245: sin borrar los renglones vacíos del principio
  });
  return out.join('\n');
}

/**
 * Pasa los renglones de acordes de un texto pegado de un tono a otro ("D" → "Eb"), sin mover los acordes de su sílaba:
 * si un acorde queda más largo, se come espacios de los que lo siguen; si queda más corto, se rellena.
 */
function transponerTexto(texto, de, a) {
  const sh = intervalo(de, a); if (!sh) return texto;
  const T = transposer({ tono: de, tonos: [de], lineas: [] }, sh, 0);
  return String(texto || '').split('\n').map(l => chordy(l) ? T.line(l, true) : l).join('\n');
}
/** Tonos equivalentes para el aviso: el mismo, o el relativo (G y Em comparten acordes: el detector suele confundirlos). */
function mismoTonoOrelativo(a, b) {
  const pc = t => { const m = /^([A-G][#b]?)(m?)/.exec(String(t || '').trim()); return m ? { i: (intervalo('C', m[1]) + 12) % 12, m: !!m[2] } : null; };
  const x = pc(a), y = pc(b); if (!x || !y) return true;
  const mayor = t => t.m ? (t.i + 3) % 12 : t.i;
  return mayor(x) === mayor(y);
}

/** Tono sugerido por todos los acordes (sugerirTono en js/music.js, el puntaje del motor): "G", o "G → A" si modula. */
function tonoSugerido(C, todo) {
  const ac = L => L.map(l => l.t === 'pair' ? l.segs.map(x => x[0]).filter(Boolean).join(' ') : l.t === 'ch' ? l.v : '').join(' ');
  const r = sugerirTono(C.partes.filter(p => !p.de).map(p => ac(textoALineas(p.texto || '', c => c, l => l, false).lineas)));
  if (!r) return todo ? null : '';
  return todo ? r : r.tono;
}

/** Limpia el texto pegado y lo separa en partes, en C (completa los datos vacíos). Sin partes, C.partes queda como estaba. */
function leerPegada(C, texto) {
  const d = C.datos, l = limpiarSitio(texto);
  let tx = l.texto, tonoSitio = l.tono;
  if (l.capo && l.capo < 12) {
    const forma = l.tono || tonoSugerido({ partes: [{ texto: tx }] });
    if (forma) { tonoSitio = tonoMas(forma, l.capo); tx = transponerTexto(tx, forma, tonoSitio); }
  }
  C.pegado = tx;
  const r = partirCancion(tx), out = { partes: r.partes, quitado: l.quitado, capo: l.capo && tonoSitio ? { capo: l.capo, tono: tonoSitio } : null };
  if (l.interprete && !d.interprete.trim()) d.interprete = l.interprete;
  if (l.bpm && !String(d.bpm).trim()) d.bpm = l.bpm;
  if (!r.titulo && l.titulo) r.titulo = l.titulo;
  if (!r.tono && tonoSitio) r.tono = tonoSitio;
  if (!r.partes.length) return out;
  const ids = new Map(); r.partes.forEach(p => ids.set(p, idParte()));
  C.partes = r.partes.map(p => ({ id: ids.get(p), tipo: p.tipo, nombre: p.nombre, texto: p.texto, rep: p.rep, ...(p.px ? { px: true } : {}), ...(p.mod ? { mod: p.mod } : {}), ...(p.sin ? { sin: true } : {}), ...(p.de ? { de: ids.get(p.de) } : {}) }));
  C.reconocido = true;
  if (r.titulo && !d.titulo.trim()) d.titulo = r.titulo;
  if (r.tono && !d.tono.trim()) d.tono = r.tono;
  return out;
}

let CG_TECLAS = () => {};   // Ctrl+Z / Ctrl+Y del editor de canciones (v210): se cambia en cada cargar()
function cargar() {
  if (faltaPerfil()) { toast('Primero completá tu perfil.'); setTimeout(() => go('#/completar')); return; }   // v281
  setTabs(null); document.body.dataset.screen = 'cargar';
  if (DEMO) { app.innerHTML = `${back()}<h2 class="title">Cargar canción</h2><p class="hint">En modo demo no se cargan canciones.</p>`; return; }
  if (ADMIN && ADMIN.exp * 1000 < Date.now() + 60000) setAdmin(null);
  if (!ADMIN) {
    app.innerHTML = `${back()}<h2 class="title">Cargar canción</h2><section class="adm"><p class="hint" data-1r>Para cargar, entrá con Google</p>${GLOG_HTML}</section>`;
    if (!CONFIG.googleClientId) { $('#er').textContent = 'El ingreso con Google todavía no está configurado.'; return; }
    botonGoogle(() => { pedirRol().catch(() => {}); cargar(); });
    return;
  }
  const rev = /corregir/.test(location.hash) && CORRIGE;
  if (!rev) CORRIGE = null;
  const C = leerCarga(), d = C.datos, edita = rev && C.edita, adm = esAdmin();
  if (!rev) revisarBorradorLocal(C);
  // v248: el borrador de Corregir que quedó sin guardar (abrirCorrige): recuperarlo tal cual o descartarlo.
  if (rev && C.pendiente) setTimeout(() => {
    const r = $('#cg-recu'), x = $('#cg-desc'); if (!r) return;
    r.onclick = () => { CORRIGE = recuperada(C); cargar(); };
    x.onclick = () => { borrarCorrige(C); delete C.pendiente; cargar(); };
  });
  const PUB = edita ? (adm ? 'Guardar en el Word' : 'Sugerir cambio') : rev ? 'Guardar y aprobar' : 'Publicar';
  app.innerHTML = `${edita ? back('#/cancion/' + encodeURIComponent(C.edita)) : back()}<h2 class="title">${edita ? 'Editar canción' : rev ? 'Corregir canción cargada' : 'Cargar canción'}</h2>
    <div class="cgundo" role="toolbar" aria-label="Deshacer y rehacer"><button type="button" id="cg-und" aria-label="Deshacer" title="Deshacer (Ctrl+Z)" disabled>↶</button><button type="button" id="cg-reh" aria-label="Rehacer" title="Rehacer (Ctrl+Y)" disabled>↷</button></div>
    ${rev && C.pendiente ? pendHTML(C.pendiente.f) : ''}
    ${edita ? `<p class="hint" data-1r>No cambia nada hasta que guardes</p>`
      : rev ? '<p class="hint" data-1r>No cambia nada hasta “Guardar y aprobar”</p>' : '<p class="cgintro">Cargala con ganas y sin apuro: revisá que la letra, los acordes y las partes queden bien antes de publicar. Una canción bien cargada le ahorra trabajo a todo el equipo y es parte del crecimiento del ministerio.</p>'}
    <form class="form cgdat" id="cgf" novalidate autocomplete="off"${edita ? ' hidden' : ''}>
      <label>Nombre<input autocomplete="off" id="cg-titulo" value="${esc(d.titulo)}" maxlength="120"></label>
      <p class="hint cgver" id="cg-ver" role="status" hidden></p>
      <label>Intérprete<input autocomplete="off" id="cg-interprete" value="${esc(d.interprete)}" maxlength="80"></label>
      <div class="cgfila"><label>Tono<input autocomplete="off" id="cg-tono" value="${esc(d.tono)}" maxlength="12" autocapitalize="sentences" autocorrect="off" spellcheck="false"></label>
        <label>BPM<input autocomplete="off" id="cg-bpm" value="${esc(d.bpm)}" inputmode="numeric" maxlength="3"></label></div>
      <p class="hint" id="cg-sug"></p>
      <label>Link (YouTube o Spotify)<input autocomplete="off" id="cg-link" value="${esc(d.link)}" type="url" inputmode="url"></label>
      <p class="hint" data-1r>Todo opcional.</p>
    </form>
    <div class="seg cgforma" role="radiogroup" aria-label="Cómo cargarla">${[['pegar', 'Pegar todo'], ['armar', 'Armar por partes']].map(([v, t]) => `<button type="button" role="radio" data-forma="${v}" aria-checked="${(C.forma || 'pegar') === v}">${t}</button>`).join('')}</div>
    <div id="cg-pegar"${(C.forma || 'pegar') === 'pegar' ? '' : ' hidden'}>
      <p class="hint">Pegá la canción entera, con los títulos de las partes ([Coro], Estrofa 1:, CORO…) y los acordes arriba de la letra. Si el primer renglón es “Título [Tono]”, se usa como nombre y tono. También podés pegarla tal como la copiás de La Cuerda, Cifra Club o Ultimate Guitar: se limpia sola.</p>
      <div id="cg-comp" role="status"></div>
      ${navigator.clipboard && navigator.clipboard.readText ? '<button type="button" id="cg-pegarbtn">Pegar</button>' : ''}
      <textarea class="actx cgtodo" id="cg-todo" rows="12" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Canción entera" placeholder="Pegá acá la canción">${esc(C.pegado || '')}</textarea>
      <button type="button" class="primary" id="cg-rec">Ver cómo queda</button>
      <div id="cg-res" role="status"></div>
    </div>
    <div id="cg-armar"${(C.forma || 'pegar') === 'armar' ? '' : ' hidden'}>
    <h3 class="cgh">Partes</h3>
    <ol class="cgpartes" id="cg-partes"></ol>
    <div class="cgadd" id="cg-add">${TIPOS_PARTE.map(t => `<button type="button" data-tipo="${t}">+ ${t}</button>`).join('')}<button type="button" data-tipo="Otro">+ Otro…</button><button type="button" id="cg-rep">Repetir parte</button></div>
    <div class="cgrepl" id="cg-repl" hidden></div>
    </div>
    <h3 class="cgh">Vista previa</h3>
    <div class="seg" role="radiogroup" aria-label="Vista previa">${[['m', 'Músico'], ['c', 'Cantante']].map(([v, t]) => `<button type="button" role="radio" data-cgm="${v}" aria-checked="${C.modo === v}">${t}</button>`).join('')}</div>
    <div class="cgpv" id="cg-pv"></div>
    <details class="cgav" id="cg-avd" hidden><summary id="cg-avs"></summary><ul class="acav" id="cg-av"></ul></details>
    <div class="cgfin"><div class="cgpubs"><button type="button" class="primary" id="cg-pub">${PUB}</button>${rev ? '' : `<button type="button" id="cg-bor">${C.borrador ? 'Guardar borrador' : 'Guardar como borrador'}</button>`}</div>
      ${rev ? '' : C.borrador ? `<p class="hint" data-1r>Borrador: solo lo ves vos</p>`
        : `<p class="hint" data-1r>${esAdmin() ? /*1r S*/'Queda aprobada al publicar' : 'Se ve ya como “sin revisar”; la revisa un admin'}</p>`}
      <div id="cg-pres" role="status"></div>
      ${rev ? '' : `<div class="cgfinb">${C.borrador ? '<button type="button" class="cgborrar" id="cg-bdel">Borrar borrador</button>' : '<button type="button" class="cgborrar" id="cg-del">Empezar de nuevo</button>'}<button type="button" class="cgborrar" id="cg-can">Cancelar</button></div>`}</div>`;

  const datos = () => { ['titulo', 'interprete', 'tono', 'bpm', 'link'].forEach(k => { d[k] = $('#cg-' + k).value; }); };
  // Nombre que ya existe: "¿Es otra versión?" (regla de versiones, SPEC §0: versión distinta solo con otro intérprete o
  // una variante con nombre en el título).
  const versiones = () => {
    const t = norm(d.titulo.trim()), v = $('#cg-ver');
    const hay = t ? SONGS.filter(s => norm(s.titulo) === t && s.id !== C.revisa) : [];   // al corregir una carga, no cuenta ella misma
    if (!hay.length) { v.hidden = true; return; }
    const ints = [...new Set(hay.map(s => s.interprete).filter(Boolean))];
    // v301: el intérprete va entero, aunque ocupe otro renglón (SPEC §0).
    v.textContent = `Ya existe${ints.length ? ` (${ints.join(', ')})` : ''}. ¿Otra versión? Poné intérprete.`;
    v.hidden = false;
  };
  let tPv = 0;
  const previa = () => { clearTimeout(tPv); tPv = setTimeout(pintarPrevia, 250); };
  const pintarPrevia = () => {
    const sug = tonoSugerido(C, true);
    $('#cg-sug').textContent = sug ? `Tono sugerido por los acordes: ${sug.secuencia.join(' → ')}${d.tono.trim() ? '' : ' (se usa mientras no completes el Tono)'}.` : '';
    const pv = $('#cg-pv'), av = $('#cg-av');
    if (!C.partes.length) { pv.innerHTML = '<p class="hint">Agregá una parte para ver cómo queda.</p>'; av.innerHTML = ''; $('#cg-avd').hidden = true; return; }
    const { song, avisos } = armarCancion(C);
    const [s] = prepare([song]); s._b = null;
    const k = VISTA_SONGS.findIndex(x => x.id === s.id); if (k >= 0) VISTA_SONGS[k] = s; else VISTA_SONGS.push(s);
    const box = document.createElement('div');
    box.innerHTML = hojaHTML({ song: s, mode: C.modo, shift: 0, ctx: null }, '').html;
    const L = box.querySelector('.lines');
    pv.innerHTML = `<div class="cgpvh"><b>${esc(s.titulo)}</b><span>${esc([s.interprete, 'Tono ' + s.tono, s.bpm ? s.bpm + ' BPM' : ''].filter(Boolean).join(' · '))}</span></div>`;
    if (L) { pv.append(L); L.querySelectorAll('button').forEach(b => b.setAttribute('tabindex', '-1')); L.inert = true;
      // Mismo ajuste que la hoja de verdad (tamaño que entra, acordes que no chocan); otra vez al llegar la fuente de acordes.
      const ajustar = () => { if (L.isConnected) { (C.modo === 'm' ? fitSheet : fitSinger)(L); anchorMixes(pv); } };   // v221: mixtos bajo su frase
      ajustar(); document.fonts?.ready.then(ajustar); }
    // Lo que no se pudo leer: debajo de la vista previa y cerrado (se ve en la vista previa; el detalle es opcional).
    av.innerHTML = avisos.map(a => `<li>${esc(a)}</li>`).join('');
    $('#cg-avd').hidden = !avisos.length;
    $('#cg-avs').textContent = avisos.length === 1 ? '1 renglón no se pudo leer del todo' : avisos.length + ' renglones no se pudieron leer del todo';
  };
  const foto = () => JSON.stringify({ d, pegado: C.pegado || '', partes: C.partes, reconocido: !!C.reconocido });
  const H = { pas: [], fut: [], ult: foto(), t: 0, pal: false, el: null };
  const botonesH = () => { const u = $('#cg-und'), r = $('#cg-reh'); if (u) u.disabled = !H.pas.length; if (r) r.disabled = !H.fut.length; };
  const anotar = ev => {
    const f = foto(); if (f === H.ult) return;
    const ahora = Date.now(), tipeo = !!(ev && ev.type === 'input');
    const esp = tipeo && /^\s+$/.test(ev.data || (ev.inputType === 'insertLineBreak' || ev.inputType === 'insertParagraph' ? '\n' : ''));
    if (!tipeo || ahora - H.t > 1000 || (esp && H.pal) || ev.target !== H.el) { H.pas.push(H.ult); if (H.pas.length > 200) H.pas.shift(); }
    H.fut = []; H.ult = f; H.t = tipeo ? ahora : 0; H.pal = tipeo && !esp; H.el = tipeo ? ev.target : null;
    botonesH();
  };
  const cambio = ev => { anotar(ev); guardarCarga(); previa(); };

  const pintarPartes = () => {
    const nom = nombresPartes(C.partes), ol = $('#cg-partes'); if (C.partes[0] && nom[C.partes[0].id] === '') nom[C.partes[0].id] = 'Sin título';
    ol.innerHTML = C.partes.map((p, k) => `<li class="cgparte" data-k="${k}">
      <div class="cgph"><span class="cgasa" tabindex="0" role="button" aria-label="Mover ${esc(nom[p.id])} (flechas o arrastrar)" title="Arrastrar para mover">⋮⋮</span>
        ${p.tipo === 'Otro' && !p.de ? `<input autocomplete="off" class="cgnom" data-nom="${k}" value="${esc(p.nombre || '')}" placeholder="${p.sin && !k ? 'Sin título' : 'Nombre de la parte'}" aria-label="Nombre de la parte" maxlength="40">` : `<b>${esc(nom[p.id])}</b>${p.de ? '<span class="cgrep">repetida</span>' : ''}`}
        <label class="cgx" title="Veces seguidas">x<input autocomplete="off" data-rep="${k}" value="${p.rep || 1}" inputmode="numeric" maxlength="2" aria-label="Veces seguidas"></label>
        <button type="button" class="cgdel" data-del="${k}" aria-label="Quitar ${esc(nom[p.id])}">✕</button></div>
      ${p.de ? `<p class="hint">Repite “${esc(nom[p.de])}” sin volver a pegarla.</p>` : `<textarea class="actx" data-tx="${k}" rows="${Math.min(14, Math.max(4, (p.texto || '').split('\n').length + 1))}" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="Pegá la parte: acordes arriba de la letra, como en el Word" aria-label="Letra y acordes de ${esc(nom[p.id])}">${esc(p.texto || '')}</textarea>`}</li>`).join('');
    $$('[data-tx]').forEach(t => t.oninput = e => { C.partes[+t.dataset.tx].texto = t.value; t.rows = Math.min(14, Math.max(4, t.value.split('\n').length + 1)); cambio(e); });
    $$('[data-nom]').forEach(t => t.oninput = e => { C.partes[+t.dataset.nom].nombre = t.value; cambio(e); });
    // Veces seguidas, a mano (1 a 99): vacío mientras se escribe cuenta como 1; al salir del campo se corrige lo que se ve.
    $$('[data-rep]').forEach(s => {
      s.oninput = e => { s.value = s.value.replace(/\D/g, '').slice(0, 2); C.partes[+s.dataset.rep].rep = Math.max(1, +s.value || 1); cambio(e); };
      s.onblur = () => { s.value = C.partes[+s.dataset.rep].rep; };
      s.onfocus = () => s.select();
    });
    $$('[data-del]').forEach(b => b.onclick = () => {
      const p = C.partes[+b.dataset.del];
      C.partes = C.partes.filter(x => x !== p && x.de !== p.id);   // con la parte se van sus repeticiones
      pintarPartes(); cambio();
    });
    const lis = $$('.cgparte');
    arrastrar(ol, lis.map(li => [li]), lis.map(li => li.querySelector('.cgasa')), (de, a) => {
      const [p] = C.partes.splice(de, 1); C.partes.splice(a, 0, p); pintarPartes(); cambio();
      $$('.cgasa')[a]?.focus({ preventScroll: true });
    });
  };
  const agregar = p => {
    C.partes.push(Object.assign({ id: idParte(), rep: 1 }, p)); pintarPartes(); cambio();
    const li = $$('.cgparte').pop(); (li.querySelector('textarea, input') || li).focus({ preventScroll: true });
    li.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  };
  $$('[data-tipo]').forEach(b => b.onclick = () => agregar({ tipo: b.dataset.tipo, texto: '', nombre: '' }));
  $('#cg-rep').onclick = () => {
    const box = $('#cg-repl'), nom = nombresPartes(C.partes), orig = C.partes.filter(p => !p.de && nom[p.id]);
    if (!box.hidden) { box.hidden = true; return; }
    box.innerHTML = orig.length ? `<p class="hint">¿Qué parte se repite?</p>${orig.map(p => `<button type="button" data-de="${p.id}">${esc(nom[p.id])}</button>`).join('')}`
      : '<p class="hint">Primero agregá una parte.</p>';
    box.hidden = false;
    box.querySelectorAll('[data-de]').forEach(b => b.onclick = () => { const o = C.partes.find(x => x.id === b.dataset.de); box.hidden = true;
      agregar({ tipo: o.tipo, nombre: '', de: o.id }); });
  };
  $$('#cgf input').forEach(i => i.oninput = e => { datos(); versiones(); cambio(e); });
  // Tono: la primera letra en mayúscula y el resto como se escriba ("eb" → "Eb", "f#m" → "F#m"); el teclado del
  // teléfono arranca en mayúscula y sigue en minúscula (autocapitalize="sentences").
  $('#cg-tono').addEventListener('input', e => { const t = e.target, v = t.value, n = v.charAt(0).toUpperCase() + v.slice(1);
    if (n !== v) { const p = t.selectionStart; t.value = n; t.setSelectionRange(p, p); datos(); } }, true);
  $$('[data-cgm]').forEach(b => b.onclick = () => { C.modo = b.dataset.cgm; $$('[data-cgm]').forEach(x => x.setAttribute('aria-checked', String(x === b))); cambio(); });
  if ($('#cg-del')) $('#cg-del').onclick = () => {
    const a = document.createElement('div'); a.className = 'cgask'; $('.cgfin').append(a);
    a.innerHTML = confirmHTML(/*1r Q*/'¿Borrar todo y empezar de nuevo?', 'Sí, borrar', true); abrirAviso(a);
    a.querySelector('#y').onclick = () => { CARGA_LOCAL = cargaNueva(); guardarCarga(); cargar(); };
    a.querySelector('#n').onclick = () => cerrarAviso(a);
  };
  // Cancelar (v132, pedido por el Dueño): borra todo lo armado y cierra la pantalla (volver atrás, en cambio, lo guarda).
  if ($('#cg-can')) $('#cg-can').onclick = () => {
    datos(); const b = CARGA_LOCAL || {};   // sin nada escrito, cierra sin preguntar (v133)
    if (C.borrador) {   // v243: el borrador queda en la cuenta como se guardó la última vez
      const a = document.createElement('div'); a.className = 'cgask'; $('.cgfin').append(a);
      a.innerHTML = confirmHTML(/*1r Q*/'¿Salir? Se pierde lo no guardado.', 'Sí, salir'); abrirAviso(a);
      a.querySelector('#y').onclick = () => { CARGA_LOCAL = cargaNueva(); guardarCarga(); go('#/canciones/borradores'); };
      a.querySelector('#n').onclick = () => cerrarAviso(a);
      return;
    }
    const vacio = !Object.values(b.datos || {}).some(v => String(v || '').trim()) && !(b.partes || []).length && !String(b.pegado || '').trim();
    if (vacio) { CARGA_LOCAL = cargaNueva(); guardarCarga(); go('#/canciones'); return; }
    const a = document.createElement('div'); a.className = 'cgask'; $('.cgfin').append(a);
    a.innerHTML = confirmHTML(/*1r Q*/'¿Cancelar? Se borra lo que armaste.', 'Sí, cancelar', true); abrirAviso(a);
    a.querySelector('#y').onclick = () => { CARGA_LOCAL = cargaNueva(); guardarCarga(); go('#/canciones'); };
    a.querySelector('#n').onclick = () => cerrarAviso(a);
  };
  // ---- Pegar todo (fase 5): la canción entera → partes del armador (js/pegar.js, mismas reglas de títulos que el motor).
  const forma = f => { C.forma = f; $$('[data-forma]').forEach(x => x.setAttribute('aria-checked', String(x.dataset.forma === f)));
    $('#cg-pegar').hidden = f !== 'pegar'; $('#cg-armar').hidden = f !== 'armar'; guardarCarga(); };
  $$('[data-forma]').forEach(b => b.onclick = () => forma(b.dataset.forma));
  const resumen = () => {
    const nom = nombresPartes(C.partes), res = $('#cg-res');
    if (!C.reconocido || !C.partes.length) { res.innerHTML = ''; return; }
    res.innerHTML = `<p class="hint" data-1r>Reconocí ${C.partes.length === 1 ? '1 parte' : C.partes.length + ' partes'}. Abajo, cómo queda.</p>
      ${CAPO ? `<p class="hint" data-1r>Tenía capo ${CAPO.capo}: la pasé a <b>${esc(CAPO.tono)}</b></p>` : ''}
      ${QUITADO.length ? `<details class="cgsaque"><summary>Saqué ${QUITADO.length === 1 ? '1 renglón' : QUITADO.length + ' renglones'} que no eran de la canción (ver)</summary><pre>${esc(QUITADO.join('\n'))}</pre></details>` : ''}
      <button type="button" id="cg-corr">Corregir partes</button>`;
    $('#cg-corr').onclick = () => { forma('armar'); $('#cg-armar').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); };
  };
  const todo = $('#cg-todo');
  todo.oninput = e => { C.pegado = todo.value; anotar(e); guardarCarga(); };
  // Botón "Pegar" (en iPhone es la forma de traer la canción: Safari no recibe "Compartir"). El navegador pide permiso.
  if ($('#cg-pegarbtn')) $('#cg-pegarbtn').onclick = async () => {
    try { const t = await navigator.clipboard.readText(); if (!t.trim()) return toast('No hay nada copiado.');
      todo.value = C.pegado = t; anotar(); guardarCarga(); $('#cg-comp').innerHTML = ''; $('#cg-rec').click(); }
    catch (x) { toastError(/*1r T*/'Mantené apretado y elegí Pegar'); }
  };
  // Lo que llegó por "Compartir" (ver compartido()): si fue solo un link, se pide el texto. Nunca se abre el link.
  if (C.compartido) {
    const { texto, url } = C.compartido, habia = (C.pegado || '').trim() || C.partes.length;
    const poner = () => { delete C.compartido;
      if (texto) { Object.assign(C, cargaNueva(), { pegado: texto }); guardarCarga();
        // Se vuelve a pintar cuando esta pantalla terminó de armarse (si no, sus botones quedan con el cuadro viejo).
        setTimeout(() => { cargar(); setTimeout(() => $('#cg-rec') && $('#cg-rec').click()); }); return; }
      guardarCarga();
      $('#cg-comp').innerHTML = `<p class="hint">Llegó solo el link: <span class="cglink">${esc(url)}</span>. Abrí la canción, copiá el texto (con los acordes) y pegalo acá abajo.</p>`; };
    if (!texto || !habia) poner();
    else {
      const a = document.createElement('div'); a.className = 'cgask'; $('#cg-pegar').prepend(a);
      a.innerHTML = confirmHTML(/*1r Q*/'¿Reemplazar la carga anterior?', 'Sí, reemplazar'); abrirAviso(a);
      a.querySelector('#y').onclick = () => { cerrarAviso(a); poner(); };
      a.querySelector('#n').onclick = () => { cerrarAviso(a); delete C.compartido; guardarCarga(); };
    }
  }
  // Limpieza de lo copiado de La Cuerda, Cifra Club o Ultimate Guitar (js/limpiar.js): queda en el cuadro, y lo que
  // se sacó se puede ver. Con capo, los acordes pasan al tono que suena; si después se cambia el Tono, al publicar se
  // ofrece pasar los acordes a ese tono (como siempre).
  const reconocer = () => {
    const t0 = d.titulo, r = leerPegada(C, todo.value); todo.value = C.pegado;
    ['titulo', 'interprete', 'tono', 'bpm'].forEach(k => { $('#cg-' + k).value = d[k]; });
    QUITADO = r.quitado; CAPO = r.capo;
    if (!r.partes.length) { $('#cg-res').innerHTML = '<p class="err" data-1r>Pegá la canción en el cuadro</p>'; return; }
    if (d.titulo !== t0) versiones();
    pintarPartes(); cambio(); resumen();
    $('#cg-pv').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  };
  // ---- Deshacer / Rehacer (v210): fotos del borrador (datos, texto pegado y partes). Lo escrito seguido es un paso:
  // corta una pausa de 1 s, un espacio o salto después de una palabra, otro campo, o un cambio que no es escribir (partes).
  // Ctrl+Z / Ctrl+Y (y el deshacer del teclado del teléfono) usan esta misma historia. Se pierde al salir o guardar.
  const volver = (de, a) => {
    if (!de.length) return;
    a.push(H.ult); H.ult = de.pop(); H.t = 0; H.el = null;
    const o = JSON.parse(H.ult), f = document.activeElement;
    const sel = f && f.matches && f.matches('textarea, input') ? (f.id ? '#' + f.id : f.dataset.tx != null ? `[data-tx="${f.dataset.tx}"]` : f.dataset.nom != null ? `[data-nom="${f.dataset.nom}"]` : '') : '';
    Object.assign(d, o.d); C.pegado = o.pegado; C.partes = o.partes; C.reconocido = o.reconocido;
    ['titulo', 'interprete', 'tono', 'bpm', 'link'].forEach(k => { const i = $('#cg-' + k); if (i) i.value = d[k] || ''; });
    todo.value = C.pegado; pintarPartes(); resumen(); guardarCarga(); previa(); botonesH();
    const x = sel && $(sel); if (x) x.focus({ preventScroll: true });
  };
  const deshacer = () => volver(H.pas, H.fut), rehacer = () => volver(H.fut, H.pas);
  $('#cg-und').onclick = deshacer; $('#cg-reh').onclick = rehacer;
  $('#cg-und').onpointerdown = $('#cg-reh').onpointerdown = e => e.preventDefault();   // que no cierre el teclado
  document.removeEventListener('keydown', CG_TECLAS); document.removeEventListener('beforeinput', CG_TECLAS);
  CG_TECLAS = e => {
    if (!$('#cg-und')) { document.removeEventListener('keydown', CG_TECLAS); document.removeEventListener('beforeinput', CG_TECLAS); return; }
    if (e.type === 'beforeinput') { if (e.inputType === 'historyUndo') { e.preventDefault(); deshacer(); } else if (e.inputType === 'historyRedo') { e.preventDefault(); rehacer(); } return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('.tsheetw')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); rehacer(); }
  };
  document.addEventListener('keydown', CG_TECLAS); document.addEventListener('beforeinput', CG_TECLAS);
  // Si ya hay partes armadas, reconocer otra vez las reemplaza: se pregunta antes.
  $('#cg-rec').onclick = () => {
    if (!C.partes.length || !todo.value.trim()) return reconocer();
    const a = document.createElement('div'); a.className = 'cgask'; $('#cg-pegar').append(a);
    a.innerHTML = confirmHTML(/*1r Q*/'¿Reemplazar las partes ya armadas?', 'Sí, reemplazar'); abrirAviso(a);
    a.querySelector('#y').onclick = () => { cerrarAviso(a); reconocer(); };
    a.querySelector('#n').onclick = () => cerrarAviso(a);
  };
  // ---- Publicar (fase 6, SPEC §13.3): el motor convierte el texto con el formato de los Word y decide:
  // bien → publicada; sin acordes → solo letra; sin letra → guardada para el administrador (no se publica).
  // Borrador (v243): guardado en la cuenta (motor), solo para quien lo cargó.
  if ($('#cg-bor')) $('#cg-bor').onclick = async () => {
    const b = $('#cg-bor'), out = $('#cg-pres'), t0 = b.textContent;
    if (C.forma === 'pegar' && !C.reconocido && (C.pegado || '').trim()) reconocer();
    if (!C.partes.length && !(C.pegado || '').trim()) { out.innerHTML = '<p class="err" data-1r>Pegá la canción o armá las partes</p>'; return; }
    if (!ADMIN || ADMIN.exp * 1000 < Date.now() + 60000) { setAdmin(null); cargar(); return; }
    datos(); b.disabled = true; b.textContent = 'Guardando…'; out.innerHTML = '';
    try {
      const r = await ds.guardarBorrador(ADMIN.token, cargaParaMotor(C));
      C.borrador = r.id; guardarCarga(); ponerBorradores([r, ...misBorradoresGuardados().filter(x => x.id !== r.id)]);
      toast('Borrador guardado. Solo lo ves vos.');
      const y = scrollY; cargar(); scrollTo(0, y);
    } catch (x) {
      b.disabled = false; b.textContent = t0;
      if (x.code === 'cuenta' || x.code === 'admin') { setAdmin(null); cargar(); return; }
      if (x.code === 'no-existe') { delete C.borrador; guardarCarga(); }   // lo borraron desde otro dispositivo: se guarda como uno nuevo
      out.innerHTML = `<p class="err">${esc(x.message)}${x.code === 'no-existe' ? ' Tocá de nuevo para guardarlo como un borrador nuevo.' : ''}</p>`;
    }
  };
  if ($('#cg-bdel')) $('#cg-bdel').onclick = () => {
    const a = document.createElement('div'); a.className = 'cgask'; $('.cgfin').append(a);
    a.innerHTML = confirmHTML(/*1r Q*/'¿Borrar? No se puede deshacer.', 'Sí, borrar', true); abrirAviso(a);
    a.querySelector('#n').onclick = () => cerrarAviso(a);
    a.querySelector('#y').onclick = async ev => { ev.target.disabled = true;
      try { await ds.borrarBorrador(ADMIN.token, C.borrador); }
      catch (x) { if (x.code !== 'no-existe') { ev.target.disabled = false; a.insertAdjacentHTML('beforeend', `<p class="err" role="alert">${esc(x.message)}</p>`); return; } }
      ponerBorradores(misBorradoresGuardados().filter(x => x.id !== C.borrador));
      CARGA_LOCAL = cargaNueva(); guardarCarga(); toast('Borrador borrado.'); go('#/canciones/borradores'); };
  };
  $('#cg-pub').onclick = async () => {
    const b = $('#cg-pub'), out = $('#cg-pres');
    if (C.forma === 'pegar' && !C.reconocido && (C.pegado || '').trim()) reconocer();
    if (!C.partes.length) { out.innerHTML = '<p class="err" data-1r>Pegá la canción o armá las partes</p>'; return; }
    if (!ADMIN || ADMIN.exp * 1000 < Date.now() + 60000) { setAdmin(null); cargar(); return; }
    datos();
    if (edita) return guardarEditada(C, b, out);   // editar: el tono es el de la canción, sin la pregunta del tono
    // Tono elegido distinto del que detectan los acordes (y no es su relativo): se pregunta antes de publicar.
    const sug = tonoSugerido(C), eleg = d.tono.trim();
    if (eleg && sug && !mismoTonoOrelativo(sug, eleg) && C._tonoOk !== eleg && !$('#cg-tq')) {
      const a = document.createElement('div'); a.id = 'cg-tq'; $('#cg-pres').before(a);
      const sh = intervalo(sug, eleg), mover = k => keyAt({ tono: k, tonos: [k], lineas: [] }, sh), nuevo = mover(sug);
      // Si modula, se dice el recorrido ("empiezan en D y suben a Eb") y adónde queda todo al pasarlos ("Eb → E").
      const sec = (tonoSugerido(C, true) || { secuencia: [sug] }).secuencia, b2 = t => `<b>${esc(t)}</b>`;
      const dice = sec.map(b2).join(' → ');
      a.innerHTML = `<div class="askf confirm" role="alertdialog" aria-label="Revisar el tono"><p class="cq" data-1r>Elegiste <b>${esc(eleg)}</b>, pero parece estar en ${dice}</p>
        <div class="cbtn cgtq"><button type="button" class="primary" id="tq-pasar">Pasar los acordes a ${esc(sec.map(mover).join(' → '))} y publicar</button><button type="button" id="tq-igual">Publicar igualmente</button><button type="button" class="neutro" id="tq-rev">Seguir revisando</button></div></div>`;
      abrirAviso(a); a.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
      const fuera = () => { cerrarAviso(a); setTimeout(() => a.remove(), 400); };
      a.querySelector('#tq-rev').onclick = () => { fuera(); $('#cg-tono').focus(); };
      a.querySelector('#tq-igual').onclick = () => { a.remove(); C._tonoOk = eleg; b.click(); };
      a.querySelector('#tq-pasar').onclick = () => {
        // Cada parte con los nombres de su propio tono: la parte que queda en E dice C#m, no Dbm.
        C.partes.forEach(p => { if (p.de || !p.texto) return; const k = tonoSugerido({ partes: [p] }) || sug; p.texto = transponerTexto(p.texto, k, mover(k)); });
        d.tono = nuevo; $('#cg-tono').value = nuevo; guardarCarga(); pintarPartes(); cambio();
        a.remove(); b.click();
      };
      return;
    }
    if (rev) {
      b.disabled = true; b.textContent = 'Guardando…'; out.innerHTML = '';
      try { const m = cargaParaMotor(C); const r = await ds.aprobarCarga(ADMIN.token, C.revisa, { datos: { ...d }, texto: m.texto, original: m.original, lineas: m.lineas });
        actualizarCancion(r); borrarCorrige(C); CORRIGE = null; revAprobada(C.revisa); REV_YA = true; toast(r.word ? 'Corregida y aprobada. Word: ' + r.word : 'Corregida y aprobada.'); go('#/ajustes/revisiones'); }
      catch (x) { b.disabled = false; b.textContent = 'Guardar y aprobar'; if (x.code === 'admin') { setAdmin(null); } out.innerHTML = `<p class="err">${esc(x.message)}</p>`; }
      return;
    }
    const original = C.forma === 'pegar' && C.reconocido && (C.pegado || '').trim() ? C.pegado : textoCanonico(C);
    b.disabled = true; b.textContent = 'Publicando…'; out.innerHTML = '';
    try {
      const bid = C.borrador;
      const r = bid ? await ds.publicarBorrador(ADMIN.token, { id: bid, ...cargaParaMotor(C) }) : await ds.publicar(ADMIN.token, { datos: { ...d }, original, texto: textoCanonico(C), lineas: armarCancion(C).song.lineas });
      if (bid) ponerBorradores(misBorradoresGuardados().filter(x => x.id !== bid));
      CARGA_LOCAL = cargaNueva(); guardarCarga();
      if (r.cancion) { MIAS.push(r.id); guardarMias(); }
      if (r.estado === 'guardada') {
        app.innerHTML = `${back()}<h2 class="title">Cargar canción</h2><section class="adm"><p>No pudimos leer la letra de la canción, así que todavía no se publicó.</p><p class="hint" data-1r>Quedó guardada: la revisa un admin</p><button type="button" class="primary" id="cg-volver">Volver a Canciones</button></section>`;
        $('#cg-volver').onclick = () => go('#/canciones');
        return;
      }
      if (r.cancion) { ds.refresh && ds.refresh(); aplicar([...SONGS.filter(s => s.id !== r.cancion.id), r.cancion], REG, SES, PERS); }
      toast(r.estado === 'aprobada' ? 'Publicada y aprobada. Word: ' + r.word : r.estado === 'solo-letra' ? 'Publicada solo con la letra: no se reconocieron los acordes.' : 'Publicada. Se ve como “Nueva · sin revisar”.');
      desdeRev(''); go('#/cancion/' + r.id);
    } catch (x) {
      b.disabled = false; b.textContent = 'Publicar';
      if (x.code === 'cuenta' || x.code === 'admin') { setAdmin(null); cargar(); return; }
      out.innerHTML = `<p class="err">${esc(x.message)}</p>`;
    }
  };
  pintarPartes(); versiones(); pintarPrevia(); resumen();
  if (rev && !C.reconocido && (C.pegado || '').trim()) reconocer();   // corregir: ya reconocida, lista para tocar
}

// ---------- Vista previa de un tema (Ajustes → Tema, v82) ----------
// Pantalla completa que crece desde el botón tocado. Adentro, 6 tarjetas que se pasan deslizando, cada una con la
// PANTALLA REAL entera y achicada (mismo HTML que la app: hojaHTML y sesHTML) con los tokens del tema (.tema, css/app.css y
// css/temas.css): canción en Músico y en Cantante y una reunión, en claro y en oscuro. Datos fijos (js/vista-tema.js).
// Las pantallas no se tocan (inert). Abajo, siempre a la vista, "Cancelar" (cierra sin cambiar) y "Aplicar".
const TARJETAS = [['m', 'light', 'Canción en Músico, claro'], ['m', 'dark', 'Canción en Músico, oscuro'], ['c', 'light', 'Canción en Cantante, claro'],
  ['c', 'dark', 'Canción en Cantante, oscuro'], ['r', 'light', 'Reunión, claro'], ['r', 'dark', 'Reunión, oscuro']];
let VISTA_AJUSTE = null;   // vuelve a medir las hojas de la vista previa abierta (al girar o al llegar una fuente)
function abrirVista(e, desde, alAplicar) {
  document.querySelector('.vista')?.remove();
  window.cargarFuentesTema?.(e);
  const nombre = e ? TEMAS[e].nombre : 'Zafiro', s = songBy('vista-tu-amor-por-mi');
  const pantalla = ([m, esq]) => m === 'r' ? sesHTML(VISTA_REUNION, 'm', back('#/reuniones'))
    : hojaHTML({ song: s, mode: m, shift: shOrig(s), ctx: null }, back('#/canciones')).html;
  const w = document.createElement('div');
  w.className = 'vista'; w.tabIndex = -1;
  w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', `Vista previa del tema ${nombre}`);
  w.innerHTML = `<div class="vista-c" aria-roledescription="carrusel">${TARJETAS.map((t, k) =>
      `<div class="vista-t" role="group" aria-roledescription="tarjeta" aria-label="${k + 1} de ${TARJETAS.length}: ${t[2]}">
        <div class="vista-marco"><div class="vista-p tema" data-esq="${t[1]}"${e ? ` data-estilo="${e}"` : ''} inert><div class="vista-main">${pantalla(t)}</div></div></div></div>`).join('')}</div>
    <div class="vista-bar">
      <p class="vista-cap" aria-live="polite"><b>${esc(nombre)}</b> · <span>${TARJETAS[0][2]}</span></p>
      <div class="vista-puntos">${TARJETAS.map((t, k) => `<button type="button" data-k="${k}" aria-label="Ver ${t[2]}"${k ? '' : ' aria-current="true"'}><i></i></button>`).join('')}</div>
      <div class="vista-bot"><button type="button" class="neutro" id="vista-no">Cancelar</button><button type="button" class="primary" id="vista-si">Aplicar</button></div>
    </div>`;
  document.body.append(w); document.body.classList.add('con-vista');
  const C = w.querySelector('.vista-c'), puntos = [...w.querySelectorAll('.vista-puntos button')], cap = w.querySelector('.vista-cap span');
  // Cada pantalla se arma al tamaño real de este dispositivo (ancho y alto de la ventana; las hojas se ajustan a ese
  // ancho con las letras del tema, igual que en la app) y después se ACHICA entera, con su proporción, hasta entrar en
  // el lugar que deja la barra de abajo: un teléfono chico, centrado, sin recortes ni desplazamiento (v83). Si alguna
  // pantalla es más alta que la ventana, todas toman ese alto, para que ninguna quede cortada.
  const ajustar = () => {
    const W = innerWidth, ps = [...w.querySelectorAll('.vista-p')];
    ps.forEach(p => { p.style.width = W + 'px'; p.style.height = ''; p.style.transform = ''; });
    ps.forEach(p => { const L = p.querySelector('.lines'); if (L) { L.classList.contains('singer') ? fitSinger(L) : fitSheet(L); anchorMixes(p); } });
    const H = Math.max(innerHeight, ...ps.map(p => Math.ceil(p.scrollHeight)));
    const t = w.querySelector('.vista-t'), cs = getComputedStyle(t);
    const aw = t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), ah = t.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const k = Math.min(1, aw / W, ah / H);
    ps.forEach(p => { p.style.height = H + 'px'; p.style.transform = `scale(${k})`;
      p.parentElement.style.width = Math.floor(W * k) + 'px'; p.parentElement.style.height = Math.floor(H * k) + 'px'; });
  };
  ajustar(); VISTA_AJUSTE = ajustar; document.fonts?.ready.then(() => { if (w.isConnected) ajustar(); });
  let k0 = 0;
  const marcar = () => { const k = Math.max(0, Math.min(TARJETAS.length - 1, Math.round(C.scrollLeft / Math.max(1, C.clientWidth)))); if (k === k0) return; k0 = k;
    puntos.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); cap.textContent = TARJETAS[k][2]; };
  C.addEventListener('scroll', marcar, { passive: true });
  const ir = k => C.scrollTo({ left: k * C.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  puntos.forEach((b, i) => b.onclick = () => ir(i));
  // Crece desde el botón tocado (como abrir una canción); al cerrar se achica hacia él.
  const rDesde = () => enPantalla(desde);
  const r0 = rDesde();
  if (!reduced() && r0) w.animate([{ transform: aCaja(r0), opacity: 0 }, { opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], { duration: T.abrir, easing: EASE });
  w.focus({ preventScroll: true });
  let cerrada = false;
  const cerrar = aplicar => {
    if (cerrada) return; cerrada = true; VISTA_AJUSTE = null; w.classList.add('cierra');
    removeEventListener('hashchange', alNavegar); w.removeEventListener('keydown', teclas);
    document.body.classList.remove('con-vista');
    if (aplicar) alAplicar();
    const r = rDesde(), fin = () => { w.remove(); if (desde.isConnected) desde.focus({ preventScroll: true }); };
    if (reduced()) return fin();
    w.getAnimations().forEach(a => a.cancel()); w.style.pointerEvents = 'none';
    w.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .35 }, { transform: r ? aCaja(r) : 'scale(.96)', opacity: 0 }], { duration: T.volver, easing: EASE, fill: 'forwards' }).finished.then(fin, fin);
  };
  const alNavegar = () => cerrar(false);
  const teclas = ev => { if (ev.key === 'Escape') cerrar(false);
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); ir(Math.max(0, Math.min(TARJETAS.length - 1, k0 + (ev.key === 'ArrowRight' ? 1 : -1)))); } };
  addEventListener('hashchange', alNavegar); w.addEventListener('keydown', teclas);
  w.querySelector('#vista-no').onclick = () => cerrar(false);
  w.querySelector('#vista-si').onclick = () => cerrar(true);
}

// ---------- Inicio ----------
// Al abrir (29-11-2026): si el teléfono ya tiene los datos de la última vez, la app se muestra al instante con ellos y
// pide lo nuevo al motor por detrás (porDetras). Si llegó algo distinto, la pantalla abierta se vuelve a dibujar sola,
// sin animación y en el mismo lugar (redibujar). La primera vez, o con "Actualizar", espera al motor como antes.
async function traer(force) {
  if (force) await ds.refresh();
  // Los cuatro pedidos al motor salen juntos (29-11-2026): antes se esperaba a las canciones para pedir los otros
  // tres, ~1,3 s más al abrir. En modo demo las reuniones de ejemplo se arman al leer las canciones: ahí va en orden.
  const otros = () => Promise.all([ds.getRegistro(), ds.listReuniones(), ds.getPersonas()]);
  const [songs, resto] = DEMO ? [await ds.getSongs(), await otros()] : await Promise.all([ds.getSongs(), otros()]);
  return [songs, ...resto];
}
// v139 (el Dueño: "cargué datos, volví para atrás, entré y ya estaba todo borrado"): una respuesta del motor que salió
// antes de guardar un dato traía la canción sin él y lo pisaba. Lo guardado se recuerda (también en el teléfono) y se
// vuelve a poner hasta que el motor lo devuelve igual o más nuevo.
const DATOS_KEY = 'cancionero.datosLocales';
let DATOS_LOC = (() => { try { return JSON.parse(localStorage.getItem(DATOS_KEY)) || {}; } catch (e) { return {}; } })();
const fechaDatos = v => ((v && v.datosCambios) || [])[0]?.fecha || '';
function recordarDatos(id, v) { DATOS_LOC[id] = v; try { localStorage.setItem(DATOS_KEY, JSON.stringify(DATOS_LOC)); } catch (e) {} }
function ponerDatosLocales(songs) {
  let cambio = false;
  songs.forEach(s => { const v = DATOS_LOC[s.id]; if (!v) return;
    if (fechaDatos(s) >= fechaDatos(v)) { delete DATOS_LOC[s.id]; cambio = true; } else Object.assign(s, v); });
  if (cambio) try { localStorage.setItem(DATOS_KEY, JSON.stringify(DATOS_LOC)); } catch (e) {}
}
// Notas "Solo para mí" (v209): no vienen en la lista pública; con la cuenta se piden aparte (misNotas) y se ponen
// detrás del mismo ítem que en el motor. NOTAS_M = null hasta tenerlas: mientras, guardar no las borra (privOk).
const privDe = L => { const o = []; (L || []).forEach((x, i) => { if (x && x.priv) { let k = i - 1; while (k >= 0 && L[k].priv) k--; o.push({ pid: x.pid, nota: x.nota, priv: true, tras: k < 0 ? null : L[k].pid }); } }); return o; };
function ponerNotasMias() {
  if (!NOTAS_M || DEMO) return;
  SES.forEach(r => { const M = NOTAS_M[r.id]; if (!M) return;
    const L = (r.canciones || []).filter(x => !x.priv);
    M.forEach(n => { const j = n.tras == null ? 0 : L.findIndex(x => x.pid === n.tras) + 1; L.splice(j > 0 || n.tras == null ? j : L.length, 0, { pid: n.pid, nota: n.nota, priv: true }); });
    r.canciones = L; });
}
function pedirNotas() {
  if (DEMO || !ADMIN || !ds.misNotas || !navigator.onLine || Date.now() - NOTAS_T < 30000) return;
  NOTAS_T = Date.now(); const yo = ADMIN.email;
  // v226: van en el mismo pedido que la cuenta (datosCuenta); un motor sin 'notas' las pide aparte.
  const pedir = ds.cuenta ? datosCuenta().then(x => x.notas !== undefined ? x.notas : ds.misNotas(ADMIN.token)) : ds.misNotas(ADMIN.token);
  pedir.then(m => { if (!ADMIN || ADMIN.email !== yo) return; NOTAS_M = m || {}; ponerNotasMias();
    if (/^#\/reunion\/[^/]+$/.test(location.hash) && Object.keys(NOTAS_M).length) render(); }).catch(() => { NOTAS_T = 0; });
}
function aplicar(songs, reg, ses, pers) {
  if (!DEMO) { const i = ds._read('info', null); if (i) INFO.datosPend = i.datosPend; }   // v353: llega en la misma lectura (a=todo)
  FILAS_H.clear(); setTimeout(calentarFilas, 300);   // v257: filas de Canciones armadas con los datos anteriores (v258: y de nuevo de antemano)
  songs = songs.filter(s => !s.verDe);   // las versiones de la planilla se vuelven a armar abajo
  ponerDatosLocales(songs);
  if (songs.length) { songs.forEach(s => { NOMBRES_VISTOS[s.id] = TITULOS[s.id] || s.titulo; }); try { localStorage.setItem('cancionero.vistos', JSON.stringify(NOMBRES_VISTOS)); } catch (e) {} }
  songs.forEach(s => { if (TITULOS[s.id]) s.titulo = TITULOS[s.id]; s.oculta = OCULTAS.includes(s.id); });
  // Varias versiones en la planilla y un solo Word (05-12-2026, SPEC §0): cada versión es una fila más que abre ese Word,
  // con su intérprete y su tono original. El id "<id>~n" queda en la app: al motor y a las reuniones va el del Word (rid).
  const extra = [];
  songs.forEach(s => (s.versiones || []).forEach((v, k) => {
    // Si esa versión ya tiene su propio Word ("Este es mi deseo (Andrea)"), no se repite: ese Word toma los datos que le faltan.
    const ya = songs.filter(o => o !== s && claveT(o.titulo).startsWith(claveT(s.titulo.replace(VARIANTE, ''))) && v.interprete && claveT(interp(o)) === claveT(v.interprete));
    ya.forEach(o => Object.keys(v).forEach(c => { if (v[c] && !o[c]) o[c] = v[c]; }));
    if (!ya.length) extra.push({ ...s, ...v, id: s.id + '~' + (k + 1), verDe: s.id, verI: v.interprete, versiones: undefined, datosCambios: [], linkDe: undefined, interpreteDePlanilla: true });
  }));
  SONGS = prepare(songs.concat(extra));
  REG = reg; SES = ses; PERS = pers;
  ponerNotasMias(); pedirNotas();
  armarGrupos();
}
// Novedades del Inicio (v160): las manda el motor en cada canción ("nov": { tipo, f }), iguales para todos, de los
// últimos 3 días; la app muestra solo las de las últimas 48 h (v236: no tienen leído/no leído). La más nueva arriba.
// Sin revisar no cuenta (aparece recién al aprobarla).
// v358: varios Word de la misma versión (otro tono) son una sola entrada, la más nueva, y abre el mismo Word que la lista.
const novedades = () => { const lim = Date.now() - 48 * 36e5, vistos = new Set(), unaDe = s => GR[s.id] || s.id;
  return SONGS.filter(s => s.nov && !s.verDe && s.estado !== 'nueva' && Date.parse(s.nov.f) > lim).sort((a, b) => b.nov.f.localeCompare(a.nov.f))
    .filter(s => !vistos.has(unaDe(s)) && vistos.add(unaDe(s))).map(s => { const r = REP[s.id] && songBy(REP[s.id].id); return r && r !== s && !r.oculta ? { ...r, nov: s.nov } : s; }); };
// v336: cartel "Nueva" en Canciones: sin revisar o, ya en el cancionero, 48 h desde que entró (nov.d; corregirla no lo renueva).
const conCartel = s => s.estado === 'nueva' || !!s.nov && !s.verDe && s.nov.tipo === 'nueva' && Date.parse(s.nov.d || s.nov.f) > Date.now() - 48 * 36e5;
const cuandoNov = f => { const d = Math.round((new Date(isoOf(new Date()) + 'T00:00') - new Date(isoOf(new Date(f)) + 'T00:00')) / 864e5);
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'; };
// Avisos (v236): "hace 5 min", "hace 2 h" en el día; después como Novedades ("ayer", "hace 3 días").
const haceCuanto = f => { const m = Math.floor((Date.now() - Date.parse(f)) / 6e4);
  return m < 1 ? 'recién' : m < 60 ? 'hace ' + m + ' min' : m < 24 * 60 && cuandoNov(f) === 'hoy' ? 'hace ' + Math.floor(m / 60) + ' h' : cuandoNov(f); };

// ---------- Desplazamiento automático (fase 6, v193) ----------
// ▶ en los controles de la canción. 5 velocidades a mano (– / + en la pastilla de abajo), la última se recuerda por canción
// en el dispositivo. Tocar la pantalla pausa; ▶ sigue. Se detiene solo al final y al cambiar de pantalla (siguiente canción).
// Un requestAnimationFrame por cuadro con posición fraccionaria (sin saltos); el navegador lo frena con la pantalla oculta.
// v324: avanza según el tiempo real. Si un cuadro se atrasa, lo que falta (AUTO.debe, hasta 1 s) se recupera de a 100 ms por cuadro:
// ni pierde velocidad en un aparato lento ni salta más de 3,4 px. El tiempo con la app oculta no cuenta.
const VELS = [5, 10, 16, 24, 34];   // px por segundo (v314; hasta v313: 10, 16, 24, 34, 48)
const VEL_K = 'cancionero-autovel2';   // si cambia la escala, clave nueva: un nivel viejo es otra velocidad
try { localStorage.removeItem('cancionero-autovel'); } catch (e) {}
const AUTO = { on: false, vel: 2, id: '', raf: 0, t: 0, y: 0, debe: 0 };
const velesGuardadas = () => { try { return JSON.parse(localStorage.getItem(VEL_K) || '{}'); } catch (e) { return {}; } };
function autoPrender(id) {
  AUTO.h = location.hash;
  if (AUTO.id !== id) { AUTO.id = id; const v = velesGuardadas()[id]; AUTO.vel = v >= 0 && v < VELS.length ? v : 2; }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) scrollTo(0, 0);   // ya al final: arranca de arriba
  AUTO.on = true; AUTO.t = AUTO.debe = 0; AUTO.y = scrollY; autoPintar(); mantenerEncendida();
  const paso = t => { if (!AUTO.on) return;
    // v337, Pantalla libre: con el dedo moviendo la letra (y hasta que se frena) espera; después sigue desde ahí.
    if (LIBRE.dedo) { if (LIBRE.dedo < 2 || Math.abs(scrollY - LIBRE.y) >= 1) LIBRE.quieta = 0; else if (++LIBRE.quieta > 6) LIBRE.dedo = 0;
      LIBRE.y = AUTO.y = scrollY; AUTO.t = t; AUTO.raf = requestAnimationFrame(paso); return; }
    const max = document.documentElement.scrollHeight - innerHeight;
    if (Math.abs(scrollY - AUTO.y) > 2) AUTO.y = scrollY;   // la movieron (pedal AvPág, teclado): sigue desde ahí (v194)
    if (AUTO.t) { AUTO.debe = Math.min(AUTO.debe + t - AUTO.t, 1000); const ms = Math.min(AUTO.debe, 100); AUTO.debe -= ms; AUTO.y += VELS[AUTO.vel] * ms / 1000; scrollTo(0, AUTO.y); }
    AUTO.t = t;
    if (AUTO.y >= max) { autoParar(); return; }   // llegó al final (comparando con lo pedido: scrollY puede quedar medio px antes)
    AUTO.raf = requestAnimationFrame(paso); };
  AUTO.raf = requestAnimationFrame(paso);
}
function autoParar(quitar) {
  AUTO.on = false; cancelAnimationFrame(AUTO.raf); mantenerEncendida();
  if (quitar) AUTO.id = '';
  autoPintar(quitar);
}
function autoVel(d) {
  AUTO.vel = Math.max(0, Math.min(VELS.length - 1, AUTO.vel + d));
  const V = velesGuardadas(); V[AUTO.id] = AUTO.vel; try { localStorage.setItem(VEL_K, JSON.stringify(V)); } catch (e) {}
  autoPintar();
}
// Pastilla de abajo (fuera de #app: no se borra al redibujar la canción): – velocidad + y ▶ / ❚❚.
function autoPintar(quitar) {
  librePintar();
  const b = $('#auto'); if (b) { const on = !quitar && !!AUTO.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  let p = document.getElementById('autop');
  // v195: en una canción de reunión los controles van dentro de la barra de "Siguiente" (en lugar de "2 de 3"), sin tapar
  // letra. Fuera de una reunión, pastilla flotante, con espacio abajo para que no tape la última línea (v194).
  const nav = document.querySelector('.snav');
  document.body.classList.toggle('autoon', !quitar && !!AUTO.id && !nav);
  if (quitar || !AUTO.id) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'autop'; p.className = 'autop'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Desplazamiento automático');
    p.innerHTML = '<button type="button" data-av="-1" aria-label="Más lento">−</button><span aria-live="polite"></span><button type="button" data-av="1" aria-label="Más rápido">+</button><button type="button" data-ap class="ap"></button><button type="button" data-ax aria-label="Cerrar">✕</button>';
    p.querySelectorAll('[data-av]').forEach(x => x.onclick = () => autoVel(+x.dataset.av));
    p.querySelector('[data-ap]').onclick = () => AUTO.on ? autoParar() : autoPrender(AUTO.id);
    p.querySelector('[data-ax]').onclick = () => autoParar(true);
  }
  if (nav && p.parentNode !== nav) nav.insertBefore(p, nav.querySelector('.nx'));
  else if (!nav && p.parentNode !== document.body) document.body.append(p);
  p.classList.toggle('en-nav', !!nav);
  const sp = p.querySelector('span'); sp.textContent = nav ? String(AUTO.vel + 1) : 'Velocidad ' + (AUTO.vel + 1); sp.setAttribute('aria-label', 'Velocidad ' + (AUTO.vel + 1));
  p.querySelector('[data-av="-1"]').disabled = AUTO.vel === 0; p.querySelector('[data-av="1"]').disabled = AUTO.vel === VELS.length - 1;
  const a = p.querySelector('[data-ap]'); a.textContent = AUTO.on ? '❚❚' : '▶'; a.setAttribute('aria-label', AUTO.on ? 'Pausar' : 'Seguir');
}
// Tocar la pantalla (fuera de los botones del desplazamiento) pausa. Cambiar de pantalla lo apaga del todo.
document.addEventListener('pointerdown', e => { if (AUTO.on && !enLibre() && !e.target.closest('#autop, #auto')) autoParar(); }, true);
document.addEventListener('visibilitychange', () => { AUTO.t = AUTO.debe = 0; });   // al volver, sigue desde donde estaba
// (go() cambia la dirección sin hashchange: lo revisa render().)
const autoSalir = () => { if (AUTO.id && location.hash !== AUTO.h) autoParar(true); };

// ---------- Pantalla libre (v337) ----------
// Solo el título chico, la letra y el pie. Es una clase en <body> (tapa lo demás en css/app.css) y una "capa": el atrás la cierra.
// Donde el navegador deja (Android, PC), además pantalla completa: ahí el atrás sale de la pantalla completa sin tocar el historial, y se
// escucha con fullscreenchange. El iPhone solo la da a los videos: queda la barra de la hora.
// v342 (el Dueño): A− / A+ de este modo es de cada canción y de cada vista (m / c), en el aparato: { id: { m, c } }, px de más o de menos
// como P.adj. Sin uno propio, vale el de la vista normal, que desde acá no se cambia.
const TAM_K = 'cancionero-libretam';
const tamGuardados = () => { try { return JSON.parse(localStorage.getItem(TAM_K) || '{}'); } catch (e) { return {}; } };
const ajusteTam = modo => (enLibre() ? tamGuardados()[view.song?.id]?.[modo] : null) ?? (modo === 'm' ? P.adj : P.sadj);
function libreTam(v) { const T = tamGuardados(), id = view.song.id; T[id] = { ...T[id], [view.mode]: v }; try { localStorage.setItem(TAM_K, JSON.stringify(T)); } catch (e) {} }
const LIBRE = { sigue: false, dedo: 0, y: 0, quieta: 0, t: 0 };
/** Cambia lo de arriba sin que se mueva el renglón que se está leyendo. */
function libreCambiar(f) {
  const arriba = scrollY < 5, el = !arriba && $$('.lines .parte > *').find(x => x.getBoundingClientRect().bottom > 0), y = el && el.getBoundingClientRect().top;
  f(); if ($('.lines')) { TOPE = view.mode === 'm' ? fitSheet() : fitSinger(); anchorMixes(); marcarAncha(); }   // v342: el tamaño de este modo o el normal
  if (el) scrollBy(0, el.getBoundingClientRect().top - y); else scrollTo(0, 0);
  if (AUTO.on) AUTO.y = scrollY;
}
function libreEntrar() {
  // completa: junto con el modo y no al llegar la pantalla completa (un instante después), así el renglón que se lee no se corre.
  libreCambiar(() => { document.body.classList.add('libre'); document.body.classList.toggle('completa', !!document.documentElement.requestFullscreen); });
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => { if (!enLibre()) document.exitFullscreen(); }).catch(() => {});
  mantenerEncendida();
}
function libreSalir() {
  if (!enLibre()) return;
  libreCambiar(() => document.body.classList.remove('libre', 'completa'));
  LIBRE.sigue = false; LIBRE.dedo = 0; clearTimeout(LIBRE.t); document.getElementById('librec')?.remove();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  mantenerEncendida(); verVolver(); $('#libre')?.focus({ preventScroll: true, focusVisible: false });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) libreSalir(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && enLibre()) libreSalir(); });
// Un toque muestra 3 s A−, A+ y ▶/❚❚. En este modo el toque no hace otra cosa (ni diagrama del acorde ni variantes ni pie).
function librePintar() { const b = document.querySelector('#librec [data-lp]'); if (b) { b.textContent = AUTO.on ? '❚❚' : '▶'; b.setAttribute('aria-label', AUTO.on ? 'Pausar' : 'Desplazamiento automático'); }
  document.querySelectorAll('#librec [data-l]').forEach(x => { x.disabled = !!$('#' + x.dataset.l)?.disabled; }); }
function libreControles() {
  let c = document.getElementById('librec');
  if (!c) { c = document.createElement('div'); c.id = 'librec'; c.className = 'autop librec'; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Controles');
    c.innerHTML = '<button type="button" data-l="sm" aria-label="Achicar letra">A−</button><button type="button" data-l="bg" aria-label="Agrandar letra">A+</button><button type="button" data-lp class="ap"></button>';
    c.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) $('#' + b.dataset.l)?.click(); else if (AUTO.on) autoParar(); else autoPrender(view.song.id); librePintar(); };
    document.body.append(c); }
  librePintar(); clearTimeout(LIBRE.t); LIBRE.t = setTimeout(() => c.remove(), 3000);
}
document.addEventListener('click', e => { if (!enLibre() || !e.isTrusted || e.target.closest('.tsheetw, #toast')) return;
  libreControles(); if (!e.target.closest('#librec')) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('touchmove', () => { if (enLibre()) LIBRE.dedo = 1; }, { passive: true });
['touchend', 'touchcancel'].forEach(t => document.addEventListener(t, () => { if (LIBRE.dedo) { LIBRE.dedo = 2; LIBRE.quieta = 0; } }, { passive: true }));

// Pantalla siempre encendida (v157, Ajustes): pide al navegador que no apague la pantalla mientras la app esté a la vista.
// v193: también mientras corre el desplazamiento automático. v337: y en Pantalla libre.
let LOCK = null;
async function mantenerEncendida() {
  if (!('wakeLock' in navigator)) return;
  if (!(P.encendida || AUTO.on || enLibre()) || document.visibilityState !== 'visible') { if (LOCK) { LOCK.release().catch(() => {}); LOCK = null; } return; }
  if (!LOCK) try { LOCK = await navigator.wakeLock.request('screen'); LOCK.addEventListener('release', () => { LOCK = null; }); } catch (e) {}
}
document.addEventListener('visibilitychange', mantenerEncendida);   // al volver a la app el navegador lo soltó: se pide de nuevo
mantenerEncendida();

// Canción de una reunión (v157): deslizar o el pedal pasan a la anterior / siguiente, como los botones de abajo.
const enCancionReu = () => /^#\/reunion\/[^/]+\/\d+$/.test(location.hash) && !document.querySelector('.tsheetw:not(.cierra), .askf');
const pasar = d => { const b = $(d > 0 ? '#nx' : '#pv'); if (b) b.click(); };
// Pedal Bluetooth: se presenta como teclado. Flechas izquierda/derecha cambian de canción; AvPág/RePág bajan o suben
// una pantalla y, al llegar al final (o al principio), pasan a la siguiente (o a la anterior).
document.addEventListener('keydown', e => {
  if (!enCancionReu() || e.altKey || e.ctrlKey || e.metaKey) return;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a?.isContentEditable) return;
  const fin = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' && fin) { e.preventDefault(); pasar(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp' && scrollY <= 0) { e.preventDefault(); pasar(-1); }
});
// Deslizar de costado (no en lo que ya se desplaza de costado, como un renglón largo de acordes).
let TOQUE = null;
document.addEventListener('touchstart', e => { TOQUE = enCancionReu() && e.touches.length === 1 && !e.target.closest('#toast') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.target } : null; }, { passive: true });
document.addEventListener('touchend', e => {
  const t0 = TOQUE; TOQUE = null; if (!t0 || enLibre() && (t0.x < BORDE_GESTO || t0.x > innerWidth - BORDE_GESTO)) return;   // v337: el borde es del "atrás"
  const dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y;
  if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) / 2) return;
  for (let n = t0.t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && getComputedStyle(n).overflowX !== 'visible') return;
  pasar(dx < 0 ? 1 : -1);
}, { passive: true });
// v208: deslizar entre las 4 pantallas principales, en el orden de la barra de abajo. Solo en esas pantallas, sin hoja
// abierta; libres los bordes (volver de Android), solo gestos claramente horizontales y no sobre lo que se desplaza
// de costado. La pantalla acompaña al dedo; al soltar, si pasó un cuarto del ancho (o fue rápido) cambia; si no, vuelve.
const TAN20 = Math.tan(20 * Math.PI / 180), gestoHorizontal = (dx, dy) => Math.abs(dx) > 80 && Math.abs(dy || 0) <= Math.abs(dx) * TAN20;
const PANT = ['#/inicio', '#/canciones', '#/reuniones', '#/ajustes'], BORDE_GESTO = 28;
let PG = null;
const pantIdx = () => PANT.indexOf(location.hash || INICIO);
const desplazaCostado = t => { for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; return false; };
// v256: las dos pantallas a la vez, siguiendo el dedo. La que entra es la copia que quedó al dejarla (CAPA, en
// transition), en su posición guardada; la actual se mueve entera (título de Inicio y estado de Ajustes incluidos).
// Se mueven los hijos de #app y no #app: un transform en #app haría que los botones flotantes (fixed) se vayan con él.
// Al soltar termina en T.izq ms y la pantalla real se dibuja en el mismo cuadro en que se saca la copia (GESTO_FIN).
// (GESTO_FIN y GESTO_ANDA se declaran junto a FONDO: transition los lee desde el primer dibujo)
// Lo que se ve de cada pestaña fuera de #app también va en la copia: el título en Inicio y la barra de estado en Ajustes.
const capasActuales = () => { const sc = document.body.dataset.screen; return [...app.children, ...(sc === 'inicio' ? [document.querySelector('.top')] : []), ...(sc === 'ajustes' ? [statusEl] : [])]; };
// v258: solo se copia lo que se ve; lo de fuera de la pantalla queda como hueco del mismo alto (misma etiqueta y clase, sin
// contenido), así la copia tiene la misma altura y posición sin clonar las 300 filas de Canciones (medio segundo al salir).
function clonVisible(el) {
  if (el.getElementsByTagName('*').length <= 150) return el.cloneNode(true);
  const c = el.cloneNode(false);
  for (const x of el.childNodes) {
    if (x.nodeType !== 1) { c.append(x.cloneNode(true)); continue; }
    const r = x.getBoundingClientRect();
    if (r.bottom >= -innerHeight && r.top <= innerHeight * 2) { c.append(clonVisible(x)); continue; }
    const v = x.cloneNode(false); v.removeAttribute('id'); v.style.cssText = `height:${r.height}px;box-sizing:border-box;visibility:hidden;overflow:hidden`; c.append(v);
  }
  return c;
}
function capturarPant(h) {
  const m = clonVisible(app); m.removeAttribute('id'); m.removeAttribute('aria-live'); m.style.viewTransitionName = 'none';
  // v261: los id de adentro quedan: hay CSS por id (#pf, #adm, #mcbox…) y sin él la copia salía distinta (el campo del
  // nombre de Ajustes, más angosto). La copia va al final del body: buscar un id encuentra primero la pantalla real.
  for (const x of m.children) { x.style.transform = ''; x.style.transition = ''; }
  const sin = x => { x = x.cloneNode(true); x.removeAttribute('id'); x.style.transform = ''; x.style.transition = ''; return x; };
  CAPA[h] = { main: m, top: h === '#/inicio' ? sin(document.querySelector('.top')) : null, st: h === '#/ajustes' ? sin(statusEl) : null };
}
const TIT_PANT = { '#/canciones': 'Canciones', '#/reuniones': 'Reuniones', '#/ajustes': 'Ajustes' };
function panelPant(h) {
  const p = document.createElement('div'), w = document.createElement('div'), c = CAPA[h];
  p.className = 'swpane'; p.dataset.s = h.slice(2); p.setAttribute('aria-hidden', 'true'); p.inert = true; w.className = 'swin'; p.append(w);
  if (c) { if (c.top) w.append(c.top); w.append(c.main); if (c.st) w.append(c.st); }
  else w.innerHTML = h === '#/inicio' ? '<header class="top"><h1>Cancionero</h1></header><main style="view-transition-name:none"><div class="esq"><span class="esq-hero"><b></b><b></b><b></b></span></div></main>'
    : `<main style="view-transition-name:none"><h2 class="title">${TIT_PANT[h]}</h2>${ESQ_LISTA.replace('<span class="esq-back"></span><span class="esq-tit"></span>', '')}</main>`;
  document.body.append(p);
  w.scrollTop = SCROLLS[h] || 0; medidorPos('copia', w.scrollTop);   // medidor TEMPORAL (v262)
  return p;
}
// Mueve la pantalla actual a x y la vecina (si hay) a su lado; anim: con la animación corta del final.
function ponX(x, anim) {
  const t = anim && !reduced() ? `transform ${T.izq}ms ${EASE}` : 'none', tr = x ? `translateX(${x}px)` : '';
  for (const el of capasActuales()) { el.style.transition = t; el.style.transform = tr; }
  if (PG && PG.pane) { PG.pane.style.transition = t; PG.pane.style.transform = `translateX(${x + PG.lado * innerWidth}px)`; }
}
function quitarGesto(g) {
  for (const el of [...capasActuales(), document.querySelector('.top')]) { el.style.transition = ''; el.style.transform = ''; }   // .top también al dejar Inicio
  if (g && g.pane) g.pane.remove();
  GESTO_ANDA = false;
}
document.addEventListener('touchstart', e => {
  if (GESTO_ANDA) return;
  PG = null; const i = pantIdx(), t = e.touches[0];
  if (i < 0 || e.touches.length !== 1 || document.querySelector('.tsheetw:not(.cierra), .askf, .acwrap')) return;
  if (t.clientX < BORDE_GESTO || t.clientX > innerWidth - BORDE_GESTO) return;
  if (e.target.closest('input, textarea, select, [contenteditable], #tabbar, #toast') || desplazaCostado(e.target)) return;
  PG = { i, x: t.clientX, y: t.clientY, t0: Date.now(), dir: 0, dx: 0 };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!PG || GESTO_ANDA) return; const t = e.touches[0], dx = t.clientX - PG.x, dy = t.clientY - PG.y;
  if (!PG.dir) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; PG.dir = Math.abs(dy) <= Math.abs(dx) * TAN20 ? 1 : -1;
    // v262: deslizar de costado frena la lista donde está (corta cualquier impulso) y esa es la posición que se guarda al soltar.
    // (scrollTo a la misma posición a veces no hace nada y el impulso sigue: por eso 1 px y de vuelta).
    if (PG.dir > 0) { medidorPos('gesto'); PG.sy = scrollY; scrollTo(0, PG.sy + 1); scrollTo(0, PG.sy); } }
  if (PG.dir < 0) { PG = null; return; }
  const lado = dx < 0 ? 1 : -1, j = PG.i + lado, fuera = j < 0 || j >= PANT.length;
  if (PG.lado !== lado) { if (PG.pane) PG.pane.remove(); PG.pane = null; PG.lado = lado; if (!fuera && !reduced()) PG.pane = panelPant(PANT[j]); }
  PG.dx = dx; PG.dy = dy; if (!reduced()) ponX(fuera ? dx * .2 : dx);   // en los extremos, resistencia y vuelve
}, { passive: true });
const gestoRapido = (dx, dy, ms) => Math.abs(dx) > 40 && ms < 250 && Math.abs(dy || 0) <= Math.abs(dx) * TAN20;
const finGesto = () => {
  const g = PG; if (!g || g.dir !== 1 || GESTO_ANDA) { PG = null; return; }
  const j = g.i + (g.dx < 0 ? 1 : -1);
  // v226: solo un gesto claramente horizontal: más de 80 px y menos de 20° de inclinación (uno en diagonal al bajar la lista no cambia). v256: o rápido.
  if (j < 0 || j >= PANT.length || !(gestoHorizontal(g.dx, g.dy) || gestoRapido(g.dx, g.dy, Date.now() - g.t0))) {
    if (reduced() || !g.dx) { quitarGesto(g); PG = null; return; }
    GESTO_ANDA = true; ponX(0, true); setTimeout(() => { quitarGesto(g); PG = null; }, T.izq); return;
  }
  if (reduced()) { quitarGesto(g); PG = null; go(PANT[j]); return; }
  GESTO_ANDA = true; scrollTo(0, g.sy); ponX(-g.lado * innerWidth, true);   // v262: la misma posición que tocando la pestaña
  // v257: ir a Inicio desde otra pestaña es un "atrás" del historial y se dibuja después (popstate): la copia se saca
  // recién ahí, en el mismo cuadro (antes se sacaba al toque, se veía la vieja y otra animación: el "va y vuelve").
  setTimeout(() => { PG = null; GESTO_FIN = () => quitarGesto(g); scrollTo(0, g.sy); go(PANT[j]);
    if (GESTO_FIN) setTimeout(() => { if (GESTO_FIN) { GESTO_FIN(); GESTO_FIN = null; } }, 2000); }, T.izq);
};
document.addEventListener('touchend', finGesto, { passive: true });
document.addEventListener('touchcancel', () => { const g = PG; if (g) { PG = null; quitarGesto(g); } }, { passive: true });

// Primera carga sin nada guardado: la forma de la pantalla en gris mientras llegan los datos. index.html ya trae la del
// Inicio; en una lista (al recargar ahí) se pone la de la lista.
const ESQ_LISTA = `<div class="esq" aria-busy="true" aria-label="Cargando"><span class="esq-back"></span><span class="esq-tit"></span><span class="esq-buscar"></span>${'<span class="esq-fila"><i></i><i></i><b></b></span>'.repeat(9)}</div>`;
/** Devuelve true si mostró lo guardado (y hay que pedir lo nuevo por detrás). */
async function load(force) {
  NUEVOS = null; CARGA++; FALTA = ds.cambio = false;
  const g = !force && !DEMO && ds.guardado ? ds.guardado() : null;
  if (g) { aplicar(g.canciones, g.historial, g.reuniones, g.personas); return true; }
  if (CARGA === 1 && /^#\/(canciones|reuniones|historial)$/.test(location.hash)) app.innerHTML = ESQ_LISTA;
  aplicar(...await traer(force));
  return false;
}

// Datos nuevos que llegaron por detrás. Se descartan si mientras tanto se guardó algo (lo de la pantalla es más nuevo).
// También se descartan si mientras tanto se tocó "Actualizar" (CARGA cambia): lo de esa carga es más nuevo.
// FALTA (v359): llegó algo nuevo al teléfono que la pantalla todavía no tiene (la respuesta se descartó). Sin esto, la lectura siguiente venía
// "igual a lo guardado" y Actualizar no cambiaba nada hasta volver a abrir la app.
let NUEVOS = null, MANTENER = null, CARGA = 0, FALTA = false;
async function porDetras(fresco) {
  // ds.cambio se pone en false en load(), antes de mostrar lo guardado: si el pedido que salió antes (info) ya trajo
  // algo distinto, cuenta igual (v188).
  const n = ds.escrituras, c = CARGA;
  let d; try { d = await traer(fresco); } catch (e) { paintStatus(); return; }
  paintStatus();
  FALTA = FALTA || ds.cambio;
  if (!FALTA || ds.escrituras !== n || CARGA !== c) return;
  NUEVOS = { d, n }; redibujar();
}
/** Pasa los datos nuevos a la app. Fuera de render(), solo si no hay nada a medio hacer en la pantalla. */
function aplicarNuevos(enRender) {
  if (!NUEVOS) return false;
  if (ds.escrituras !== NUEVOS.n) { NUEVOS = null; return false; }
  if (!enRender && ocupada()) return false;
  aplicar(...NUEVOS.d); NUEVOS = null; FALTA = false; return true;
}
// A medio hacer: escribiendo, con una hoja o pregunta abierta, editando (reunión, partes, acordes),
// guardando o con la copia para imprimir (Ajustes no: v224, ahí los cambios y sugerencias entran al llegar). Ahí se espera: los datos nuevos entran al salir o al cerrar la hoja.
const ocupada = () => { const a = document.activeElement;
  return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!document.querySelector('.tsheetw:not(.cierra) .tsheet, :not(.cierra) > .askf:not(.cgpend)')
    || !!ED && edDe(location.hash) || location.hash === '#/reuniones/nueva' || !!view.editAc || !!$('#gbtn > *')   // v305: Google abierto desde Ajustes: redibujar cortaría el ingreso
    || document.body.classList.contains('pcopia')
    || !!document.querySelector('#pfg:not([hidden]), #iopc:not([hidden])'); };   // v225: Mi perfil a medio editar
/** v359: para no recargar sola al abrir: algo escrito, a medio editar, una ventana o un menú abiertos, o el dedo en la pantalla. */
let DEDO = false; for (const x of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(x, () => { DEDO = x === 'pointerdown'; }, { capture: true, passive: true });
const enUso = () => DEDO || ocupada() || campoSucio() || cargaSucia() || corrigeSucio() || edSucio() || !!(NUEVA && NUEVA.cambios()) || !!cerrarPop
  || /^#\/cancion\/[^/]+\/[cm]/.test(location.hash) && !!view.song && view.shift !== shOrig(view.song)   // el tono cambiado a mano no se guarda
  || /\/(nueva|cargar|corregir|completar|editar)\b/.test(location.hash) || [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].some(e => e.getClientRects().length);
const claveVista = (s, ctx) => ctx ? (ctx.item.pid || ctx.item.id || '') + '|' + ctx.item.tono : s.id;
// v225: Ajustes recibe datos nuevos al llegar; se conservan las secciones abiertas y lo escrito (por orden en la pantalla).
function estadoPantalla() {
  const D = [...app.querySelectorAll('details')].map(d => d.open), C = [...app.querySelectorAll('input, textarea, select')].map(e => [e.id || e.name, e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value]);
  return () => {
    const d = app.querySelectorAll('details'); if (d.length === D.length) d.forEach((x, i) => x.open = D[i]);
    const c = app.querySelectorAll('input, textarea, select'); if (c.length === C.length) c.forEach((x, i) => { if ((x.id || x.name) !== C[i][0]) return; if (x.type === 'checkbox' || x.type === 'radio') x.checked = C[i][1]; else x.value = C[i][1]; });
  };
}
function redibujar() {
  const F = firmas();   // lo que se ve antes (se compara después de redibujar)
  if (!aplicarNuevos(false)) return;
  const y = scrollY;
  if (view.song && /^#\/(cancion|reunion)\/[^/]+\/[^/]+$/.test(location.hash)) MANTENER = { hash: location.hash, k: claveVista(view.song, view.ctx), shift: view.shift };
  const est = /^#\/ajustes/.test(location.hash) ? estadoPantalla() : null;
  pantalla(); MANTENER = null;
  if (est) est();
  scrollTo(0, y);
  resaltarCambios(F);
}
// Safari en iPhone solo muestra :active (botones que se achican al tocarlos) si la página escucha touchstart.
document.addEventListener('touchstart', () => {}, { passive: true });
// Si quedaron datos esperando, entran apenas se termina lo que se estaba haciendo.
document.addEventListener('focusout', () => setTimeout(() => NUEVOS && redibujar(), 0));
document.addEventListener('click', () => setTimeout(() => NUEVOS && redibujar(), 60));

// Nombre de la iglesia en el encabezado: el guardado en el teléfono al instante y el del motor en paralelo con la carga
// (SPEC §0, 30-11-2026: sin nombre fijo en index.html, que mostraba "IBSI MAS" hasta que respondía el motor).
// Pase a estable: la alpha no dice nada arriba del título; la beta, que es la beta.
const ponerIglesia = n => { const c = document.querySelector('.church'); if (c && n && CONFIG.entorno !== 'estable') c.textContent = window.PREFIJO ? 'Versión beta' : 'Alabanza · ' + n; };
if (ds.info) {
  try { INFO = ds._read('info', {}) || {}; } catch (e) { INFO = {}; }
  ponerIglesia(INFO.nombre);
  ds.info(esRecarga()).then(i => { INFO = i || {}; ponerIglesia(INFO.nombre); }).catch(() => {});
}

(async () => {
  let guardado;
  try { guardado = await load(); }
  catch (e) { app.innerHTML = `<p class="err">${/^Sin conexión/.test(e.message) ? /*1r E*/'Sin conexión: revisala y recargá' : esc(e.message) + ' Revisá la conexión y recargá la página.'}</p>`; return; }
  const habia = guardado;
  // Desde una notificación, a una reunión que no está en lo guardado (recién creada o cambiada): se esperan los datos nuevos.
  if (guardado && ABRIR_R && !sesBy(ABRIR_R)) { try { aplicar(...await traer()); guardado = false; } catch (e) {} }
  navInit(); SEG_ABRE = location.hash.replace(/^(#\/reunion\/[^/]+)\/editar.*/, '$1'); paintStatus(); render(); prepararNota(habia);
  // v359: después de aplicarse sola una versión chica, a la misma altura de la pantalla.
  try { const [h, y] = JSON.parse(sessionStorage.getItem('cancionero.y')) || []; sessionStorage.removeItem('cancionero.y'); if (h === location.hash) scrollTo(0, y); } catch (e) {}
  // F5 (v188): primero lo normal (rápido) y después lo último del motor sin su caché (fresco, tarda más).
  // F5 (v192): un solo pedido fresco, que ya es rápido (el motor relee la planilla solo si cambió); mientras, "Actualizando…".
  if (guardado) actualizando(porDetras(esRecarga()));
  // Sesión guardada de antes de los roles (v96): se pide el rol por detrás, así ✎ y lo de admin quedan bien.
  if (ADMIN && !ADMIN.rol && !DEMO) pedirRol().catch(() => {});
  if ('serviceWorker' in navigator) {
    // Notificación tocada con la app abierta o en segundo plano (v187): sw.js avisa y se va a la reunión sin recargar.
    navigator.serviceWorker.addEventListener('message', async e => {
      if (e.data && e.data.abrirRevisiones) { go('#/ajustes/revisiones'); return; }
      if (e.data && e.data.abrirAvisos) { AVISOS_IR = true; if (location.hash === '#/ajustes/avisos') avisosDuenio(); else go('#/ajustes/avisos'); return; }   // v332
      if (e.data && e.data.aviso) { toast(e.data.aviso); porDetras().catch(() => {}); return; }   // v336: "X fue aprobada…" con la app abierta
      const rid = e.data && e.data.abrirReunion; if (!rid) return;
      if (e.data.banda) BANDA_IR = rid;   // v282
      if (!sesBy(rid)) { try { aplicar(...await traer()); } catch (x) {} }
      desdeInicio(''); go(destinoAviso(rid));
    });
    // Versión nueva (v224): no se recarga sola, salvo una chica al abrir (v357, en llego). El sw.js nuevo queda esperando y se aplica en la próxima apertura (con la app
    // cerrada del todo) o al tocar "Actualizar": recién ahí toma el control y la página se recarga en la misma pantalla.
    // v349: el aviso sale solo si la versión abierta es anterior a la última grande (GRANDE, sw.js); una chica espera callada.
    let pedida = false;
    navigator.serviceWorker.addEventListener('controllerchange', async () => {
      if (!pedida) return; const sola = pedida === 'sola'; pedida = false;
      if (sola && !await libre()) return;   // v359: tardó en activarse y ya se está usando: no se recarga, entra en la próxima apertura
      await sinVuelo();   // v248: lo que se está mandando (Guardando…, publicar, borradores, datos)
      if (sola) try { sessionStorage.setItem('cancionero.y', JSON.stringify([location.hash, scrollY])); } catch (e) {}
      location.reload();
    });
    // v359: espera, dentro de los primeros 20 s de abrir la app, a que no haya nada a medio hacer y a que la página y las letras terminen de cargar: si le
    // piden un archivo al sw.js viejo justo cuando Chrome lo apaga para pasar al nuevo, vuelve a arrancar y el cambio queda trabado medio minuto o más.
    const quieta = () => document.readyState === 'complete' && document.fonts.status === 'loaded' && performance.getEntriesByType('resource').every(r => r.responseEnd < performance.now() - 500);
    const libre = async () => { while (performance.now() < 20000) { if (quieta() && !ds.vuelo && !enUso()) return true; await new Promise(ok => setTimeout(ok, 250)); } return false; };
    const llego = async w => {
      const [g, v] = await Promise.all([pedirSW(w, 'grande', 2000), versionApp()]); if (w.state === 'redundant') return;   // la reemplazó otra más nueva
      const chica = g !== null && numV(v) >= g; avisarNueva(w, chica);
      // v359 (antes v357): una chica que termina de bajar en los primeros 20 s de abrir la app se aplica ya, en la misma pantalla y una sola vez
      // (después es una recarga), aunque se haya tocado; nunca con algo a medio hacer. Si en esos 20 s no se pudo, queda para la próxima apertura.
      if (!chica || esRecarga()) return;
      if (await libre() && INSTALAR) INSTALAR('sola');
    };
    const avisarNueva = (w, chica) => { VER_NUEVA = chica ? null : () => avisarNueva(w);
      const t = document.getElementById('toast');
      if (!chica) { verToast(t, '', 0); t.innerHTML = '<p>Hay una nueva versión disponible</p><div class="cbtn"><button type="button" class="tok neutro">Ahora no</button><button type="button" class="tac primary">Actualizar</button></div>';   // v350
        t.querySelector('.tok').onclick = cerrarToast; t.dataset.ver = '1'; ubicarToast(); }
      const activar = como => { VER_NUEVA = INSTALAR = null; t.hidden = true; pedida = como; w.postMessage('activar'); };
      INSTALAR = como => { como = como === 'sola' ? como : true; const reu = edSucio() ? ED.guarda : NUEVA && NUEVA.cambios() ? NUEVA : null, corr = corrigeSucio(), carga = !corr && cargaSucia();
        if (!reu && !corr && !carga && !campoSucio()) return activar(como);
        if (document.querySelector('#cs-t')) return;
        t.hidden = true;   // el cartel taparía los botones; vuelve si sigue editando
        preguntarHoja('Tenés cambios sin guardar', 'Seguir editando', 'Actualizar igual', () => (reu ? reu.paso() : corr ? asegurarCorrige() : !carga || asegurarCarga()) ? activar(true) : toastError(`No se pudo guardar el borrador: guardá la ${reu ? 'reunión' : 'canción'} antes de actualizar.`), () => VER_NUEVA?.()); };
      if (!chica) t.querySelector('.tac').onclick = INSTALAR;
    };
    const vigilar = reg => {
      if (reg.waiting && navigator.serviceWorker.controller) llego(reg.waiting);
      const vistas = new WeakSet(), baja = w => { if (!w || vistas.has(w)) return; vistas.add(w);
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) llego(w); }); };
      baja(reg.installing);   // v357: la descarga ya había empezado (la pide también el navegador al abrir): antes no se enteraba
      reg.addEventListener('updatefound', () => baja(reg.installing));
    };
    navigator.serviceWorker.register('sw.js').then(reg => {
      SWREG = reg; vigilar(reg); reg.update().catch(() => {});   // v357: buscar ya, sin esperar a que lo haga el navegador
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
