/**
 * Deep object utilities for content merging.
 */

type Json = Record<string, unknown>;

function isPlainObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Keys that must never be written through a dot-path (prototype pollution). */
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Deep-merge `source` onto a clone of `target` (source wins).
 */
export function deepMerge<T extends Json>(target: T, source: Json): T {
  const out: Json = Array.isArray(target)
    ? ([...(target as unknown[])] as unknown as Json)
    : { ...target };

  for (const key of Object.keys(source)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    const sv = source[key];
    const tv = out[key];

    if (isPlainObject(sv) && isPlainObject(tv)) {
      out[key] = deepMerge(tv as Json, sv);
    } else if (
      tv !== undefined &&
      (Array.isArray(tv) !== Array.isArray(sv) || isPlainObject(tv) !== isPlainObject(sv))
    ) {
      // Shape mismatch — keep base value
      continue;
    } else {
      out[key] = sv;
    }
  }

  return out as T;
}

/**
 * Set a nested value by dot-path, creating objects along the way.
 */
export function setByPath(obj: Json, dotPath: string, value: unknown): void {
  const parts = dotPath.split('.');
  if (parts.some((p) => DANGEROUS_KEYS.has(p))) return;

  let cur: Json = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (!isPlainObject(cur[k])) cur[k] = {};
    cur = cur[k] as Json;
  }
  cur[parts[parts.length - 1]] = value;
}

/**
 * Expand a flat { "a.b.c": value } map into a nested object.
 */
export function expandDotMap(flat: Record<string, unknown>): Json {
  const out: Json = {};
  for (const [k, v] of Object.entries(flat)) {
    if (v === undefined || v === null || v === '') continue;
    setByPath(out, k, v);
  }
  return out;
}

/**
 * Flatten a nested object into { "a.b.c": leafValue } (strings/numbers only).
 */
export function flattenDotMap(
  obj: Json,
  prefix = '',
  out: Record<string, string> = {},
): Record<string, string> {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isPlainObject(v)) {
      flattenDotMap(v, key, out);
    } else if (Array.isArray(v)) {
      // Arrays are not surfaced as editable text
      continue;
    } else {
      out[key] = String(v);
    }
  }
  return out;
}

/**
 * Keep only real, non-empty differences from base.
 */
export function diffMap(
  map: Record<string, string>,
  baseMap: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(map).sort()) {
    const v = map[k] ?? '';
    if (v.trim() !== '' && v !== (baseMap[k] ?? '')) out[k] = v;
  }
  return out;
}
