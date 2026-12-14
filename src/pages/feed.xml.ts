import { context, defaultList, labels, localizedPages } from '@/utils/locales';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { siteConfig } from '../config';

// Helper function to normalize siteUrl - ensure it ends with a single slash
function normalizeSiteUrl(url: string): string {
  return url.replace(/\/+$/, '') + '/';
}

export const GET: APIRoute = async () => atom();
const xml = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export async function atom(locale?: string) {
  const siteUrl = normalizeSiteUrl(import.meta.env.SITE || siteConfig.site);
  const { local, href } = await context('/');
  const posts = locale
    ? (await localizedPages()).filter((p) => p.kind === 'posts' && p.lang === locale).map((p) => p.entry)
    : await defaultList(
        'posts',
        await getCollection('posts', ({ data }) => {
          return !data.draft && !data.private && data.publish !== false;
        })
      );

  // Sort posts by date (newest first)
  const sortedPosts = posts.sort(
    (a, b) => new Date(b.data.date).getTime() - new Date(a.data.date).getTime()
  );

  const feed = siteUrl + (locale ? locale + '/' : '') + 'feed.xml';
  const routes = locale ? (await localizedPages()).filter((p) => p.lang === locale) : local;
  const link = (id: string) =>
    new URL(
      routes.find((p) => p.kind === 'posts' && p.entry.id === id)?.path ?? href('/posts/' + id + '/'),
      siteUrl
    ).href;
  // Generate Atom feed XML
  const atomFeed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xml:lang="${locale ?? 'es'}" xmlns="http://www.w3.org/2005/Atom">
  <title>${siteConfig.title}</title>
  <subtitle>${xml(locale ? labels[locale]['/posts/'] : siteConfig.description)}</subtitle>
  <link href="${siteUrl}"/>
  <link href="${feed}" rel="self"/>
  <id>${locale ? feed : siteUrl}</id>
  <author>
    <name>${siteConfig.author}</name>
  </author>
  <updated>${new Date().toISOString()}</updated>

  ${sortedPosts
    .map(
      (post) => `
  <entry>
    <title>${xml(post.data.title)}</title>
    <link href="${xml(link(post.id))}"/>
    <id>${xml(link(post.id))}</id>
    <published>${new Date(post.data.date).toISOString()}</published>
    <updated>${new Date(post.data.date).toISOString()}</updated>
    <summary>${xml(post.data.description || '')}</summary>
    ${
      post.data.tags
        ? post.data.tags.map((tag: string) => `<category term="${xml(tag)}"/>`).join('')
        : ''
    }
  </entry>`
    )
    .join('')}
</feed>`;

  return new Response(atomFeed, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
    },
  });
}
