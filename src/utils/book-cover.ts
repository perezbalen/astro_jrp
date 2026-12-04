import { posix } from 'node:path';
import { getImage } from 'astro:assets';
import type { CollectionEntry } from 'astro:content';

const covers = import.meta.glob<ImageMetadata>(
  '/src/content/books/**/*.{avif,gif,jpeg,jpg,png,webp}',
  { import: 'default' },
);

export async function getBookCover(book: CollectionEntry<'books'>, width: number) {
  const { image, imageAlt, title } = book.data;
  const coverPath = image?.trim().replace(/^\[\[|\]\]$/g, '');
  if (!coverPath) return;

  const alt = imageAlt || `Portada de ${title}`;
  if (/^https?:\/\//i.test(coverPath)) {
    return { src: coverPath, alt };
  }

  const noteDir = posix.dirname(book.filePath?.replaceAll('\\', '/') ?? `src/content/books/${book.id}/index.md`);
  const imageFile = coverPath.startsWith('books/')
    ? posix.join('/src/content', coverPath)
    : posix.join('/', noteDir, coverPath);
  const loadImage = covers[imageFile];
  if (!loadImage) return;

  const original = await loadImage();
  const optimized = await getImage({
    src: original,
    width: Math.min(original.width, width),
    format: 'webp',
  });
  return {
    src: optimized.src,
    alt,
    width: optimized.attributes.width,
    height: optimized.attributes.height,
  };
}
