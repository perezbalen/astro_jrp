import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

import { config as locales } from '../scripts/i18n/site.mjs';

const translation = {
  lang: z.string().optional(),
  sourceLang: z.string().optional(),
  translationKey: z.string().optional(),
  private: z.boolean().optional(),
  publish: z.boolean().optional(),
};
const suffixes = Object.keys(locales.locales);
// Use an extglob so Astro's file scan and dev watcher both exclude translations.
const originals = [
  '**/!(' + suffixes.map((locale) => '*.' + locale).join('|') + ').md',
  '**/*.mdx',
];

// Define schema for blog posts
const postsCollection = defineCollection({
  loader: glob({ pattern: originals, base: './src/content/posts' }),
  schema: z.object({
    ...translation,
    title: z.string().default('Untitled Post'),
    description: z.string().nullable().optional().default('No description provided'),
    date: z.coerce.date().default(() => new Date()),
    tags: z.array(z.string()).nullable().optional(),
    draft: z.boolean().optional(),
    image: z.any().nullable().optional().transform((val) => {
      // Handle various Obsidian syntax formats
      if (Array.isArray(val)) {
        // Handle array format from [[...]] syntax - take first element
        return val[0] || null;
      }
      if (typeof val === 'string') {
        // Handle string format - return as-is
        return val;
      }
      return null;
    }),
    imageOG: z.boolean().optional(),
    imageAlt: z.string().nullable().optional(),
    hideCoverImage: z.boolean().optional(),
    hideTOC: z.boolean().optional(),
    targetKeyword: z.string().nullable().optional(),
    author: z.string().nullable().optional(),
    noIndex: z.boolean().optional(),
  }),
});

// Define schema for static pages
const pagesCollection = defineCollection({
  loader: glob({ pattern: originals, base: './src/content/pages' }),
  schema: z.object({
    ...translation,
    intro: z.string().nullish(),
    contactEndpoint: z.string().nullable().optional(),
    title: z.string().default('Untitled Page'),
    description: z.string().nullable().optional().default('No description provided'),
    draft: z.boolean().optional(),
    lastModified: z.coerce.date().optional(),
    image: z.any().nullable().optional().transform((val) => {
      // Handle various Obsidian syntax formats
      if (Array.isArray(val)) {
        // Handle array format from [[...]] syntax - take first element
        return val[0] || null;
      }
      if (typeof val === 'string') {
        // Handle string format - return as-is
        return val;
      }
      return null;
    }),
    imageAlt: z.string().nullable().optional(),
    hideCoverImage: z.boolean().optional(),
    hideTOC: z.boolean().optional(),
    showTOC: z.boolean().optional(),
    noIndex: z.boolean().optional(),
  }),
});

const bookCategories = defineCollection({
  loader: glob({ pattern: 'categories.md', base: './src/content/books' }),
});

const booksCollection = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/books' }),
  schema: z.object({
    ...translation,
    title: z.string().trim().min(1),
    description: z.string().nullish(),
    authors: z.string().nullish(),
    category: z.string().trim().min(1),
    publishDate: z.preprocess(value => {
      if (value instanceof Date) return value.toISOString().slice(0, 10);
      return value === '' ? null : value;
    }, z.string().date().nullish()),
    edition: z.string().nullish(),
    image: z.string().nullish(),
    imageAlt: z.string().nullish(),
    amazonUrl: z.string().trim().pipe(
      z.string().url().regex(/^https?:\/\//i).or(z.literal(''))
    ).nullish(),
    draft: z.boolean().nullish().transform(draft => draft ?? true),
  }),
});

// Define schema for projects
const projectsCollection = defineCollection({
  loader: glob({ pattern: originals, base: './src/content/projects' }),
  schema: z.object({
    ...translation,
    title: z.string().default('Untitled Project'),
    description: z.string().nullable().optional().default('No description provided'),
    date: z.coerce.date().default(() => new Date()),
    categories: z.array(z.string()).nullable().optional().default([]),
    repositoryUrl: z.string().url().nullable().optional(),
    projectUrl: z.string().url().nullable().optional(),
    status: z.string().nullable().optional(),
    image: z.any().nullable().optional().transform((val) => {
      // Handle various Obsidian syntax formats
      if (Array.isArray(val)) {
        // Handle array format from [[...]] syntax - take first element
        return val[0] || null;
      }
      if (typeof val === 'string') {
        // Handle string format - return as-is
        return val;
      }
      return null;
    }),
    imageAlt: z.string().nullable().optional(),
    hideCoverImage: z.boolean().optional(),
    hideTOC: z.boolean().optional(),
    draft: z.boolean().optional(),
    noIndex: z.boolean().optional(),
    featured: z.boolean().optional(),
  }),
});

// Define schema for docs
const docsCollection = defineCollection({
  loader: glob({ pattern: originals, base: './src/content/docs' }),
  schema: z.object({
    ...translation,
    title: z.string().default('Untitled Documentation'),
    description: z.string().nullable().optional().default('No description provided'),
    category: z.string().nullable().optional().default('General'),
    order: z.number().default(0),
    lastModified: z.coerce.date().optional(),
    version: z.string().nullable().optional(),
    image: z.any().nullable().optional().transform((val) => {
      // Handle various Obsidian syntax formats
      if (Array.isArray(val)) {
        // Handle array format from [[...]] syntax - take first element
        return val[0] || null;
      }
      if (typeof val === 'string') {
        // Handle string format - return as-is
        return val;
      }
      return null;
    }),
    imageAlt: z.string().nullable().optional(),
    hideCoverImage: z.boolean().optional(),
    hideTOC: z.boolean().optional(),
    draft: z.boolean().optional(),
    noIndex: z.boolean().optional(),
    showTOC: z.boolean().optional(),
    featured: z.boolean().optional(),
  }),
});

const homeLinkUrl = z.string().trim().regex(/^\/(?![\/\\])\S*$/, 'Use a local path such as /libros/').nullish();

// Define schema for special home pages (homepage blurb, 404, projects index, docs index)
const specialCollection = defineCollection({
  // Special notes share the same publication policy.
  loader: glob({ pattern: originals, base: './src/content/special' }),
  schema: z.object({
    ...translation,
    draft: z.boolean().optional(),
    title: z.string().default('Untitled Page'),
    description: z.string().nullable().optional().default('No description provided'),
    hideTOC: z.boolean().optional(),
    intro: z.string().nullish(),
    // Optional author homepage settings in special/home.md
    personalHome: z.boolean().optional(),
    booksLinkText: z.string().trim().nullish(),
    booksLinkUrl: homeLinkUrl,
    gamesLinkText: z.string().trim().nullish(),
    gamesLinkUrl: homeLinkUrl,
    resourcesLinkText: z.string().trim().nullish(),
    resourcesLinkUrl: homeLinkUrl,
    booksSectionLinkText: z.string().trim().nullish(),
    projectsSectionLinkText: z.string().trim().nullish(),
    resourcesSectionLinkText: z.string().trim().nullish(),
    bioLinkText: z.string().trim().nullish(),
    contactLinkText: z.string().trim().nullish(),
    specialty: z.string().optional(),
    tagline: z.string().optional(),
    portrait: z.string().optional(),
    featuredBooks: z.array(z.string()).nullish(),
    featuredProjects: z.array(z.string()).nullish(),
    featuredPosts: z.array(z.string()).nullish(),
    resourceTags: z.array(z.string()).nullish(),
    booksHeading: z.string().optional(),
    booksIntro: z.string().optional(),
    projectsHeading: z.string().optional(),
    projectsIntro: z.string().optional(),
    resourcesHeading: z.string().optional(),
    resourcesIntro: z.string().optional(),
    bio: z.string().optional(),
    // These pages have fixed URLs and special logic
    // URLs are determined by the file location, not frontmatter
  }),
});

// Reuse each source schema and keep companions out of starter indexes.
function siblings(name: string) {
  return glob({base: './src/content/' + name, pattern: suffixes.map(l =>
    (name === 'books' ? '*/index.' : '**/*.') + l + '.md')});
}

// Export collections
export const collections = {
  postVersions: defineCollection({schema: postsCollection.schema, loader: siblings('posts')}),
  pageVersions: defineCollection({schema: pagesCollection.schema, loader: siblings('pages')}),
  bookVersions: defineCollection({schema: booksCollection.schema, loader: siblings('books')}),
  projectVersions: defineCollection({schema: projectsCollection.schema, loader: siblings('projects')}),
  specialVersions: defineCollection({schema: specialCollection.schema, loader: siblings('special')}),
  posts: postsCollection,
  pages: pagesCollection,
  books: booksCollection,
  bookCategories,
  projects: projectsCollection,
  docs: docsCollection,
  special: specialCollection,
};

