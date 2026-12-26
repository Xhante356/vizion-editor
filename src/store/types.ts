/**
 * Store interface for persisting theme/content data.
 *
 * Implement this interface to use different backends:
 * - JSON files (local dev)
 * - Vercel KV / Upstash Redis
 * - Sanity CMS
 * - PostgreSQL / SQLite
 * - In-memory (testing)
 */

export interface Store {
  /**
   * Read a JSON value by name.
   * @param name - The key/filename (without extension)
   * @param fallback - Default value if not found
   */
  readJson<T>(name: string, fallback: T): Promise<T>;

  /**
   * Write a JSON value by name.
   * @param name - The key/filename (without extension)
   * @param data - The data to persist
   */
  writeJson<T>(name: string, data: T): Promise<void>;
}

/**
 * Optional extended store with batch operations.
 */
export interface BatchStore extends Store {
  /**
   * Read multiple JSON values at once.
   * @param names - Array of keys to read
   * @param fallbacks - Object mapping names to default values
   */
  readJsonBatch<T extends Record<string, unknown>>(
    names: (keyof T)[],
    fallbacks: T,
  ): Promise<T>;

  /**
   * Write multiple JSON values at once.
   * @param data - Object mapping names to data
   */
  writeJsonBatch<T extends Record<string, unknown>>(data: T): Promise<void>;
}
