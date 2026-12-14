export const isSibling = (name) =>
  Object.keys(config.locales).some((l) => name.endsWith('.' + l + '.md'));
export const config = {
  version: 1,
  root: 'src/content',
  state: 'scripts/i18n/state.json',
  defaultLocale: 'es',
  locales: {
    es: {
      label: 'Español',
      format: 'es-CO',
      words: 'el la los las en para con que de del por una un se y como es al más su',
    },
    en: {
      label: 'English',
      format: 'en-US',
      words: 'a the in on at of to and for with from that this are is as or you it your',
    },
  },
  collections: {
    posts: { prefix: 'posts/' },
    pages: { prefix: '' },
    projects: { prefix: 'projects/', preserve: ['title'] },
    books: {
      prefix: 'libros/',
      preserve: ['title'],
      include: /^[^/]+\/index\.md$/,
      eligible: (d) =>
        d.draft === false &&
        (!d.publishDate ||
          d.publishDate <= new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format()),
    },
    special: {
      home: 'home',
      routes: { 404: '/404.html' },
      companions: { 404: '/404/' },
      include: /^(home|posts|projects|libros|404)\.md$/,
      prefix: '',
      fields: [
        'specialty',
        'tagline',
        'booksLinkText',
        'gamesLinkText',
        'resourcesLinkText',
        'booksSectionLinkText',
        'projectsSectionLinkText',
        'resourcesSectionLinkText',
        'bioLinkText',
        'contactLinkText',
        'booksHeading',
        'booksIntro',
        'projectsHeading',
        'projectsIntro',
        'resourcesHeading',
        'resourcesIntro',
        'bio',
      ],
    },
  },
  fields: ['title', 'description', 'intro', 'summary', 'subtitle', 'seoDescription', 'imageAlt', 'caption'],
  glossaryFile: 'scripts/i18n/glossary.json',
  glossary:
    'Use natural Latin American Spanish or idiomatic American English. Retain author voice, quotations, names and work titles. Use precise film and adventure game terminology. Never invent facts.',
  // Enforce full coverage on normal publication independently of paid generation.
  strictCoverage: false,
  // Enable local translation generation only after separate approval.
  publish: false,
};
