import { parseArgs } from 'node:util';
import { config } from './site.mjs';
import { run } from './core.mjs';
import { plan } from './markdown.mjs';
import { chat } from './provider.mjs';
const bool = { type: 'boolean' },
  str = { type: 'string' };
const {
  values,
  positionals: [action],
} = parseArgs({
  allowPositionals: true,
  options: {
    file: str,
    target: str,
    collection: str,
    all: bool,
    apply: bool,
    'dry-run': bool,
    strict: bool,
    json: bool,
  },
});
if (!['translate', 'migrate', 'audit', 'validate', 'accept'].includes(action))
  throw Error('Unknown operation');
const rows = await run(
  config,
  {
    ...values,
    action,
    apply: values.apply && !values['dry-run'] && !['audit', 'validate'].includes(action),
  },
  chat
);
const report = rows
  .filter(
    (r) =>
      (!values.file || values.file === r.path) &&
      (!values.target || r.target === values.target) &&
      (!values.collection || values.collection === r.src?.collection)
  )
  .map(({ path, lang, target, route, url, status, src, dest, changes }) => ({
    path,
    lang: lang ?? '?',
    target,
    route,
    url,
    status,
    changes,
    estimatedCalls:
      src && ['metadata', 'missing', 'stale'].includes(status)
        ? 2 * plan(src, config).batches.length
        : undefined,
    key: src?.key,
    sibling: dest?.path,
  }));
if (values.json) process.stdout.write(JSON.stringify(report, null, 2));
else
  for (const r of report)
    console.info(r.status, r.path, r.lang, '→', r.target, r.route, r.url, r.sibling ?? '');
if (
  action === 'validate' &&
  rows.some(
    (r) =>
      !['accepted', 'ready', 'manual'].includes(r.status) &&
      (values.strict || r.src?.key || !['metadata', 'review'].includes(r.status))
  )
)
  process.exitCode = 1;
