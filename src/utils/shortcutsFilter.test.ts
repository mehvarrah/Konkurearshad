import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeShortcutStats,
  filterShortcuts,
  normalizeSearchText,
} from './shortcutsFilter.ts';
import type {ShortcutItem} from '../types/exam.ts';

const SAMPLE: ShortcutItem[] = [
  {
    id: 's1',
    category: 'general',
    kind: 'conversion',
    title: 'تبدیل سریع سرعت km/h به m/s',
    formula: '$v(\\text{m/s}) = \\frac{V(\\text{km/h})}{3.6}$',
    summary: 'عدد را تقسیم بر $3.6$ کن.',
    whenToUse: 'قوس افقی و ترمز',
    timeSavedSeconds: 25,
    frequencyTag: 'her-sal',
    keywords: ['سرعت', 'km/h', 'تبدیل واحد'],
  },
  {
    id: 's2',
    category: 'geotech',
    kind: 'formula',
    title: 'فرمول جادویی روابط فازی خاک',
    formula: '$S \\cdot e = \\omega \\cdot G_s$',
    summary: 'چهار پارامتر در یک خط.',
    whenToUse: 'روابط وزنی-حجمی',
    timeSavedSeconds: 60,
    frequencyTag: 'her-sal',
    subtopicId: 'geo-phase-uscs',
    keywords: ['فازی', 'تخلخل', 'رطوبت'],
  },
  {
    id: 's3',
    category: 'math',
    kind: 'trick',
    title: 'همگرایی سریع سری p',
    formula: '$\\sum \\frac{1}{n^p}$',
    summary: 'اگر $p > 1$ همگراست.',
    whenToUse: 'تست سری‌ها',
    timeSavedSeconds: 45,
    frequencyTag: 'por-tekrar',
    subtopicId: 'math-limits-series',
    keywords: ['سری', 'همگرا', 'واگرا'],
  },
];

test('normalizeSearchText unifies Persian/Arabic letters, digits, and ZWNJ', () => {
  assert.equal(normalizeSearchText('تبديل\u200cواحد ۳٫۶'), 'تبدیل واحد 3٫6');
  assert.equal(normalizeSearchText('كمانش ۱۲'), 'کمانش 12');
});

test('filterShortcuts filters by category, kind, query, and mastered status', () => {
  const mastered = new Set(['s2']);

  assert.equal(
    filterShortcuts(
      SAMPLE,
      {category: 'geotech', kind: 'all', query: '', onlyUnmastered: false},
      mastered,
    ).length,
    1,
  );

  assert.equal(
    filterShortcuts(
      SAMPLE,
      {category: 'all', kind: 'all', query: '', onlyUnmastered: true},
      mastered,
    ).length,
    2,
  );

  assert.deepEqual(
    filterShortcuts(
      SAMPLE,
      {category: 'all', kind: 'all', query: 'رطوبت', onlyUnmastered: false},
      mastered,
    ).map((x) => x.id),
    ['s2'],
  );

  assert.deepEqual(
    filterShortcuts(
      SAMPLE,
      {category: 'math', kind: 'trick', query: 'همگرا', onlyUnmastered: false},
      mastered,
    ).map((x) => x.id),
    ['s3'],
  );
});

test('computeShortcutStats aggregates category counts, mastered, and time saved', () => {
  const stats = computeShortcutStats(SAMPLE, new Set(['s1', 's3']));
  assert.equal(stats.total, 3);
  assert.equal(stats.mastered, 2);
  assert.equal(stats.remaining, 1);
  assert.equal(stats.totalSecondsSaved, 130);
  assert.equal(stats.byCategory.general, 1);
  assert.equal(stats.byCategory.geotech, 1);
  assert.equal(stats.byCategory.math, 1);
});
