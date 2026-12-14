import fs from 'node:fs';
import path from 'node:path';
import { read } from './markdown.mjs';
import { config, isSibling } from './site.mjs';

// Compute visibility before touching public/. A private parent owns its entire tree.
export function mediaPolicy(root = config.root) {
  const blocked = new Set();
  const concealed = new Set();
  const visible = new Set();
  const notes = [];
  function walk(dir, kind) {
    if (!fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name);
      if (item.name.startsWith('.') || item.isSymbolicLink()) {
        blocked.add(file);
        continue;
      }
      if (item.isDirectory()) walk(file, kind);
      else if (/\.mdx?$/i.test(item.name) && !(kind === 'books' && item.name === 'categories.md')) {
        const raw = fs.readFileSync(file, 'utf8');
        const { data } = read(raw);
        const hidden =
          data.private ||
          data.draft ||
          data.publish === false ||
          (kind === 'books' && !config.collections.books.eligible(data));
        const sibling = isSibling(item.name);
        if (hidden && !sibling && /^index\.mdx?$/i.test(item.name)) blocked.add(dir);
        notes.push({ file, raw, hidden, sibling, kind });
      }
    }
  }
  for (const kind of [...Object.keys(config.collections), 'docs']) walk(path.join(root, kind), kind);
  function excluded(file) {
    for (let p = file; p !== path.dirname(p); p = path.dirname(p)) {
      if (blocked.has(p)) return true;
    }
    return false;
  }
  const originals = new Set(notes.filter((n) => !n.sibling && !n.hidden).map((n) => n.file));
  for (const { file, raw, hidden, sibling, kind } of notes) {
    const orphan = sibling && !originals.has(file.replace(/\.[^.]+\.md$/, '.md'));
    const names = hidden || orphan || excluded(file) ? concealed : visible;
    // Collect destinations, not arbitrary occurrences of a filename in prose.
    const references = raw.matchAll(
      /(?:\[\[|\]\(<?|^\s*[\w-]+:\s*["']?|\b(?:src|href)=["'])([^\n\]\)"'<>|?#]+?\.[a-z0-9]{2,5})(?=[\])>"'|?#\s]|$)/gim
    );
    for (const [, ref] of references) {
      if (/^\w+:\/\//.test(ref)) continue;
      let dest = ref.replaceAll('\\', '/');
      try {
        dest = decodeURIComponent(dest);
      } catch {
        continue;
      }
      const parts = dest.replace(/^\//, '').split('/');
      const collection = config.collections[parts[0]] ? parts[0] : kind;
      const name = parts.at(-1).toLowerCase();
      names.add(collection + '/' + name);
      if (parts.includes('attachments')) {
        names.add(
          collection +
            '/attachments/' +
            parts
              .slice(parts.indexOf('attachments') + 1)
              .join('/')
              .toLowerCase()
        );
      } else if (parts.length === 1 && path.dirname(file) === path.join(root, kind)) {
        names.add(collection + '/attachments/' + name);
      }
    }
  }
  return (file) => {
    const relative = path.relative(root, file).split(path.sep);
    const name = relative[0] + '/' + path.basename(file).toLowerCase();
    if (excluded(file) || (concealed.has(name) && !visible.has(name))) return 'blocked';
    if (relative[1] === 'attachments') {
      const shared = relative.join('/').toLowerCase();
      if (concealed.has(shared) && !visible.has(shared)) return 'blocked';
      if (!visible.has(shared)) return 'unreferenced';
    }
    return 'public';
  };
}
