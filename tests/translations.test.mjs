import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { guides } from '../src/data/guides.ts';
import { groups } from '../src/data/groups.ts';
import { languages, languageTag, preferredLanguage } from '../src/lib/languages.ts';

const root = new URL('../public/translations/', import.meta.url);
const locales = (await readdir(root, { withFileTypes: true })).filter((dir) => dir.isDirectory()).map((dir) => dir.name);
const catalog = async (code) => JSON.parse(await readFile(new URL(code + '/default.json', root), 'utf8'));
const english = await catalog('en');

test('every literal translation used in the reader has a catalog entry', async () => {
  const src = new URL('../src/', import.meta.url);
  const literal = /(?:\bt\(\s*|\bi18nKey\s*=\s*\{?\s*)['"]([^'"]+)['"]/g;
  for (const file of await readdir(src, { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    const code = await readFile(new URL(file, src), 'utf8');
    for (const [, key] of code.matchAll(literal)) {
      // A key built from a fixed list ends with an underscore here.
      if (key.endsWith('_')) assert.ok(built[key]?.every((value) => Object.hasOwn(english, key + value)), file + ' builds an unknown key from ' + key);
      else assert.ok(Object.hasOwn(english, key) || Object.hasOwn(english, key + '_other'), file + ' uses an unknown key ' + key);
    }
  }
});

const built = { ai_choice_: ['none', 'checked', 'unchecked'], role_: ['owner', 'admin', 'moderator'] };

function tokens(message) {
  return message.match(/\{\{[^{}]+\}\}|<[^>]+>/g)?.sort() ?? [];
}

test('every translation preserves the English key set, placeholders and inline elements', async () => {
  assert.deepEqual([...locales].sort(), Object.keys(languages).sort());
  for (const locale of locales) {
    const localized = await catalog(locale);
    assert.deepEqual(Object.keys(localized).sort(), Object.keys(english).sort(), locale);
    for (const [key, source] of Object.entries(english)) {
      const id = locale + '.' + key;
      const text = localized[key];
      assert.ok(typeof text === 'string' && text.trim() === text && text.length > 0, id);
      assert.deepEqual(tokens(text), tokens(source), id);
      const stack = [];
      for (const tag of text.match(/<[^>]+>/g) ?? []) {
        if (tag.endsWith('/>')) continue;
        if (tag.startsWith('</')) assert.equal(stack.pop(), tag.slice(2, -1), id);
        else stack.push(tag.slice(1, -1));
      }
      assert.equal(stack.length, 0, id);
    }
    assert.match(localized.pluto_definition, /<term>.*<change>[^<>]+<\/change>.*<\/term>/);
  }
});

test('discovery labels track the original questions, topics and editorial groups', () => {
  for (const guide of guides) {
    assert.equal(english['question_' + guide.slug], guide.question);
    assert.equal(english['angle_' + guide.slug], guide.angle);
    assert.equal(english['topic_' + guide.topic], guide.topic);
    guide.sides.forEach(({ heading }, index) => assert.equal(english['reading_' + guide.slug + '_' + index], heading));
  }
  for (const group of Object.values(groups)) assert.equal(english['description_' + group.id], group.description);
});

test('a valid explicit choice wins, unsupported languages fall back in browser order', () => {
  assert.equal(preferredLanguage('it', ['en']), 'it');
  assert.equal(preferredLanguage('en', ['de-CH']), 'en');
  assert.equal(preferredLanguage('constructor', ['xx', 'fr-CA']), 'fr');
  assert.equal(preferredLanguage('../../', ['zh-Hant', 'zh-TW', 'ja-JP']), 'ja');
  assert.equal(preferredLanguage(null, ['zh-CN']), 'zh');
  assert.equal(preferredLanguage(null, ['pt-BR']), 'pt');
  assert.equal(preferredLanguage(null, ['xx']), 'en');
  assert.equal(languageTag('pt'), 'pt-BR');
  assert.equal(languageTag('zh'), 'zh-Hans');
});
