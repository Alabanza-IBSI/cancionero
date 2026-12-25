// Lee un archivo del sitio para el servidor de las pruebas. En las páginas, las fuentes de Google se cambian por una copia
// guardada en la carpeta temporal (se baja una sola vez): si no, cada prueba salía a internet a buscarlas y, con la red
// lenta, la página no terminaba de cargar ("no llegó: readyState complete") o se medía con otra letra.
import { readFile, writeFile, mkdir, rename, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, basename, extname } from 'node:path';
import { tmpdir } from 'node:os';

const BASE = process.env.FUENTES || join(tmpdir(), 'cancionero-fuentes'), LINK = /https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/g;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';   // con otro, Google no manda woff2
const EN_CURSO = new Map(), unaVez = u => EN_CURSO.get(u) || EN_CURSO.set(u, bajar(u)).get(u);   // la página y el service worker piden a la vez
const huella = t => createHash('sha1').update(t).digest('hex').slice(0, 16);
const pedir = async u => { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };

async function bajar(url) {
  const css = join(BASE, huella(url) + '.css'); if (existsSync(css)) return;
  await mkdir(BASE, { recursive: true });
  let t = await (await pedir(url)).text();
  await Promise.all([...new Set(t.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g))].map(async u => {
    const n = huella(u) + '.woff2'; await guardar(join(BASE, n), Buffer.from(await (await pedir(u)).arrayBuffer())); t = t.replaceAll(u, n); }));
  await guardar(css, t);   // al final: si está el css, están todas las letras
}
// Dos pruebas a la vez pueden bajarlas juntas: se escribe aparte y se renombra.
const guardar = async (p, b) => { const tmp = p + '.' + process.pid; await writeFile(tmp, b); await rename(tmp, p).catch(async e => { await rm(tmp, { force: true }); if (!existsSync(p)) throw e; }); };

export async function leerSitio(p) {
  if (/[\\/]__fuentes[\\/]/.test(p)) return readFile(join(BASE, basename(p)));
  const b = await readFile(p); if (extname(p) !== '.html') return b;
  let t = String(b);
  for (const u of new Set(t.match(LINK))) {
    try { await unaVez(u); } catch (e) { console.error('No se pudieron bajar las fuentes de Google (hace falta internet la primera vez): ' + e.message); process.exit(1); }
    t = t.replaceAll(u, `/__fuentes/${huella(u)}.css`);
  }
  return Buffer.from(t);
}
