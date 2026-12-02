import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowLocationPrompt } from '../src/locationPrompt.ts';

test('first launch without a location fix shows the prompt', () => {
  assert.equal(shouldShowLocationPrompt({}, false), true);
});

test('an existing location fix hides the prompt', () => {
  assert.equal(shouldShowLocationPrompt({}, true), false);
});

test('already-asked installs never see the prompt again', () => {
  assert.equal(shouldShowLocationPrompt({ geoAsked: true }, false), false);
});

test('dismissing the prompt hides it on later launches', () => {
  assert.equal(shouldShowLocationPrompt({ geoPromptDismissed: true }, false), false);
});