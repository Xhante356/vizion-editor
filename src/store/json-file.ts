/**
 * JSON file store for local development.
 *
 * Persists admin data under `<project>/<dataDir>/*.json`.
 * This is the zero-config default that works immediately in local dev.
 *
 * For production on a read-only filesystem (e.g., Vercel), use a
 * different store adapter (Vercel KV, Upstash, Sanity, etc.).
 *
 * NOTE: This module uses Node.js APIs and should only be imported
 * in server-side code.
 */

import type { Store } from './types';

export interface JsonFileStoreOptions {
  /** Directory path for JSON files (default: '.data'). */
  dataDir?: string;
  /** Base path (default: process.cwd()). */
  basePath?: string;
}

export class JsonFileStore implements Store {
  private dataDir: string;
  private fs: typeof import('node:fs').promises | null = null;
  private path: typeof import('node:path') | null = null;

  constructor(options: JsonFileStoreOptions = {}) {
    const basePath = options.basePath ?? process.cwd();
    const dataDir = options.dataDir ?? '.data';
    this.dataDir = `${basePath}/${dataDir}`.replace(/\\/g, '/');
  }

  private async getFs() {
    if (!this.fs) {
      const nodeFs = await import('node:fs');
      this.fs = nodeFs.promises;
    }
    return this.fs;
  }

  private async getPath() {
    if (!this.path) {
      this.path = await import('node:path');
    }
    return this.path;
  }

  private async ensureDir(): Promise<void> {
    const fs = await this.getFs();
    await fs.mkdir(this.dataDir, { recursive: true });
  }

  async readJson<T>(name: string, fallback: T): Promise<T> {
    try {
      const fs = await this.getFs();
      const path = await this.getPath();
      const filePath = path.join(this.dataDir, `${name}.json`);
      const raw = await fs.readFile(filePath, 'utf8');
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  async writeJson<T>(name: string, data: T): Promise<void> {
    await this.ensureDir();
    const fs = await this.getFs();
    const path = await this.getPath();
    const filePath = path.join(this.dataDir, `${name}.json`);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  }
}

/**
 * Create a JSON file store instance.
 */
export function createJsonFileStore(options?: JsonFileStoreOptions): JsonFileStore {
  return new JsonFileStore(options);
}
