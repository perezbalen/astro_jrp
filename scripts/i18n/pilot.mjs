import fs from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

fs.mkdirSync('.astro', { recursive: true });
const root = fs.mkdtempSync(resolve('.astro/pilot-'));
const read = (p) => fs.readFileSync(join(root, p), 'utf8');
try {
  for (const p of [
    'src',
    'public',
    'scripts',
    'package.json',
    'tsconfig.json',
    'astro.config.mjs',
    'tailwind.config.mjs',
    'VERSION',
  ]) {
    fs.cpSync(p, join(root, p), {
      recursive: true,
      filter: (f) => !basename(f).startsWith('.') && !fs.lstatSync(f).isSymbolicLink(),
    });
  }
  fs.writeFileSync(
    join(root, 'src/config.ts'),
    read('src/config.ts')
      .replace(/(commandPalette: \{[^{}]*?)enabled: false/, '$1enabled: true')
      .replace('postsPerPage: 10', 'postsPerPage: 2')
  );
  const fixtures = [
    ['posts/z-extra/index', 'es', 'Adicional', 'Extra'],
    ['posts/atencion-del-espectador/index', 'es', 'La mirada', 'The gaze'],
    ['posts/film/index', 'en', 'Film', 'Cine'],
    ['pages/contact', 'es', 'Contacto', 'Contact'],
    ['pages/test-page', 'es', 'Una página', 'A page'],
    ['projects/puzzle-blueprint/index', 'en', 'Puzzles', 'Acertijos'],
    ['books/bang/index', 'es', 'Libro', 'Book'],
  ];
  for (const [base, lang, title, translated] of fixtures) {
    const file = join(root, 'src/content', base);
    fs.mkdirSync(join(file, '..'), { recursive: true });
    const target = lang === 'es' ? 'en' : 'es';
    const other = base.startsWith('books')
      ? 'category: propios\n'
      : base.startsWith('projects')
      ? 'categories: [videogames]\n'
      : base.startsWith('posts')
      ? 'tags: [film, teoría]\n'
      : '';
    for (const l of [lang, target]) {
      const name = l === lang ? title : translated;
      fs.writeFileSync(
        file + (l === lang ? '' : '.' + l) + '.md',
        '---\nlang: ' +
          l +
          '\nsourceLang: ' +
          lang +
          '\ntranslationKey: ' +
          base.replaceAll('/', '-') +
          '\ntitle: ' +
          name +
          '\ndescription: ' +
          name +
          '\ndraft: false\ndate: ' +
          (base.includes('z-extra') ? '2020' : '2026') +
          '-01-01\n' +
          other +
          '---\n## ' +
          name +
          '\n\n' +
          (base.startsWith('projects')
            ? '![Graph](dependency.jpg)'
            : '[[film#Film|Wiki]] [Markdown](/posts/film/#film) [Local](#la-mirada) [Relative](../film/index.md#film) [[pages/contact|Contact link]] [[books/bang/index|Book link]] [[Repeated|Ambiguous]]')
      );
    }
  }
  for (const id of ['one', 'two']) {
    for (const lang of ['en', 'es']) {
      fs.writeFileSync(
        join(root, 'src/content/pages/' + id + (lang === 'en' ? '.en' : '') + '.md'),
        '---\nlang: ' +
          lang +
          '\nsourceLang: es\ntranslationKey: repeated-' +
          id +
          '\ntitle: Repeated\ndescription: Duplicate title\n---\n'
      );
    }
  }
  for (const flag of ['draft: true', 'private: true', 'publish: false']) {
    const folder = join(root, 'src/content/posts/blocked-' + flag.split(':')[0]);
    fs.mkdirSync(join(folder, 'attachments'), { recursive: true });
    fs.writeFileSync(join(folder, 'attachments', 'SecretCanary.pdf'), 'hidden');
    fs.writeFileSync(
      join(folder, 'index.md'),
      '---\ntitle: SecretCanary\ndescription: SecretCanary\ndate: 2025-01-01\n' + flag + '\n---\n'
    );
  }
  const home = read('src/content/special/home.md');
  const localized = (lang) =>
    home.replace(/^---/, '---\nlang: ' + lang + '\nsourceLang: es\ntranslationKey: home-key');
  fs.writeFileSync(join(root, 'src/content/special/home.md'), localized('es'));
  fs.writeFileSync(
    join(root, 'src/content/special/home.en.md'),
    localized('en').replace('Autor y especialista en narrativa', 'Author and storyteller')
  );
  for (const lang of ['es', 'en']) {
    fs.writeFileSync(
      join(root, 'src/content/special/404' + (lang === 'en' ? '.en' : '') + '.md'),
      '---\ntitle: Error\ndescription: Error\nlang: ' +
        lang +
        '\ntranslationKey: error-key\nsourceLang: es\n---\n'
    );
  }
  const stale = join(root, 'public/posts/blocked-private/SecretCanary.pdf');
  fs.mkdirSync(join(stale, '..'), { recursive: true });
  fs.writeFileSync(stale, 'old copy');
  assert.throws(
    () => execFileSync(process.execPath, ['scripts/sync-images.js'], { cwd: root, stdio: 'pipe' }),
    (error) => error.stderr.toString().includes('previously published private media')
  );
  assert.equal(read('public/posts/blocked-private/SecretCanary.pdf'), 'old copy');
  fs.unlinkSync(stale);
  fs.rmdirSync(join(stale, '..'));
  execFileSync(process.execPath, ['scripts/sync-images.js'], { cwd: root });
  const output = execFileSync(process.execPath, [resolve('node_modules/astro/astro.js'), 'build'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8e6,
  });
  assert.match(output, /Complete!/);
  assert.ok(
    !fs
      .readdirSync(join(root, 'dist'), { recursive: true })
      .some((p) => /SecretCanary|blocked-(draft|private|publish)/.test(p))
  );
  const english = read('dist/en/posts/atencion-del-espectador/index.html');
  assert.match(english, /aria-disabled="true" data-ambiguous-link/);
  assert.match(read('dist/posts/film/index.html'), /Linked mentions/);
  assert.match(read('dist/es/posts/film/index.html'), /Menciones/);
  for (const path of ['/en/contact/', '/en/libros/bang/'])
    assert.ok(english.includes('href="' + path + '"'), path);
  for (const [base, lang, title, translated] of fixtures) {
    const path =
      '/' +
      base
        .replace(/\/index$/, '')
        .replace(/^pages\//, '')
        .replace(/^books\//, 'libros/') +
      '/';
    const target = lang === 'es' ? 'en' : 'es';
    const other = '/' + target + path;
    for (const [url, l, name, reverse] of [
      [path, lang, title, other],
      [other, target, translated, path],
    ]) {
      const html = read('dist' + url + 'index.html');
      assert.ok(html.match(/<html[^>]*>/)?.[0].includes('lang="' + l + '-'), url + ' lang');
      assert.ok(html.includes('href="' + reverse + '"'), url + ' switch');
      assert.ok(html.includes('hreflang="' + target + '"'), url + ' alternate');
      assert.ok(
        html.includes('rel="canonical" href="https://joserafaelperez.com' + url + '"'),
        url + ' canonical'
      );
      assert.ok(html.includes(name), url + ' title');
      if (base.startsWith('projects')) assert.ok(html.includes('dependency.'), url + ' image');
    }
  }
  assert.ok(read('dist/en/index.html').includes('Author and storyteller'));
  assert.ok(read('dist/en/posts/index.html').includes('href="/en/posts/atencion-del-espectador/"'));
  assert.ok(read('dist/api/en/posts.json').includes('The gaze'));
  assert.ok(read('dist/api/en/posts.json').includes('Theory'));
  assert.ok(read('dist/api/en/projects.json').includes('Video games'));
  assert.ok(read('dist/api/es/projects.json').includes('Videojuegos'));
  assert.ok(!read('dist/api/en/posts.json').includes('La mirada'));
  assert.ok(read('dist/en/rss.xml').includes('The gaze'));
  assert.doesNotMatch(read('dist/sitemap-0.xml'), /index\.(en|es)\//);
  assert.ok(read('dist/en/contact/index.html').includes('Send message'));
  assert.ok(read('dist/contact/index.html').includes('Enviar mensaje'));
  assert.ok(read('dist/en/404/index.html').includes('Page Not Found'));
  assert.ok(read('dist/404.html').includes('Página no encontrada'));
  assert.ok(read('dist/en/libros/index.html').includes('My books'));
  for (const name of ['sitemap', 'sitemap-0']) {
    const xml = read('dist/' + name + '.xml');
    assert.ok(xml.includes('/en/posts/2/'), name);
    assert.doesNotMatch(xml, /thank-you|privacy-policy|\/404[./]/);
    const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    assert.equal(new Set(urls).size, urls.length);
    for (const url of urls) {
      const path = decodeURI(new URL(url).pathname);
      const html = read('dist' + path + 'index.html');
      const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
      assert.ok(canonical, path);
      assert.equal(decodeURI(canonical), decodeURI(url), name + ' ' + path);
    }
  }
  assert.ok(read('dist/en/feed.xml').includes('The gaze'));
  const page = read('dist/posts/atencion-del-espectador/index.html');
  assert.ok(read('dist/en/posts/2/index.html').includes('Extra'));
  assert.ok(read('dist/en/posts/tag/film/2/index.html').includes('Extra'));
  assert.ok(page.includes('Buscar…'));
  assert.ok(read('dist/en/posts/atencion-del-espectador/index.html').includes('Search…'));
  assert.ok(
    (page.match(/href="\/es\/posts\/film\/#cine"/g) ?? []).length >= 3,
    page.match(/href="[^"]*film[^"]*"/g)?.join(',')
  );
  assert.ok(read('dist/en/posts/atencion-del-espectador/index.html').includes('href="#the-gaze"'));
  for (const path of [
    'api/posts.json',
    'api/en/posts.json',
    'api/files.json',
    'rss.xml',
    'feed.xml',
    'en/feed.xml',
    'sitemap.xml',
    'sitemap-0.xml',
    'posts/index.html',
  ]) {
    assert.doesNotMatch(read('dist/' + path), /SecretCanary|blocked-(draft|private|publish)/, path);
  }
  if (process.env.I18N_PLAYWRIGHT)
    await (await import('./browser.mjs')).checkBrowser(join(root, 'dist'));
  console.info('Pilot passed for paired content, ambiguous links, private media, listings and sitemap');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
