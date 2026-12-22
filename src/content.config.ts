import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { projectTypes } from './i18n/ui';

// Pages CMS může prázdná pole uložit jako `null` nebo '' – schéma to snese.
const optText = z
  .string()
  .nullish()
  .transform((v) => v ?? '');
const optPath = z
  .string()
  .nullish()
  .transform((v) => (v ? v : null));
const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((v) => (v ?? []) as z.output<T>[]);

/**
 * Projekty: src/content/projects/<jazyk>/<slug>.md
 * Česká a anglická verze téhož projektu mají STEJNÝ název souboru (slug).
 * Cesty k obrázkům/modelům jsou relativní ke složce `public/`
 * (např. `/images/projects/ezdraft.svg`) – base `/portfolio` se doplní sama.
 */
const projects = defineCollection({
  loader: glob({ pattern: '{cs,en}/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    types: z.array(z.enum(projectTypes)).min(1),
    tags: list(z.string()),
    tools: list(z.string()),
    thumbnail: z.string(),
    thumbnailAlt: optText,
    gallery: list(z.object({ src: z.string(), alt: optText })),
    model: optPath,
    modelAlt: optText,
    video: optPath.refine((v) => v === null || /^https:\/\//.test(v), {
      message: 'Video musí být celá adresa https://… (YouTube nebo Vimeo)',
    }),
    links: list(z.object({ label: z.string(), url: z.url() })),
    featured: z.boolean().nullish().transform((v) => v ?? false),
    draft: z.boolean().nullish().transform((v) => v ?? false),
  }),
});

/** Stránka „O mně“: src/content/about/cs.md a en.md */
const about = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/about' }),
  schema: z.object({
    title: z.string(),
    lead: z.string(),
    photo: optPath,
    photoAlt: optText,
    skills: list(z.string()),
  }),
});

export const collections = { projects, about };
