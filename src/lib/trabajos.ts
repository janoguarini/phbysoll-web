import { getCollection, type CollectionEntry } from 'astro:content';

export type Trabajo = CollectionEntry<'trabajos'>;

export async function getTrabajos(): Promise<Trabajo[]> {
  const all = await getCollection('trabajos', ({ data }) => !data.hidden);
  return all.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

/** Handles de Instagram mencionados en los créditos (para "Colaboraciones"). */
export function collaborators(items: Trabajo[]): string[] {
  const set = new Set<string>();
  for (const t of items) for (const m of t.data.credits.matchAll(/@[\w.]+/g)) set.add(m[0]);
  return [...set];
}

export const url = (t: Trabajo) => `/trabajos/${t.id}/`;
