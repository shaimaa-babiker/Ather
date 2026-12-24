import assert from 'node:assert/strict';
import test from 'node:test';
import { nextSplashIndex } from '../src/splashRotation.ts';

test('first launch starts with the first splash image', () => {
  assert.equal(nextSplashIndex(null, 6), 0);
});

test('each launch advances to the next splash image', () => {
  assert.equal(nextSplashIndex('0', 6), 1);
  assert.equal(nextSplashIndex('1', 6), 2);
});

test('splash rotation wraps after the final image', () => {
  assert.equal(nextSplashIndex('5', 6), 0);
});

test('invalid stored indexes safely restart the rotation', () => {
  assert.equal(nextSplashIndex('not-a-number', 6), 0);
  assert.equal(nextSplashIndex('-1', 6), 0);
  assert.equal(nextSplashIndex('1.5', 6), 0);
});
