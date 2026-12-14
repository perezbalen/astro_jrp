import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gate, prepare } from './publish.mjs';
import { config } from './site.mjs';
import { scan, run, filename } from './core.mjs';
import { read } from './markdown.mjs';
import { mediaPolicy } from './media.mjs';

function fixture(t, lang = 'es', base = 'story.v2') {
  const root = fs.mkdtempSync(join(tmpdir(), 'vault-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cfg = {
    ...config,
    root,
    state: join(root, 'state.json'),
    collections: { fiction: { prefix: 'read/' } },
  };
  fs.writeFileSync(cfg.state, '{"version":1,"entries":{}}');
  const file = 'fiction/' + base + '.md',
    src = join(root, file);
  fs.mkdirSync(join(src, '..'), { recursive: true });
  const original =
    '---\nlang: ' +
    lang +
    '\ntitle: Film\nunknown: [42, true]\ndraft: false\n---\n## Hello\n\n[Read](./other) ![Photo](pic.jpg) [[Story|Label]] ![[movie]]\n\n> [!note] Text\n\n`code` $x$\n\n~~~js\nalert(1)\n~~~\n';
  fs.writeFileSync(src, original);
  const opts = { file, apply: true, action: 'translate' };
  const execute = (provider, changes = {}) => run(cfg, { ...opts, ...changes }, provider);
  return { src, cfg, execute, original, status: () => scan(cfg).rows[0].status };
}
const mock = ({ texts }) => texts.map((s) => 'T ' + s);
const get = (f) => fs.readFileSync(f, 'utf8');
for (const [lang, base] of [
  ['es', 'story.v2'],
  ['en', 'a/b/index'],
])
  test('safe sibling ' + lang, async (t) => {
    const { execute, src, cfg, original, status } = fixture(t, lang, base);
    await execute(mock, { action: 'migrate', apply: false });
    assert.equal(get(src), original);
    await execute(mock, { action: 'migrate' });
    assert.equal(read(get(src)).body, read(original).body);
    const [row] = await execute(mock);
    assert.equal(row.status, 'ready');
    assert.equal(row.target, lang === 'es' ? 'en' : 'es');
    assert.equal(row.file, src.replace(/\.md$/, '.' + row.target + '.md'));
    const raw = get(row.file),
      state = get(cfg.state);
    for (const text of [
      '[T Read](./other)',
      '![T Photo](pic.jpg)',
      '[[Story|Label]]',
      '![[movie]]',
      '[!note]',
      '`code`',
      '$x$',
      'alert(1)',
    ])
      assert.ok(raw.includes(text), text);
    assert.deepEqual(read(raw).data.unknown, [42, true]);
    await execute(assert.fail);
    assert.equal(state, get(cfg.state));
    fs.appendFileSync(src, '\nNew text');
    assert.equal(status(), 'stale');
    for (const bad of [
      () => [],
      () => {
        throw Error('offline');
      },
      () => ['<script>'],
    ])
      await assert.rejects(execute(bad));
    assert.equal(state, get(cfg.state));
    assert.equal(raw, get(row.file));
    await execute(mock);
    fs.appendFileSync(row.file, '\nHuman');
    await execute(assert.fail);
    assert.equal(status(), 'manual');
    fs.appendFileSync(src, '\nMore');
    await execute(assert.fail);
    assert.equal(status(), 'conflict');
    assert.ok(get(row.file).endsWith('Human'));
    await execute(assert.fail, { action: 'accept', target: row.target });
    assert.equal(status(), 'accepted');
    fs.writeFileSync(row.file, get(row.file).replace('draft: false', 'translationLocked: true'));
    assert.match(status(), /^locked/);
    fs.renameSync(src, join(src, '../new.md'));
    assert.equal(status(), 'locked-moved');
    fs.unlinkSync(join(src, '../new.md'));
    assert.equal(status(), 'orphan');
  });
test('BCP 47, duplicates, untracked targets and drafts', async (t) => {
  const { src, cfg, execute, status } = fixture(t);
  assert.deepEqual(filename('a.b.pt-BR.md', ['pt-BR']), { suffix: 'pt-BR', base: 'a.b' });
  await execute(mock, { action: 'migrate' });
  const [row] = await execute(mock);
  fs.writeFileSync(cfg.state, '{"version":1,"entries":{}}');
  assert.equal(status(), 'adopt');
  await execute(assert.fail);
  fs.copyFileSync(row.file, join(src, '../duplicate.en.md'));
  assert.throws(() => scan(cfg), /Duplicate/);
  fs.unlinkSync(join(src, '../duplicate.en.md'));
  fs.writeFileSync(src, get(src).replace('draft: false', 'draft: true'));
  assert.equal(scan(cfg).rows.length, 0);
});

test('strict prepublish blocks incomplete CI, commits no files in preview, and never retries conflicts', async (t) => {
  const { cfg, src, execute } = fixture(t);
  gate(cfg);
  assert.throws(() => gate(cfg, true), /metadata/);
  await execute(mock, { action: 'migrate' });
  cfg.publish = true;
  await assert.rejects(prepare(cfg, assert.fail, true), /missing/);
  const [row] = await prepare(cfg, mock);
  assert.equal(row.status, 'ready');
  await prepare(cfg, assert.fail);
  fs.appendFileSync(src, '\nUpdate');
  await assert.rejects(
    prepare(cfg, () => {
      throw Error('offline');
    }),
    /offline/
  );
  assert.throws(() => gate(cfg), /stale/);
  fs.appendFileSync(row.file, '\nCorrection');
  await assert.rejects(prepare(cfg, assert.fail), /conflict/);
});
test('independent sections merge once, corrections never become generated text', async (t) => {
  const { src, execute, status } = fixture(t);
  fs.appendFileSync(src, '\n## Second\n\nFinal paragraph.\n');
  await execute(mock, { action: 'migrate' });
  const [row] = await execute(mock);
  fs.writeFileSync(row.file, get(row.file).replace('T Read', 'Human correction'));
  fs.writeFileSync(src, get(src).replace('Final paragraph', 'Updated paragraph'));
  assert.equal(status(), 'incremental');
  await execute((req) => {
    assert.ok(!req.texts.includes('Read'));
    return mock(req);
  });
  assert.ok(get(row.file).includes('Human correction'));
  assert.ok(get(row.file).includes('Updated paragraph'));
  await execute(assert.fail);
  fs.writeFileSync(src, get(src).replace('Read', 'Study'));
  assert.equal(status(), 'conflict');
  await execute(assert.fail);
  fs.appendFileSync(src, '\n## Inserted heading');
  assert.equal(status(), 'conflict');
});

test('strict coverage can run with local generation disabled', async (t) => {
  const { cfg, src, execute, original } = fixture(t);
  cfg.strictCoverage = true;
  cfg.publish = false;
  const state = get(cfg.state);
  await assert.rejects(prepare(cfg, assert.fail), /metadata/);
  assert.equal(get(src), original);
  assert.equal(get(cfg.state), state);
  await execute(mock, { action: 'migrate' });
  await assert.rejects(prepare(cfg, assert.fail), /missing/);
  const [row] = await execute(mock);
  const approved = [get(src), get(row.file), get(cfg.state)];
  assert.equal((await prepare(cfg, assert.fail))[0].status, 'ready');
  assert.deepEqual([get(src), get(row.file), get(cfg.state)], approved);
});
test('third locale, unknown fields, explicit source suffix and collection policy', async (t) => {
  const { src, cfg } = fixture(t);
  cfg.locales = { ...cfg.locales, 'pt-BR': { label: 'Português', words: '' } };
  cfg.collections.fiction.preserve = ['title'];
  const file = src.replace(/\.md$/, '.es.md');
  fs.renameSync(src, file);
  await run(cfg, { action: 'migrate', apply: true, all: true }, assert.fail);
  const rows = await run(cfg, { action: 'translate', apply: true, all: true }, mock);
  assert.deepEqual(
    rows.map((r) => r.target),
    ['en', 'pt-BR']
  );
  for (const row of rows) {
    assert.equal(row.status, 'ready');
    assert.equal(read(get(row.file)).data.title, 'Film');
  }
  cfg.locales.xx_XX = { label: 'invalid' };
  assert.throws(() => scan(cfg));
});
test('opt-in publisher creates metadata locally, preview is read-only, malformed locks fail closed', async (t) => {
  const { src, cfg, original } = fixture(t);
  cfg.publish = true;
  await assert.rejects(prepare(cfg, assert.fail, true), /metadata/);
  assert.equal(get(src), original);
  const [row] = await prepare(cfg, mock);
  assert.equal(row.status, 'ready');
  assert.equal(read(get(src)).body, read(original).body);
  fs.writeFileSync(row.file, get(row.file).replace('draft: false', 'translationLocked: "false"'));
  assert.throws(() => scan(cfg), /boolean/);
});
test('table, footnotes, Obsidian comments and inline code are protected', async (t) => {
  const { src, execute } = fixture(t);
  fs.appendFileSync(
    src,
    '\n| Name | Value |\n| --- | --- |\n| Camera | Lens |\n\nText[^a]\n\n[^a]: Footnote\n\n%% private comment %%\n'
  );
  await execute(mock, { action: 'migrate' });
  const [row] = await execute((req) => {
    assert.doesNotMatch(JSON.stringify(req.texts), /private comment|alert|pic\.jpg|Story|code/);
    return mock(req);
  });
  assert.match(get(row.file), /\| T Camera \| T Lens \|/);
  assert.match(get(row.file), /\[\^a\]: T Footnote/);
});

test('accept incremental review without overwriting, reject invalid state and concurrent changes', async (t) => {
  const { src, execute, cfg, status } = fixture(t, 'es', 'story');
  fs.appendFileSync(src, '\n## Second\n\nFinal paragraph.\n');
  await execute(mock, { action: 'migrate' });
  const [row] = await execute(mock);
  const initial = get(row.file);
  fs.appendFileSync(src, 'Updated');
  assert.equal(status(), 'incremental');
  await execute(assert.fail, { action: 'accept', target: 'en' });
  assert.equal(get(row.file), initial);
  const saved = get(cfg.state);
  fs.appendFileSync(src, 'Again');
  await assert.rejects(
    execute((req) => {
      fs.appendFileSync(row.file, 'Manual');
      return mock(req);
    }),
    /Concurrent/
  );
  assert.ok(get(row.file).endsWith('Manual'));
  assert.equal(get(cfg.state), saved);
  fs.writeFileSync(cfg.state, '{"version":1,"entries":[]}');
  assert.throws(status, /Invalid translation state/);
  const damaged = JSON.parse(saved);
  Object.values(damaged.entries)[0].parts = { sources: [] };
  fs.writeFileSync(cfg.state, JSON.stringify(damaged));
  await assert.rejects(execute(assert.fail), /Invalid translation state entry/);
  assert.ok(get(row.file).endsWith('Manual'));
  fs.writeFileSync(cfg.state, '{"version":1,"entries":{}}');
  await execute(assert.fail);
  assert.equal(status(), 'adopt');
});

import { createChat } from './provider.mjs';
const settings = () => ({ key: 'fake', model: 'mock' });
const answer = (texts) =>
  Response.json({
    choices: [
      {
        finish_reason: 'stop',
        message: {
          content: JSON.stringify(
            Array.isArray(texts)
              ? Object.fromEntries(texts.map((s, i) => ['part_' + (i + 1), s]))
              : texts
          ),
        },
      },
    ],
  });
test('duplicate italic markup needs an exact annotation, other markup never advances state', async (t) => {
  const { execute, cfg, src } = fixture(t, 'es');
  cfg.glossaryFile = join(cfg.root, 'local-glossary.json');
  fs.writeFileSync(
    cfg.glossaryFile,
    JSON.stringify({ en: { voz: 'US English', terminos: [], cursiva: 'Italicize jouissance.' } })
  );
  fs.appendFileSync(src, '\n\njouissance.\n');
  const [pending] = await execute(assert.fail, { action: 'migrate' });
  const before = get(cfg.state);
  const simulate = (value) =>
    createChat({
      settings,
      request: async (_, opts) => {
        const { messages, response_format } = JSON.parse(opts.body);
        const { original } = JSON.parse(messages[1].content);
        if (!response_format.json_schema.schema.properties.italics) return answer(original);
        const part = Object.keys(original).find((k) => original[k] === 'jouissance.');
        return answer({ ...original, [part]: value, italics: [{ part, term: 'jouissance' }] });
      },
    });
  for (const bad of ['**jouissance**.', '*jouissance.', 'jouissance *extra*.', 'a*jouissance*.']) {
    await assert.rejects(execute(simulate(bad)), /Unsafe provider/);
    assert.equal(get(cfg.state), before);
    assert.ok(!fs.existsSync(pending.file));
  }
  const [done] = await execute(simulate('*jouissance*.'));
  assert.match(get(done.file), /_jouissance_\./);
  await execute(assert.fail);
});

test('private, unpublished and draft groups never reach the provider', async (t) => {
  for (const flag of ['private: true', 'publish: false', 'draft: true']) {
    const { src, cfg, execute } = fixture(t);
    await execute(assert.fail, { action: 'migrate' });
    const before = get(cfg.state);
    fs.writeFileSync(src, get(src).replace('draft: false', flag));
    assert.deepEqual(scan(cfg).rows, []);
    await assert.rejects(execute(assert.fail), /No matching eligible source/);
    assert.equal(get(cfg.state), before);
  }
});

test('locked original and reordered sections protect human revisions', async (t) => {
  const { execute, src, status } = fixture(t);
  fs.appendFileSync(src, '\n## Next\n\nSecond.\n');
  await execute(assert.fail, { action: 'migrate' });
  const [row] = await execute(mock);
  fs.appendFileSync(row.file, 'Human');
  const revised = get(row.file);
  fs.writeFileSync(
    src,
    get(src).replace('## Hello', '## Next').replace('## Next\n\nSecond', '## Hello\n\nSecond')
  );
  assert.equal(status(), 'conflict');
  await execute(assert.fail);
  fs.writeFileSync(src, get(src).replace('draft: false', 'translationLocked: true'));
  assert.equal(status(), 'locked-conflict');
  await execute(assert.fail);
  assert.equal(get(row.file), revised);
});

test('hidden folders, orphan media and private shared attachments stay outside public', (t) => {
  const { cfg } = fixture(t);
  const file = (name) => join(cfg.root, name);
  for (const flag of ['draft: true', 'private: true', 'publish: false']) {
    const id = flag.split(':')[0];
    fs.mkdirSync(file('posts/' + id), { recursive: true });
    fs.writeFileSync(
      file('posts/' + id + '/index.md'),
      '---\n' + flag + '\n---\n![[attachments/' + id + '.pdf]]'
    );
  }
  fs.writeFileSync(file('posts/public.md'), '---\ntitle: Public\n---\n![[attachments/open.pdf]]');
  const visibility = mediaPolicy(cfg.root);
  for (const id of ['draft', 'private', 'publish']) {
    assert.equal(visibility(file('posts/' + id + '/attachments/image.png')), 'blocked');
    assert.equal(visibility(file('posts/attachments/' + id + '.pdf')), 'blocked');
  }
  assert.equal(visibility(file('posts/attachments/open.pdf')), 'public');
  assert.equal(visibility(file('posts/attachments/unused.pdf')), 'unreferenced');
});
test('OpenAI translates then polishes in both regional varieties', async () => {
  for (const [target, language] of [
    ['en', 'American English'],
    ['es', 'Latin American Spanish'],
  ]) {
    const calls = [];
    const chat = createChat({
      settings,
      request: async (url, opts) => {
        assert.equal(url, 'https://api.openai.com/v1/chat/completions');
        const { messages } = JSON.parse(opts.body);
        calls.push(messages);
        return answer([calls.length === 1 ? 'Draft' : 'Polished']);
      },
    });
    assert.deepEqual(
      await chat({ source: target === 'es' ? 'en' : 'es', target, texts: ['Original'] }),
      ['Polished']
    );
    assert.equal(calls.length, 2);
    for (const [prompt] of calls)
      assert.ok(prompt.content.includes(language) && prompt.content.includes('professional jargon'));
    assert.match(calls[1][0].content, /Polish the language/);
    assert.deepEqual(JSON.parse(calls[1][1].content), {
      original: { part_1: 'Original' },
      draft: { part_1: 'Draft' },
    });
  }
});
test('OpenAI failures stop immediately and preserve the existing translation and state', async (t) => {
  const { execute, cfg, src } = fixture(t, 'es', 'sample');
  await execute(mock, { action: 'migrate' });
  const [row] = await execute(mock);
  const before = get(row.file),
    state = get(cfg.state);
  fs.appendFileSync(src, 'New text');
  for (const [status, code, pattern] of [
    [429, 'api_key_spend_limit_exceeded', /monthly reset/],
    [429, 'rate_limit_exceeded', /Temporary/],
    [429, 'insufficient_quota', /billing/],
    [401, 'invalid_api_key', /OPENAI_API_KEY/],
    [200, 'invalid', /Invalid translation segments/],
  ]) {
    let count = 0;
    const chat = createChat({
      settings,
      request: async (_, opts) => {
        if (++count === 1) return answer(JSON.parse(JSON.parse(opts.body).messages[1].content).original);
        return status === 200 ? answer([]) : Response.json({ error: { code } }, { status });
      },
    });
    await assert.rejects(execute(chat), pattern);
    assert.equal(count, 2);
    assert.equal(get(row.file), before);
    assert.equal(get(cfg.state), state);
  }
});

test('Spanish author preferences reach both passes and only prose receives new emphasis', async (t) => {
  const { execute, src } = fixture(t, 'en', 'puzzle');
  fs.appendFileSync(
    src,
    '\nPuzzle Blueprint: bugs, bugs. _bugs_ **bugs** [bugs](https://example.org/bugs) ![bugs](bugs.png) `bugs` [[bugs]] debugstuff.\n'
  );
  await execute(assert.fail, { action: 'migrate' });
  let calls = 0;
  const chat = createChat({
    settings,
    request: async (_, opts) => {
      const { messages, response_format } = JSON.parse(opts.body);
      const instruction = messages[0].content;
      for (const term of ['usted', 'bogotano', 'acertijo', 'Puzzle Blueprint', 'extranjerismos'])
        assert.ok(instruction.includes(term), term);
      const original = JSON.parse(messages[1].content).original;
      if (++calls === 1) return answer(original);
      assert.ok(response_format.json_schema.schema.required.includes('italics'));
      const italics = Object.entries(original)
        .filter(([, v]) => v.includes('bugs'))
        .map(([part]) => ({ part, term: 'bugs' }));
      return answer({ ...original, italics });
    },
  });
  const [row] = await execute(chat);
  assert.equal(calls, 2);
  assert.ok(
    row.dest.raw.includes(
      'Puzzle Blueprint: _bugs_, _bugs_. _bugs_ **_bugs_** [_bugs_](https://example.org/bugs) ![bugs](bugs.png) `bugs` [[bugs]] debugstuff.'
    ),
    row.dest.raw
  );
  await execute(assert.fail);
});
test('Spanish guidance is target-specific and invalid glossary stops before provider use', async (t) => {
  const { execute, cfg } = fixture(t, 'es', 'voice');
  await execute(assert.fail, { action: 'migrate' });
  await execute((req) => {
    assert.doesNotMatch(req.glossary, /bogotano|acertijo/);
    assert.equal(req.onItalics, undefined);
    return mock(req);
  });
  const other = fixture(t, 'en', 'other');
  other.cfg.glossaryFile = join(cfg.root, 'invalid.json');
  fs.writeFileSync(other.cfg.glossaryFile, JSON.stringify({ es: { voz: 'usted', terminos: [{}] } }));
  await other.execute(assert.fail, { action: 'migrate' });
  await assert.rejects(other.execute(assert.fail), /Invalid translation glossary/);
  assert.equal(other.status(), 'missing');
});
