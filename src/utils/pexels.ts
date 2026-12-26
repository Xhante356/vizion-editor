/**
 * Vizion Editor — Pexels API Helper
 *
 * Example implementation for integrating Pexels image search.
 *
 * IMPORTANT: This is meant as a reference implementation.
 * In production, you should proxy API calls through your backend
 * to avoid exposing your API key in client-side code.
 *
 * Usage with backend proxy (recommended):
 * ```ts
 * // In your API route (e.g., /api/images/pexels)
 * import { searchPexels } from 'vizion-editor/utils';
 *
 * export async function GET(request: Request) {
 *   const url = new URL(request.url);
 *   const query = url.searchParams.get('query') || '';
 *   const page = Number(url.searchParams.get('page')) || 1;
 *   const perPage = Number(url.searchParams.get('perPage')) || 20;
 *
 *   const results = await searchPexels(query, {
 *     apiKey: process.env.PEXELS_API_KEY!,
 *     page,
 *     perPage,
 *   });
 *
 *   return Response.json(results);
 * }
 * ```
 *
 * @see https://www.pexels.com/api/
 * @see https://www.pexels.com/api/documentation/#photos-search
 */

import type { SearchResponse, ImageResult, SearchOptions } from '../core/image-search';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PexelsSearchOptions extends SearchOptions {
  /** Pexels API Key (required). */
  apiKey: string;
  /** Locale for search results. @default 'en-US' */
  locale?: string;
  /** Minimum photo size. */
  size?: 'large' | 'medium' | 'small';
}

/** Raw Pexels API search response. */
export interface PexelsApiResponse {
  total_results: number;
  page: number;
  per_page: number;
  photos: PexelsPhotoRaw[];
  next_page?: string;
  prev_page?: string;
}

/** Raw Pexels photo object from API. */
export interface PexelsPhotoRaw {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  photographer_id: number;
  avg_color: string;
  alt: string;
  liked: boolean;
  src: {
    original: string;
    large2x: string;
    large: string;
    medium: string;
    small: string;
    portrait: string;
    landscape: string;
    tiny: string;
  };
}

// ---------------------------------------------------------------------------
// API Constants
// ---------------------------------------------------------------------------

const PEXELS_API_BASE = 'https://api.pexels.com/v1';

// ---------------------------------------------------------------------------
// Search Function
// ---------------------------------------------------------------------------

/**
 * Search for photos on Pexels.
 *
 * @param query - Search query string.
 * @param options - Search options including API key.
 * @returns Promise resolving to normalized search response.
 *
 * @example
 * ```ts
 * const results = await searchPexels('mountains', {
 *   apiKey: 'your-api-key',
 *   page: 1,
 *   perPage: 20,
 * });
 * ```
 */
export async function searchPexels(
  query: string,
  options: PexelsSearchOptions
): Promise<SearchResponse> {
  const {
    apiKey,
    page = 1,
    perPage = 20,
    orientation,
    color,
    locale = 'en-US',
    size,
  } = options;

  if (!apiKey) {
    throw new Error('Pexels apiKey is required');
  }

  if (!query.trim()) {
    return { results: [], total: 0, totalPages: 0, page: 1 };
  }

  const url = new URL(`${PEXELS_API_BASE}/search`);
  url.searchParams.set('query', query);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(Math.min(perPage, 80))); // Pexels max is 80
  url.searchParams.set('locale', locale);

  if (orientation && orientation !== 'all') {
    url.searchParams.set('orientation', orientation);
  }

  if (color) {
    url.searchParams.set('color', color);
  }

  if (size) {
    url.searchParams.set('size', size);
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: apiKey,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pexels API error (${response.status}): ${errorText}`);
  }

  const data: PexelsApiResponse = await response.json();

  return {
    results: data.photos.map(normalizePexelsPhoto),
    total: data.total_results,
    totalPages: Math.ceil(data.total_results / perPage),
    page,
  };
}

/**
 * Get curated photos from Pexels (no search query needed).
 *
 * @param options - Search options including API key.
 * @returns Promise resolving to normalized search response.
 */
export async function getCuratedPhotos(
  options: Omit<PexelsSearchOptions, 'orientation' | 'color'>
): Promise<SearchResponse> {
  const {
    apiKey,
    page = 1,
    perPage = 20,
  } = options;

  if (!apiKey) {
    throw new Error('Pexels apiKey is required');
  }

  const url = new URL(`${PEXELS_API_BASE}/curated`);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(Math.min(perPage, 80)));

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: apiKey,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pexels API error (${response.status}): ${errorText}`);
  }

  const data: PexelsApiResponse = await response.json();

  return {
    results: data.photos.map(normalizePexelsPhoto),
    total: data.total_results,
    totalPages: Math.ceil(data.total_results / perPage),
    page,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Normalize a Pexels photo to the standard ImageResult format.
 */
export function normalizePexelsPhoto(photo: PexelsPhotoRaw): ImageResult {
  return {
    id: String(photo.id),
    url: photo.src.large2x || photo.src.large,
    thumbUrl: photo.src.tiny,
    width: photo.width,
    height: photo.height,
    author: photo.photographer,
    source: 'pexels',
    authorUrl: photo.photographer_url,
    sourceUrl: photo.url,
    alt: photo.alt || `Photo by ${photo.photographer}`,
    color: photo.avg_color,
  };
}

/**
 * Build a Pexels attribution link.
 *
 * @param photo - The Pexels photo object.
 * @returns HTML attribution string.
 */
export function buildPexelsAttribution(photo: PexelsPhotoRaw): string {
  const authorLink = `<a href="${photo.photographer_url}" target="_blank" rel="noopener noreferrer">${photo.photographer}</a>`;
  const pexelsLink = `<a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer">Pexels</a>`;

  return `Photo by ${authorLink} on ${pexelsLink}`;
}

/**
 * Get the best image URL for a given maximum width.
 *
 * @param photo - The Pexels photo object.
 * @param maxWidth - Maximum desired width.
 * @returns Best matching image URL.
 */
export function getBestPexelsUrl(photo: PexelsPhotoRaw, maxWidth: number): string {
  if (maxWidth <= 280) return photo.src.tiny;
  if (maxWidth <= 350) return photo.src.small;
  if (maxWidth <= 940) return photo.src.medium;
  if (maxWidth <= 1280) return photo.src.large;
  if (maxWidth <= 1880) return photo.src.large2x;
  return photo.src.original;
}
