// Genera docs/MANUAL-PROGRAMADOR.pdf (A4, portada, índice con páginas y links) desde los capítulos.
// Uso: node docs/manual/herramientas/pdf.js .
// Usa Edge o Chrome (en ese orden; otra ruta con la variable CHROME). Instala marked, pagedjs y puppeteer-core en una carpeta temporal del sistema (fuera del repo)
// y usa el Chrome o Edge que ya está instalado. No toca package.json ni node_modules del proyecto.
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const repo = path.resolve(process.argv[2] || '.');
const tmp = path.join(os.tmpdir(), 'cancionero-manual-pdf');
if (!fs.existsSync(path.join(tmp, 'node_modules/pagedjs'))) {
  fs.mkdirSync(tmp, { recursive: true });
  execSync('npm install --no-save --silent marked@12 pagedjs@0.4 puppeteer-core@22', { cwd: tmp, stdio: 'inherit' });
}
const req = m => require(path.join(tmp, 'node_modules', m));
const { marked } = req('marked'), puppeteer = req('puppeteer-core');

const navegador = [process.env.CHROME,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && fs.existsSync(p));
if (!navegador) throw new Error('No encontré Chrome ni Edge: poné la ruta en la variable CHROME.');

// Datos de la portada, leídos del repo.
const version = fs.readFileSync(path.join(repo, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const motor = fs.readFileSync(path.join(repo, 'js/config.js'), 'utf8').match(/prueba: '([^']+)'/)[1];
const commit = execSync('git rev-parse --short HEAD', { cwd: repo, encoding: 'utf8' }).trim();
const hoy = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });

// Mismo texto que el archivo completo (links entre capítulos ya pasados a anclas).
execSync('node "' + path.join(__dirname, 'juntar.js') + '" "' + repo + '"', { stdio: 'ignore' });
let md = fs.readFileSync(path.join(repo, 'docs/MANUAL-PROGRAMADOR-completo.md'), 'utf8');
md = md.split('\n---\n').slice(1).join('\n---\n'); // sin el README: el PDF trae su propia portada e índice
const GH = 'https://github.com/Alabanza-IBSI/cancionero/blob/desarrollo/';
md = md.replace(/\]\(\.\.\/([^)]+)\)/g, (m, p) => '](' + GH + p + ')'); // archivos del repo → GitHub

const slug = t => t.replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const vistos = {}, toc = [];
let html = marked.parse(md).replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (m, n, t) => {
  let s = slug(t.replace(/&[a-z#0-9]+;/g, '')); const k = vistos[s] = (vistos[s] ?? -1) + 1; if (k) s += '-' + k;
  if (n <= 2) toc.push({ n, s, t: t.replace(/<[^>]+>/g, '') });
  return `<h${n} id="s-${s}">${t}</h${n}>`;
}).replace(/<hr>/g, '').replace(/href="#/g, 'href="#s-'); // ids con letra adelante: Paged.js usa querySelector

const css = `
@page { size: A4; margin: 20mm 16mm 18mm;
  @bottom-center { content: counter(page); font: 9pt system-ui; color: #666; }
  @top-right { content: string(cap); font: 8pt system-ui; color: #888; } }
@page :first { @bottom-center { content: none; } @top-right { content: none; } }
body { font: 10pt/1.45 "Segoe UI", system-ui, sans-serif; color: #1a1a1a; }
h1 { string-set: cap content(text); break-before: page; font-size: 20pt; color: #1d3f8c; border-bottom: 2px solid #1d3f8c; padding-bottom: 4pt; }
h2 { font-size: 13.5pt; color: #1d3f8c; margin-top: 16pt; } h3 { font-size: 11pt; }
h1, h2, h3, h4 { break-after: avoid; }
a { color: #1d4fbf; text-decoration: none; }
pre, code { font: 8.3pt/1.35 Consolas, "Cascadia Mono", monospace; }
code { background: #f1f3f7; padding: 0 2px; border-radius: 2px; overflow-wrap: anywhere; }
pre { background: #f5f6f9; border: 1px solid #dde1ea; padding: 6pt; white-space: pre-wrap; overflow-wrap: anywhere; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; width: 100%; table-layout: fixed; font-size: 8.3pt; margin: 6pt 0; }
th, td { border: 1px solid #cfd5e0; padding: 3pt 4pt; vertical-align: top; overflow-wrap: anywhere; text-align: left; }
th { background: #e8ecf5; } tr { break-inside: avoid; }
blockquote { border-left: 3px solid #c6cfe0; margin-left: 0; padding-left: 8pt; color: #444; }
.portada { height: 240mm; display: flex; flex-direction: column; justify-content: center; }
.portada h1 { string-set: none; break-before: auto; border: 0; font-size: 34pt; margin: 0; }
.portada p { font-size: 13pt; margin: 4pt 0; color: #333; }
.indice { break-before: page; } .indice h1 { string-set: none; break-before: auto; }
.indice ol { list-style: none; padding: 0; } .indice li { display: flex; margin: 2pt 0; }
.indice li.n2 { padding-left: 14pt; font-size: 9pt; }
.indice li a { flex: 1; color: #1a1a1a; } .indice li.n1 { font-weight: 600; margin-top: 6pt; }
.indice li a::after { content: target-counter(attr(href), page); float: right; }
`;
const indice = toc.map(h => `<li class="n${h.n}"><a href="#s-${h.s}">${h.t}</a></li>`).join('');
const doc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Manual del programador — Cancionero</title>
<style>${css}</style><script>window.PagedConfig = { auto: true, after: () => { window.listo = true } };</script>
<script src="file:///${path.join(tmp, 'node_modules/pagedjs/dist/paged.polyfill.js').replace(/\\/g, '/')}"></script></head><body>
<section class="portada"><h1>Cancionero</h1><p style="font-size:20pt">Manual del programador</p><br>
<p>${hoy}</p><p>App ${version} · Motor de PRUEBA ${motor}</p><p>Rama <code>desarrollo</code>, commit ${commit}</p></section>
<section class="indice"><h1>Índice</h1><ol>${indice}</ol></section>
${html}</body></html>`;
const htmlPath = path.join(tmp, 'manual.html');
fs.writeFileSync(htmlPath, doc);

(async () => {
  const b = await puppeteer.launch({ executablePath: navegador, args: ['--allow-file-access-from-files'], protocolTimeout: 0 });
  const p = await b.newPage();
  p.on('pageerror', e => console.error('Error en la página:', e.message));
  p.on('console', m => m.type() === 'error' && console.error('Consola:', m.text()));
  await p.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'load' });
  await p.waitForFunction('window.listo === true', { timeout: 0, polling: 2000 });
  const salida = path.join(repo, 'docs/MANUAL-PROGRAMADOR.pdf');
  await p.pdf({ path: salida, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
  const paginas = await p.evaluate(() => document.querySelectorAll('.pagedjs_page').length);
  await b.close();
  console.log('PDF:', salida, '—', paginas, 'páginas');
})().catch(e => { console.error(e); process.exit(1); });
