import { openSync, closeSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scan, run } from './core.mjs';
import { config } from './site.mjs';
import { chat } from './provider.mjs';

export function gate(cfg, strict = cfg.strictCoverage || cfg.publish) {
  const { rows } = scan(cfg);
  const bad = rows.filter(
    (r) =>
      !['ready', 'accepted', 'manual'].includes(r.status) &&
      (strict || r.src?.key || !['metadata', 'review'].includes(r.status))
  );
  if (bad.length)
    throw Error(
      'Translation review required\n' +
        bad.map((r) => r.path + ' → ' + r.target + ' ' + r.status).join('\n')
    );
  return rows;
}

export async function prepare(cfg, provider, preview = false) {
  if (!cfg.publish || preview) return gate(cfg);
  const lock = cfg.state + '.lock.tmp';
  const fd = openSync(lock, 'wx');
  try {
    let { rows } = scan(cfg);
    if (
      rows.some(
        (r) =>
          !['metadata', 'missing', 'stale', 'incremental', 'ready', 'accepted', 'manual'].includes(
            r.status
          )
      )
    )
      return gate(cfg);
    if (rows.some((r) => r.status === 'metadata')) {
      rows = await run(cfg, { action: 'migrate', apply: true, all: true }, provider);
    }
    if (rows.some((r) => ['missing', 'stale', 'incremental'].includes(r.status)))
      await run(cfg, { action: 'translate', apply: true, all: true }, provider);
    return gate(cfg);
  } finally {
    closeSync(fd);
    unlinkSync(lock);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] ?? 'preview';
  if (!['local', 'preview', 'ci', 'release-check'].includes(mode))
    throw Error('Unknown publication mode: ' + mode);
  const strict = mode === 'release-check' || config.strictCoverage || config.publish;
  const rows = mode === 'local' ? await prepare(config, chat) : gate(config, strict);
  if (strict) {
    const paths = [config.state, ...rows.flatMap((r) => [join(config.root, r.path), r.file])];
    for (const file of paths) {
      const path = relative('.', file);
      const ignored = execFileSync(
        'git',
        ['ls-files', '--others', '--ignored', '--exclude-standard', '--', path],
        { encoding: 'utf8' }
      );
      if (ignored.trim()) throw Error('Required translation file ignored by Git: ' + path);
    }
  }
  console.info(strict ? 'Strict coverage passed' : 'Legacy migration policy active');
}
