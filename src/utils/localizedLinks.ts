import { parse } from 'parse5';
import { render } from 'astro:content';
import { siteConfig } from '@/config';
import { puzzleBlueprintPaths } from '@/apps/puzzle-blueprint/paths';
import { languages, localizedPages, type LocalPage } from './locales';

function decoded(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
const key = (s: string) =>
  decoded(s)
    .normalize('NFC')
    .toLowerCase()
    .replace(/\.mdx?$/, '')
    .replace(/\/index$/, '')
    .replace(/^\/|\/$/g, '');
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const headings = async (p: LocalPage) => (await render(p.entry)).headings;
async function fragment(hash: string, target: LocalPage, group: LocalPage[]) {
  if (!hash || !target.entry) return hash;
  const id = decoded(hash.slice(1));
  const to = await headings(target);
  const matches = (h: { slug: string; text: string }) => h.slug === id || key(h.text) === key(id);
  if (to.some((h) => h.slug === id)) return hash;
  for (const page of group) {
    const from = await headings(page);
    const index = from.findIndex(matches);
    // A repeated heading depth can hide a reorder. Never guess between peers.
    if (
      index >= 0 &&
      from.length === to.length &&
      from.every((h, i) => h.depth === to[i].depth) &&
      from.filter((h) => h.depth === from[index].depth).length === 1
    )
      return '#' + to[index].slug;
  }
  return hash;
}

// Patch only anchor offsets. Re-serializing the document can change inline scripts and whitespace.
export async function localizeLinks(html: string, current: LocalPage) {
  const pages = await localizedPages();
  const origin = new URL(siteConfig.site).origin;
  const changes: { start: number; end: number; text: string }[] = [];
  async function visit(node: any): Promise<void> {
    if (node.tagName === 'a') {
      const attrs = Object.fromEntries(node.attrs.map((a: any) => [a.name, a.value]));
      const raw = attrs.href;
      if (!raw || attrs.hreflang || 'download' in attrs) return;
      let url: URL;
      try {
        url = new URL(raw, origin + current.base);
      } catch {
        return;
      }
      if (url.origin !== origin) return;
      if (Object.values(puzzleBlueprintPaths).some((path) => key(path) === key(url.pathname))) {
        const attr = node.sourceCodeLocation?.attrs?.href;
        if (attr) {
          url.pathname = current.lang === 'es' ? puzzleBlueprintPaths.es : puzzleBlueprintPaths.en;
          changes.push({
            start: attr.startOffset,
            end: attr.endOffset,
            text: 'href="' + escape(url.href) + '"' + ('data-no-swup' in attrs ? '' : ' data-no-swup'),
          });
        }
        return;
      }
      const wiki = attrs['data-wikilink'];
      let base = pages.find((p) => key(p.path) === key(url.pathname))?.base;
      const relative = attrs['data-vault-link'];
      if (relative && current.entry?.filePath) {
        const note = new URL(
          relative,
          new URL(current.entry.filePath.replaceAll('\\', '/'), origin + '/')
        );
        const source = pages.find(
          (p) =>
            p.original && p.entry?.filePath?.replaceAll('\\', '/') === decoded(note.pathname.slice(1))
        );
        if (source) {
          base = source.base;
          url.search = note.search;
          url.hash = note.hash;
        }
      }
      if (wiki || (!base && /\.mdx?$/.test(url.pathname))) {
        const reference = key(wiki || url.pathname);
        const candidates = new Set(
          pages
            .filter(
              (p) =>
                p.entry &&
                [
                  p.entry.id,
                  p.entry.data.title,
                  p.entry.filePath?.replaceAll('\\', '/').split('content/')[1],
                ].some((s) => s && key(s) === reference)
            )
            .map((p) => p.base)
        );
        if (candidates.size > 1) {
          const attr = node.sourceCodeLocation?.attrs?.href;
          if (attr)
            changes.push({
              start: attr.startOffset,
              end: attr.endOffset,
              text: 'aria-disabled="true" data-ambiguous-link data-localized',
            });
          return;
        }
        if (candidates.size === 1) base = [...candidates][0];
      }
      const group = pages.filter((p) => p.base === base);
      const target = group.find((p) => p.lang === current.lang);
      if (!target) {
        // A locale change must reload the persistent header, palette and document language.
        const fallback = group.find((p) => p.original)?.lang ?? 'es';
        const attr = node.sourceCodeLocation?.attrs?.href;
        if (
          attr &&
          fallback !== current.lang &&
          !raw.startsWith('#') &&
          !/\.[a-z0-9]+$/i.test(url.pathname)
        ) {
          changes.push({
            start: attr.endOffset,
            end: attr.endOffset,
            text:
              ' data-no-swup hreflang="' +
              fallback +
              '" title="' +
              escape(languages[fallback].label) +
              '"',
          });
        }
        return;
      }
      const hash = await fragment(url.hash, target, group);
      const href = (raw.startsWith('#') ? '' : target.path + url.search) + hash;
      const loc = node.sourceCodeLocation;
      const attr = loc?.attrs?.href;
      if (!attr) return;
      changes.push({
        start: attr.startOffset,
        end: attr.endOffset,
        text: 'href="' + escape(href) + '"' + (wiki ? ' data-localized' : ''),
      });
      if (wiki && attrs['data-display-override'] === '' && target.entry && loc.endTag)
        changes.push({
          start: loc.startTag.endOffset,
          end: loc.endTag.startOffset,
          text: escape(target.entry.data.title),
        });
    } else for (const child of node.childNodes ?? []) await visit(child);
  }
  await visit(parse(html, { sourceCodeLocationInfo: true }));
  for (const c of changes.sort((a, b) => b.start - a.start))
    html = html.slice(0, c.start) + c.text + html.slice(c.end);
  return html;
}
