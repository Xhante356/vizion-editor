/**
 * Publish System
 *
 * Handles atomic publishing of theme and content changes.
 * Works with any storage adapter for universal deployment compatibility.
 */

import type { StorageAdapter, BatchStorageAdapter } from '../store/adapter';
import type { ThemeValues, ContentOverrides } from './types';

// ---------------------------------------------------------------------------
// Published State Types
// ---------------------------------------------------------------------------

export interface PublishedState<L extends string = string> {
  /** Published theme values. */
  theme: ThemeValues;
  /** Published content overrides. */
  content: ContentOverrides<L>;
  /** Version identifier (incrementing number). */
  version: number;
  /** ISO timestamp of when this was published. */
  publishedAt: string;
  /** ISO timestamp of when changes were last made. */
  updatedAt: string;
  /** Optional publisher identifier. */
  publishedBy?: string;
  /** Optional commit/change message. */
  message?: string;
}

export interface PublishHistory<L extends string = string> {
  /** Current published version. */
  current: PublishedState<L>;
  /** Previous versions (most recent first). */
  history: PublishedState<L>[];
  /** Maximum history entries to keep. */
  maxHistory: number;
}

// ---------------------------------------------------------------------------
// Publish Options
// ---------------------------------------------------------------------------

export interface PublishOptions {
  /** Key for published state (default: 'published'). */
  publishedKey?: string;
  /** Key for publish history (default: 'publish-history'). */
  historyKey?: string;
  /** Maximum history entries to keep (default: 10). */
  maxHistory?: number;
  /** Publisher identifier. */
  publishedBy?: string;
  /** Commit/change message. */
  message?: string;
}

// ---------------------------------------------------------------------------
// Core Publish Functions
// ---------------------------------------------------------------------------

/**
 * Publish theme and content changes atomically.
 *
 * @param theme - Theme values to publish
 * @param content - Content overrides to publish
 * @param adapter - Storage adapter to use
 * @param options - Publish options
 * @returns The new published state
 */
export async function publishChanges<L extends string = string>(
  theme: ThemeValues,
  content: ContentOverrides<L>,
  adapter: StorageAdapter,
  options: PublishOptions = {},
): Promise<PublishedState<L>> {
  const publishedKey = options.publishedKey ?? 'published';
  const historyKey = options.historyKey ?? 'publish-history';
  const maxHistory = options.maxHistory ?? 10;
  const now = new Date().toISOString();

  // Get current state for versioning
  const currentState = await adapter.get<PublishedState<L>>(publishedKey);
  const currentVersion = currentState?.version ?? 0;

  // Create new published state
  const newState: PublishedState<L> = {
    theme,
    content,
    version: currentVersion + 1,
    publishedAt: now,
    updatedAt: now,
    publishedBy: options.publishedBy,
    message: options.message,
  };

  // Update history
  const history = await adapter.get<PublishHistory<L>>(historyKey);
  const historyEntries = history?.history ?? [];

  // Add current to history (if exists)
  if (currentState) {
    historyEntries.unshift(currentState);
  }

  // Trim history to max size
  while (historyEntries.length > maxHistory) {
    historyEntries.pop();
  }

  const newHistory: PublishHistory<L> = {
    current: newState,
    history: historyEntries,
    maxHistory,
  };

  // Write atomically if possible
  if ('setMany' in adapter) {
    const batchAdapter = adapter as BatchStorageAdapter;
    await batchAdapter.setMany({
      [publishedKey]: newState,
      [historyKey]: newHistory,
    });
  } else {
    await Promise.all([
      adapter.set(publishedKey, newState),
      adapter.set(historyKey, newHistory),
    ]);
  }

  return newState;
}

/**
 * Get the current published state.
 *
 * @param adapter - Storage adapter to use
 * @param options - Options for key names
 * @returns The current published state, or null if never published
 */
export async function getPublishedState<L extends string = string>(
  adapter: StorageAdapter,
  options: Pick<PublishOptions, 'publishedKey'> = {},
): Promise<PublishedState<L> | null> {
  const publishedKey = options.publishedKey ?? 'published';
  const state = await adapter.get<PublishedState<L>>(publishedKey);
  return state ?? null;
}

/**
 * Get publish history.
 *
 * @param adapter - Storage adapter to use
 * @param options - Options for key names
 * @returns Publish history with current and previous versions
 */
export async function getPublishHistory<L extends string = string>(
  adapter: StorageAdapter,
  options: Pick<PublishOptions, 'historyKey'> = {},
): Promise<PublishHistory<L> | null> {
  const historyKey = options.historyKey ?? 'publish-history';
  const history = await adapter.get<PublishHistory<L>>(historyKey);
  return history ?? null;
}

/**
 * Rollback to a previous version.
 *
 * @param version - Version number to rollback to
 * @param adapter - Storage adapter to use
 * @param options - Publish options
 * @returns The rolled-back state (now current), or null if version not found
 */
export async function rollbackToVersion<L extends string = string>(
  version: number,
  adapter: StorageAdapter,
  options: PublishOptions = {},
): Promise<PublishedState<L> | null> {
  const history = await getPublishHistory<L>(adapter, options);
  if (!history) return null;

  // Find the version in history
  let targetState: PublishedState<L> | undefined;

  if (history.current.version === version) {
    // Already at this version
    return history.current;
  }

  targetState = history.history.find((s) => s.version === version);
  if (!targetState) return null;

  // Publish the old state as a new version (rollback)
  return publishChanges<L>(targetState.theme, targetState.content, adapter, {
    ...options,
    message: options.message ?? `Rollback to version ${version}`,
  });
}

// ---------------------------------------------------------------------------
// Draft System
// ---------------------------------------------------------------------------

export interface DraftState<L extends string = string> {
  /** Draft theme values. */
  theme: ThemeValues;
  /** Draft content overrides. */
  content: ContentOverrides<L>;
  /** ISO timestamp of last draft save. */
  savedAt: string;
  /** Whether this draft has unpublished changes. */
  hasChanges: boolean;
}

export interface DraftOptions {
  /** Key for draft state (default: 'draft'). */
  draftKey?: string;
}

/**
 * Save draft changes (not published yet).
 *
 * @param theme - Theme values to draft
 * @param content - Content overrides to draft
 * @param adapter - Storage adapter to use
 * @param options - Draft options
 * @returns The saved draft state
 */
export async function saveDraft<L extends string = string>(
  theme: ThemeValues,
  content: ContentOverrides<L>,
  adapter: StorageAdapter,
  options: DraftOptions & Pick<PublishOptions, 'publishedKey'> = {},
): Promise<DraftState<L>> {
  const draftKey = options.draftKey ?? 'draft';
  const publishedKey = options.publishedKey ?? 'published';

  // Check if there are changes compared to published
  const published = await adapter.get<PublishedState<L>>(publishedKey);
  const hasChanges =
    !published ||
    JSON.stringify(theme) !== JSON.stringify(published.theme) ||
    JSON.stringify(content) !== JSON.stringify(published.content);

  const draft: DraftState<L> = {
    theme,
    content,
    savedAt: new Date().toISOString(),
    hasChanges,
  };

  await adapter.set(draftKey, draft);
  return draft;
}

/**
 * Get the current draft state.
 *
 * @param adapter - Storage adapter to use
 * @param options - Draft options
 * @returns The current draft, or null if no draft exists
 */
export async function getDraft<L extends string = string>(
  adapter: StorageAdapter,
  options: DraftOptions = {},
): Promise<DraftState<L> | null> {
  const draftKey = options.draftKey ?? 'draft';
  const draft = await adapter.get<DraftState<L>>(draftKey);
  return draft ?? null;
}

/**
 * Discard the current draft.
 *
 * @param adapter - Storage adapter to use
 * @param options - Draft options
 * @returns True if draft was deleted
 */
export async function discardDraft(
  adapter: StorageAdapter,
  options: DraftOptions = {},
): Promise<boolean> {
  const draftKey = options.draftKey ?? 'draft';
  return adapter.delete(draftKey);
}

/**
 * Publish the current draft.
 *
 * @param adapter - Storage adapter to use
 * @param options - Combined publish and draft options
 * @returns The published state, or null if no draft exists
 */
export async function publishDraft<L extends string = string>(
  adapter: StorageAdapter,
  options: PublishOptions & DraftOptions = {},
): Promise<PublishedState<L> | null> {
  const draft = await getDraft<L>(adapter, options);
  if (!draft) return null;

  // Publish the draft
  const published = await publishChanges<L>(
    draft.theme,
    draft.content,
    adapter,
    options,
  );

  // Clear the draft after successful publish
  await discardDraft(adapter, options);

  return published;
}

// ---------------------------------------------------------------------------
// Utility Functions
// ---------------------------------------------------------------------------

/**
 * Get effective state (draft if exists, otherwise published).
 *
 * @param adapter - Storage adapter to use
 * @param options - Options
 * @returns The effective state to display/use
 */
export async function getEffectiveState<L extends string = string>(
  adapter: StorageAdapter,
  options: DraftOptions & Pick<PublishOptions, 'publishedKey'> = {},
): Promise<{ theme: ThemeValues; content: ContentOverrides<L>; isDraft: boolean } | null> {
  const draft = await getDraft<L>(adapter, options);
  if (draft) {
    return {
      theme: draft.theme,
      content: draft.content,
      isDraft: true,
    };
  }

  const published = await getPublishedState<L>(adapter, options);
  if (published) {
    return {
      theme: published.theme,
      content: published.content,
      isDraft: false,
    };
  }

  return null;
}

/**
 * Check if there are unpublished changes.
 *
 * @param adapter - Storage adapter to use
 * @param options - Options
 * @returns True if there are unpublished changes
 */
export async function hasUnpublishedChanges(
  adapter: StorageAdapter,
  options: DraftOptions = {},
): Promise<boolean> {
  const draft = await getDraft(adapter, options);
  return draft?.hasChanges ?? false;
}

/**
 * Compare two states and return differences.
 *
 * @param stateA - First state
 * @param stateB - Second state
 * @returns Object describing differences
 */
export function compareStates<L extends string = string>(
  stateA: { theme: ThemeValues; content: ContentOverrides<L> },
  stateB: { theme: ThemeValues; content: ContentOverrides<L> },
): {
  themeChanges: { added: string[]; removed: string[]; modified: string[] };
  contentChanges: Record<string, { added: string[]; removed: string[]; modified: string[] }>;
  hasChanges: boolean;
} {
  // Compare themes
  const themeA = stateA.theme;
  const themeB = stateB.theme;
  const allThemeKeys = new Set([...Object.keys(themeA), ...Object.keys(themeB)]);

  const themeChanges = {
    added: [] as string[],
    removed: [] as string[],
    modified: [] as string[],
  };

  for (const key of allThemeKeys) {
    const inA = key in themeA;
    const inB = key in themeB;

    if (inA && !inB) {
      themeChanges.removed.push(key);
    } else if (!inA && inB) {
      themeChanges.added.push(key);
    } else if (themeA[key] !== themeB[key]) {
      themeChanges.modified.push(key);
    }
  }

  // Compare content by locale
  const contentA = stateA.content;
  const contentB = stateB.content;
  const allLocales = new Set([...Object.keys(contentA), ...Object.keys(contentB)]) as Set<L>;

  const contentChanges: Record<string, { added: string[]; removed: string[]; modified: string[] }> = {};

  for (const locale of allLocales) {
    const localeA = contentA[locale] ?? {};
    const localeB = contentB[locale] ?? {};
    const allKeys = new Set([...Object.keys(localeA), ...Object.keys(localeB)]);

    const changes = {
      added: [] as string[],
      removed: [] as string[],
      modified: [] as string[],
    };

    for (const key of allKeys) {
      const inA = key in localeA;
      const inB = key in localeB;

      if (inA && !inB) {
        changes.removed.push(key);
      } else if (!inA && inB) {
        changes.added.push(key);
      } else if (localeA[key] !== localeB[key]) {
        changes.modified.push(key);
      }
    }

    if (changes.added.length || changes.removed.length || changes.modified.length) {
      contentChanges[locale] = changes;
    }
  }

  const hasChanges =
    themeChanges.added.length > 0 ||
    themeChanges.removed.length > 0 ||
    themeChanges.modified.length > 0 ||
    Object.keys(contentChanges).length > 0;

  return { themeChanges, contentChanges, hasChanges };
}
