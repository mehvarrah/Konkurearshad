import type {RepeatMatchType, RepeatedQuestionGroup, SubjectId} from '../types/exam';

export interface RepeatedFilterOptions {
  subject: SubjectId | 'all';
  matchType: RepeatMatchType | 'all';
  query: string;
}

export interface RepeatedStats {
  totalGroups: number;
  exactCount: number;
  nearExactCount: number;
  templateCount: number;
  totalOccurrences: number;
  sameQuestionNumberCount: number;
}

export function computeRepeatedStats(groups: RepeatedQuestionGroup[]): RepeatedStats {
  let exactCount = 0;
  let nearExactCount = 0;
  let templateCount = 0;
  let totalOccurrences = 0;
  let sameQuestionNumberCount = 0;

  for (const g of groups) {
    if (g.matchType === 'exact') exactCount += 1;
    else if (g.matchType === 'near-exact') nearExactCount += 1;
    else templateCount += 1;
    totalOccurrences += g.occurrences.length;
    if (g.sameQuestionNumber) sameQuestionNumberCount += 1;
  }

  return {
    totalGroups: groups.length,
    exactCount,
    nearExactCount,
    templateCount,
    totalOccurrences,
    sameQuestionNumberCount,
  };
}

export function filterRepeatedGroups(
  groups: RepeatedQuestionGroup[],
  options: RepeatedFilterOptions,
): RepeatedQuestionGroup[] {
  const q = options.query.trim().toLowerCase();

  return groups.filter((group) => {
    if (options.subject !== 'all' && group.subject !== options.subject) {
      return false;
    }
    if (options.matchType !== 'all' && group.matchType !== options.matchType) {
      return false;
    }
    if (!q) {
      return true;
    }

    const haystack = [
      group.title,
      group.shortComparison,
      group.takeaway,
      group.formula ?? '',
      ...group.occurrences.map((o) => `${o.year} ${o.questionNumber} ${o.excerpt} ${o.note ?? ''} ${o.verifiedAnswer ?? ''}`),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}
