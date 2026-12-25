import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateKonkoorPercent,
  daysUntilDate,
  formatDurationMMSS,
  summarizeAttempts,
} from './scoring';
import type {AttemptRecord} from '../types/exam';

test('calculateKonkoorPercent implements official (3C - W) / (3N) formula', () => {
  assert.equal(calculateKonkoorPercent(0, 0, 0), 0);
  assert.equal(calculateKonkoorPercent(10, 0, 10), 100);
  assert.equal(calculateKonkoorPercent(0, 10, 10), -33.33);
  assert.equal(calculateKonkoorPercent(1, 3, 4), 0);
  assert.equal(calculateKonkoorPercent(6, 3, 10), 50);
});

test('summarizeAttempts aggregates correct, wrong, skipped, and average time', () => {
  const attempts: AttemptRecord[] = [
    {questionId: 'q1', subject: 'math', subtopicId: 'm1', selectedOption: 2, isCorrect: true, timeSpentSeconds: 60, timestamp: 1, mode: 'adaptive'},
    {questionId: 'q2', subject: 'math', subtopicId: 'm1', selectedOption: 1, isCorrect: false, timeSpentSeconds: 90, timestamp: 2, mode: 'adaptive'},
    {questionId: 'q3', subject: 'geotech', subtopicId: 'g1', selectedOption: null, isCorrect: false, timeSpentSeconds: 30, timestamp: 3, mode: 'adaptive'},
    {questionId: 'q4', subject: 'fluids', subtopicId: 'f1', selectedOption: 3, isCorrect: true, timeSpentSeconds: 60, timestamp: 4, mode: 'adaptive'},
  ];

  const sum = summarizeAttempts(attempts);
  assert.equal(sum.total, 4);
  assert.equal(sum.correct, 2);
  assert.equal(sum.wrong, 1);
  assert.equal(sum.skipped, 1);
  assert.equal(sum.accuracyPercent, 66.7);
  assert.equal(sum.konkoorPercent, 41.67);
  assert.equal(sum.avgSeconds, 60);
});

test('daysUntilDate computes remaining days cleanly and clamps past dates to zero', () => {
  const ref = new Date('2026-12-24T12:00:00');
  assert.equal(daysUntilDate('2026-12-29', ref), 5);
  assert.equal(daysUntilDate('2026-12-20', ref), 0);
});

test('formatDurationMMSS formats timers cleanly', () => {
  assert.equal(formatDurationMMSS(0), '00:00');
  assert.equal(formatDurationMMSS(65), '01:05');
  assert.equal(formatDurationMMSS(1200), '20:00');
});
