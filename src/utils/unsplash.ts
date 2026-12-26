/**
 * Vizion Editor — Unsplash API Helper
 *
 * Example implementation for integrating Unsplash image search.
 *
 * IMPORTANT: This is meant as a reference implementation.
 * In production, you should proxy API calls through your backend
 * to avoid exposing your API key in client-side code.
 *
 * Usage with backend proxy (recommended):
 * ```ts
 * // In your API route (e.g., /api/images/unsplash)
 * import { searchUnsplash } from 'vizion-editor/utils';
 *
 * export async function GET(request: Request) {
 *   const url = new URL(request.url);
 *   const query = url.searchParams.get('query') || '';
 *   const page = Number(url.searchParams.get('page')) || 1;
 *   const perPage = Number(url.searchParams.get('perPage')) || 20;
 *
 *   const results = await searchUnsplash(query, {
 *     accessKey: process.env.UNSPLASH_ACCESS_KEY!,
 *     page,
 *     perPage,
 *   });
 *
 *   return Response.json(results);
 * }
 * ```
 *
 * @see https://unsplash.com/developers
 * @see https://unsplash.com/documentation#search-photos
 */

import type { SearchResponse, ImageResult, SearchOptions } from '../core/image-search';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface UnsplashSearchOptions extends SearchOptions {
  /** Unsplash Access Key (required). */
  accessKey: string;
  /** Filter by content safety. @default 'low' */
  contentFilter?: 'low' | 'high';
  /** Order results by relevance or latest. @default 'relevant' */
  orderBy?: 'relevant' | 'latest';
}

/** Raw Unsplash API response. */
export interface UnsplashApiResponse {
  total: number;
  total_pages: number;
  results: UnsplashPhotoRaw[];
}

/** Raw Unsplash photo object from API. */
export interface UnsplashPhotoRaw {
  id: string;
  width: number;
  height: number;
  color: string | null;
  blur_hash: string | null;
  description: string | null;
  alt_description: string | null;
  urls: {
    raw: string;
    full: string;
    regular: string;
    small: string;
    thumb: string;
  };
  links: {
    self: string;
    html: string;
    download: string;
    download_location: string;
  };
  user: {
    id: string;
    username: string;
    name: string;
    links: {
      self: string;
      html: string;
      photos: string;
    };
  };
}

// ---------------------------------------------------------------------------
// API Constants
// ---------------------------------------------------------------------------

const UNSPLASH_API_BASE = 'https://api.unsplash.com';

// ---------------------------------------------------------------------------
// Search Function
// ---------------------------------------------------------------------------

/**
 * Search for photos on Unsplash.
 *
 * @param query - Search query string.
 * @param options - Search options including API key.
 * @returns Promise resolving to normalized search response.
 *
 * @example
 * ```ts
 * const results = await searchUnsplash('mountains', {
 *   accessKey: 'your-access-key',
 *   page: 1,
 *   perPage: 20,
 * });
 * ```
 */
export async function searchUnsplash(
  query: string,
  options: UnsplashSearchOptions
): Promise<SearchResponse> {
  const {
    accessKey,
    page = 1,
    perPage = 20,
    orientation,
    color,
    contentFilter = 'low',
    orderBy = 'relevant',
  } = options;

  if (!accessKey) {
    throw new Error('Unsplash accessKey is required');
  }

  if (!query.trim()) {
    return { results: [], total: 0, totalPages: 0, page: 1 };
  }

  const url = new URL(`${UNSPLASH_API_BASE}/search/photos`);
  url.searchParams.set('query', query);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(Math.min(perPage, 30))); // Unsplash max is 30
  url.searchParams.set('content_filter', contentFilter);
  url.searchParams.set('order_by', orderBy);

  if (orientation && orientation !== 'all') {
    url.searchParams.set('orientation', orientation);
  }

  if (color) {
    url.searchParams.set('color', color);
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      'Accept-Version': 'v1',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Unsplash API error (${response.status}): ${errorText}`);
  }

  const data: UnsplashApiResponse = await response.json();

  return {
    results: data.results.map(normalizeUnsplashPhoto),
    total: data.total,
    totalPages: data.total_pages,
    page,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Normalize an Unsplash photo to the standard ImageResult format.
 */
export function normalizeUnsplashPhoto(photo: UnsplashPhotoRaw): ImageResult {
  return {
    id: photo.id,
    url: photo.urls.regular,
    thumbUrl: photo.urls.thumb,
    width: photo.width,
    height: photo.height,
    author: photo.user.name,
    source: 'unsplash',
    authorUrl: photo.user.links.html,
    sourceUrl: photo.links.html,
    alt: photo.alt_description || photo.description || undefined,
    color: photo.color || undefined,
  };
}

/**
 * Trigger an Unsplash download event.
 *
 * Per Unsplash API guidelines, you must trigger this endpoint when a user
 * downloads an image. This helps photographers track their work.
 *
 * @param downloadLocation - The download_location URL from the photo object.
 * @param accessKey - Your Unsplash Access Key.
 */
export async function triggerUnsplashDownload(
  downloadLocation: string,
  accessKey: string
): Promise<void> {
  await fetch(downloadLocation, {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
    },
  });
}

/**
 * Build an Unsplash attribution link.
 *
 * @param photo - The Unsplash photo object.
 * @returns HTML attribution string.
 */
export function buildUnsplashAttribution(photo: UnsplashPhotoRaw): string {
  const authorLink = `<a href="${photo.user.links.html}?utm_source=vizion_editor&utm_medium=referral" target="_blank" rel="noopener noreferrer">${photo.user.name}</a>`;
  const unsplashLink = `<a href="https://unsplash.com/?utm_source=vizion_editor&utm_medium=referral" target="_blank" rel="noopener noreferrer">Unsplash</a>`;

  return `Photo by ${authorLink} on ${unsplashLink}`;
}
