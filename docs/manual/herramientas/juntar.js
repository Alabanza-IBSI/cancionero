// Arma docs/MANUAL-PROGRAMADOR-completo.md juntando README y capítulos. Uso: node docs/manual/herramientas/juntar.js .
const fs = require('fs'), path = require('path');
const dir = path.join(process.argv[2] || '.', 'docs/manual');
const caps = fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f)).sort();
const slug = t => t.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const titulo = f => slug(fs.readFileSync(path.join(dir, f), 'utf8').split('\n')[0].replace(/^#\s*/, ''));
const ancla = Object.fromEntries(caps.map(f => [f, titulo(f)]));
const fix = s => s
  .replace(/\]\(\.\.\/\.\.\//g, '](../')                       // ../../x → ../x (el archivo está en docs/)
  .replace(/\]\(\.\.\/MANUAL-PROGRAMADOR-completo\.md\)/g, '](#manual-del-programador--cancionero)')
  .replace(/\]\((\d\d-[^)#]+\.md)#([^)]+)\)/g, '](#$2)')       // otro capítulo con ancla → ancla
  .replace(/\]\((\d\d-[^)#]+\.md)\)/g, (m, f) => '](#' + (ancla[f] || '') + ')')
  .replace(/\]\(README\.md\)/g, '](#índice)');
const partes = ['README.md', ...caps].map(f => fix(fs.readFileSync(path.join(dir, f), 'utf8')).trim());
fs.writeFileSync(path.join(dir, '../MANUAL-PROGRAMADOR-completo.md'), partes.join('\n\n---\n\n') + '\n');
console.log('Juntados', partes.length, 'archivos');
