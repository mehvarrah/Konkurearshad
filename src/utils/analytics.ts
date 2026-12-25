import type {
  OfficialKeyRecord,
  OptionDistribution,
  SubjectId,
  TopicPattern,
} from '../types/exam';

/**
 * Compute exact option distribution (1/2/3/4) and maximum consecutive streak
 * from verified official Sanjesh answer keys.
 */
export function computeOptionDistribution(
  keys: OfficialKeyRecord[],
  filterYear: number | 'all' = 'all',
  filterSubject: SubjectId | 'all' = 'all',
): OptionDistribution {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  let maxStreak: OptionDistribution['maxStreak'] = null;

  const selectedKeys =
    filterYear === 'all' ? keys : keys.filter((k) => k.year === filterYear);

  for (const record of selectedKeys) {
    const [startQ, endQ] =
      filterSubject === 'all'
        ? [1, record.answers.length]
        : record.ranges[filterSubject];

    let curOpt = 0;
    let curLen = 0;
    let curStart = startQ;

    for (let q = startQ; q <= endQ; q++) {
      const opt = record.answers[q - 1];
      if (!opt || opt < 1 || opt > 4) continue;
      counts[opt - 1] += 1;

      if (opt === curOpt) {
        curLen += 1;
      } else {
        curOpt = opt;
        curLen = 1;
        curStart = q;
      }

      if (!maxStreak || curLen > maxStreak.length) {
        maxStreak = {
          option: curOpt,
          length: curLen,
          startQuestion: curStart,
          endQuestion: q,
          year: record.year,
        };
      }
    }
  }

  const total = counts[0] + counts[1] + counts[2] + counts[3];
  const percentages: [number, number, number, number] =
    total === 0
      ? [0, 0, 0, 0]
      : [
          Math.round((counts[0] / total) * 1000) / 10,
          Math.round((counts[1] / total) * 1000) / 10,
          Math.round((counts[2] / total) * 1000) / 10,
          Math.round((counts[3] / total) * 1000) / 10,
        ];

  return {
    counts,
    percentages,
    total,
    maxStreak,
  };
}

/**
 * Compute percentage share of each subject across exam regimes.
 */
export function computeSubjectShare(
  count: number,
  totalQuestions: number,
): number {
  if (totalQuestions <= 0) return 0;
  return Math.round((count / totalQuestions) * 1000) / 10;
}

/**
 * Sort patterns by highest ROI first, then frequency.
 */
export function rankPatternsByROI(patterns: TopicPattern[]): TopicPattern[] {
  return [...patterns].sort((a, b) => {
    if (b.roiScore !== a.roiScore) return b.roiScore - a.roiScore;
    if (b.frequency8Y !== a.frequency8Y) return b.frequency8Y - a.frequency8Y;
    return a.avgSeconds - b.avgSeconds;
  });
}

/**
 * Compute chi-square uniformity statistic against 25% expected per option.
 * Smaller values mean more uniform (less guessable).
 */
export function computeUniformityChiSquare(
  counts: [number, number, number, number],
): number {
  const total = counts[0] + counts[1] + counts[2] + counts[3];
  if (total === 0) return 0;
  const expected = total / 4;
  const chi = counts.reduce((sum, c) => sum + ((c - expected) ** 2) / expected, 0);
  return Math.round(chi * 100) / 100;
}
