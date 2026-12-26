/**
 * Store Creators
 *
 * High-level store interfaces for theme and content data.
 * These wrap the raw adapter with domain-specific operations.
 */

import type { StorageAdapter, BatchStorageAdapter } from './adapter';
import type { ThemeValues, ContentOverrides } from '../core/types';

// ---------------------------------------------------------------------------
// Theme Store
// ---------------------------------------------------------------------------

export interface ThemeStore {
  /** Get the current theme values. */
  get(): Promise<ThemeValues>;

  /** Set the entire theme (replaces all values). */
  set(theme: ThemeValues): Promise<void>;

  /** Merge partial values into the existing theme. */
  merge(partial: Partial<ThemeValues>): Promise<ThemeValues>;

  /** Reset theme to empty (use registry defaults). */
  reset(): Promise<void>;

  /** Get a specific theme value. */
  getValue(key: string): Promise<string | undefined>;

  /** Set a specific theme value. */
  setValue(key: string, value: string): Promise<void>;

  /** Delete a specific theme value (reverts to default). */
  deleteValue(key: string): Promise<void>;
}

export interface CreateThemeStoreOptions {
  /** Storage key for theme data (default: 'theme'). */
  key?: string;
  /** Initial theme values (defaults). */
  defaults?: ThemeValues;
}

/**
 * Create a theme store that persists to the given adapter.
 */
export function createThemeStore(
  adapter: StorageAdapter,
  options: CreateThemeStoreOptions = {},
): ThemeStore {
  const key = options.key ?? 'theme';
  const defaults = options.defaults ?? {};

  return {
    async get(): Promise<ThemeValues> {
      const stored = await adapter.get<ThemeValues>(key);
      return { ...defaults, ...stored };
    },

    async set(theme: ThemeValues): Promise<void> {
      await adapter.set(key, theme);
    },

    async merge(partial: Partial<ThemeValues>): Promise<ThemeValues> {
      const current = await this.get();
      const merged: ThemeValues = { ...current };
      // Apply partial values, filtering out undefined/null
      for (const [k, v] of Object.entries(partial)) {
        if (v !== undefined && v !== null) {
          merged[k] = v;
        }
      }
      await adapter.set(key, merged);
      return merged;
    },

    async reset(): Promise<void> {
      await adapter.delete(key);
    },

    async getValue(valueKey: string): Promise<string | undefined> {
      const theme = await this.get();
      return theme[valueKey] ?? defaults[valueKey];
    },

    async setValue(valueKey: string, value: string): Promise<void> {
      const theme = await this.get();
      theme[valueKey] = value;
      await adapter.set(key, theme);
    },

    async deleteValue(valueKey: string): Promise<void> {
      const theme = await adapter.get<ThemeValues>(key);
      if (theme && valueKey in theme) {
        delete theme[valueKey];
        await adapter.set(key, theme);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Content Store
// ---------------------------------------------------------------------------

export interface ContentStore<L extends string = string> {
  /** Get all content overrides. */
  get(): Promise<ContentOverrides<L>>;

  /** Set all content overrides (replaces everything). */
  set(content: ContentOverrides<L>): Promise<void>;

  /** Get content for a specific locale. */
  getLocale(locale: L): Promise<Record<string, string>>;

  /** Set content for a specific locale. */
  setLocale(locale: L, content: Record<string, string>): Promise<void>;

  /** Merge partial content into a specific locale. */
  mergeLocale(locale: L, partial: Record<string, string>): Promise<Record<string, string>>;

  /** Get a specific content value. */
  getValue(locale: L, key: string): Promise<string | undefined>;

  /** Set a specific content value. */
  setValue(locale: L, key: string, value: string): Promise<void>;

  /** Delete a specific content value. */
  deleteValue(locale: L, key: string): Promise<void>;

  /** Reset all content to empty. */
  reset(): Promise<void>;

  /** Reset content for a specific locale. */
  resetLocale(locale: L): Promise<void>;

  /** Get list of locales with content. */
  getLocales(): Promise<L[]>;
}

export interface CreateContentStoreOptions<L extends string = string> {
  /** Storage key for content data (default: 'content'). */
  key?: string;
  /** Available locales. */
  locales?: L[];
  /** Default locale. */
  defaultLocale?: L;
}

/**
 * Create a content store that persists to the given adapter.
 */
export function createContentStore<L extends string = string>(
  adapter: StorageAdapter,
  options: CreateContentStoreOptions<L> = {},
): ContentStore<L> {
  const key = options.key ?? 'content';

  return {
    async get(): Promise<ContentOverrides<L>> {
      const stored = await adapter.get<ContentOverrides<L>>(key);
      return stored ?? ({} as ContentOverrides<L>);
    },

    async set(content: ContentOverrides<L>): Promise<void> {
      await adapter.set(key, content);
    },

    async getLocale(locale: L): Promise<Record<string, string>> {
      const all = await this.get();
      return all[locale] ?? {};
    },

    async setLocale(locale: L, content: Record<string, string>): Promise<void> {
      const all = await this.get();
      all[locale] = content;
      await adapter.set(key, all);
    },

    async mergeLocale(locale: L, partial: Record<string, string>): Promise<Record<string, string>> {
      const all = await this.get();
      const existing = all[locale] ?? {};
      const merged = { ...existing, ...partial };
      // Remove empty values
      for (const k of Object.keys(merged)) {
        if (merged[k] === undefined || merged[k] === null || merged[k] === '') {
          delete merged[k];
        }
      }
      all[locale] = merged;
      await adapter.set(key, all);
      return merged;
    },

    async getValue(locale: L, valueKey: string): Promise<string | undefined> {
      const content = await this.getLocale(locale);
      return content[valueKey];
    },

    async setValue(locale: L, valueKey: string, value: string): Promise<void> {
      const all = await this.get() as Record<string, Record<string, string>>;
      if (!all[locale]) {
        all[locale] = {};
      }
      all[locale][valueKey] = value;
      await adapter.set(key, all);
    },

    async deleteValue(locale: L, valueKey: string): Promise<void> {
      const all = await this.get() as Record<string, Record<string, string>>;
      if (all[locale] && valueKey in all[locale]) {
        delete all[locale][valueKey];
        await adapter.set(key, all);
      }
    },

    async reset(): Promise<void> {
      await adapter.delete(key);
    },

    async resetLocale(locale: L): Promise<void> {
      const all = await this.get();
      delete all[locale];
      await adapter.set(key, all);
    },

    async getLocales(): Promise<L[]> {
      const all = await this.get();
      return Object.keys(all) as L[];
    },
  };
}

// ---------------------------------------------------------------------------
// Combined Site Store
// ---------------------------------------------------------------------------

export interface SiteState<L extends string = string> {
  theme: ThemeValues;
  content: ContentOverrides<L>;
  updatedAt: string | null;
}

export interface SiteStore<L extends string = string> {
  /** Get the complete site state. */
  get(): Promise<SiteState<L>>;

  /** Save theme and content together (atomic). */
  save(state: Omit<SiteState<L>, 'updatedAt'>): Promise<SiteState<L>>;

  /** Get the last update timestamp. */
  getUpdatedAt(): Promise<string | null>;

  /** Access theme operations. */
  theme: ThemeStore;

  /** Access content operations. */
  content: ContentStore<L>;
}

export interface CreateSiteStoreOptions<L extends string = string> {
  /** Theme store options. */
  theme?: CreateThemeStoreOptions;
  /** Content store options. */
  content?: CreateContentStoreOptions<L>;
  /** Metadata key (default: 'site-meta'). */
  metaKey?: string;
}

/**
 * Create a combined site store for theme and content.
 */
export function createSiteStore<L extends string = string>(
  adapter: StorageAdapter,
  options: CreateSiteStoreOptions<L> = {},
): SiteStore<L> {
  const themeStore = createThemeStore(adapter, options.theme);
  const contentStore = createContentStore<L>(adapter, options.content);
  const metaKey = options.metaKey ?? 'site-meta';

  return {
    async get(): Promise<SiteState<L>> {
      // Use batch operations if available
      if ('getMany' in adapter) {
        const batchAdapter = adapter as BatchStorageAdapter;
        const themeKey = options.theme?.key ?? 'theme';
        const contentKey = options.content?.key ?? 'content';

        const data = await batchAdapter.getMany<unknown>([themeKey, contentKey, metaKey]);

        return {
          theme: (data[themeKey] as ThemeValues) ?? {},
          content: (data[contentKey] as ContentOverrides<L>) ?? ({} as ContentOverrides<L>),
          updatedAt: ((data[metaKey] as { updatedAt?: string })?.updatedAt) ?? null,
        };
      }

      // Fallback to sequential reads
      const [theme, content, meta] = await Promise.all([
        themeStore.get(),
        contentStore.get(),
        adapter.get<{ updatedAt: string }>(metaKey),
      ]);

      return {
        theme,
        content,
        updatedAt: meta?.updatedAt ?? null,
      };
    },

    async save(state: Omit<SiteState<L>, 'updatedAt'>): Promise<SiteState<L>> {
      const updatedAt = new Date().toISOString();

      // Use batch operations if available
      if ('setMany' in adapter) {
        const batchAdapter = adapter as BatchStorageAdapter;
        const themeKey = options.theme?.key ?? 'theme';
        const contentKey = options.content?.key ?? 'content';

        await batchAdapter.setMany({
          [themeKey]: state.theme,
          [contentKey]: state.content,
          [metaKey]: { updatedAt },
        });
      } else {
        // Fallback to sequential writes
        await Promise.all([
          themeStore.set(state.theme),
          contentStore.set(state.content),
          adapter.set(metaKey, { updatedAt }),
        ]);
      }

      return { ...state, updatedAt };
    },

    async getUpdatedAt(): Promise<string | null> {
      const meta = await adapter.get<{ updatedAt: string }>(metaKey);
      return meta?.updatedAt ?? null;
    },

    theme: themeStore,
    content: contentStore,
  };
}

// ---------------------------------------------------------------------------
// Default Store Instance
// ---------------------------------------------------------------------------

import { getDefaultAdapter, type DetectAdapterOptions } from './adapter';

let defaultSiteStore: SiteStore | null = null;

/**
 * Get or create the default site store.
 */
export function getDefaultSiteStore<L extends string = string>(
  adapterOptions?: DetectAdapterOptions,
  storeOptions?: CreateSiteStoreOptions<L>,
): SiteStore<L> {
  if (!defaultSiteStore) {
    const adapter = getDefaultAdapter(adapterOptions);
    defaultSiteStore = createSiteStore<L>(adapter, storeOptions);
  }
  return defaultSiteStore as SiteStore<L>;
}

/**
 * Reset the default site store (useful for testing).
 */
export function resetDefaultSiteStore(): void {
  defaultSiteStore = null;
}
