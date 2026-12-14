import { parseArgs } from 'node:util';
import { run, scan } from './core.mjs';
import { config } from './site.mjs';

const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean' } } });
const { rows } = scan(config);
const conflicts = rows.filter((row) => row.status === 'conflict');

if (!conflicts.length) console.info('No translation conflicts to accept.');

for (const { path, target } of conflicts) {
  if (!values['dry-run']) {
    await run(config, { action: 'accept', apply: true, file: path, target });
  }
  console.info(`${values['dry-run'] ? 'Would accept' : 'Accepted'} ${path} → ${target}`);
}
