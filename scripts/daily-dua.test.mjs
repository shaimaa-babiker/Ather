import assert from 'node:assert/strict';
import test from 'node:test';
import { pickDailyDua } from '../src/db/dailyDua.ts';

const rows = [
  { id: 1, text: 'قصير' },
  { id: 2, text: 'هذا دعاء طويل يجب ألا يظهر في البطاقة اليومية' },
  { id: 3, text: 'دعاء آخر' },
  { id: 4, text: 'دعاء ثالث' },
];

test('daily dua rotation excludes long entries', () => {
  assert.equal(pickDailyDua(rows, new Date(2026, 0, 1), 10).id, 3);
  assert.equal(pickDailyDua(rows, new Date(2026, 0, 2), 10).id, 4);
  assert.equal(pickDailyDua(rows, new Date(2026, 0, 4), 10).id, 3);
});

test('daily dua includes text at the length limit and rejects longer text', () => {
  const boundaryRows = [
    { id: 'accepted', text: '1234567890' },
    { id: 'rejected', text: '12345678901' },
  ];

  assert.equal(pickDailyDua(boundaryRows, new Date(2026, 0, 1), 10).id, 'accepted');
});

test('daily dua default limit allows 200 characters', () => {
  const boundaryRows = [
    { id: 'accepted', text: 'x'.repeat(200) },
    { id: 'rejected', text: 'x'.repeat(201) },
  ];

  assert.equal(pickDailyDua(boundaryRows, new Date(2026, 0, 1)).id, 'accepted');
});
