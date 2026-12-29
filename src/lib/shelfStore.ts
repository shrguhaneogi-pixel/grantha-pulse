export const SHELF_STORAGE_KEY = "granthapulse.shelf.v1";

export type StoredMastery = {
  selected_level: string;
  next_review: string;
  graded_at: string;
  calibrated?: Record<string, number>;
};

export type StoredMarginNote = {
  id: string;
  markdown: string;
  language: string;
  timestamp: string;
};

export type StoredCoworkPlan = {
  markdown: string;
  meta: string;
  updated_at: string;
};

export type StoredChapterState = {
  lastOpenedAt?: string;
  mastery?: StoredMastery;
  marginNotes?: StoredMarginNote[];
  coworkPlan?: StoredCoworkPlan;
};

export type StoredTranslation = {
  text: string;
  mode: string;
  outputScript: string;
  cached_at: string;
};

export type StoredGuide = {
  digest: string[];
  questions: string[];
  key_terms: { term: string; meaning: string }[];
  cached_at: string;
};

export type StoredLanguageCache = {
  translation?: StoredTranslation;
  guide?: StoredGuide;
};

export type ShelfState = {
  version: 1;
  chapters: Record<string, StoredChapterState>;
  cache: Record<string, StoredLanguageCache>;
};

export function createEmptyShelf(): ShelfState {
  return {
    version: 1,
    chapters: {},
    cache: {},
  };
}

export function makeCacheKey(chapterId: string, language: string): string {
  return `${chapterId}::${language}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isQuotaExceededError(error: unknown): boolean {
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014
    );
  }
  if (error instanceof Error) {
    return (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED"
    );
  }
  return false;
}

function getCacheTimestamp(entry: StoredLanguageCache): number {
  const timestamps = [
    entry.translation?.cached_at,
    entry.guide?.cached_at,
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => Date.parse(value))
    .filter((value) => Number.isFinite(value));
  return timestamps.length > 0 ? Math.max(...timestamps) : 0;
}

function pruneOldestCacheEntries(
  shelf: ShelfState,
  dropFraction = 0.5,
): ShelfState {
  const entries = Object.entries(shelf.cache);
  if (entries.length === 0) return shelf;
  entries.sort((a, b) => getCacheTimestamp(a[1]) - getCacheTimestamp(b[1]));
  const dropCount = Math.max(1, Math.ceil(entries.length * dropFraction));
  const nextCache: Record<string, StoredLanguageCache> = {};
  for (const [key, value] of entries.slice(dropCount)) {
    nextCache[key] = value;
  }
  return {
    ...shelf,
    cache: nextCache,
  };
}

export function loadShelf(): ShelfState {
  if (typeof window === "undefined") return createEmptyShelf();
  try {
    const raw = window.localStorage.getItem(SHELF_STORAGE_KEY);
    if (!raw) return createEmptyShelf();
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed) || parsed.version !== 1) {
      return createEmptyShelf();
    }
    return {
      version: 1,
      chapters: isPlainObject(parsed.chapters)
        ? (parsed.chapters as Record<string, StoredChapterState>)
        : {},
      cache: isPlainObject(parsed.cache)
        ? (parsed.cache as Record<string, StoredLanguageCache>)
        : {},
    };
  } catch {
    return createEmptyShelf();
  }
}

function persistShelf(shelf: ShelfState): { ok: boolean; shelf: ShelfState } {
  if (typeof window === "undefined") return { ok: false, shelf };
  try {
    window.localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(shelf));
    return { ok: true, shelf };
  } catch (error) {
    if (!isQuotaExceededError(error)) {
      return { ok: false, shelf };
    }
    try {
      const pruned = pruneOldestCacheEntries(shelf, 0.5);
      window.localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(pruned));
      return { ok: true, shelf: pruned };
    } catch {
      try {
        const stripped: ShelfState = { ...shelf, cache: {} };
        window.localStorage.setItem(
          SHELF_STORAGE_KEY,
          JSON.stringify(stripped),
        );
        return { ok: true, shelf: stripped };
      } catch {
        return { ok: false, shelf };
      }
    }
  }
}

export function saveShelf(shelf: ShelfState): boolean {
  return persistShelf(shelf).ok;
}

function updateChapter(
  chapterId: string,
  updater: (existing: StoredChapterState) => StoredChapterState,
  baseShelf?: ShelfState,
): ShelfState {
  const current = baseShelf ?? loadShelf();
  const next: ShelfState = {
    ...current,
    chapters: {
      ...current.chapters,
      [chapterId]: updater(current.chapters[chapterId] ?? {}),
    },
  };
  return persistShelf(next).shelf;
}

export function saveChapterOpened(
  chapterId: string,
  baseShelf?: ShelfState,
): ShelfState {
  return updateChapter(
    chapterId,
    (existing) => ({
      ...existing,
      lastOpenedAt: new Date().toISOString(),
    }),
    baseShelf,
  );
}

export function saveChapterMastery(
  chapterId: string,
  mastery: StoredMastery,
  baseShelf?: ShelfState,
): ShelfState {
  return updateChapter(
    chapterId,
    (existing) => ({
      ...existing,
      mastery,
    }),
    baseShelf,
  );
}

export function saveChapterNotes(
  chapterId: string,
  marginNotes: StoredMarginNote[],
  baseShelf?: ShelfState,
): ShelfState {
  return updateChapter(
    chapterId,
    (existing) => ({
      ...existing,
      marginNotes,
    }),
    baseShelf,
  );
}

export function saveChapterCoworkPlan(
  chapterId: string,
  coworkPlan: StoredCoworkPlan,
  baseShelf?: ShelfState,
): ShelfState {
  return updateChapter(
    chapterId,
    (existing) => ({
      ...existing,
      coworkPlan,
    }),
    baseShelf,
  );
}

export function saveCachedTranslation(
  chapterId: string,
  language: string,
  translation: StoredTranslation,
  baseShelf?: ShelfState,
): ShelfState {
  const current = baseShelf ?? loadShelf();
  const key = makeCacheKey(chapterId, language);
  const next: ShelfState = {
    ...current,
    cache: {
      ...current.cache,
      [key]: {
        ...(current.cache[key] ?? {}),
        translation,
      },
    },
  };
  return persistShelf(next).shelf;
}

export function saveCachedGuide(
  chapterId: string,
  language: string,
  guide: StoredGuide,
  baseShelf?: ShelfState,
): ShelfState {
  const current = baseShelf ?? loadShelf();
  const key = makeCacheKey(chapterId, language);
  const next: ShelfState = {
    ...current,
    cache: {
      ...current.cache,
      [key]: {
        ...(current.cache[key] ?? {}),
        guide,
      },
    },
  };
  return persistShelf(next).shelf;
}
