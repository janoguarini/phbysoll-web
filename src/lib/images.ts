import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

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

// Pixieset ya sirve cada foto en varios tamaños (lado largo en px).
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

export async function resolveImage(src: string, ratioHint?: number): Promise<ResolvedImage> {
  const pix = src.match(PIXIESET_RE);
  if (pix) {
    const [, base, ext] = pix;
    const ratio = ratioHint && ratioHint > 0 ? ratioHint : 1.5;
    const dims = (long: number) =>
      ratio >= 1 ? { w: long, h: Math.round(long / ratio) } : { w: Math.round(long * ratio), h: long };
    const srcset = PIXIESET_SIZES.map(([size, long]) => `${base}-${size}.${ext} ${dims(long).w}w`).join(', ');
    const { w, h } = dims(1500);
    return { src: `${base}-xxlarge.${ext}`, srcset, width: w, height: h, ratio };
  }

  const mod = uploads[normalizeLocal(src)];
  if (mod) {
    const meta = mod.default;
    const img = await getImage({
      src: meta,
      widths: [480, 800, 1200, 1800, 2400].filter((w) => w <= meta.width),
      format: 'webp',
      quality: 82,
    });
    return {
      src: img.src,
      srcset: img.srcSet.attribute,
      width: meta.width,
      height: meta.height,
      ratio: meta.width / meta.height,
    };
  }

  const ratio = ratioHint && ratioHint > 0 ? ratioHint : 1.5;
  return { src, width: 1500, height: Math.round(1500 / ratio), ratio };
}
