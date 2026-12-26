/**
 * In-memory store for testing and development.
 */

import type { Store } from './types';

export class MemoryStore implements Store {
  private data = new Map<string, unknown>();

  async readJson<T>(name: string, fallback: T): Promise<T> {
    if (this.data.has(name)) {
      return this.data.get(name) as T;
    }
    return fallback;
  }

  async writeJson<T>(name: string, data: T): Promise<void> {
    this.data.set(name, structuredClone(data));
  }

  /** Clear all data (useful for tests). */
  clear(): void {
    this.data.clear();
  }

  /** Get all stored keys. */
  keys(): string[] {
    return [...this.data.keys()];
  }
}

/**
 * Create an in-memory store instance.
 */
export function createMemoryStore(): MemoryStore {
  return new MemoryStore();
}
