import assert from 'node:assert/strict';
import test from 'node:test';
import {OFFICIAL_KEYS} from '../data/answerKeys.ts';
import {ARCHIVE_BOOKLETS} from '../data/examArchive.ts';
import {REPEATED_QUESTIONS} from '../data/repeatedQuestions.ts';
import {computeRepeatedStats, filterRepeatedGroups} from './repeatedFilter.ts';

test('every repeated question group has unique id, valid years, and in-range question numbers', () => {
  const seenIds = new Set<string>();
  const bookletByYear = new Map(ARCHIVE_BOOKLETS.map((b) => [b.year, b]));
  const keyByYear = new Map(OFFICIAL_KEYS.map((k) => [k.year, k]));

  for (const group of REPEATED_QUESTIONS) {
    assert.ok(!seenIds.has(group.id), `duplicate id: ${group.id}`);
    seenIds.add(group.id);
    assert.ok(group.occurrences.length >= 2, `group ${group.id} needs >= 2 occurrences`);

    for (const occ of group.occurrences) {
      const booklet = bookletByYear.get(occ.year);
      assert.ok(booklet, `unknown year ${occ.year} in ${group.id}`);
      assert.ok(
        occ.questionNumber >= 1 && occ.questionNumber <= booklet.totalQuestions,
        `Q${occ.questionNumber} out of range for ${occ.year} (max ${booklet.totalQuestions}) in ${group.id}`,
      );

      if (occ.officialOption !== undefined) {
        const keyRecord = keyByYear.get(occ.year);
        assert.ok(keyRecord, `missing official key for ${occ.year} in ${group.id}`);
        assert.equal(
          keyRecord.answers[occ.questionNumber - 1],
          occ.officialOption,
          `officialOption mismatch for ${occ.year} Q${occ.questionNumber} in ${group.id}`,
        );
      }
    }
  }
});

test('archive booklets 1394-1399 point to full booklets, not 1-page answer keys', () => {
  for (const booklet of ARCHIVE_BOOKLETS) {
    if (booklet.year <= 1399) {
      assert.ok(
        !booklet.bookletFile.includes('arshadomran'),
        `year ${booklet.year} bookletFile still points to key PDF`,
      );
      assert.ok(
        booklet.keyFile.includes('arshadomran'),
        `year ${booklet.year} keyFile should point to arshadomran key PDF`,
      );
    }
  }
});

test('computeRepeatedStats sums match types accurately', () => {
  const stats = computeRepeatedStats(REPEATED_QUESTIONS);
  assert.equal(
    stats.exactCount + stats.nearExactCount + stats.templateCount,
    stats.totalGroups,
  );
  assert.ok(stats.exactCount >= 7);
  assert.ok(stats.totalOccurrences >= stats.totalGroups * 2);
});

test('filterRepeatedGroups filters by subject, matchType, and query', () => {
  const exactGeotech = filterRepeatedGroups(REPEATED_QUESTIONS, {
    subject: 'geotech',
    matchType: 'exact',
    query: '',
  });
  assert.ok(exactGeotech.length >= 2);
  assert.ok(exactGeotech.every((g) => g.subject === 'geotech' && g.matchType === 'exact'));

  const byText = filterRepeatedGroups(REPEATED_QUESTIONS, {
    subject: 'all',
    matchType: 'all',
    query: 'proximity',
  });
  assert.equal(byText.length, 1);
  assert.equal(byText[0].id, 'rep-near-english-proximity');
});
