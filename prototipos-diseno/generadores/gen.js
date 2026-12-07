// Genera los 3 prototipos con el mismo contenido real (data/songs.json + js/demo.js) y estilos distintos.
const fs = require('fs'), path = require('path');
const OUT = process.argv[2];
const songs = require(path.join(OUT, '..', 'data', 'songs.json'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Canción: A ti me rindo, tono original F, partes Verso I, Verso II y Coro con dinámicas de la reunión ej-guia.
const LETRA = [
  { sec: 'Verso 1', din: 'La intro arranca solo piano' },
  [['Dm', 'Ante ti postrado, '], ['F', 'estoy aquí']],
  [['', 'Te rindo mi '], ['C', 'ser, te rindo mi '], ['Bb', 'ser']],
  { sec: 'Verso 2' },
  [['Dm', 'Con tu amor, atráe'], ['F', 'me Señor']],
  [['', 'Vengo a tus '], ['C', 'pies, vengo '], ['Bb', 'a tus pies']],
  { sec: 'Coro 1', din: 'Solo batería y voz' },
  [['', 'A ti '], ['Dm', 'me rindo, a ti me '], ['F', 'rindo']],
  [['', 'Te quiero '], ['Gm', 'conocer, más de ti '], ['Bb', 'conocer']],
  { sec: 'Interludio' },
  [['Bb   F   C   Gm   Dm   C', ' ']],
];
const letraHTML = LETRA.map(l => {
  if (!Array.isArray(l)) return `<div class="sec"><span class="sec-n">${l.sec}</span>${l.din ? `<span class="din">${l.din}</span>` : ''}</div>`;
  return `<div class="ln">${l.map(([c, t]) => `<span class="sg"><b class="ch">${c || '&nbsp;'}</b><span class="ly">${esc(t) || '&nbsp;'}</span></span>`).join('')}</div>`;
}).join('');

const lista = songs.slice().sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
const REUNION = [
  { nota: 'Bienvenida y oración' },
  { id: 'a-ti-me-rindo', tono: 'G', quien: 'Raquel', din: 'Final solo piano y voz' },
  { nota: 'Lectura: Juan 3:16', det: 'Se lee Juan 3:16 y se habla del amor de Dios. Raquel invita a orar en parejas antes de la siguiente canción.' },
  { nota: 'Se ora' },
  { id: 'alaba', tono: 'G', quien: 'Camilo', din: 'Arranca toda la banda' },
  { nota: 'Versículo y ministración mientras arranca la siguiente' },
  { id: 'tumbas-a-jardines', tono: 'C', quien: 'Camilo' },
];
const by = id => songs.find(s => s.id === id);
const PROX = REUNION.filter(x => x.id).map(x => by(x.id));

function page(d) {
  const I = d.icons;
  let n = 0;
  const reunionHTML = REUNION.map(x => x.nota
    ? `<li class="nota"><span class="nota-i">${I.note}</span><div><div class="nota-t">${x.nota}</div>${x.det ? `<div class="nota-d">${x.det}</div>` : ''}</div></li>`
    : `<li class="rs"><span class="rs-n">${++n}</span><div class="rs-b"><div class="rs-t">${by(x.id).titulo}</div><div class="rs-m">Dirige ${x.quien}${x.din ? ` · <em>${x.din}</em>` : ''}</div></div><span class="key">${x.tono}</span></li>`).join('');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cancionero · ${d.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${d.fonts}" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:${d.desk};font-family:${d.body};padding:32px 24px 48px;color:${d.deskInk}}
.hd{max-width:1620px;margin:0 auto 24px}.hd h1{font:600 22px/1.2 ${d.body}}.hd p{opacity:.85;font-size:14px;margin-top:4px}.hd a{color:inherit}
.row{display:flex;gap:28px;overflow-x:auto;justify-content:center;flex-wrap:wrap}
.ph{width:375px;height:780px;flex:none;overflow:hidden;position:relative;border-radius:28px;box-shadow:0 20px 50px rgba(0,0,0,.25)}
.cap{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.85;margin-bottom:8px}
svg{width:22px;height:22px;flex:none}
ul{list-style:none}
.sg{display:inline-flex;flex-direction:column;vertical-align:top;white-space:pre}
.ln{margin-bottom:6px}
${d.css}
</style></head><body>
<div class="hd"><h1>${d.name}</h1><p>${d.line} · <a href="index.html">volver al índice</a></p></div>
<div class="row">

<section><div class="cap">1 · Inicio</div><div class="ph s-home">
  <header class="top"><div class="brand">Cancionero</div><button class="ib" aria-label="Ajustes">${I.gear}</button></header>
  <nav class="doors">
    <a class="door"><span class="door-i">${I.music}</span><span class="door-t">Canciones</span><span class="door-s">12 canciones</span></a>
    <a class="door"><span class="door-i">${I.cal}</span><span class="door-t">Reuniones</span><span class="door-s">2 próximas</span></a>
  </nav>
  <div class="next">
    <div class="next-k"><span class="tag">Próxima</span><span>13-12-2026</span></div>
    <div class="next-t">Domingo 13-12-2026</div>
    <div class="next-d">Dirige Raquel</div>
    <ol class="next-l">${PROX.map((s, i) => `<li><span class="key">${REUNION.filter(x => x.id)[i].tono}</span>${s.titulo}</li>`).join('')}</ol>
    <button class="btn">Abrir la reunión ${I.arrow}</button>
  </div>
</div></section>

<section><div class="cap">2 · Canciones</div><div class="ph s-list">
  <header class="top"><button class="ib" aria-label="Volver">${I.back}</button><div class="ttl">Canciones</div><span class="cnt">12</span></header>
  <label class="search">${I.search}<input placeholder="Buscar por nombre, intérprete o tono" value=""></label>
  <ul class="songs">${lista.map(s => `<li><div class="sb"><div class="st">${s.titulo}</div><div class="sa">${s.interprete}</div></div><span class="key">${s.tono}</span></li>`).join('')}</ul>
</div></section>

<section><div class="cap">3 · Canción · modo Músico</div><div class="ph s-song">
  <header class="top"><button class="ib" aria-label="Volver">${I.back}</button><div class="ttl-w"><div class="ttl">A ti me rindo</div><div class="sub">Hillsong · original F</div></div><button class="ib" aria-label="Modo">${I.mode}</button></header>
  <div class="ctl">
    <div class="grp"><span class="gl">Tono</span><button class="cb">${I.minus}</button><span class="cv">F</span><button class="cb">${I.plus}</button></div>
    <div class="grp"><span class="gl">Tamaño</span><button class="cb sm">A</button><button class="cb lg">A</button></div>
  </div>
  <article class="sheet">${letraHTML}</article>
</div></section>

<section><div class="cap">4 · Reunión</div><div class="ph s-meet">
  <header class="top"><button class="ib" aria-label="Volver">${I.back}</button><div class="ttl-w"><div class="ttl">Domingo 13-12-2026</div><div class="sub">Dirige Raquel · 3 canciones</div></div></header>
  <ul class="meet">${reunionHTML}</ul>
</div></section>

</div></body></html>`;
}

// Íconos: un juego por dirección (trazo, forma y grosor distintos).
const stroke = (w, cap) => p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="${cap === 'square' ? 'miter' : 'round'}">${p}</svg>`;
const fill = p => `<svg viewBox="0 0 24 24" fill="currentColor">${p}</svg>`;
const P = {
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  cal: '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>', minus: '<path d="M6 12h12"/>', plus: '<path d="M12 6v12M6 12h12"/>',
  mode: '<path d="M4 7h10M4 12h16M4 17h7"/>', note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M9 9h6M9 13h4"/>',
};
const set = f => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, f(v)]));

const D = [
{
  file: 'atril.html', name: 'Atril', line: 'Escenario a oscuras: negro cálido, acordes en ámbar monoespaciado, todo pensado para la luz de un monitor',
  fonts: 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@600;800&display=swap',
  fontsTxt: 'Atkinson Hyperlegible (letra y UI) · JetBrains Mono (acordes, tonos)',
  colors: '#121010 fondo · #1d1a17 superficie · #ede6da texto · #ffb547 acorde · #ff6b4a partes · #8f877c secundario',
  desk: '#0a0909', deskInk: '#ede6da', body: "'Atkinson Hyperlegible',sans-serif",
  icons: set(stroke(2, 'square')),
  css: `
.ph{background:#121010;color:#ede6da;border:1px solid #2a2622}
.top{display:flex;align-items:center;gap:10px;padding:18px 16px 12px}
.brand{font:800 15px 'JetBrains Mono',monospace;letter-spacing:.2em;text-transform:uppercase;color:#ffb547;flex:1}
.ib{background:none;border:1.5px solid #3a342e;color:#ede6da;width:44px;height:44px;display:grid;place-items:center;border-radius:4px}
.ttl-w{flex:1;min-width:0}.ttl{font:700 20px/1.2 'Atkinson Hyperlegible';flex:1}.sub,.cnt{color:#8f877c;font-size:13px}
.cnt{font:600 13px 'JetBrains Mono'}
.key{font:800 15px 'JetBrains Mono',monospace;color:#ffb547;min-width:44px;text-align:center;padding:6px 0;border:1.5px solid #4a3a20;border-radius:4px}
.doors{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:#2a2622;margin:6px 16px;border:1px solid #2a2622}
.door{background:#1d1a17;padding:18px 14px;display:flex;flex-direction:column;gap:4px;color:#ede6da}
.door-i{color:#ffb547;margin-bottom:22px}.door-t{font-weight:700;font-size:19px}.door-s{color:#8f877c;font:600 12px 'JetBrains Mono'}
.next{margin:18px 16px;border-left:4px solid #ffb547;padding:4px 0 4px 16px}
.next-k{display:flex;justify-content:space-between;font:600 12px 'JetBrains Mono';color:#8f877c;text-transform:uppercase;letter-spacing:.1em}
.tag{color:#ff6b4a}.next-t{font-size:26px;font-weight:700;margin-top:10px}.next-d{color:#8f877c;margin:2px 0 14px}
.next-l li{display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid #2a2622;font-size:17px}
.btn{margin-top:16px;width:100%;height:52px;background:#ffb547;color:#121010;border:0;border-radius:4px;font:700 16px 'Atkinson Hyperlegible';display:flex;align-items:center;justify-content:center;gap:8px}
.search{display:flex;align-items:center;gap:10px;margin:0 16px 8px;height:52px;padding:0 14px;background:#1d1a17;border:1.5px solid #3a342e;border-radius:4px;color:#8f877c}
.search input{background:none;border:0;color:#ede6da;font:16px 'Atkinson Hyperlegible';flex:1;outline:0}
.songs li{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #221f1b}
.sb{flex:1;min-width:0}.st{font-weight:700;font-size:17px}.sa{color:#8f877c;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctl{display:flex;justify-content:space-between;padding:8px 16px 12px;border-bottom:1px solid #2a2622}
.grp{display:flex;align-items:center;gap:6px}.gl{font:600 11px 'JetBrains Mono';text-transform:uppercase;color:#8f877c;margin-right:4px}
.cb{width:44px;height:44px;background:#1d1a17;border:1.5px solid #3a342e;color:#ede6da;border-radius:4px;display:grid;place-items:center;font-weight:700}
.cb.sm{font-size:13px}.cb.lg{font-size:20px}.cv{font:800 20px 'JetBrains Mono';color:#ffb547;width:36px;text-align:center}
.sheet{padding:14px 16px;font-size:21px;line-height:1.25}
.ch{font:800 19px 'JetBrains Mono',monospace;color:#ffb547;margin-bottom:1px}
.sec{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:18px 0 8px}
.sec-n{font:800 13px 'JetBrains Mono';text-transform:uppercase;letter-spacing:.12em;color:#ff6b4a}
.din{font-size:14px;color:#121010;background:#ede6da;padding:2px 8px;border-radius:2px;font-weight:700}
.meet{padding:4px 16px}
.rs{display:flex;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid #2a2622}
.rs-n{font:800 26px 'JetBrains Mono';color:#7a7065;width:26px}.rs-b{flex:1}.rs-t{font-weight:700;font-size:19px}.rs-m{color:#8f877c;font-size:13px}
.rs-m em{color:#ff6b4a;font-style:normal}
.nota{display:flex;gap:10px;padding:10px 0 10px 38px;color:#8f877c;font-size:14px}.nota svg{width:18px;height:18px}
.nota-t{color:#ede6da}.nota-d{margin-top:3px;font-size:13px;line-height:1.4}`,
},
{
  file: 'himnario.html', name: 'Himnario', line: 'Libro impreso sobre el atril: papel, serif de lectura, acordes como rúbricas rojas y sin tarjetas',
  fonts: 'https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600;7..72,800&family=Literata:ital,opsz,wght@1,7..72,400&family=IBM+Plex+Sans+Condensed:wght@600;700&display=swap',
  fontsTxt: 'Literata (títulos y letra) · IBM Plex Sans Condensed (acordes y rótulos)',
  colors: '#f4ede0 papel · #1f1a14 tinta · #a3241a rúbrica (acordes) · #6d6253 secundario · #d9cdb8 filetes',
  desk: '#d9cdb8', deskInk: '#1f1a14', body: "'Literata',Georgia,serif",
  icons: set(stroke(1.4, 'round')),
  css: `
.ph{background:#f4ede0;color:#1f1a14;border-radius:6px}
.top{display:flex;align-items:center;gap:10px;padding:20px 22px 12px;border-bottom:1px solid #1f1a14;margin:0 0 0}
.brand{font:800 32px/1 'Literata';letter-spacing:-.02em;flex:1}
.ib{background:none;border:0;color:#1f1a14;width:44px;height:44px;display:grid;place-items:center;margin-left:-10px}
.ttl-w{flex:1}.ttl{font:800 22px/1.15 'Literata';flex:1}.sub{font-style:italic;color:#6d6253;font-size:14px}
.cnt{font:700 13px 'IBM Plex Sans Condensed';color:#6d6253}
.key{font:700 16px 'IBM Plex Sans Condensed';color:#a3241a;min-width:30px;text-align:right}
.doors{display:flex;flex-direction:column;margin:0 22px}
.door{display:grid;grid-template-columns:30px 1fr auto;align-items:baseline;gap:10px;padding:18px 0;border-bottom:1px solid #d9cdb8;color:#1f1a14}
.door-i{color:#a3241a;align-self:center}.door-t{font:600 26px 'Literata'}.door-s{font-style:italic;color:#6d6253;font-size:14px}
.next{margin:26px 22px}
.next-k{display:flex;justify-content:space-between;font:700 12px 'IBM Plex Sans Condensed';letter-spacing:.14em;text-transform:uppercase;color:#a3241a}
.tag{}.next-t{font:800 28px/1.1 'Literata';margin:8px 0 2px}.next-d{font-style:italic;color:#6d6253;margin-bottom:12px}
.next-l{counter-reset:c}.next-l li{display:flex;gap:12px;align-items:baseline;padding:6px 0;font-size:18px;border-top:1px dotted #c7b99f}
.next-l .key{order:2;margin-left:auto}
.btn{margin-top:18px;background:none;border:0;border-bottom:2px solid #a3241a;color:#a3241a;font:700 15px 'IBM Plex Sans Condensed';letter-spacing:.08em;text-transform:uppercase;padding:6px 0;display:inline-flex;gap:8px;align-items:center}
.search{display:flex;align-items:center;gap:10px;margin:14px 22px 6px;padding:10px 0;border-bottom:2px solid #1f1a14;color:#6d6253}
.search input{background:none;border:0;font:italic 17px 'Literata';flex:1;outline:0;color:#1f1a14}
.songs{margin:0 22px}.songs li{display:flex;align-items:baseline;gap:10px;padding:11px 0;border-bottom:1px solid #e3d8c4}
.sb{flex:1;min-width:0}.st{font:600 18px 'Literata'}.sa{font-style:italic;color:#6d6253;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctl{display:flex;justify-content:space-between;align-items:center;padding:10px 22px;border-bottom:1px solid #d9cdb8}
.grp{display:flex;align-items:center;gap:2px}.gl{font:700 11px 'IBM Plex Sans Condensed';letter-spacing:.14em;text-transform:uppercase;color:#6d6253;margin-right:6px}
.cb{width:44px;height:44px;background:none;border:1px solid #c7b99f;border-radius:50%;color:#1f1a14;display:grid;place-items:center;font-family:'Literata'}
.cb.sm{font-size:13px}.cb.lg{font-size:21px}.cv{font:700 22px 'IBM Plex Sans Condensed';color:#a3241a;width:34px;text-align:center}
.sheet{padding:10px 22px;font:400 21px/1.3 'Literata'}
.ch{font:700 17px 'IBM Plex Sans Condensed';color:#a3241a;letter-spacing:.02em}
.sec{margin:20px 0 6px;display:flex;flex-direction:column;gap:2px}
.sec-n{font:italic 600 17px 'Literata';color:#1f1a14}.sec-n::before{content:'— '}
.din{font:700 12px 'IBM Plex Sans Condensed';letter-spacing:.1em;text-transform:uppercase;color:#a3241a}
.din::before{content:'¶ '}
.meet{margin:6px 22px}
.rs{display:flex;align-items:baseline;gap:12px;padding:12px 0;border-top:1px solid #1f1a14}
.rs-n{font:800 15px 'Literata';color:#a3241a;width:16px}.rs-b{flex:1}.rs-t{font:800 21px/1.15 'Literata'}.rs-m{font-size:14px;color:#6d6253}
.rs-m em{color:#a3241a}
.nota{display:flex;gap:8px;padding:8px 0 10px 28px;font-style:italic;color:#4d4438;font-size:15px}
.nota-i{display:none}.nota-d{font-size:14px;color:#6d6253;margin-top:2px;line-height:1.45}`,
},
{
  file: 'senal.html', name: 'Señal', line: 'Cartelería de alto contraste: bloques planos, tipografía condensada enorme y un amarillo de señal para los acordes',
  fonts: 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500;62..125,700;62..125,900&display=swap',
  fontsTxt: 'Archivo (ancho variable: condensada 900 para títulos y acordes, normal 500 para letra)',
  colors: '#ffffff fondo · #0b0b0b negro · #ffe500 señal · #0047ff azul (dinámicas) · #6b6b6b secundario',
  desk: '#ffe500', deskInk: '#0b0b0b', body: "'Archivo',sans-serif",
  icons: set(stroke(3, 'butt')),
  css: `
.ph{background:#fff;color:#0b0b0b;border:3px solid #0b0b0b;border-radius:0;box-shadow:10px 10px 0 #0b0b0b}
.top{display:flex;align-items:center;gap:10px;padding:0 0 0 16px;background:#0b0b0b;color:#fff;height:64px}
.brand{font:900 30px 'Archivo';font-stretch:62%;text-transform:uppercase;flex:1;letter-spacing:.01em}
.ib{background:#ffe500;color:#0b0b0b;border:0;width:64px;height:64px;display:grid;place-items:center;margin-left:-16px}
.top .ib:last-child{margin:0 0 0 auto}
.ttl-w{flex:1;min-width:0}.ttl{font:900 24px/1 'Archivo';font-stretch:62%;text-transform:uppercase;flex:1}
.sub,.cnt{font:500 13px 'Archivo';color:#bdbdbd}.cnt{padding-right:16px;font-weight:900;font-size:20px;color:#ffe500}
.key{font:900 20px 'Archivo';font-stretch:75%;background:#ffe500;color:#0b0b0b;min-width:44px;height:36px;display:grid;place-items:center}
.doors{display:grid;grid-template-columns:1fr 1fr;border-bottom:3px solid #0b0b0b}
.door{padding:16px;height:150px;display:flex;flex-direction:column;color:#0b0b0b}
.door:first-child{background:#ffe500;border-right:3px solid #0b0b0b}
.door-i svg{width:30px;height:30px}.door-t{margin-top:auto;font:900 30px/1 'Archivo';font-stretch:62%;text-transform:uppercase}.door-s{font-weight:700;font-size:13px}
.next{padding:16px}
.next-k{display:flex;gap:8px;font:900 13px 'Archivo';text-transform:uppercase}
.tag{background:#0b0b0b;color:#ffe500;padding:2px 8px}.next-t{font:900 40px/.95 'Archivo';font-stretch:62%;text-transform:uppercase;margin:10px 0 4px}
.next-d{font-weight:700;margin-bottom:10px}
.next-l li{display:flex;align-items:center;gap:12px;padding:6px 0;font:700 18px 'Archivo'}
.btn{margin-top:14px;width:100%;height:60px;background:#0b0b0b;color:#ffe500;border:0;font:900 20px 'Archivo';font-stretch:75%;text-transform:uppercase;display:flex;justify-content:space-between;align-items:center;padding:0 18px}
.search{display:flex;align-items:center;gap:10px;margin:0;height:60px;padding:0 16px;border-bottom:3px solid #0b0b0b;background:#ffe500}
.search input{background:none;border:0;font:700 17px 'Archivo';flex:1;outline:0}.search input::placeholder{color:#0b0b0b;opacity:.65}
.songs li{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1.5px solid #0b0b0b}
.sb{flex:1;min-width:0}.st{font:900 21px/1.05 'Archivo';font-stretch:75%;text-transform:uppercase}.sa{font-size:13px;color:#6b6b6b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctl{display:flex;border-bottom:3px solid #0b0b0b}
.grp{display:flex;align-items:center;flex:1;gap:0}.grp+.grp{border-left:3px solid #0b0b0b}
.gl{font:900 12px 'Archivo';text-transform:uppercase;padding:0 8px}
.cb{width:48px;height:52px;background:#fff;border:0;border-left:1.5px solid #0b0b0b;font:900 18px 'Archivo';display:grid;place-items:center}
.cb.sm{font-size:13px}.cb.lg{font-size:24px}.cv{font:900 26px 'Archivo';font-stretch:75%;background:#ffe500;height:52px;width:44px;display:grid;place-items:center;border-left:1.5px solid #0b0b0b}
.sheet{padding:10px 16px;font:500 22px/1.2 'Archivo'}
.ch{font:900 22px 'Archivo';font-stretch:75%;color:#0b0b0b;background:#ffe500;align-self:flex-start;padding:0 3px;margin:0 3px 2px 0}
.sg:has(.ch:empty) .ch{background:none}
.sec{display:flex;gap:0;margin:16px 0 8px;flex-wrap:wrap}
.sec-n{font:900 15px 'Archivo';text-transform:uppercase;background:#0b0b0b;color:#fff;padding:4px 10px}
.din{font:700 14px 'Archivo';background:#0047ff;color:#fff;padding:4px 10px}
.meet li{border-bottom:1.5px solid #0b0b0b}
.rs{display:flex;align-items:center;gap:12px;padding:12px 16px}
.rs-n{font:900 34px/1 'Archivo';font-stretch:62%;width:22px}.rs-b{flex:1}.rs-t{font:900 22px/1 'Archivo';font-stretch:75%;text-transform:uppercase}
.rs-m{font-size:13px;font-weight:700;margin-top:3px}.rs-m em{font-style:normal;color:#0047ff}
.nota{display:flex;gap:10px;padding:10px 16px;background:#f1f1f1;font-size:14px;font-weight:700}
.nota svg{width:18px;height:18px}.nota-d{font-weight:500;margin-top:3px;line-height:1.4}`,
},
];
// El "Interludio" no tiene letra: en Señal no pintar fondo a acordes vacíos se resuelve con &nbsp; (siempre hay texto), queda a la vista.
D.splice(1, 2, ...require('./dirs2.js')(set, stroke, fill, P));
for (const d of D) fs.writeFileSync(path.join(OUT, d.file), page(d));
fs.writeFileSync(path.join(OUT, 'index.html'), `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cancionero · prototipos de diseño</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#1a1a1a}h1{font-size:26px}li{margin:18px 0}a{font-size:20px;font-weight:700}small{display:block;color:#555}</style></head><body>
<h1>Cancionero · 3 direcciones visuales</h1><p>Prototipos estáticos, 4 pantallas a 375 px cada uno. Datos reales del modo demo.</p><ul>
${D.map(d => `<li><a href="${d.file}">${d.name}</a> — ${d.line}.<small>Fuentes: ${d.fontsTxt}</small><small>Colores: ${d.colors}</small></li>`).join('')}
</ul></body></html>`);
console.log(D.map(d => `${d.name}\n  ${d.line}\n  ${d.fontsTxt}\n  ${d.colors}`).join('\n'));
