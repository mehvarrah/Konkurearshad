import type {ShortcutCategory, ShortcutItem, ShortcutKind} from '../types/exam';

export interface ShortcutFilterState {
  category: ShortcutCategory | 'all';
  kind: ShortcutKind | 'all';
  query: string;
  onlyUnmastered: boolean;
}

export interface ShortcutStats {
  total: number;
  mastered: number;
  remaining: number;
  totalSecondsSaved: number;
  byCategory: Record<ShortcutCategory, number>;
}

/**
 * Normalize Persian/Arabic characters and whitespace for forgiving search.
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterShortcuts(
  items: ShortcutItem[],
  state: ShortcutFilterState,
  masteredIds: Set<string>,
): ShortcutItem[] {
  const q = normalizeSearchText(state.query);
  return items.filter((item) => {
    if (state.category !== 'all' && item.category !== state.category) {
      return false;
    }
    if (state.kind !== 'all' && item.kind !== state.kind) {
      return false;
    }
    if (state.onlyUnmastered && masteredIds.has(item.id)) {
      return false;
    }
    if (!q) return true;
    const haystack = normalizeSearchText(
      [
        item.title,
        item.summary,
        item.formula ?? '',
        item.example ?? '',
        item.whenToUse,
        ...item.keywords,
      ].join(' '),
    );
    return haystack.includes(q);
  });
}

export function computeShortcutStats(
  items: ShortcutItem[],
  masteredIds: Set<string>,
): ShortcutStats {
  const byCategory: Record<ShortcutCategory, number> = {
    general: 0,
    english: 0,
    math: 0,
    solids: 0,
    geotech: 0,
    fluids: 0,
    design: 0,
  };
  let mastered = 0;
  let totalSecondsSaved = 0;

  for (const item of items) {
    byCategory[item.category] += 1;
    totalSecondsSaved += item.timeSavedSeconds;
    if (masteredIds.has(item.id)) {
      mastered += 1;
    }
  }

  return {
    total: items.length,
    mastered,
    remaining: Math.max(0, items.length - mastered),
    totalSecondsSaved,
    byCategory,
  };
}
