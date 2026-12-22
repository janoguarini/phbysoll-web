import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const CATEGORIES = ['Editorial', 'Retrato', 'Campaña', 'Artistas en escena', 'Eventos', 'Rodajes'] as const;

const photo = z.object({
  src: z.string(),
  alt: z.string().optional(),
  // Proporción ancho/alto. Opcional: para fotos subidas desde el panel se calcula sola.
  ratio: z.number().optional(),
});

const trabajos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/trabajos' }),
  schema: z.object({
    title: z.string(),
    category: z.enum(CATEGORIES),
    order: z.number().default(99),
    featured: z.boolean().default(false),
    hidden: z.boolean().default(false),
    cover: z.string(),
    credits: z.string().optional().default(''),
    description: z.string().optional().default(''),
    photos: z.array(photo).default([]),
  }),
});

export const collections = { trabajos };
