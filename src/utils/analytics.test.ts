import test from 'node:test';
import assert from 'node:assert/strict';
import {OFFICIAL_KEYS} from '../data/answerKeys';
import {
  computeOptionDistribution,
  computeSubjectShare,
  computeUniformityChiSquare,
} from './analytics';

test('all transcribed official answer keys match exact booklet question counts', () => {
  for (const key of OFFICIAL_KEYS) {
    assert.equal(key.answers.length, key.totalQuestions, `Year ${key.year} length mismatch`);
    for (const ans of key.answers) {
      assert.ok(ans >= 1 && ans <= 4, `Invalid answer ${ans} in year ${key.year}`);
    }
  }
  const totalAll = OFFICIAL_KEYS.reduce((s, k) => s + k.totalQuestions, 0);
  assert.equal(totalAll, 750);
});

test('computeOptionDistribution detects exact 1400 Q61-Q64 streak of four 3s', () => {
  const dist1400 = computeOptionDistribution(OFFICIAL_KEYS, 1400, 'all');
  assert.equal(dist1400.total, 135);
  assert.equal(dist1400.counts.reduce((a, b) => a + b, 0), 135);
  assert.ok(dist1400.maxStreak !== null);
  assert.equal(dist1400.maxStreak.option, 3);
  assert.equal(dist1400.maxStreak.length, 4);
  assert.equal(dist1400.maxStreak.startQuestion, 61);
  assert.equal(dist1400.maxStreak.endQuestion, 64);
});

test('computeOptionDistribution slices subjects accurately for 1405', () => {
  const math1405 = computeOptionDistribution(OFFICIAL_KEYS, 1405, 'math');
  assert.equal(math1405.total, 15);
  const design1405 = computeOptionDistribution(OFFICIAL_KEYS, 1405, 'design');
  assert.equal(design1405.total, 25);
});

test('computeSubjectShare highlights Math share rise from 135Q to 110Q regime', () => {
  assert.equal(computeSubjectShare(15, 135), 11.1);
  assert.equal(computeSubjectShare(15, 110), 13.6);
});

test('computeUniformityChiSquare is 0 for perfectly uniform counts', () => {
  assert.equal(computeUniformityChiSquare([25, 25, 25, 25]), 0);
  assert.ok(computeUniformityChiSquare([40, 20, 20, 20]) > 10);
});
