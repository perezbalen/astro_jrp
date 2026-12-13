import { getCollection, type CollectionEntry } from 'astro:content';
import { siteConfig } from '@/config';
import { shouldShowContent } from '@/utils/markdown';

export const booksCatalog = {
  title: 'Libros',
  description: 'Libros de José Rafael Pérez Balen.',
  url: '/libros/',
};

export function bookUrl(id: string) {
  return `${booksCatalog.url}${id}/`;
}

export function compareBookPublication(a: CollectionEntry<'books'>, b: CollectionEntry<'books'>) {
  return (b.data.publishDate ?? '').localeCompare(a.data.publishDate ?? '') ||
    a.data.title.localeCompare(b.data.title, siteConfig.language);
}

const bogotaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });

export function getVisibleBooks() {
  const today = bogotaDate.format(new Date());
  return getCollection('books', book =>
    shouldShowContent(book, false) && (!book.data.publishDate || book.data.publishDate <= today)
  );
}
