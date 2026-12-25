import assert from 'node:assert/strict';
import test from 'node:test';
import {KONKOOR_FORMULAS} from '../data/formulas';
import {
  buildMemorizationDeck,
  computeFormulaStats,
  filterFormulas,
  getFormulaStatus,
  reviewFormula,
} from './formulaEngine';

test('KONKOOR_FORMULAS has unique IDs, valid years, non-empty KaTeX and parameters', () => {
  const seenIds = new Set<string>();
  assert.ok(KONKOOR_FORMULAS.length >= 60, `Expected >=60 formulas, got ${KONKOOR_FORMULAS.length}`);

  for (const item of KONKOOR_FORMULAS) {
    assert.ok(!seenIds.has(item.id), `Duplicate formula id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(item.latex.trim().length > 0, `Empty latex for ${item.id}`);
    assert.ok(item.eli5.trim().length > 0, `Empty eli5 for ${item.id}`);
    assert.ok(item.parameters.length > 0, `Missing parameters for ${item.id}`);
    assert.ok(item.seenYears.length > 0, `Missing seenYears for ${item.id}`);
    for (const y of item.seenYears) {
      assert.ok(y >= 1394 && y <= 1405, `Year ${y} out of range for ${item.id}`);
    }
    for (const p of item.parameters) {
      assert.ok(p.symbol.trim().length > 0 && p.plainMeaning.trim().length > 0, `Incomplete parameter in ${item.id}`);
    }
  }
});

test('reviewFormula advances Leitner boxes on good/easy and resets to box 1 on again', () => {
  const now = 1_700_000_000_000;

  const s1 = reviewFormula(undefined, 'good', now);
  assert.equal(s1.box, 2);
  assert.equal(s1.reviewCount, 1);
  assert.equal(s1.lapseCount, 0);
  assert.ok(s1.nextReviewAt > now);

  const s2 = reviewFormula(s1, 'easy', now);
  assert.equal(s2.box, 4);
  assert.equal(getFormulaStatus(s2, now), 'mastered');

  const s3 = reviewFormula(s2, 'again', now);
  assert.equal(s3.box, 1);
  assert.equal(s3.lapseCount, 1);
  assert.equal(getFormulaStatus(s3, now), 'due');
});

test('computeFormulaStats counts importance tiers and review statuses accurately', () => {
  const now = 1_700_000_000_000;
  const sample = KONKOOR_FORMULAS.slice(0, 4);
  const progress = {
    [sample[0].id]: {box: 5 as const, nextReviewAt: now + 10_000_000, lastReviewedAt: now, reviewCount: 3, lapseCount: 0},
    [sample[1].id]: {box: 2 as const, nextReviewAt: now - 1000, lastReviewedAt: now - 86_400_000, reviewCount: 1, lapseCount: 0},
    [sample[2].id]: {box: 3 as const, nextReviewAt: now + 10_000_000, lastReviewedAt: now, reviewCount: 2, lapseCount: 0},
  };

  const stats = computeFormulaStats(sample, progress, now);
  assert.equal(stats.total, 4);
  assert.equal(stats.masteredCount, 1);
  assert.equal(stats.dueCount, 1);
  assert.equal(stats.learningCount, 1);
  assert.equal(stats.newCount, 1);
});

test('filterFormulas normalizes Persian/Arabic characters and filters by subject and tier', () => {
  const filtered = filterFormulas(
    KONKOOR_FORMULAS,
    {subject: 'geotech', importance: 'critical', status: 'all', query: 'تحكيم'},
    {},
  );
  assert.ok(filtered.length >= 1, 'Expected to find consolidation formula with Arabic kaf/yeh');
  assert.ok(filtered.every((item) => item.subject === 'geotech' && item.importance === 'critical'));
});

test('buildMemorizationDeck prioritizes due cards ahead of new and critical ahead of medium', () => {
  const now = 1_700_000_000_000;
  const mediumItem = KONKOOR_FORMULAS.find((f) => f.importance === 'medium')!;
  const criticalItem = KONKOOR_FORMULAS.find((f) => f.importance === 'critical')!;
  const progress = {
    [mediumItem.id]: {
      box: 2 as const,
      nextReviewAt: now - 5000,
      lastReviewedAt: now - 86_400_000,
      reviewCount: 1,
      lapseCount: 0,
    },
  };

  const deck = buildMemorizationDeck([criticalItem, mediumItem], progress, 'all', 'all', now);
  assert.equal(deck[0].id, mediumItem.id);
  assert.equal(deck[1].id, criticalItem.id);
});
