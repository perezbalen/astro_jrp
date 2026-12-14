import rss from '@astrojs/rss';
import { localizedPages, labels } from '@/utils/locales';
import { siteConfig } from '@/config';
export async function getStaticPaths() {
  const posts = (await localizedPages()).filter((p) => p.kind === 'posts');
  return [...new Set(posts.map((p) => p.lang))].map((locale) => ({
    params: { locale },
    props: {
      items: posts
        .filter((p) => p.lang === locale)
        .map(({ path, entry: { data } }) => ({
          title: data.title,
          description: data.description,
          pubDate: data.date,
          link: path,
        }))
        .sort((a, b) => Number(b.pubDate) - Number(a.pubDate)),
    },
  }));
}
export function GET({ params: { locale }, props: { items } }: any) {
  return rss({
    site: siteConfig.site,
    title: siteConfig.title,
    description: labels[locale]['/posts/'],
    items,
    customData: '<language>' + locale + '</language>',
  });
}
