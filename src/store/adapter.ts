/**
 * Storage Adapter System
 *
 * Provides a flexible persistence layer that works across all environments:
 * - localhost / local dev (file-based)
 * - Vercel / serverless (HTTP API or Vercel KV)
 * - Any hosting (memory fallback)
 *
 * Usage:
 * ```ts
 * const adapter = detectAdapter();
 * await adapter.set('theme', { primary: '#3b82f6' });
 * const theme = await adapter.get('theme');
 * ```
 */

// ---------------------------------------------------------------------------
// Adapter Interface
// ---------------------------------------------------------------------------

export interface StorageAdapter {
  /** Get a value by key. Returns undefined if not found. */
  get<T>(key: string): Promise<T | undefined>;

  /** Set a value by key. */
  set<T>(key: string, value: T): Promise<void>;

  /** Delete a value by key. Returns true if deleted, false if not found. */
  delete(key: string): Promise<boolean>;

  /** List all keys (optional, not all adapters support this). */
  keys?(): Promise<string[]>;

  /** Check if a key exists. */
  has?(key: string): Promise<boolean>;
}

/** Extended adapter with batch operations for efficiency. */
export interface BatchStorageAdapter extends StorageAdapter {
  /** Get multiple values at once. */
  getMany<T>(keys: string[]): Promise<Record<string, T | undefined>>;

  /** Set multiple values at once (atomic if supported). */
  setMany<T>(entries: Record<string, T>): Promise<void>;

  /** Delete multiple keys at once. */
  deleteMany(keys: string[]): Promise<number>;
}

// ---------------------------------------------------------------------------
// Memory Adapter (testing, fallback)
// ---------------------------------------------------------------------------

export class MemoryAdapter implements BatchStorageAdapter {
  private data = new Map<string, unknown>();

  async get<T>(key: string): Promise<T | undefined> {
    const value = this.data.get(key);
    return value === undefined ? undefined : (structuredClone(value) as T);
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.data.set(key, structuredClone(value));
  }

  async delete(key: string): Promise<boolean> {
    return this.data.delete(key);
  }

  async keys(): Promise<string[]> {
    return [...this.data.keys()];
  }

  async has(key: string): Promise<boolean> {
    return this.data.has(key);
  }

  async getMany<T>(keys: string[]): Promise<Record<string, T | undefined>> {
    const result: Record<string, T | undefined> = {};
    for (const key of keys) {
      result[key] = await this.get<T>(key);
    }
    return result;
  }

  async setMany<T>(entries: Record<string, T>): Promise<void> {
    for (const [key, value] of Object.entries(entries)) {
      await this.set(key, value);
    }
  }

  async deleteMany(keys: string[]): Promise<number> {
    let count = 0;
    for (const key of keys) {
      if (await this.delete(key)) count++;
    }
    return count;
  }

  /** Clear all data (useful for tests). */
  clear(): void {
    this.data.clear();
  }

  /** Get size of stored data. */
  size(): number {
    return this.data.size;
  }
}

// ---------------------------------------------------------------------------
// File Adapter (local dev)
// ---------------------------------------------------------------------------

export interface FileAdapterOptions {
  /** Directory path for JSON files (default: '.data'). */
  dataDir?: string;
  /** Base path (default: process.cwd()). */
  basePath?: string;
}

export class FileAdapter implements BatchStorageAdapter {
  private dataDir: string;
  private fs: typeof import('node:fs').promises | null = null;
  private path: typeof import('node:path') | null = null;
  private initialized = false;

  constructor(options: FileAdapterOptions = {}) {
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
    if (this.initialized) return;
    const fs = await this.getFs();
    await fs.mkdir(this.dataDir, { recursive: true });
    this.initialized = true;
  }

  private getFilePath(key: string): string {
    // Sanitize key to prevent path traversal
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '_');
    return `${this.dataDir}/${safeKey}.json`;
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      const fs = await this.getFs();
      const filePath = this.getFilePath(key);
      const raw = await fs.readFile(filePath, 'utf8');
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.ensureDir();
    const fs = await this.getFs();
    const filePath = this.getFilePath(key);
    await fs.writeFile(filePath, JSON.stringify(value, null, 2), 'utf8');
  }

  async delete(key: string): Promise<boolean> {
    try {
      const fs = await this.getFs();
      const filePath = this.getFilePath(key);
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async keys(): Promise<string[]> {
    try {
      const fs = await this.getFs();
      const files = await fs.readdir(this.dataDir);
      return files
        .filter((f) => f.endsWith('.json'))
        .map((f) => f.replace('.json', ''));
    } catch {
      return [];
    }
  }

  async has(key: string): Promise<boolean> {
    try {
      const fs = await this.getFs();
      const filePath = this.getFilePath(key);
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async getMany<T>(keys: string[]): Promise<Record<string, T | undefined>> {
    const result: Record<string, T | undefined> = {};
    await Promise.all(
      keys.map(async (key) => {
        result[key] = await this.get<T>(key);
      }),
    );
    return result;
  }

  async setMany<T>(entries: Record<string, T>): Promise<void> {
    await this.ensureDir();
    await Promise.all(
      Object.entries(entries).map(([key, value]) => this.set(key, value)),
    );
  }

  async deleteMany(keys: string[]): Promise<number> {
    const results = await Promise.all(keys.map((key) => this.delete(key)));
    return results.filter(Boolean).length;
  }
}

// ---------------------------------------------------------------------------
// Fetch Adapter (HTTP API for production)
// ---------------------------------------------------------------------------

export interface FetchAdapterOptions {
  /** Base URL for API endpoints (e.g., '/api/store' or 'https://api.example.com/store'). */
  baseUrl: string;
  /** Optional authorization header value. */
  authToken?: string;
  /** Additional headers to send with each request. */
  headers?: Record<string, string>;
  /** Request timeout in milliseconds (default: 10000). */
  timeout?: number;
}

export class FetchAdapter implements BatchStorageAdapter {
  private baseUrl: string;
  private authToken?: string;
  private headers: Record<string, string>;
  private timeout: number;

  constructor(options: FetchAdapterOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.authToken = options.authToken;
    this.headers = options.headers ?? {};
    this.timeout = options.timeout ?? 10000;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T | undefined> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...this.headers,
      };

      if (this.authToken) {
        headers['Authorization'] = `Bearer ${this.authToken}`;
      }

      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.status === 404) {
        return undefined;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (response.status === 204) {
        return undefined;
      }

      return (await response.json()) as T;
    } catch (error) {
      clearTimeout(timeoutId);
      if ((error as Error).name === 'AbortError') {
        throw new Error(`Request timeout after ${this.timeout}ms`);
      }
      throw error;
    }
  }

  async get<T>(key: string): Promise<T | undefined> {
    return this.request<T>('GET', `/${encodeURIComponent(key)}`);
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.request('PUT', `/${encodeURIComponent(key)}`, value);
  }

  async delete(key: string): Promise<boolean> {
    try {
      await this.request('DELETE', `/${encodeURIComponent(key)}`);
      return true;
    } catch {
      return false;
    }
  }

  async keys(): Promise<string[]> {
    const result = await this.request<string[]>('GET', '/');
    return result ?? [];
  }

  async has(key: string): Promise<boolean> {
    const response = await fetch(`${this.baseUrl}/${encodeURIComponent(key)}`, {
      method: 'HEAD',
    });
    return response.ok;
  }

  async getMany<T>(keys: string[]): Promise<Record<string, T | undefined>> {
    const result = await this.request<Record<string, T | undefined>>(
      'POST',
      '/batch/get',
      { keys },
    );
    return result ?? {};
  }

  async setMany<T>(entries: Record<string, T>): Promise<void> {
    await this.request('POST', '/batch/set', entries);
  }

  async deleteMany(keys: string[]): Promise<number> {
    const result = await this.request<{ deleted: number }>(
      'POST',
      '/batch/delete',
      { keys },
    );
    return result?.deleted ?? 0;
  }

  /** Update options at runtime (e.g., after auth). */
  updateOptions(options: Partial<FetchAdapterOptions>): void {
    if (options.baseUrl) this.baseUrl = options.baseUrl.replace(/\/$/, '');
    if (options.authToken !== undefined) this.authToken = options.authToken;
    if (options.headers) this.headers = { ...this.headers, ...options.headers };
    if (options.timeout) this.timeout = options.timeout;
  }
}

// ---------------------------------------------------------------------------
// Vercel KV Adapter (optional, for Vercel hosting)
// ---------------------------------------------------------------------------

export interface VercelKVAdapterOptions {
  /** Key prefix to namespace all keys (default: 'vizion:'). */
  prefix?: string;
  /** Vercel KV REST URL (defaults to process.env.KV_REST_API_URL). */
  url?: string;
  /** Vercel KV REST token (defaults to process.env.KV_REST_API_TOKEN). */
  token?: string;
}

export class VercelKVAdapter implements BatchStorageAdapter {
  private prefix: string;
  private url: string;
  private token: string;

  constructor(options: VercelKVAdapterOptions = {}) {
    this.prefix = options.prefix ?? 'vizion:';
    this.url = options.url ?? process.env.KV_REST_API_URL ?? '';
    this.token = options.token ?? process.env.KV_REST_API_TOKEN ?? '';

    if (!this.url || !this.token) {
      throw new Error(
        'VercelKVAdapter requires KV_REST_API_URL and KV_REST_API_TOKEN',
      );
    }
  }

  private prefixKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private async command(cmd: string, ...args: unknown[]): Promise<unknown> {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([cmd, ...args]),
    });

    if (!response.ok) {
      throw new Error(`KV Error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.result;
  }

  async get<T>(key: string): Promise<T | undefined> {
    const result = await this.command('GET', this.prefixKey(key));
    if (result === null) return undefined;
    try {
      return JSON.parse(result as string) as T;
    } catch {
      return result as T;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.command('SET', this.prefixKey(key), JSON.stringify(value));
  }

  async delete(key: string): Promise<boolean> {
    const result = await this.command('DEL', this.prefixKey(key));
    return (result as number) > 0;
  }

  async keys(): Promise<string[]> {
    const result = (await this.command(
      'KEYS',
      `${this.prefix}*`,
    )) as string[];
    return result.map((k) => k.replace(this.prefix, ''));
  }

  async has(key: string): Promise<boolean> {
    const result = await this.command('EXISTS', this.prefixKey(key));
    return (result as number) > 0;
  }

  async getMany<T>(keys: string[]): Promise<Record<string, T | undefined>> {
    const prefixedKeys = keys.map((k) => this.prefixKey(k));
    const values = (await this.command('MGET', ...prefixedKeys)) as (
      | string
      | null
    )[];

    const result: Record<string, T | undefined> = {};
    keys.forEach((key, i) => {
      const val = values[i];
      if (val === null) {
        result[key] = undefined;
      } else {
        try {
          result[key] = JSON.parse(val) as T;
        } catch {
          result[key] = val as unknown as T;
        }
      }
    });
    return result;
  }

  async setMany<T>(entries: Record<string, T>): Promise<void> {
    const args: string[] = [];
    for (const [key, value] of Object.entries(entries)) {
      args.push(this.prefixKey(key), JSON.stringify(value));
    }
    await this.command('MSET', ...args);
  }

  async deleteMany(keys: string[]): Promise<number> {
    const prefixedKeys = keys.map((k) => this.prefixKey(k));
    return (await this.command('DEL', ...prefixedKeys)) as number;
  }
}

// ---------------------------------------------------------------------------
// Environment Detection & Auto-Configuration
// ---------------------------------------------------------------------------

export type AdapterType = 'memory' | 'file' | 'fetch' | 'vercel-kv';

export interface DetectAdapterOptions {
  /** Force a specific adapter type. */
  type?: AdapterType;
  /** Options for FetchAdapter. */
  fetch?: FetchAdapterOptions;
  /** Options for FileAdapter. */
  file?: FileAdapterOptions;
  /** Options for VercelKVAdapter. */
  vercelKv?: VercelKVAdapterOptions;
}

/**
 * Detect the current environment and return the best adapter.
 *
 * Priority:
 * 1. Explicitly specified type
 * 2. Vercel KV (if env vars present)
 * 3. File adapter (if Node.js fs is available and not read-only)
 * 4. Memory fallback
 */
export function detectAdapter(options: DetectAdapterOptions = {}): StorageAdapter {
  // Explicit type override
  if (options.type) {
    return createAdapter(options.type, options);
  }

  // Check for Vercel KV environment
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    try {
      return new VercelKVAdapter(options.vercelKv);
    } catch {
      // Fall through to other options
    }
  }

  // Check if we have fetch options configured
  if (options.fetch?.baseUrl) {
    return new FetchAdapter(options.fetch);
  }

  // Check for Node.js environment (not browser, not read-only filesystem)
  if (typeof window === 'undefined' && !isReadOnlyFilesystem()) {
    return new FileAdapter(options.file);
  }

  // Fallback to memory
  return new MemoryAdapter();
}

/**
 * Create a specific adapter type.
 */
export function createAdapter(
  type: AdapterType,
  options: DetectAdapterOptions = {},
): StorageAdapter {
  switch (type) {
    case 'memory':
      return new MemoryAdapter();
    case 'file':
      return new FileAdapter(options.file);
    case 'fetch':
      if (!options.fetch?.baseUrl) {
        throw new Error('FetchAdapter requires baseUrl in options');
      }
      return new FetchAdapter(options.fetch);
    case 'vercel-kv':
      return new VercelKVAdapter(options.vercelKv);
    default:
      throw new Error(`Unknown adapter type: ${type}`);
  }
}

/**
 * Check if the current filesystem is read-only.
 * Used to detect Vercel/serverless environments.
 */
function isReadOnlyFilesystem(): boolean {
  // Vercel sets this when running in production
  if (process.env.VERCEL) {
    return true;
  }

  // AWS Lambda
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return true;
  }

  // Netlify Functions
  if (process.env.NETLIFY) {
    return true;
  }

  // Generic serverless detection
  if (process.env.SERVERLESS || process.env.LAMBDA_TASK_ROOT) {
    return true;
  }

  return false;
}

// ---------------------------------------------------------------------------
// Singleton Instance Management
// ---------------------------------------------------------------------------

let defaultAdapter: StorageAdapter | null = null;

/**
 * Get or create the default adapter instance.
 */
export function getDefaultAdapter(
  options?: DetectAdapterOptions,
): StorageAdapter {
  if (!defaultAdapter) {
    defaultAdapter = detectAdapter(options);
  }
  return defaultAdapter;
}

/**
 * Set a custom default adapter (useful for testing).
 */
export function setDefaultAdapter(adapter: StorageAdapter): void {
  defaultAdapter = adapter;
}

/**
 * Reset the default adapter (useful for testing).
 */
export function resetDefaultAdapter(): void {
  defaultAdapter = null;
}
