import assert from 'node:assert/strict';
import test from 'node:test';
import { contentFingerprint } from '../src/db/contentFingerprint.ts';

const base = () => ([
  [{ id: 'd1', cat: 'q', title: 'عنوان', text: 'نَصّ', plain: 'نص', sub: '' }],
  [{ id: 1, text: 'دُعَاء', plain: 'دعاء', type: 'quran', tags: '["a"]', occurrences: 2 }],
  [{ id: 'morning', title: 'الصباح', icon: 'sunny', desc: '', items: [{ text: 'ذِكْر', count: 3, virtue: '' }] }],
]);

test('fingerprint is a stable 16-char hex digest', () => {
  const fp = contentFingerprint(base());
  assert.match(fp, /^[0-9a-f]{16}$/);
  assert.equal(fp, contentFingerprint(base()));
});

test('object key order does not change the fingerprint', () => {
  const a = contentFingerprint([[{ id: 'd1', text: 'نص', count: 3 }]]);
  const b = contentFingerprint([[{ count: 3, text: 'نص', id: 'd1' }]]);
  assert.equal(a, b);
});

test('edited text changes the fingerprint', () => {
  const changed = base();
  changed[1][0].text = 'دُعَاء آخر';
  assert.notEqual(contentFingerprint(base()), contentFingerprint(changed));
});

test('edited repetition count changes the fingerprint', () => {
  const changed = base();
  changed[2][0].items[0].count = 7;
  assert.notEqual(contentFingerprint(base()), contentFingerprint(changed));
});

test('item order changes the fingerprint', () => {
  const changed = base();
  changed[2][0].items = [{ text: 'ثانٍ', count: 1, virtue: '' }, { text: 'ذِكْر', count: 3, virtue: '' }];
  assert.notEqual(contentFingerprint(base()), contentFingerprint(changed));
});

test('added or removed rows change the fingerprint', () => {
  const added = base();
  added[0].push({ id: 'd2', cat: 'm', title: 'ج', text: 'ج', plain: 'ج', sub: '' });
  const removed = base();
  removed[1] = [];
  assert.notEqual(contentFingerprint(base()), contentFingerprint(added));
  assert.notEqual(contentFingerprint(base()), contentFingerprint(removed));
});

test('nested tag changes change the fingerprint', () => {
  const changed = base();
  changed[1][0].tags = '["a","b"]';
  assert.notEqual(contentFingerprint(base()), contentFingerprint(changed));
});

test('empty content groups produce a stable digest', () => {
  assert.match(contentFingerprint([]), /^[0-9a-f]{16}$/);
  assert.equal(contentFingerprint([]), contentFingerprint([]));
  assert.notEqual(contentFingerprint([]), contentFingerprint([[]]));
});