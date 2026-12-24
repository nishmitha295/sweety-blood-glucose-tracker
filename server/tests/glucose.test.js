const { test } = require('node:test');
const assert = require('node:assert');
const { classifyGlucose } = require('../../shared/glucose.js');

test('fasting ranges: <70 low, 70-99 normal, >=100 high', () => {
  assert.strictEqual(classifyGlucose('Morning (fasting)', 65), 'low');
  assert.strictEqual(classifyGlucose('Morning (fasting)', 85), 'normal');
  assert.strictEqual(classifyGlucose('Morning (fasting)', 100), 'high');
});

test('post-meal ranges: <70 low, <140 normal, >=140 high', () => {
  assert.strictEqual(classifyGlucose('After lunch', 140), 'high');
  assert.strictEqual(classifyGlucose('After dinner', 139), 'normal');
  assert.strictEqual(classifyGlucose('After breakfast', 60), 'low');
});
