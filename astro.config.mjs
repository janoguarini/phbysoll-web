// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Cuando compres el dominio, cambiá esta URL por la definitiva (ej. https://phbysoll.com).
// Se usa para el sitemap, las URLs canónicas y las imágenes al compartir en redes.
const SITE_URL = process.env.SITE_URL || 'https://phbysoll.com';

export default defineConfig({
  site: SITE_URL,
  integrations: [sitemap()],
  // Precarga la página al pasar el mouse o tocar un link: rápido sin gastar datos en páginas que nadie abre.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  image: {
    // Las fotos se pueden subir desde el panel (quedan en src/assets/uploads) y Astro las optimiza.
    domains: ['images.pixieset.com'],
  },
});
