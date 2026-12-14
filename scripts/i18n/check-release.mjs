import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { parse, parseFragment } from 'parse5';

const dist = resolve(process.argv[2] ?? 'dist');
const read = (file) => readFileSync(resolve(dist, file), 'utf8');
const historical = JSON.parse(readFileSync('documents/i18n-routes.json', 'utf8'));

function pageFile(pathname) {
  const path = decodeURIComponent(pathname);
  const file = relative(dist, resolve(dist, '.' + path + (path.endsWith('/') ? 'index.html' : '')));
  assert.ok(file && !file.startsWith('..') && !isAbsolute(file), pathname);
  return file;
}

function locations(file) {
  const urls = [...read(file).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, text]) => parseFragment(text).childNodes[0]?.value?.trim()
  );
  assert.ok(urls.length && urls.every(Boolean), 'Empty or invalid sitemap: ' + file);
  assert.equal(new Set(urls).size, urls.length, 'Duplicate URLs in ' + file);
  return urls;
}

for (const path of historical) read(pageFile(path));

const urls = locations('sitemap.xml');
const sitemapFiles = locations('sitemap-index.xml').map((url) => {
  const file = new URL(url).pathname.split('/').at(-1);
  assert.match(file, /^sitemap-\d+\.xml$/);
  return file;
});
const indexed = sitemapFiles.flatMap(locations);
assert.deepEqual(indexed.sort(), [...urls].sort(), 'Sitemap URLs differ');

const attr = (node, name) => node.attrs?.find((entry) => entry.name === name)?.value;
const baseLanguage = (language) => language?.split('-')[0].toLowerCase();
const pages = new Map();
for (const url of urls) {
  const html = parse(read(pageFile(new URL(url).pathname))).childNodes.find(
    (node) => node.nodeName === 'html'
  );
  const head = html.childNodes.find((node) => node.nodeName === 'head').childNodes;
  const links = head.filter((node) => node.nodeName === 'link');
  const canonicals = links.filter((node) => attr(node, 'rel') === 'canonical');
  assert.deepEqual(canonicals.map((node) => attr(node, 'href')), [url], 'Canonical at ' + url);
  const robots = head.filter((node) => attr(node, 'name') === 'robots');
  assert.ok(!robots.some((node) => /\bnoindex\b/i.test(attr(node, 'content'))), url);
  const alternates = links
    .filter((node) => attr(node, 'rel') === 'alternate' && attr(node, 'hreflang'))
    .map((node) => [attr(node, 'hreflang'), attr(node, 'href')]);
  pages.set(url, { lang: attr(html, 'lang'), alternates });
}

for (const [url, page] of pages) {
  for (const [lang, href] of page.alternates) {
    if (lang === 'x-default') continue;
    const alternate = pages.get(href);
    assert.ok(
      alternate?.lang && baseLanguage(alternate.lang) === baseLanguage(lang),
      'Invalid alternate: ' + url + ' → ' + href
    );
    assert.ok(
      alternate.alternates.some(([code, link]) => baseLanguage(code) === baseLanguage(page.lang) && link === url),
      'Missing reciprocal alternate: ' + href + ' → ' + url
    );
  }
}

console.info(historical.length + ' historical routes and ' + urls.length + ' indexable URLs verified');
