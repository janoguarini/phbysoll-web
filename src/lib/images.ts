import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { createHash } from 'node:crypto';

export interface ResolvedImage {
  src: string;
  srcset?: string;
  width: number;
  height: number;
  ratio: number;
}

// Fotos subidas desde el panel (Pages CMS) -> src/assets/uploads. Astro las optimiza en el build.
const uploads = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/uploads/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}',
  { eager: true },
);

// Fotos de Pixieset descargadas antes del build por scripts/fetch-images.mjs (mismo nombre: hash del URL base).
const remote = import.meta.glob<{ default: ImageMetadata }>('/src/assets/remote/*.{jpg,png,webp}', { eager: true });
const remoteKey = (base: string) => createHash('sha1').update(base).digest('hex').slice(0, 16);

async function optimize(meta: ImageMetadata, widths: number[]): Promise<ResolvedImage> {
  const img = await getImage({
    src: meta,
    widths: widths.filter((w) => w < meta.width).concat(meta.width),
    format: 'webp',
    quality: 80,
  });
  return {
    src: img.src,
    srcset: img.srcSet.attribute,
    width: meta.width,
    height: meta.height,
    ratio: meta.width / meta.height,
  };
}

// Si una foto no se pudo descargar, la tomamos de Pixieset, que sirve cada foto en varios tamaños (lado largo en px). cada foto en varios tamaños (lado largo en px).
const PIXIESET_SIZES: Array<[string, number]> = [
  ['large', 640],
  ['xlarge', 1024],
  ['xxlarge', 1500],
];
const PIXIESET_RE = /^(https:\/\/images\.pixieset\.com\/.+)-(?:thumb|small|medium|large|xlarge|xxlarge)\.(\w+)$/;

function normalizeLocal(src: string) {
  const clean = src.startsWith('/') ? src : `/${src}`;
  return clean.startsWith('/src/') ? clean : `/src/assets/uploads${clean.replace(/^\/assets\/uploads/, '')}`;
}

const COVER_RE = /^(https:\/\/images\.pixieset\.com\/.+)-cover\.(\w+)$/;
const fileExt = (ext: string) => (ext.toLowerCase() === 'jpeg' ? 'jpg' : ext.toLowerCase());

export async function resolveImage(src: string, ratioHint?: number): Promise<ResolvedImage> {
  const cover = src.match(COVER_RE);
  if (cover) {
    const local = remote[`/src/assets/remote/${remoteKey(`${cover[1]}-cover`)}.${fileExt(cover[2])}`];
    if (local) return optimize(local.default, [480, 800, 1200]);
  }
  const pix = src.match(PIXIESET_RE);
  if (pix) {
    const [, base, ext] = pix;
    const local = remote[`/src/assets/remote/${remoteKey(`${base}-`)}.${fileExt(ext)}`];
    if (local) return optimize(local.default, [480, 800, 1200]);
    const ratio = ratioHint && ratioHint > 0 ? ratioHint : 1.5;
    const dims = (long: number) =>
      ratio >= 1 ? { w: long, h: Math.round(long / ratio) } : { w: Math.round(long * ratio), h: long };
    const srcset = PIXIESET_SIZES.map(([size, long]) => `${base}-${size}.${ext} ${dims(long).w}w`).join(', ');
    const { w, h } = dims(1500);
    return { src: `${base}-xxlarge.${ext}`, srcset, width: w, height: h, ratio };
  }

  const mod = uploads[normalizeLocal(src)];
  if (mod) {
    return optimize(mod.default, [480, 800, 1200, 1800]);
  }

  const ratio = ratioHint && ratioHint > 0 ? ratioHint : 1.5;
  return { src, width: 1500, height: Math.round(1500 / ratio), ratio };
}
