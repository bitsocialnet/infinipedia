import assert from 'node:assert/strict';
import test from 'node:test';
import { containsPassage, sourceLink, textOf } from '../src/lib/source-text.ts';

test('a quoted passage is found across markup and typography, and only when its words are there in order', () => {
  const page = '<p>The <b>licen</b>se isn&#8217;t&nbsp;open &mdash; <a href="/x">it limits</a> very large\n companies.</p><script>it limits small companies</script>';
  const text = textOf(page);
  for (const passage of ["The license isn't open", 'open — it limits very large companies', 'IT LIMITS very large']) assert.ok(containsPassage(text, passage), passage);
  for (const passage of ['it limits small companies', 'large very companies', 'The license is open']) assert.equal(containsPassage(text, passage), false, passage);
  assert.ok(containsPassage('a substan-\ntially equivalent sys\u00adtem', 'a substantially equivalent system'), 'words broken across lines in a PDF');
});

test('a source link jumps to the passage without disturbing the address', () => {
  assert.equal(sourceLink({ label: '', url: 'https://example.org/a', passage: 'open-weight, not open' }), 'https://example.org/a#:~:text=open%2Dweight%2C%20not%20open');
  assert.equal(sourceLink({ label: '', url: 'https://example.org/a#part', passage: 'x' }), 'https://example.org/a#part:~:text=x');
  assert.equal(sourceLink({ label: '', url: 'https://example.org/a.pdf', passage: 'x' }), 'https://example.org/a.pdf');
  assert.equal(sourceLink({ label: '', url: 'https://example.org/a' }), 'https://example.org/a');
});
