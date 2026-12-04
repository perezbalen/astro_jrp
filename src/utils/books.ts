import { getCollection } from 'astro:content';
import { shouldShowContent } from '@/utils/markdown';

export const booksCatalog = {
  title: 'Libros',
  description: 'Libros de José Rafael Pérez Balen.',
  url: '/libros/',
};

export function bookUrl(id: string) {
  return `${booksCatalog.url}${id}/`;
}

export function getVisibleBooks() {
  return getCollection('books', book => shouldShowContent(book, false));
}
