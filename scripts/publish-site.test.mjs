import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commitPlan, monitor, publishable, snapshot } from './publish-site.mjs';

test('only site paths are candidates', () => {
  for (const path of ['src/content/.obsidian/app.json', 'src/.env.local', 'src/keys/private.pem',
    'documents/private.md', 'public/pages/about/photo.webp', 'public/graph/graph-data.json',
    'public/posts/thumbnails/resized/image.webp', '.github/workflows/deploy.yml']) {
    assert.equal(publishable(path), false, path);
  }
  for (const path of ['src/content/special/home.md', 'src/pages/index.astro', 'public/apps/demo/index.html',
    'src/content/pages/about/photo.jpg', 'pnpm-lock.yaml']) assert.equal(publishable(path), true, path);
});

test('preview leaves the index untouched and commits literal filenames and deletions', () => {
  const cwd = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), 'site-fixture-'));
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  try {
    process.chdir(dir);
    git('init', '-q', '-b', 'main');
    git('config', 'user.name', 'Fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    mkdirSync('src');
    writeFileSync('src/old.md', 'old');
    writeFileSync('src/page.astro', 'original');
    git('add', 'src');
    git('commit', '-qm', 'fixture');
    unlinkSync('src/old.md');
    writeFileSync('src/page.astro', 'edited');
    writeFileSync('src/[my page].astro', 'added');
    writeFileSync('src/.env', 'private');
    const plan = snapshot();
    assert.equal(git('diff', '--cached', '--name-only'), '');
    assert.deepEqual(plan.skipped, ['src/.env']);
    assert.equal(plan.changed.length, 3);
    commitPlan(plan);
    assert.equal(git('rev-parse', 'HEAD^{tree}'), plan.tree);
    assert.equal(git('status', '--short'), '?? src/.env');
  } finally {
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true });
  }
});

test('only confirms a matching live revision after deployment', async () => {
  const workflow = conclusion => Response.json({ workflow_runs: [{ head_sha: 'abc', conclusion }] });
  const responses = [workflow(null), workflow('success'), new Response('old'),
    new Response('<meta name="site-revision" content="abc">')];
  await monitor('abc', async () => responses.shift(), async () => {});
  assert.equal(responses.length, 0);
  await assert.rejects(monitor('abc', async () => workflow('failure')), /Deployment failure/);
});
