// Replays the real request builder with local tokenization and a fake transport.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { render } from './markdown.mjs';
import { createChat, defaultModel } from './provider.mjs';
import { config } from './site.mjs';

const tokenizer = process.argv[2];
assert.ok(tokenizer, 'Pass the path to js-tiktoken/dist/index.js');
const { getEncoding } = await import(pathToFileURL(resolve(tokenizer)));
const encoding = getEncoding('o200k_base');
const tokens = (value) => encoding.encode(value, [], []).length;
const sha = (value) => createHash('sha256').update(value).digest('hex');
const snapshot = readFileSync('documents/i18n-phase4.json', 'utf8');
const { inventory } = JSON.parse(snapshot);
const notes = [];

for (const note of inventory) {
  const raw = readFileSync(resolve(config.root, note.path), 'utf8');
  assert.equal(sha(raw), note.sha256, note.path);
  const calls = [];
  const chat = createChat({
    settings: () => ({ key: 'offline', model: defaultModel }),
    request: async (_, options) => {
      const { model, reasoning_effort, messages, response_format: format } = JSON.parse(options.body);
      assert.equal(model, 'gpt-6-luna');
      assert.equal(reasoning_effort, 'none');
      const { original, draft } = JSON.parse(messages[1].content);
      const annotations = 'italics' in format.json_schema.schema.properties;
      const proxy = annotations ? { ...original, italics: [] } : original;
      const output = tokens(JSON.stringify(proxy));
      // Allowance for server-side message framing and structured-output handling.
      const input = tokens(messages[0].content) + tokens(messages[1].content) +
        tokens(JSON.stringify(format)) + 32;
      const draftTokens = draft ? tokens(JSON.stringify(draft)) : 0;
      calls.push({
        pass: draft ? 2 : 1,
        input,
        output,
        conservativeInput: input + Math.ceil(draftTokens * 0.35) + (draft ? 32 : 0),
        conservativeOutput: Math.ceil(output * 1.35) + 24,
        maxInputReservation: input + Math.ceil(draftTokens * 0.75) + (draft ? 256 : 64),
        maxOutput: Math.ceil(output * 1.75) + 128,
      });
      return {
        ok: true,
        json: async () => ({
          choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(proxy) } }],
        }),
      };
    },
  });
  if (note.calls) {
    await render({ ...note, raw, collection: note.path.split('/')[0] }, note.target, config, chat);
  }
  assert.equal(calls.length, note.calls, note.path);
  notes.push({ batch: note.batch, path: note.path, preparation: note.preparation, calls });
}

const cost = (input, output) => (input * 0.10 + output * 0.50) / 1_000_000;
const sum = (calls, field) => calls.reduce((total, call) => total + call[field], 0);

function summarize(selected) {
  const calls = selected.flatMap((note) => note.calls);
  const conservativeCosts = calls
    .map((call) => cost(call.conservativeInput, call.conservativeOutput))
    .sort((a, b) => b - a);
  const retries = Math.ceil(calls.length / 4);
  const total = (values) => values.reduce((amount, value) => amount + value, 0);
  return {
    calls: calls.length,
    passes: [1, 2].map((pass) => {
      const entries = calls.filter((call) => call.pass === pass);
      return { input: sum(entries, 'input'), output: sum(entries, 'output') };
    }),
    expectedUsd: cost(sum(calls, 'input'), sum(calls, 'output')),
    conservativeUsd: total(conservativeCosts) + total(conservativeCosts.slice(0, retries)),
    maximumUsd: 2 * cost(sum(calls, 'maxInputReservation'), sum(calls, 'maxOutput')),
  };
}

const batches = [...new Set(notes.map((note) => note.batch))];
process.stdout.write(JSON.stringify({
  model: defaultModel,
  approximateEncoding: 'o200k_base',
  inventorySha256: sha(snapshot),
  siteConfigSha256: sha(readFileSync('scripts/i18n/site.mjs')),
  glossarySha256: sha(readFileSync(config.glossaryFile)),
  providerSha256: sha(readFileSync('scripts/i18n/provider.mjs')),
  batches: Object.fromEntries(
    batches.map((batch) => [batch, summarize(notes.filter((note) => note.batch === batch))])
  ),
  ready: summarize(notes.filter((note) => note.preparation === 'estimate-only')),
  all: summarize(notes),
  notes,
}, null, 2) + '\n');
