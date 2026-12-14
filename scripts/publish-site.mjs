import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { setTimeout as wait } from 'node:timers/promises';

const repo = 'perezbalen/astro_jrp';
const site = 'https://joserafaelperez.com/';
const remote = 'https://github.com/' + repo + '.git';
const root = fileURLToPath(new URL('../', import.meta.url));

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 32 * 1024 ** 2, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(result.stderr || command + ' failed.');
  return result.stdout?.trimEnd() || '';
}
const git = (...args) => run('git', args);
const paths = raw => raw.split('\0').filter(Boolean);

export function publishable(path) {
  if (/(^|\/)(\.|node_modules\/|dist\/|credentials?([./_-]|$)|secrets?([./_-]|$))|\.(pem|key|pfx|p12|log|bak|tmp|local|env)$/i.test(path)) return false;
  if (/^public\/(pages|posts|docs|projects|special|graph)\//.test(path)) return false;
  return /^(src|scripts|public)\//.test(path) ||
    /^(Publish_Site\.bat|Launch_Local\.bat|Accept_Translations\.bat|package\.json|pnpm-lock\.yaml|tsconfig\.json|(astro|tailwind|vite)\.config\.mjs)$/.test(path);
}

// Preview the exact tree without disturbing the user's Git index.
export function snapshot() {
  const files = [...new Set(paths(git('ls-files', '-z', '-m', '-d', '-o', '--exclude-standard')))];
  const selected = files.filter(publishable);
  const skipped = files.filter(file => !publishable(file));
  const dir = mkdtempSync(join(tmpdir(), 'jrp-publish-'));
  const env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') };
  const index = (...args) => run('git', args, { env });
  try {
    index('read-tree', 'HEAD');
    if (selected.length) run('git', ['--literal-pathspecs', 'add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'],
      { env, input: selected.join('\0') + '\0' });
    const tree = index('write-tree');
    const changed = paths(index('diff', '--cached', '--no-renames', '--name-only', '-z'));
    const summary = index('diff', '--cached', '--name-status');
    return { tree, changed, summary, skipped };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function checkState(head) {
  for (const marker of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-apply', 'rebase-merge']) {
    if (existsSync(git('rev-parse', '--git-path', marker))) throw Error('Finish the pending Git operation first.');
  }
  if (git('branch', '--show-current') !== 'main' || git('rev-parse', 'HEAD') !== head)
    throw Error('Branch or commit changed. Run again from main.');
  if (git('diff', '--cached', '--name-only')) throw Error('Review your staged changes first. Nothing was unstaged.');
  if (git('remote', 'get-url', 'origin') !== remote || git('remote', 'get-url', '--push', '--all', 'origin') !== remote)
    throw Error('Unexpected origin. Check the fetch and push URLs.');
  git('fetch', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main');
  if (git('merge-base', 'HEAD', 'origin/main') !== git('rev-parse', 'origin/main'))
    throw Error('Remote main has changes. Sync with Git before publishing.');
}

export async function monitor(sha, request = fetch, sleep = wait) {
  const actions = 'https://github.com/' + repo + '/actions';
  const api = 'https://api.github.com/repos/' + repo + '/actions/workflows/deploy.yml/runs?event=push&head_sha=' + sha;
  let deployed = false;
  let checkActions = true;
  console.info('Tracking ' + sha.slice(0, 8) + ' at ' + actions);
  for (let attempt = 0; attempt < 40; attempt++) {
    if (attempt) await sleep(15000);
    const get = url => request(url, { signal: AbortSignal.timeout(12000), headers: { 'Cache-Control': 'no-cache' } });
    if (!deployed && checkActions) {
      let job;
      try {
        const response = await get(api);
        if ([401, 403, 404, 429].includes(response.status)) {
          checkActions = false;
          console.warn('Actions unavailable. Checking the live revision directly.');
        } else if (response.ok) {
          job = (await response.json()).workflow_runs.find(r => r.head_sha === sha);
        }
      } catch { console.warn('GitHub temporarily unreachable. Retrying.'); }
      if (job?.conclusion && job.conclusion !== 'success') throw Error('Deployment ' + job.conclusion + '. See ' + job.html_url);
      deployed = job?.conclusion === 'success';
      if (deployed) console.info('GitHub Pages deployment succeeded.');
      else if (checkActions) { console.info(job?.status || 'Waiting for workflow...'); continue; }
    }
    try {
      const response = await get(site + '?revision=' + sha + '&attempt=' + attempt);
      if (response.ok && (await response.text()).includes('name="site-revision" content="' + sha + '"')) {
        console.info('Verified live at ' + site);
        return;
      }
    } catch { /* Retry while GitHub Pages propagates. */ }
  }
  throw Error('Could not confirm the live revision. Check ' + actions + ' before retrying.');
}

async function publish() {
  process.chdir(root);
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || !['--dry-run', '--status'].includes(args[0])))
    throw Error('Use --dry-run, --status or no arguments.');
  const head = git('rev-parse', 'HEAD');
  if (args[0] === '--status') return monitor(head);
  checkState(head);
  const ahead = git('log', '--oneline', 'origin/main..HEAD');
  if (ahead) console.info('Already committed locally (will also be pushed)\n' + ahead);
  let before = snapshot();
  if (!before.changed.length && !ahead) {
    console.info('No site changes to publish.', before.skipped);
    return;
  }
  run(process.execPath, ['scripts/i18n/publish.mjs', args[0] === '--dry-run' ? 'preview' : 'local'], {stdio:'inherit'});
  before = snapshot();
  console.info('Checking site with pnpm run verify...');
  if (process.platform === 'win32') {
    run('cmd.exe', ['/d', '/c', 'pnpm.cmd run verify'], { stdio: 'inherit' });
  } else {
    run('pnpm', ['run', 'verify'], { stdio: 'inherit' });
  }
  const plan = snapshot();
  console.info('Site changes\n' + plan.summary);
  if (plan.skipped.length) console.info('Excluded\n' + plan.skipped.join('\n'));
  if (before.tree !== plan.tree) throw Error('Files changed during verification. Review the changes and run again.');
  if (args[0] === '--dry-run') return console.info('Preview complete. No commit or push.');
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question('Publish these changes to main? [y/N] ');
    if (!/^y(es)?$/i.test(answer.trim())) return console.info('Cancelled.');
  } finally { prompt.close(); }
  checkState(head);
  if (snapshot().tree !== plan.tree) throw Error('Files changed after preview. Run again.');
  if (plan.changed.length) commitPlan(plan);
  const sha = git('rev-parse', 'HEAD');
  if (git('rev-parse', 'HEAD^{tree}') !== plan.tree) throw Error('Commit differs from preview. Review locally before pushing.');
  console.info('Pushing ' + sha);
  git('push', 'origin', sha + ':refs/heads/main');
  await monitor(sha);
}

export function commitPlan(plan) {
  run('git', ['--literal-pathspecs', 'add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'],
    { input: plan.changed.join('\0') + '\0' });
  if (git('write-tree') !== plan.tree) throw Error('Index changed. Review staged files before publishing.');
  git('commit', '-m', 'Publish site ' + new Date().toISOString());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  publish().catch(error => { console.error(error.message); process.exitCode = 1; });
}
