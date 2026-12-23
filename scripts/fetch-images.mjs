// Descarga, antes del build, las fotos que el contenido toma de Pixieset y las guarda en
// src/assets/remote/. Así Astro las optimiza (WebP en varios tamaños) y se sirven desde el
// propio dominio, con caché larga. Si una foto no se puede bajar, la web sigue usando el
// enlace de Pixieset para esa foto: este script nunca hace fallar el build.
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'src/assets/remote');
const SOURCES = ['src/content', 'src/data'];
const RE = /https:\/\/images\.pixieset\.com\/[^\s"')]+?-(?:thumb|small|medium|large|xlarge|xxlarge|cover)\.(?:jpe?g|png|webp)/gi;
const BASE_RE = /^(.+)-(thumb|small|medium|large|xlarge|xxlarge|cover)\.(\w+)$/;
// Del tamaño más grande al más chico: las portadas de Pixieset no siempre tienen -xxlarge.
const SIZES = ['xxlarge', 'xlarge', 'large'];
const CONCURRENCY = 6;
const RETRIES = 3;

export const fileExt = (ext) => (ext.toLowerCase() === 'jpeg' ? 'jpg' : ext.toLowerCase());
export const keyFor = (base) => createHash('sha1').update(base).digest('hex').slice(0, 16);

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(md|mdx|json|ya?ml)$/.test(e.name)) out.push(p);
  }
  return out;
}

async function exists(p) {
  try { return (await stat(p)).size > 0; } catch { return false; }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ext va tal cual está en el contenido: Pixieset distingue mayúsculas (.PNG, .JPG) y .jpeg de .jpg.
async function download(base, ext, sizes) {
  for (const size of sizes) {
    for (let i = 0; i < RETRIES; i++) {
      try {
        const res = await fetch(`${base}-${size}.${ext}`, { signal: AbortSignal.timeout(45000) });
        if (res.status === 404) break; // ese tamaño no existe: probamos el siguiente
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 1000) return buf;
        }
      } catch { /* error de red: reintentamos */ }
      await sleep(800 * (i + 1));
    }
  }
  return null;
}

async function main() {
  const files = (await Promise.all(SOURCES.map((d) => walk(path.join(ROOT, d))))).flat();
  const urls = new Set();
  for (const f of files) for (const m of (await readFile(f, 'utf8')).matchAll(RE)) urls.add(m[0]);

  const jobs = new Map();
  for (const u of urls) {
    const [, base, size, ext] = u.match(BASE_RE);
    // Las portadas (-cover) son un recorte propio: se bajan tal cual.
    const sizes = size === 'cover' ? ['cover'] : SIZES;
    jobs.set(keyFor(`${base}-${size === 'cover' ? 'cover' : ''}`), { base, ext, sizes });
  }

  await mkdir(OUT, { recursive: true });
  let ok = 0, cached = 0, failed = 0;
  const queue = [...jobs];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const [key, { base, ext, sizes }] = queue.shift();
      const file = path.join(OUT, `${key}.${fileExt(ext)}`);
      if (await exists(file)) { cached++; continue; }
      const buf = await download(base, ext, sizes);
      if (buf) { await writeFile(file, buf); ok++; } else { failed++; console.warn(`[fotos] no se pudo bajar ${base}-${sizes[0]}.${ext}`); }
    }
  }));
  console.log(`[fotos] ${jobs.size} fotos: ${ok} descargadas, ${cached} ya estaban, ${failed} quedan enlazadas a Pixieset`);
}

main().catch((e) => console.warn('[fotos] no se pudieron descargar las fotos, se usan los enlaces de Pixieset:', e.message));
