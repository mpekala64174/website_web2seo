import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES } from './consts';

const categorySlugs = CATEGORIES.map((c) => c.slug) as [string, ...string[]];

/**
 * Wpisy blogowe przeniesione z WordPressa. Adres wpisu to `/{category}/{id}/`,
 * gdzie `id` jest nazwą pliku — dzięki temu adresy zostają 1:1 jak w WP.
 */
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().max(100, 'title: maks. 100 znaków (trafia do <title>)'),
      description: z
        .string()
        .min(40, 'description: min. 40 znaków')
        .max(165, 'description: maks. 165 znaków'),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      category: z.enum(categorySlugs),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      /** Adres wpisu w starym WordPressie — kontrola, że migracja nie zgubiła URL-a. */
      legacyUrl: z.string().optional(),
      draft: z.boolean().default(false),
      noindex: z.boolean().default(false),
    }),
});

/** Strony formalne (regulamin, polityka prywatności). */
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string().max(100),
    description: z.string().max(165),
    pubDate: z.coerce.date().optional(),
    updatedDate: z.coerce.date().optional(),
    noindex: z.boolean().default(false),
  }),
});

export const collections = { blog, pages };
