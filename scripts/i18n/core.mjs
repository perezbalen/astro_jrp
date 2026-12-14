import fs from 'node:fs';
import { join, relative } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { read, render, segments, sections } from './markdown.mjs';

const load = (file) => fs.readFileSync(file, 'utf8');
const fingerprint = (raw) => createHash('sha256').update(raw.replaceAll('\r\n', '\n')).digest('hex');
function save(file, raw, expected) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(tmp, raw, { flag: 'wx' });
  try {
    if (expected === undefined) fs.linkSync(tmp, file);
    else {
      if (load(file) !== expected) throw Error('Concurrent edit: ' + file);
      fs.renameSync(tmp, file);
    }
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}

export function detect(text, locales) {
  const tokens = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const scores = Object.entries(locales)
    .map(([key, { words }]) => [key, tokens.filter((t) => (words ?? '').split(' ').includes(t)).length])
    .sort((a, b) => b[1] - a[1]);
  if (scores[0][1] >= 5 && scores[0][1] > 4 * scores[1][1]) return scores[0][0];
}
export function filename(path, langs) {
  const stem = path.replace(/\.mdx?$/, '');
  const suffix = /\.([^./]+)$/.exec(stem)?.[1];
  const lang = langs.find((l) => l.toLowerCase() === suffix?.toLowerCase());
  if (lang && lang !== suffix) throw Error('Locale casing: ' + path);
  return { base: lang ? stem.slice(0, -lang.length - 1) : stem, suffix: lang };
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const file = join(dir, e.name);
    if (e.isDirectory()) yield* walk(file);
    else if (e.isFile() && /\.mdx?$/.test(file)) yield file;
  }
}
export function scan(cfg) {
  const langs = Object.keys(cfg.locales);
  if (
    cfg.version !== 1 ||
    langs.length < 2 ||
    !langs.includes(cfg.defaultLocale) ||
    !Object.keys(cfg.collections).length ||
    langs.some((l) => Intl.getCanonicalLocales(l)[0] !== l || !cfg.locales[l].label)
  )
    throw Error('Invalid locales or configuration version');
  const previous = load(cfg.state),
    state = JSON.parse(previous);
  if (
    state.version !== 1 ||
    !state.entries ||
    typeof state.entries !== 'object' ||
    Array.isArray(state.entries)
  )
    throw Error('Invalid translation state');
  const digest = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const hashes = (values) => Array.isArray(values) && values.every(digest);
  for (const [id, record] of Object.entries(state.entries)) {
    const parts = record?.parts;
    if (
      !record ||
      typeof record.sourceLang !== 'string' ||
      !digest(record.source) ||
      !digest(record.accepted) ||
      (record.generated !== null && !digest(record.generated)) ||
      (parts !== undefined &&
        (!parts ||
          !hashes(parts.headers) ||
          parts.headers.length !== 2 ||
          !hashes(parts.sources) ||
          !hashes(parts.targets) ||
          parts.sources.length !== parts.targets.length ||
          !Array.isArray(parts.anchors) ||
          parts.anchors.length !== 2 ||
          !parts.anchors.every((a) => hashes(a) && a.length + 1 === parts.sources.length)))
    )
      throw Error('Invalid translation state entry: ' + id);
  }
  const groups = new Map(),
    bases = new Map(),
    routes = new Set(),
    rows = [];
  for (const [collection, policy] of Object.entries(cfg.collections)) {
    const root = join(cfg.root, policy.dir ?? collection);
    for (const file of walk(root)) {
      const path = relative(root, file).replaceAll('\\', '/');
      const { base, suffix } = filename(path, langs);
      if ((policy.include && !policy.include.test(base + '.md')) || policy.exclude?.test(path)) continue;
      const raw = load(file),
        { data: d, body } = read(raw);
      const hidden =
        d.draft || d.private || d.publish === false || (policy.eligible && !policy.eligible(d));
      for (const field of ['autoTranslate', 'translationLocked', 'private', 'publish']) {
        if (d[field] !== undefined && typeof d[field] !== 'boolean')
          throw Error('Expected boolean ' + field + ' in ' + file);
      }
      const key = d.translationKey;
      const id = collection + '/' + base;
      if (hidden && !key) continue;
      if (
        (d.lang !== undefined && !langs.includes(d.lang)) ||
        (d.sourceLang !== undefined && !langs.includes(d.sourceLang))
      )
        throw Error('Unknown language in ' + file);
      if (key !== undefined && (typeof key !== 'string' || !/^[\w-]{1,128}$/.test(key)))
        throw Error('Invalid translationKey: ' + file);
      const lang =
        d.lang ??
        suffix ??
        d.sourceLang ??
        (hidden
          ? undefined
          : detect(
              [d.title, d.description, ...segments(body).map((r) => r.text)].join(' '),
              cfg.locales
            ));
      if (
        (suffix && lang !== suffix) ||
        (lang && !langs.includes(lang)) ||
        (d.sourceLang && !langs.includes(d.sourceLang))
      )
        throw Error('Locale mismatch: ' + file);
      if (bases.has(id) && bases.get(id) !== key) throw Error('Inconsistent identity: ' + id);
      bases.set(id, key);
      const group = key ?? id;
      if (!groups.has(group)) groups.set(group, []);
      const notes = groups.get(group);
      if (
        notes.some(
          (n) => n.lang === lang || n.collection !== collection || n.data.sourceLang !== d.sourceLang
        )
      )
        throw Error('Duplicate or inconsistent group: ' + id);
      notes.push({
        file,
        raw,
        lang,
        key,
        base,
        suffix,
        collection,
        data: d,
        hidden,
        hash: fingerprint(raw),
        path: relative(cfg.root, file).replaceAll('\\', '/'),
      });
    }
  }
  for (const notes of groups.values()) {
    const src = notes.find((n) => n.lang === (n.data.sourceLang ?? n.lang));
    const first = src ?? notes[0];
    const { collection, base, key, lang, path } = first;
    const prefix = cfg.collections[collection].prefix;
    const route =
      cfg.collections[collection].routes?.[base] ??
      '/' +
        prefix +
        (base === cfg.collections[collection].home ? '' : base.replace(/\/index$/, '') + '/');
    if (src?.hidden) continue;
    if (routes.has(route)) throw Error('Source route collision: ' + route);
    routes.add(route);
    for (const target of langs.filter((l) => (src ? l !== lang : l === lang))) {
      const dest = notes.find((n) => n.lang === target);
      const entry = key + ':' + target;
      const last = state.entries[entry];
      const file =
        first.file.slice(0, -(first.suffix ? first.suffix.length + 4 : 3)) + '.' + target + '.md';
      let status;
      if (!src) status = 'orphan';
      else if (notes.length > 1 && notes.some((n) => !n.data.lang || !n.data.sourceLang))
        status = 'review';
      else if (!lang || (!key && notes.length > 1) || first.file.endsWith('.mdx')) status = 'review';
      else if (notes.some((n) => n.base !== base) || (dest && dest.file !== file)) status = 'moved';
      else if (src.data.autoTranslate === false || dest?.data.autoTranslate === false)
        status = 'excluded';
      else if (dest?.hidden) status = 'hidden';
      else if (!key || !src.data.sourceLang || !src.data.lang) status = 'metadata';
      else if (!dest) status = last ? 'deleted' : 'missing';
      else if (!last || last.sourceLang !== lang) status = 'adopt';
      else if (last.source !== src.hash) status = last.generated === dest.hash ? 'stale' : 'conflict';
      else
        status =
          dest.hash === last.generated ? 'ready' : dest.hash === last.accepted ? 'accepted' : 'manual';
      const changes = ['stale', 'conflict'].includes(status) ? aligned(src, dest, last) : undefined;
      if (changes) status = 'incremental';
      if (src && (src.data.translationLocked || dest?.data.translationLocked)) status = 'locked-' + status;
      const url = '/' + target + (cfg.collections[collection].companions?.[base] ?? route);
      if (routes.has(url)) throw Error('Route collision: ' + url);
      routes.add(url);
      rows.push({ path, lang, target, route, url, status, src, dest, file, entry, changes });
    }
  }
  return { rows, state, previous };
}
export async function run(cfg, options, provider) {
  const { rows, state, previous } = scan(cfg);
  if (!options.apply) return rows;
  if (!['accept', 'migrate', 'translate'].includes(options.action))
    throw Error('Unknown write operation');
  if (!options.file && !options.collection && !options.all)
    throw Error('Select --file, --collection or --all');
  const selected = rows.filter(
    (r) =>
      (!options.file || options.file === r.path) &&
      (!options.collection || options.collection === r.src?.collection) &&
      (!options.target || options.target === r.target)
  );
  if (!selected.length) throw Error('No matching eligible source');
  let saved = previous;
  const migrated = new Set();
  for (const row of selected) {
    const { src, dest, target, file, entry, status } = row;
    if (options.action === 'migrate') {
      if (status !== 'metadata' || migrated.has(src.file)) continue;
      const newline = src.raw.includes('\r\n') ? '\r\n' : '\n';
      const additions = Object.entries({
        lang: src.lang,
        sourceLang: src.lang,
        translationKey: src.key ?? randomUUID(),
      }).filter(([k]) => src.data[k] === undefined);
      save(
        src.file,
        src.raw.replace(
          /^﻿?---\r?\n/,
          (s) => s + additions.map(([k, v]) => k + ': ' + JSON.stringify(v) + newline).join('')
        ),
        src.raw
      );
      migrated.add(src.file);
      continue;
    }
    const accept = options.action === 'accept';
    if (accept) {
      if (
        !options.file ||
        !options.target ||
        !['manual', 'adopt', 'conflict', 'stale', 'incremental'].includes(status)
      )
        throw Error('Review one unlocked target');
    } else if (!['missing', 'stale', 'incremental'].includes(status)) continue;
    const prior = state.entries[entry];
    const output = accept
      ? dest.raw
      : row.changes
      ? await updateSections(src, dest, target, cfg, provider, row.changes)
      : await render(src, target, cfg, provider);
    const parts = accept ? undefined : snapshots(src.raw, output);
    const merged = row.changes && prior.generated !== dest.hash;
    if (!accept && row.changes) {
      if (!parts || JSON.stringify(parts.anchors) !== JSON.stringify(prior.parts.anchors))
        throw Error('Section alignment changed');
      // Keep generated hashes for untouched sections, including human corrections.
      parts.targets = parts.targets.map((hash, i) =>
        row.changes.includes(i) ? hash : prior.parts.targets[i]
      );
    }
    if (
      load(src.file) !== src.raw ||
      load(cfg.state) !== saved ||
      (dest && load(dest.file) !== dest.raw)
    )
      throw Error('Concurrent change, rescan');
    if (!accept) save(file, output, dest?.raw);
    state.entries[entry] = {
      sourceLang: src.lang,
      source: src.hash,
      generated: accept ? prior?.generated ?? null : merged ? null : fingerprint(output),
      accepted: fingerprint(output),
      parts,
    };
    const next = JSON.stringify(state, null, 2) + '\n';
    save(cfg.state, next, saved);
    saved = next;
  }
  return scan(cfg).rows;
}

function snapshots(source, target) {
  const a = sections(source, fingerprint),
    b = sections(target, fingerprint);
  if (
    a.blocks.length !== b.blocks.length ||
    a.anchors.length < 2 ||
    [a, b].some((s) => new Set(s.anchors).size !== s.anchors.length)
  )
    return undefined;
  return {
    headers: [a.header, b.header],
    anchors: [a.anchors, b.anchors],
    sources: a.blocks.map(fingerprint),
    targets: b.blocks.map(fingerprint),
  };
}

function aligned(src, dest, last) {
  if (!last?.parts || !src || !dest) return;
  const old = last.parts,
    now = snapshots(src.raw, dest.raw);
  if (
    !now ||
    JSON.stringify(old.headers) !== JSON.stringify(now.headers) ||
    JSON.stringify(old.anchors) !== JSON.stringify(now.anchors)
  )
    return;
  const changes = now.sources.flatMap((s, i) => (s === old.sources[i] ? [] : [i]));
  if (!changes.length || changes.some((i) => old.targets[i] !== now.targets[i] || !i)) return;
  return changes;
}

async function updateSections(src, dest, target, cfg, provider, changes) {
  const a = sections(src.raw, fingerprint),
    b = sections(dest.raw, fingerprint);
  const { header } = read(dest.raw);
  for (const i of changes) {
    // Stable headings are not part of the edit. Preserve the reviewed target heading.
    const note = { ...src, raw: read(src.raw).header + a.blocks[i].slice(a.headingLengths[i-1]) };
    const translated = await render(note, target, cfg, provider, true);
    b.blocks[i] = b.blocks[i].slice(0, b.headingLengths[i-1]) + read(translated).body;
  }
  return header + b.blocks.join('');
}
