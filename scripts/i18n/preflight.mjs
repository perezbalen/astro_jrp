// Offline preparation for the December migration. No write mode or provider client.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { config } from './site.mjs';
import { scan } from './core.mjs';
import { plan, read, render } from './markdown.mjs';

const sha = (data) => createHash('sha256').update(data).digest('hex');
const manual = new Map([
  ['pages/contact.md', 'es'],
  ['books/escribir-microdramas/index.md', 'es'],
  ['special/projects.md', 'es'],
  ['special/404.md', 'es'],
  ['pages/thank-you.md', 'en'],
]);
const batches = [
  ['A1', 'paletas-limitadas cmo-se-editaba-cine-antes-del-computador distancia-focal'],
  [
    'A2',
    'camara-lenta-a6400 orden-de-operaciones-en-el-set cmo-usar-la-claqueta sonido-en-el-cine planos-desarrollados-cortos',
  ],
  [
    'A3',
    'color-de-la-luz-del-da-y-la-noche decisiones-de-fotografa filtros-de-luz-y-su-impacto-en-la-imagen iluminacin-cinematogrfica-motivacin relacin-de-contraste-en-iluminacin',
  ],
  [
    'A4',
    'anamorfico-en-premiere-pro lentes-anamrficos-y-esfricos relacin-de-aspecto sensores-full-frame-vs-super-35 formatos-de-pelcula',
  ],
  [
    'A5',
    'block-to-the-future cmo-se-editaba-video-antes-del-computador edicin-de-televisin-en-celuloide primeros-planos telecine',
  ],
  ['A6', 'composicin-anamrfica'],
];
const groups = new Map(
  batches.flatMap(([id, list]) => list.split(' ').map((name) => ['posts/' + name + '/index.md', id]))
);
const { rows } = scan(config);
const inventory = [];
const existing = new Set(rows.map((r) => r.route));
const protectedGroups = [];
const destinations = new Set();
for (const path of new Set(rows.map((r) => r.path))) {
  const candidates = rows.filter((r) => r.path === path);
  const first = candidates[0];
  if (first.src?.key) {
    protectedGroups.push({ path, status: first.status, key: first.src.key });
    continue;
  }
  const lang = manual.get(path) ?? first.lang;
  // The default error page uses Spanish UI even though the legacy YAML is English.
  const row =
    path === 'special/404.md' && first.lang === 'en'
      ? { ...first, target: 'en', url: '/en/404/' }
      : candidates.find((r) => r.target !== lang);
  assert.ok(lang && row && ['metadata', 'review'].includes(row.status), path);
  const { src, target, route, url } = row;
  const sibling = path.replace(/\.md$/, '.' + target + '.md');
  assert.ok(
    !existsSync(config.root + '/' + sibling) && !existing.has(url) && !destinations.has(url),
    url
  );
  destinations.add(url);
  const batch = manual.has(path)
    ? 'M'
    : groups.get(path) ??
      {
        books: lang === 'es' ? 'B1' : 'B2',
        projects: path.includes('blending-') ? 'P1' : 'P2',
        pages: 'L',
        special: path === 'special/home.md' ? 'H' : 'R',
      }[src.collection];
  assert.ok(batch, path);
  const note = { ...src, lang };
  const { fields, batches } = plan(note, config);
  const texts = batches.flat();
  if (batch !== 'M') {
    // Echo only in memory. Assert that serialization round-trips links and shared data.
    const result = await render(note, target, config, ({ texts }) => texts);
    const parsed = read(result);
    assert.equal(parsed.body, read(src.raw).body, path);
    assert.deepEqual(parsed.data, { ...src.data, lang: target }, path);
  }
  inventory.push({
    batch,
    preparation:
      batch === 'M'
        ? 'manual'
        : ['A6', 'L'].includes(batch) || path === 'posts/block-to-the-future/index.md'
        ? 'review-before-estimate'
        : 'estimate-only',
    path,
    sha256: sha(src.raw),
    sibling,
    route,
    url,
    lang,
    target,
    detected: first.lang ?? null,
    title: src.data.title,
    noIndex: !!src.data.noIndex,
    aliases: src.data.aliases ?? [],
    images: (src.raw.match(/!\[.*?\]\(/g) ?? []).length,
    youtube: /youtu(?:be\.com|\.be)/i.test(src.raw),
    fields: batch === 'M' ? [] : fields,
    segments: batch === 'M' ? 0 : texts.length,
    characters: batch === 'M' ? 0 : texts.join('').length,
    calls: batch === 'M' ? 0 : batches.length * 2,
  });
}
const totals = [...new Set(inventory.map((r) => r.batch))].sort().map((batch) => {
  const items = inventory.filter((r) => r.batch === batch);
  const sum = (k) => items.reduce((n, r) => n + r[k], 0);
  return {
    batch,
    notes: items.length,
    segments: sum('segments'),
    characters: sum('characters'),
    calls: sum('calls'),
  };
});
process.stdout.write(
  JSON.stringify(
    {
      stateSha256: sha(readFileSync(config.state)),
      protectedGroups,
      totals,
      inventory: inventory.sort(
        (a, b) => a.batch.localeCompare(b.batch) || a.path.localeCompare(b.path)
      ),
    },
    null,
    2
  ) + '\n'
);
