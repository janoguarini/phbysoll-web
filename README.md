# PHBYSOLL — Portfolio de fotografía

Sitio estático hecho con [Astro](https://astro.build). Rápido, optimizado para Google y editable desde un panel sin tocar código.

## Estructura

| Qué | Dónde |
| --- | --- |
| Trabajos (un archivo por proyecto) | `src/content/trabajos/*.md` |
| Datos generales (bio, contacto, servicios) | `src/data/site.json` |
| Fotos subidas desde el panel | `src/assets/uploads/` (Astro las optimiza a WebP en varios tamaños) |
| Páginas | `src/pages/` |
| Estilos globales | `src/styles/global.css` |

Las fotos actuales se sirven desde Pixieset en varios tamaños. Las nuevas que se suban desde el panel quedan en el repo y se optimizan solas.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera /dist
```

## Publicar en Cloudflare Pages

1. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → elegir este repo.
2. Framework preset: **Astro** · Build command: `npm run build` · Output: `dist`.
3. En **Settings → Environment variables** agregar `SITE_URL` = `https://tudominio.com` (y `NODE_VERSION` = `22`).
4. **Custom domains** → agregar el dominio comprado en Cloudflare.

Cada push a `main` publica automáticamente.

## Editar contenido (panel)

1. Entrar a [app.pagescms.org](https://app.pagescms.org) con GitHub.
2. Abrir este repo. Aparecen **Trabajos** y **Datos del sitio**.
3. Para un trabajo nuevo: *Trabajos → Add an entry*, subir portada y fotos, completar título y categoría, **Save**.
4. En ~1 minuto Cloudflare publica el cambio.

> La persona que edita necesita cuenta de GitHub con acceso de colaboradora al repo.

**Tips de fotos:** exportar a ~2500 px del lado largo, JPG calidad 85. Completar la "descripción breve" de cada foto ayuda al SEO.
