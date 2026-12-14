import { siteConfig } from '../config';
import { getCollection } from 'astro:content';
import { getVisibleBooks } from './books';
import { config } from '../../scripts/i18n/site.mjs';

export const languages: Record<string, { label: string; format: string }> = config.locales;
export const labels: Record<string, Record<string, string>> = {
  en: {
    view: 'View project',
    tagged: 'Posts tagged',
    showing: 'Showing',
    tagCount: 'posts tagged with',
    none: 'No posts found',
    later: 'Check back soon for new content.',
    again: 'Try an earlier page or remove filters.',
    all: 'View all posts',
    subscribe: 'Subscribe to',
    exploreAll: 'Explore all',
    postCount: 'posts',
    other: 'Try browsing other tags or',
    noTag: 'No posts tagged with',
    mentions: 'Linked mentions',
    close: 'Close',
    contents: 'Contents',
    menu: 'Menu',
    categories: 'Categories',
    repository: 'View repository',
    videogames: 'Video games',
    progress: 'In progress',
    completed: 'Completed',
    pagination: 'Pagination',
    prev: 'Previous',
    next: 'Next',
    page: 'Page',
    of: 'of',
    top: 'Scroll to top',
    choose: 'Choose Theme',
    closeTheme: 'Close theme selector',
    closePalette: 'Close command palette',
    search: 'Search…',
    searching: 'Searching...',
    empty: 'No results found',
    retry: 'Try a different search term',
    mode: 'Toggle Light/Dark Mode',
    graph: 'Graph View',
    keys: 'Use ↑↓ to navigate, ↵ to select, ESC to close',
    actions: 'Quick Actions',
    pages: 'Pages',
    social: 'Social',
    commands: 'Command Palette',
    posts: 'Posts',
    projects: 'Projects',
    docs: 'Documentation',
    missing: 'Page Not Found',
    lost: 'The page you are looking for could not be found.',
    unavailable: 'The form is temporarily unavailable. Please try again later.',
    name: 'Name (optional)',
    email: 'Email',
    subject: 'Subject',
    message: 'Message',
    limit: '4,000 characters max. Please omit sensitive information.',
    privacy: 'stores your message and forwards it to me.',
    send: 'Send message',
    '/': 'Home',
    '/posts/': 'Filmmaking resources',
    '/projects/': 'Games',
    '/libros/': 'Books',
    '/about/': 'About',
    '/contact/': 'Contact',
    explore: 'Explore my work',
    collaboration: 'Editorial collaboration',
    topics: 'Film topics',
    portrait: 'Portrait of',
    mobile: 'Toggle navigation',
    palette: 'Open command palette',
    theme: 'Change theme',
    switch: 'Language',
    languageIndex: 'Home',
    nav: 'Main navigation',
    buy: 'Buy on Amazon',
    minutes: 'min read',
    word: 'word',
    words: 'words',
  },
  es: {
    view: 'Ver proyecto',
    tagged: 'Artículos con la etiqueta',
    showing: 'Mostrando',
    tagCount: 'artículos con la etiqueta',
    none: 'No se encontraron artículos',
    later: 'Pronto habrá más artículos.',
    again: 'Vuelve a una página anterior o quita los filtros.',
    all: 'Ver todos los artículos',
    subscribe: 'Suscribirse a',
    exploreAll: 'Explora los',
    postCount: 'artículos',
    other: 'Prueba con otra etiqueta o',
    noTag: 'No hay artículos con la etiqueta',
    mentions: 'Menciones enlazadas',
    close: 'Cerrar',
    contents: 'Contenido',
    menu: 'Menú',
    categories: 'Categorías',
    repository: 'Ver repositorio',
    videogames: 'Videojuegos',
    progress: 'En desarrollo',
    completed: 'Completado',
    pagination: 'Paginación',
    prev: 'Anterior',
    next: 'Siguiente',
    page: 'Página',
    of: 'de',
    top: 'Volver arriba',
    choose: 'Elegir tema',
    closeTheme: 'Cerrar selector de temas',
    closePalette: 'Cerrar paleta de comandos',
    search: 'Buscar…',
    searching: 'Buscando…',
    empty: 'Sin resultados',
    retry: 'Prueba con otro término',
    mode: 'Cambiar modo claro u oscuro',
    graph: 'Vista de grafo',
    keys: 'Usa ↑↓ para navegar, ↵ para elegir y Esc para cerrar',
    actions: 'Acciones rápidas',
    pages: 'Páginas',
    social: 'Redes sociales',
    commands: 'Paleta de comandos',
    posts: 'Artículos',
    projects: 'Proyectos',
    docs: 'Documentación',
    missing: 'Página no encontrada',
    lost: 'No encontramos la página que buscas.',
    unavailable: 'El formulario no está disponible. Vuelve a intentarlo más tarde.',
    name: 'Nombre (opcional)',
    email: 'Correo electrónico',
    subject: 'Motivo',
    message: 'Mensaje',
    limit: 'Máximo 4000 caracteres. Evita incluir datos sensibles.',
    privacy: 'guarda tu mensaje y me lo envía por correo.',
    send: 'Enviar mensaje',
    '/': 'Inicio',
    '/posts/': 'Recursos para cineastas',
    '/projects/': 'Videojuegos',
    '/libros/': 'Libros',
    '/about/': 'Sobre mí',
    '/contact/': 'Contacto',
    explore: 'Explora mis secciones',
    collaboration: 'Colaboración editorial',
    topics: 'Temas de cine',
    portrait: 'Retrato de',
    mobile: 'Mostrar u ocultar navegación',
    palette: 'Abrir paleta de comandos',
    theme: 'Cambiar tema',
    switch: 'Idioma',
    languageIndex: 'Índice',
    nav: 'Navegación principal',
    buy: 'Comprar en Amazon',
    minutes: 'min de lectura',
    word: 'palabra',
    words: 'palabras',
  },
};
// Vault IDs remain stable in URLs and filters.
const topics: Record<string, string> = {
  cinematografía: 'Cinematography',
  color: 'Color',
  composición: 'Composition',
  cámara: 'Camera',
  dirección_de_arte: 'Art direction',
  edición: 'Editing',
  historia: 'History',
  iluminación: 'Lighting',
  lenguaje_visual: 'Visual language',
  marcado: 'Marking',
  postproducción: 'Post-production',
  prácticas_de_set: 'On-set practices',
  puesta_en_escena: 'Staging',
  televisión: 'Television',
  teoría: 'Theory',
  tutorial: 'Tutorial',
  técnicas_de_rodaje: 'Shooting techniques',
  óptica: 'Optics',
};
export function topic(tag: string, lang: string) {
  return (lang === 'en' && topics[tag]) || tag.replaceAll('_', ' ');
}
type Kind = keyof typeof config.collections;
export type LocalPage = {
  kind: Kind;
  path: string;
  base: string;
  lang: string;
  original: boolean;
  entry: any;
  tag?: string;
  number?: number;
  archive?: string;
};
const pathOf = (kind: Kind, id: string) =>
  kind === 'special' && id === 'home'
    ? '/'
    : kind === 'special' && id === '404'
    ? '/404.html'
    : '/' + config.collections[kind].prefix + id + '/';
export const visible = (entry: any) =>
  !entry.data.draft && !entry.data.private && entry.data.publish !== false;

async function catalog() {
  const pages: LocalPage[] = [];
  const pairs = await Promise.all([
    getCollection('posts'),
    getCollection('postVersions'),
    getCollection('projects'),
    getCollection('projectVersions'),
    getCollection('pages'),
    getCollection('pageVersions'),
    getVisibleBooks(),
    getCollection('bookVersions'),
    getCollection('special'),
    getCollection('specialVersions'),
  ]);
  const kinds: Kind[] = ['posts', 'projects', 'pages', 'books', 'special'];
  const paths = new Set<string>();
  function add(page: LocalPage) {
    if (paths.has(page.path)) throw Error('Duplicate localized path ' + page.path);
    paths.add(page.path);
    pages.push(page);
  }
  const keys = new Set<string>();
  kinds.forEach((kind, i) => {
    for (const source of pairs[i * 2].filter(visible)) {
      const { translationKey: key, lang, sourceLang } = source.data;
      if (!key || !lang || lang !== sourceLang || !languages[lang]) continue;
      if (keys.has(key)) throw Error('Duplicate translationKey ' + key);
      keys.add(key);
      const base = pathOf(kind, source.id);
      add({ kind, base, path: base, lang, entry: source, original: true });
      for (const entry of pairs[i * 2 + 1].filter(visible)) {
        if (kind === 'books' && !config.collections.books.eligible(entry.data as any)) continue;
        const target = entry.data.lang;
        if (
          entry.data.translationKey !== key ||
          entry.data.sourceLang !== lang ||
          !target ||
          !languages[target] ||
          target === lang
        )
          continue;
        const expected = source.filePath?.replace(/\.md$/, '.' + target + '.md');
        if (entry.filePath !== expected) throw Error('Check sibling path for ' + source.id);
        add({
          kind,
          base,
          path: '/' + target + (base === '/404.html' ? '/404/' : base),
          lang: target,
          original: false,
          entry: { ...entry, id: source.id },
        });
      }
    }
  });
  if (!pages.length) return pages;
  for (const lang of Object.keys(languages)) {
    if (!labels[lang] || Object.keys(labels[config.defaultLocale]).some((k) => !labels[lang][k]))
      throw Error('Missing dictionary: ' + lang);
    const local = pages.filter((p) => p.lang === lang);
    // During adoption, give existing translations a landing page until home is translated.
    if (lang !== config.defaultLocale && local.some(p => p.kind !== 'special') &&
        !local.some(p => p.base === '/')) {
      add({ kind: 'special', base: '/', path: '/' + lang + '/', lang, original: false, entry: null });
    }
    for (const kind of ['posts', 'projects', 'books'] as const) {
      if (!local.some((p) => p.kind === kind)) continue;
      const base = '/' + config.collections[kind].prefix;
      if (!pages.some((p) => p.base === base && p.lang === lang)) {
        const original = lang === config.defaultLocale && !paths.has(base);
        add({
          kind: 'special',
          base,
          path: original ? base : '/' + lang + base,
          lang,
          original,
          entry: null,
        });
      }
    }
    for (const tag of new Set<string>(
      local.filter((p) => p.kind === 'posts').flatMap((p) => p.entry.data.tags ?? [])
    )) {
      const base = '/posts/tag/' + encodeURIComponent(tag) + '/';
      const original = lang === config.defaultLocale;
      add({
        kind: 'special',
        tag,
        base,
        path: original ? base : '/' + lang + base,
        lang,
        original,
        entry: null,
      });
    }
  }
  for (const first of [...pages]) {
    if (first.base !== '/posts/' && !first.tag) continue;
    const count = pages.filter(
      (p) =>
        p.lang === first.lang &&
        p.kind === 'posts' &&
        (!first.tag || p.entry.data.tags?.includes(first.tag))
    ).length;
    for (let number = 2; number <= Math.ceil(count / siteConfig.postOptions.postsPerPage); number++) {
      add({
        ...first,
        number,
        archive: first.base,
        base: first.base + number + '/',
        path: first.path + number + '/',
      });
    }
  }
  return pages;
}
let built: ReturnType<typeof catalog> | undefined;
export function localizedPages() {
  return import.meta.env.DEV ? catalog() : (built ??= catalog());
}
export async function context(path: string) {
  const pages = await localizedPages();
  const normalized = path === '/404/' || path === '/404' ? '/404.html' : path.replace(/([^/])$/, '$1/');
  const current = pages.find(
    (p) => p.path === path || p.path === normalized || decodeURI(p.path) === normalized
  );
  const lang = current?.lang ?? config.defaultLocale;
  const local = pages.filter((p) => p.lang === lang);
  const href = (base: string) => local.find((p) => p.base === base)?.path ?? base;
  const alternates = current ? pages.filter((p) => p.base === current.base) : [];
  const languageHomes = pages.filter(p => p.base === '/').map(p => ({lang:p.lang, path:p.path}));
  if (languageHomes.length && !languageHomes.some(p => p.lang === config.defaultLocale)) {
    languageHomes.push({lang:config.defaultLocale, path:'/'});
  }
  const feeds = local.some((p) => p.kind === 'posts');
  return {
    feeds,
    current,
    local,
    lang,
    href,
    alternates,
    languageHomes,
    ui: labels[lang],
    format: languages[lang].format,
  };
}

// Preserve unmarked legacy entries during migration. Replace adopted groups once.
export async function defaultList<T extends { id: string }>(
  kind: Kind,
  entries: T[],
  locale = config.defaultLocale
): Promise<T[]> {
  const groups = (await localizedPages()).filter((p) => p.kind === kind);
  if (!groups.length) return locale === config.defaultLocale ? entries : [];
  return entries.flatMap((entry) => {
    const versions = groups.filter((p) => p.entry.id === entry.id);
    if (!versions.length) return locale === config.defaultLocale ? [entry] : [];
    const match = versions.find((p) => p.lang === locale);
    return match ? [match.entry] : [];
  });
}
