/**
 * Vizion Editor Storage System
 *
 * Flexible persistence layer that works across all environments:
 * - Local development (file-based)
 * - Vercel / serverless (HTTP API or Vercel KV)
 * - Testing (memory)
 * - Any hosting (auto-detect)
 *
 * @example
 * ```ts
 * import { detectAdapter, createSiteStore } from 'vizion-editor/store';
 *
 * // Auto-detect best adapter for current environment
 * const adapter = detectAdapter();
 * const store = createSiteStore(adapter);
 *
 * // Get current state
 * const state = await store.get();
 *
 * // Save changes
 * await store.save({ theme: { primary: '#3b82f6' }, content: { en: {} } });
 * ```
 */

// Legacy Store interface (for backwards compatibility)
export type { Store, BatchStore } from './types';
export { MemoryStore, createMemoryStore } from './memory';
export { JsonFileStore, createJsonFileStore, type JsonFileStoreOptions } from './json-file';

// New Adapter System
export {
  // Adapter Interface
  type StorageAdapter,
  type BatchStorageAdapter,
  // Adapter Implementations
  MemoryAdapter,
  FileAdapter,
  FetchAdapter,
  VercelKVAdapter,
  // Options Types
  type FileAdapterOptions,
  type FetchAdapterOptions,
  type VercelKVAdapterOptions,
  type DetectAdapterOptions,
  type AdapterType,
  // Factory Functions
  detectAdapter,
  createAdapter,
  // Singleton Management
  getDefaultAdapter,
  setDefaultAdapter,
  resetDefaultAdapter,
} from './adapter';

// Store Creators
export {
  // Theme Store
  type ThemeStore,
  type CreateThemeStoreOptions,
  createThemeStore,
  // Content Store
  type ContentStore,
  type CreateContentStoreOptions,
  createContentStore,
  // Combined Site Store
  type SiteState,
  type SiteStore,
  type CreateSiteStoreOptions,
  createSiteStore,
  // Default Instance
  getDefaultSiteStore,
  resetDefaultSiteStore,
} from './create-store';

// Convenience function to create a fully configured store
import { detectAdapter, type DetectAdapterOptions } from './adapter';
import { createSiteStore, type CreateSiteStoreOptions, type SiteStore } from './create-store';

/**
 * Create a fully configured store with auto-detected adapter.
 *
 * @example
 * ```ts
 * const store = createDefaultStore();
 * const state = await store.get();
 * ```
 */
export function createDefaultStore<L extends string = string>(
  adapterOptions?: DetectAdapterOptions,
  storeOptions?: CreateSiteStoreOptions<L>,
): SiteStore<L> {
  const adapter = detectAdapter(adapterOptions);
  return createSiteStore<L>(adapter, storeOptions);
}
