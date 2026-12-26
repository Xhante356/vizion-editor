'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { cn } from '../utils/cn';
import type { ImageResult, ImageAttribution, SearchResponse } from '../core/image-search';
import { createAttribution, formatAttribution } from '../core/image-search';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ImageSearchProps {
  /**
   * Callback when an image is selected.
   * @param url - Full-resolution image URL.
   * @param attribution - Optional attribution information.
   */
  onSelect: (url: string, attribution?: ImageAttribution) => void;
  /**
   * Which provider(s) to show.
   * @default 'both'
   */
  provider?: 'unsplash' | 'pexels' | 'both';
  /**
   * API key for direct API access (optional).
   * If not provided, use onSearch callback instead.
   */
  apiKey?: string;
  /**
   * Custom search handler for server-side API calls.
   * Use this when you want to proxy API calls through your backend.
   */
  onSearch?: (
    query: string,
    page: number,
    provider: 'unsplash' | 'pexels'
  ) => Promise<SearchResponse>;
  /** Number of results per page. @default 20 */
  perPage?: number;
  /** Placeholder text for search input. */
  placeholder?: string;
  /** Additional CSS class name. */
  className?: string;
  /** Minimum characters required before searching. @default 2 */
  minChars?: number;
  /** Debounce delay in milliseconds. @default 300 */
  debounceMs?: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ImageSearch({
  onSelect,
  provider = 'both',
  apiKey,
  onSearch,
  perPage = 20,
  placeholder = 'Search for images...',
  className,
  minChars = 2,
  debounceMs = 300,
}: ImageSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ImageResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [activeProvider, setActiveProvider] = useState<'unsplash' | 'pexels'>(
    provider === 'pexels' ? 'pexels' : 'unsplash'
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Perform search
  const search = useCallback(async (
    searchQuery: string,
    searchPage: number,
    searchProvider: 'unsplash' | 'pexels',
    append = false
  ) => {
    if (!searchQuery || searchQuery.length < minChars) {
      if (!append) {
        setResults([]);
        setTotal(0);
        setHasMore(false);
      }
      return;
    }

    // Abort any pending request
    if (abortRef.current) {
      abortRef.current.abort();
    }
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      let response: SearchResponse;

      if (onSearch) {
        // Use custom search handler (recommended for production)
        response = await onSearch(searchQuery, searchPage, searchProvider);
      } else if (apiKey) {
        // Direct API call (not recommended for production - exposes API key)
        response = await directApiSearch(
          searchQuery,
          searchPage,
          perPage,
          searchProvider,
          apiKey,
          abortRef.current.signal
        );
      } else {
        throw new Error(
          'Either apiKey or onSearch callback is required. ' +
          'Use onSearch to proxy requests through your backend.'
        );
      }

      if (append) {
        setResults((prev) => [...prev, ...response.results]);
      } else {
        setResults(response.results);
      }

      setTotal(response.total);
      setHasMore(response.page < response.totalPages);
      setPage(response.page);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return; // Ignore abort errors
      }
      setError(err instanceof Error ? err.message : 'Search failed');
      if (!append) {
        setResults([]);
      }
    } finally {
      setLoading(false);
    }
  }, [onSearch, apiKey, perPage, minChars]);

  // Debounced search on query change
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      search(query, 1, activeProvider, false);
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, activeProvider, search, debounceMs]);

  // Load more results
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      search(query, page + 1, activeProvider, true);
    }
  }, [loading, hasMore, query, page, activeProvider, search]);

  // Handle provider change
  const handleProviderChange = useCallback((newProvider: 'unsplash' | 'pexels') => {
    setActiveProvider(newProvider);
    setResults([]);
    setPage(1);
    setHasMore(false);
    // Search will be triggered by useEffect
  }, []);

  // Handle image selection
  const handleSelect = useCallback((image: ImageResult) => {
    const attribution = createAttribution(image);
    onSelect(image.url, attribution);
  }, [onSelect]);

  const showProviderTabs = provider === 'both';

  return (
    <div className={cn('ve-image-search', className)}>
      {/* Provider tabs */}
      {showProviderTabs && (
        <div className="ve-image-search-tabs">
          <button
            type="button"
            className={cn(
              've-image-search-tab',
              activeProvider === 'unsplash' && 've-image-search-tab-active'
            )}
            onClick={() => handleProviderChange('unsplash')}
          >
            Unsplash
          </button>
          <button
            type="button"
            className={cn(
              've-image-search-tab',
              activeProvider === 'pexels' && 've-image-search-tab-active'
            )}
            onClick={() => handleProviderChange('pexels')}
          >
            Pexels
          </button>
        </div>
      )}

      {/* Search input */}
      <div className="ve-image-search-input-wrap">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="ve-search ve-image-search-input"
          aria-label="Search for images"
        />
        {loading && <span className="ve-image-search-spinner" aria-label="Loading" />}
      </div>

      {/* Error message */}
      {error && (
        <div className="ve-image-search-error" role="alert">
          {error}
        </div>
      )}

      {/* Results count */}
      {total > 0 && !loading && (
        <div className="ve-image-search-status">
          {total.toLocaleString()} images found
        </div>
      )}

      {/* Image grid */}
      {results.length > 0 && (
        <div className="ve-image-grid" role="list">
          {results.map((image) => (
            <button
              key={image.id}
              type="button"
              className="ve-image-thumb"
              onClick={() => handleSelect(image)}
              style={{ backgroundColor: image.color || '#333' }}
              title={formatAttribution(createAttribution(image))}
              role="listitem"
            >
              <img
                src={image.thumbUrl}
                alt={image.alt || `Photo by ${image.author || 'Unknown'}`}
                loading="lazy"
                className="ve-image-thumb-img"
              />
              <div className="ve-image-attribution">
                <span className="ve-image-author">{image.author || 'Unknown'}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && query.length >= minChars && results.length === 0 && !error && (
        <div className="ve-image-search-empty">
          No images found for "{query}"
        </div>
      )}

      {/* Load more button */}
      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="ve-btn ve-btn-secondary ve-image-search-load-more"
        >
          {loading ? 'Loading...' : 'Load more'}
        </button>
      )}

      {/* Attribution notice */}
      {results.length > 0 && (
        <div className="ve-image-search-notice">
          Images provided by {activeProvider === 'unsplash' ? 'Unsplash' : 'Pexels'}.
          Please follow their licensing terms.
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Direct API Search (for client-side usage - not recommended for production)
// ---------------------------------------------------------------------------

async function directApiSearch(
  query: string,
  page: number,
  perPage: number,
  provider: 'unsplash' | 'pexels',
  apiKey: string,
  signal: AbortSignal
): Promise<SearchResponse> {
  if (provider === 'unsplash') {
    const url = new URL('https://api.unsplash.com/search/photos');
    url.searchParams.set('query', query);
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', String(perPage));

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Client-ID ${apiKey}`,
      },
      signal,
    });

    if (!res.ok) {
      throw new Error(`Unsplash API error: ${res.status}`);
    }

    const data = await res.json();

    return {
      results: data.results.map((item: UnsplashPhoto) => ({
        id: item.id,
        url: item.urls.regular,
        thumbUrl: item.urls.thumb,
        width: item.width,
        height: item.height,
        author: item.user.name,
        source: 'unsplash' as const,
        authorUrl: item.user.links.html,
        sourceUrl: item.links.html,
        alt: item.alt_description || item.description,
        color: item.color,
      })),
      total: data.total,
      totalPages: data.total_pages,
      page,
    };
  } else {
    const url = new URL('https://api.pexels.com/v1/search');
    url.searchParams.set('query', query);
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', String(perPage));

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: apiKey,
      },
      signal,
    });

    if (!res.ok) {
      throw new Error(`Pexels API error: ${res.status}`);
    }

    const data = await res.json();

    return {
      results: data.photos.map((item: PexelsPhoto) => ({
        id: String(item.id),
        url: item.src.large2x || item.src.large,
        thumbUrl: item.src.tiny,
        width: item.width,
        height: item.height,
        author: item.photographer,
        source: 'pexels' as const,
        authorUrl: item.photographer_url,
        sourceUrl: item.url,
        alt: item.alt || `Photo by ${item.photographer}`,
        color: item.avg_color,
      })),
      total: data.total_results,
      totalPages: Math.ceil(data.total_results / perPage),
      page,
    };
  }
}

// ---------------------------------------------------------------------------
// API Response Types (internal)
// ---------------------------------------------------------------------------

interface UnsplashPhoto {
  id: string;
  width: number;
  height: number;
  color: string;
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
    html: string;
  };
  user: {
    name: string;
    links: {
      html: string;
    };
  };
}

interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  avg_color: string;
  alt: string;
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
