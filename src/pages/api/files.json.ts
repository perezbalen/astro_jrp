import type { APIRoute } from 'astro';
import { config,isSibling } from '../../../scripts/i18n/site.mjs';
import {read} from '../../../scripts/i18n/markdown.mjs';
import {mediaPolicy} from '../../../scripts/i18n/media.mjs';
import fs from 'node:fs';
import path from 'node:path';

// Recursively list all files under src/content
function listAllFiles(dir: string, visibility: ReturnType<typeof mediaPolicy>): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    // Skip Obsidian internals
    if (entry.name.startsWith('.') || isSibling(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listAllFiles(full, visibility));
    } else if (entry.isFile()) {
      if (/\.mdx?$/.test(entry.name)) {
        try {
          const {data}=read(fs.readFileSync(full,'utf8'));
          if(data.draft || data.private || data.publish===false || data.noIndex) continue;
          if(full.includes(path.sep+'books'+path.sep) && !config.collections.books.eligible(data as any)) continue;
        } catch { continue; }
      }
      if (visibility(full) === 'public') results.push(full);
    }
  }
  return results;
}

export const GET: APIRoute = async () => {
  try {
    const contentRoot = path.join(process.cwd(), 'src', 'content');
    const visibility = mediaPolicy(contentRoot);
    const files = Object.keys(config.collections).flatMap(kind=>listAllFiles(path.join(contentRoot,kind),visibility))
      .filter((p) => !p.includes(`${path.sep}bases${path.sep}`))
      .map((p) => {
        const base = path.basename(p);
        if (base.toLowerCase().endsWith('.md')) {
          // Remove .md to match Obsidian “file name” display for notes
          return base.slice(0, -3);
        }
        return base; // keep extension for assets (png, wav, pdf, etc.)
      })
      .sort((a, b) => a.localeCompare(b));

    // Return as a simple array of names (duplicates allowed)
    return new Response(JSON.stringify(files), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Failed to enumerate files' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};


