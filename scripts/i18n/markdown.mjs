import { readFileSync } from 'node:fs';
import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import math from 'remark-math';
import { visit, SKIP } from 'unist-util-visit';
import { parseDocument, isMap } from 'yaml';

const parser = unified().use(parse).use(gfm).use(math);
export function read(raw) {
  const m = /^﻿?---\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(raw);
  if (!m || m.index) throw Error('Expected YAML frontmatter');
  const doc = parseDocument(m[1]);
  if (doc.errors.length || doc.warnings.length || !isMap(doc.contents))
    throw Error('Invalid or unsupported YAML');
  return { doc, data: doc.toJS(), body: raw.slice(m[0].length), header: m[0] };
}

function shape(body) {
  return JSON.stringify(parser.parse(body), function (key, value) {
    return ['position', 'alt'].includes(key) || (key === 'value' && this.type === 'text')
      ? undefined
      : value;
  });
}

export function segments(body) {
  const ranges = [];
  const masked = body.replace(
    /%%[\s\S]*?%%|<!--[\s\S]*?-->|!?\[\[[^\n]*?\]\]|\[![\w-]+\][+-]?|https?:\/\/[^\s)]+|#[\p{L}\d_-]+/gu,
    (s) => s.replace(/[^\r\n]/g, ' ')
  );
  visit(parser.parse(body), (node) => {
    if (!['text', 'image', 'imageReference'].includes(node.type)) return;
    let { start, end } = node.position;
    let offset = start.offset;
    let value = masked.slice(offset, end.offset);
    if (node.type !== 'text') {
      if (!value.startsWith('![') || !value.includes(']')) return;
      offset += 2;
      value = value.slice(2, value.indexOf(']'));
    }
    // Split around protected spans, escapes and line breaks without reserializing Markdown.
    for (const m of value.matchAll(/[^\\\r\n<>{}\[\]|$*_\x60]+/g)) {
      for (const piece of m[0].matchAll(/\S+(?:[ \t]\S+)*/g)) {
        const i = offset + m.index + piece.index;
        if (
          !/\p{L}/u.test(piece[0]) ||
          body[i - 1] === '\\' ||
          body.slice(i, i + piece[0].length) !== piece[0]
        )
          continue;
        ranges.push({ i, text: piece[0] });
      }
    }
  });
  return ranges;
}

export function plan(note, cfg, bodyOnly = false) {
  const { doc, body, data } = read(note.raw);
  const policy = cfg.collections[note.collection];
  const fields = bodyOnly
    ? []
    : [...new Set([...cfg.fields, ...(policy.fields ?? [])])].filter(
        (k) => !policy.preserve?.includes(k) && typeof data[k] === 'string' && data[k].trim()
      );
  const ranges = segments(body);
  const texts = [...fields.map((k) => data[k]), ...ranges.map((r) => r.text)];
  const batches = [];
  for (let start = 0; start < texts.length; ) {
    let end = start,
      size = 0;
    while (end < texts.length && end - start < 60 && (size += texts[end].length) <= 6000) end++;
    if (end === start) throw Error('Oversized segment, review manually');
    batches.push(texts.slice(start, end));
    start = end;
  }
  return { doc, body, fields, ranges, batches };
}

function editorialGuidance(cfg, locale) {
  const general = cfg.glossary ?? '';
  if (!cfg.glossaryFile) return { glossary: general };
  const rules = JSON.parse(readFileSync(cfg.glossaryFile, 'utf8'))[locale];
  if (!rules) return { glossary: general };
  const valid = (value) => typeof value === 'string' && value.trim();
  if (
    !valid(rules.voz) ||
    !Array.isArray(rules.terminos) ||
    rules.terminos.some((t) => !valid(t?.original) || !valid(t.traduccion) || !valid(t.contexto))
  ) {
    throw Error('Invalid translation glossary for ' + locale);
  }
  return {
    annotate: Boolean(rules.cursiva),
    glossary: [
      general,
      'Apply the following author preferences to the target text. Context-specific terms take precedence over general jargon rules. Preserve names and titles before applying common-noun rules. Check the final wording against these preferences.',
      rules.voz,
      rules.cursiva ?? '',
      ...rules.terminos.map((t) => JSON.stringify(t)),
    ].join('\n'),
  };
}

export async function render(note, locale, cfg, provider, bodyOnly = false) {
  const { doc, body, fields, ranges, batches } = plan(note, cfg, bodyOnly);
  const { glossary, annotate } = editorialGuidance(cfg, locale);
  const italics = new Map();
  const result = [];
  for (const batch of batches) {
    if (
      batch.some((s) =>
        /-----BEGIN .*PRIVATE KEY|\b(?:sk-[a-zA-Z0-9_-]{20,}|gh[pousr]_[a-zA-Z0-9]{20,})/.test(s)
      )
    )
      throw Error('Possible credential in content. Review locally.');
    const response = await provider({
      texts: batch,
      source: note.lang,
      target: locale,
      glossary,
      onItalics: annotate
        ? (index, term) => {
            const id = result.length + index;
            if (!italics.has(id)) italics.set(id, new Set());
            italics.get(id).add(term);
          }
        : undefined,
    });
    if (
      !Array.isArray(response) ||
      response.length !== batch.length ||
      response.some(
        (x) => typeof x !== 'string' || !x.trim() || /[\x00-\x1f<>\[\]{}\\\x60|*_]|https?:|%%/.test(x)
      )
    )
      throw Error('Unsafe provider output');
    result.push(...response);
  }
  fields.forEach((k, i) => doc.set(k, result[i]));
  doc.set('lang', locale);
  let output = body;
  for (let n = ranges.length - 1; n >= 0; n--) {
    const { i, text } = ranges[n];
    output = output.slice(0, i) + result[n + fields.length] + output.slice(i + text.length);
  }
  if (shape(output) !== shape(body)) throw Error('Markdown structure changed');
  if (italics.size) output = applyItalics(output, ranges, result, fields.length, italics);
  const raw = '---\n' + doc.toString({ lineWidth: 0 }) + '---\n' + output;
  read(raw);
  return raw;
}

// Top-level headings are stable anchors only while both heading sequences match
// their own baselines. Never match translated headings by their spelling.
export function sections(raw, hash) {
  const { header, body } = read(raw);
  const headings = parser.parse(body).children.filter((n) => n.type === 'heading');
  const starts = [0, ...headings.map((n) => n.position.start.offset)];
  return {
    header: hash(header),
    headingLengths: headings.map(n => n.position.end.offset - n.position.start.offset),
    anchors: headings.map((n) => hash(body.slice(n.position.start.offset, n.position.end.offset))),
    blocks: starts.map((start, i) => body.slice(start, starts[i + 1])),
  };
}

// Only insert emphasis around exact words in translated prose. Never trust provider markup.
function applyItalics(body, ranges, result, fieldCount, italics) {
  const prose = [];
  visit(parser.parse(body), (node) => {
    if (node.type === 'emphasis') return SKIP;
    if (node.type === 'text') prose.push([node.position.start.offset, node.position.end.offset]);
  });
  const spans = [];
  let shift = 0;
  for (const [n, range] of ranges.entries()) {
    const index = n + fieldCount;
    const value = result[index];
    const offset = range.i + shift;
    shift += value.length - range.text.length;
    for (const term of italics.get(index) ?? []) {
      if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'‐-]*$/u.test(term) || term !== term.trim()) continue;
      for (let i = value.indexOf(term); i !== -1; i = value.indexOf(term, i + term.length)) {
        const start = offset + i,
          end = start + term.length;
        if (/[\p{L}\p{M}\p{N}_]/u.test((body[start - 1] ?? '') + (body[end] ?? ''))) continue;
        if (prose.some(([a, b]) => a <= start && b >= end)) spans.push({ start, end });
      }
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  let last = 0,
    out = '';
  const inserted = new Map();
  for (const { start, end } of spans) {
    if (start < last) continue;
    out += body.slice(last, start);
    inserted.set(out.length, out.length + end - start + 2);
    out += '_' + body.slice(start, end) + '_';
    last = end;
  }
  out += body.slice(last);
  visit(parser.parse(out), 'emphasis', (node) => {
    const { start, end } = node.position;
    if (inserted.get(start.offset) === end.offset) inserted.delete(start.offset);
  });
  if (inserted.size) throw Error('Could not safely apply foreign-word italics');
  return out;
}
