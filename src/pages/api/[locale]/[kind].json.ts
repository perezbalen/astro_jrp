import { labels, localizedPages, topic } from '@/utils/locales';
export async function getStaticPaths() {
  const pages = await localizedPages();
  return [...new Set(pages.map((p) => p.lang))].flatMap((locale) =>
    ['posts', 'pages', 'projects', 'docs'].map((kind) => ({
      params: { locale, kind },
      props: {
        items: pages
          .filter(
            (p) =>
              p.lang === locale &&
              !p.entry?.data.noIndex &&
              (p.kind === kind || (kind === 'pages' && p.kind === 'books'))
          )
          .map(({ entry: { data, id }, path }) => ({
            id: path.startsWith('/libros/') || path.includes('/libros/') ? 'libros/' + id : id,
            title: data.title,
            description: data.description ?? '',
            url: path,
            type: kind.slice(0, -1),
            date: data.date,
            tags: [...new Set((data.tags ?? []).flatMap((tag: string) => [tag, topic(tag, locale)]))],
            categories: [
              ...new Set(
                (data.categories ?? []).flatMap((id: string) =>
                  id === 'videogames' ? [id, labels[locale].videogames] : [id]
                )
              ),
            ],
          })),
      },
    }))
  );
}
export function GET({ props }: { props: { items: unknown[] } }) {
  return Response.json(props.items);
}
