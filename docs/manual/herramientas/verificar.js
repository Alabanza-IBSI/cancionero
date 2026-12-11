// Revisa el manual: links internos (archivo y ancla) y que no haya secretos. Uso: node docs/manual/herramientas/verificar.js .
const fs = require('fs'), path = require('path');
const repo = path.resolve(process.argv[2] || '.');
const docs = [...fs.readdirSync(path.join(repo, 'docs/manual')).filter(f => f.endsWith('.md')).map(f => 'docs/manual/' + f), 'docs/MANUAL-PROGRAMADOR-completo.md'];
const slug = t => t.trim().toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const anclas = f => {
  const vistos = {}, set = new Set();
  let enCodigo = false;
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
    if (/^```/.test(l)) enCodigo = !enCodigo;
    const m = !enCodigo && l.match(/^#{1,6}\s+(.*)/); if (!m) continue;
    let s = slug(m[1]); const n = vistos[s] = (vistos[s] ?? -1) + 1; set.add(n ? s + '-' + n : s);
  }
  return set;
};
let errores = 0;
const SECRETOS = [/private_key/i, /BEGIN [A-Z ]*PRIVATE/, /AKfycb[\w-]{10,}/, /ya29\.[\w-]{10,}/, /\bs1\.[\w-]{20,}/, /1szqOM5\w{10,}/, /client_secret/i, /AIza[\w-]{30}/];
for (const d of docs) {
  const txt = fs.readFileSync(path.join(repo, d), 'utf8');
  for (const re of SECRETOS) if (re.test(txt)) { console.log('POSIBLE SECRETO', d, re); errores++; }
  for (const [, link] of txt.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(link)) continue;
    let [f, a] = link.split('#'); a = a && decodeURIComponent(a);
    const dest = f ? path.resolve(path.dirname(path.join(repo, d)), decodeURIComponent(f)) : path.join(repo, d);
    if (!fs.existsSync(dest)) { console.log('ROTO', d, link); errores++; continue; }
    if (a && !/^L\d+/.test(a) && dest.endsWith('.md') && !anclas(dest).has(a)) { console.log('ANCLA', d, link); errores++; }
  }
}
console.log(errores ? errores + ' problemas' : 'OK: links y secretos');
process.exit(errores ? 1 : 0);
