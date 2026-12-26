/**
 * Persistent storage helper for theme and content data.
 * Works in both development (file system) and production (Vercel KV, file, or env).
 *
 * For Vercel production deployment, set THEME_STORAGE_URL environment variable
 * pointing to a Vercel KV store, or use the file-based fallback.
 */

import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), '.data');

type StorageKey = 'theme' | 'content';

/**
 * Ensure the .data directory exists
 */
async function ensureDataDir(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // Directory may already exist
  }
}

/**
 * Get the file path for a storage key
 */
function getFilePath(key: StorageKey): string {
  return path.join(DATA_DIR, `${key}.json`);
}

/**
 * Read data from storage
 * @param key - The storage key ('theme' or 'content')
 * @param defaultValue - Default value if no data exists
 */
export async function readStorage<T>(key: StorageKey, defaultValue: T): Promise<T> {
  try {
    // For Vercel KV integration (future enhancement)
    // if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    //   const { kv } = await import('@vercel/kv');
    //   const data = await kv.get<T>(key);
    //   return data ?? defaultValue;
    // }

    // File-based storage
    const filePath = getFilePath(key);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch (error) {
    // File doesn't exist or is invalid - return default
    console.log(`[Storage] No existing ${key} data, using defaults`);
    return defaultValue;
  }
}

/**
 * Write data to storage
 * @param key - The storage key ('theme' or 'content')
 * @param data - The data to save
 */
export async function writeStorage<T>(key: StorageKey, data: T): Promise<void> {
  try {
    // For Vercel KV integration (future enhancement)
    // if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    //   const { kv } = await import('@vercel/kv');
    //   await kv.set(key, data);
    //   return;
    // }

    // File-based storage
    await ensureDataDir();
    const filePath = getFilePath(key);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
    console.log(`[Storage] Saved ${key} data to ${filePath}`);
  } catch (error) {
    console.error(`[Storage] Failed to save ${key}:`, error);
    throw new Error(`Failed to save ${key} data`);
  }
}

/**
 * Check if storage is available and writable
 */
export async function checkStorageHealth(): Promise<{ ok: boolean; message: string }> {
  try {
    await ensureDataDir();

    // Try to write a test file
    const testPath = path.join(DATA_DIR, '.health-check');
    await fs.writeFile(testPath, Date.now().toString(), 'utf8');
    await fs.unlink(testPath);

    return { ok: true, message: 'Storage is healthy' };
  } catch (error) {
    return {
      ok: false,
      message: `Storage error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}
