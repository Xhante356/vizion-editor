/**
 * Vizion Editor — Image Search Types
 *
 * Types and interfaces for integrating external image search providers
 * like Unsplash and Pexels into the editor.
 */

// ---------------------------------------------------------------------------
// Image Result Types
// ---------------------------------------------------------------------------

/** Represents a single image result from a search provider. */
export interface ImageResult {
  /** Unique identifier for the image (provider-specific). */
  id: string;
  /** Full-resolution image URL for use in content. */
  url: string;
  /** Thumbnail URL for preview in search results. */
  thumbUrl: string;
  /** Original image width in pixels. */
  width: number;
  /** Original image height in pixels. */
  height: number;
  /** Author/photographer name for attribution. */
  author?: string;
  /** Source provider for attribution. */
  source?: 'unsplash' | 'pexels' | 'other';
  /** Link to author's profile page. */
  authorUrl?: string;
  /** Link to the image page on the source site. */
  sourceUrl?: string;
  /** Alt text or description of the image. */
  alt?: string;
  /** Average color of the image (hex). */
  color?: string;
}

/** Attribution information for a selected image. */
export interface ImageAttribution {
  /** Author/photographer name. */
  author: string;
  /** Source provider name. */
  source: string;
  /** Link to author's profile. */
  authorUrl?: string;
  /** Link to image on source site. */
  sourceUrl?: string;
}

// ---------------------------------------------------------------------------
// Search Provider Interface
// ---------------------------------------------------------------------------

/** Configuration for search pagination. */
export interface SearchOptions {
  /** Current page number (1-indexed). */
  page?: number;
  /** Number of results per page. */
  perPage?: number;
  /** Search orientation filter. */
  orientation?: 'landscape' | 'portrait' | 'squarish' | 'all';
  /** Color filter (provider-specific). */
  color?: string;
}

/** Response from a search provider. */
export interface SearchResponse {
  /** Array of image results. */
  results: ImageResult[];
  /** Total number of results available. */
  total: number;
  /** Total number of pages available. */
  totalPages: number;
  /** Current page number. */
  page: number;
}

/** Interface for image search providers. */
export interface ImageSearchProvider {
  /** Unique provider identifier. */
  id: 'unsplash' | 'pexels' | 'other';
  /** Display name for the provider. */
  name: string;
  /**
   * Search for images matching the query.
   * @param query - Search query string.
   * @param options - Optional pagination and filter options.
   * @returns Promise resolving to search response.
   */
  search(query: string, options?: SearchOptions): Promise<SearchResponse>;
}

// ---------------------------------------------------------------------------
// Hook Return Type
// ---------------------------------------------------------------------------

/** State returned by useImageSearch hook. */
export interface UseImageSearchState {
  /** Current search results. */
  results: ImageResult[];
  /** Whether a search is in progress. */
  loading: boolean;
  /** Error message if search failed. */
  error: string | null;
  /** Total results available. */
  total: number;
  /** Current page number. */
  page: number;
  /** Whether more results are available. */
  hasMore: boolean;
}

// ---------------------------------------------------------------------------
// Helper Functions
// ---------------------------------------------------------------------------

/**
 * Creates attribution text for an image.
 * @param image - The image result to create attribution for.
 * @returns Attribution object with author and source info.
 */
export function createAttribution(image: ImageResult): ImageAttribution {
  return {
    author: image.author ?? 'Unknown',
    source: image.source === 'unsplash' ? 'Unsplash' :
            image.source === 'pexels' ? 'Pexels' : 'Unknown',
    authorUrl: image.authorUrl,
    sourceUrl: image.sourceUrl,
  };
}

/**
 * Formats attribution as a display string.
 * @param attribution - The attribution object.
 * @returns Formatted string like "Photo by John Doe on Unsplash".
 */
export function formatAttribution(attribution: ImageAttribution): string {
  return `Photo by ${attribution.author} on ${attribution.source}`;
}
