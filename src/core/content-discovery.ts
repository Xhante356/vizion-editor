/**
 * Vizion Editor — Auto Content Discovery
 *
 * Automatically scans the DOM to discover all editable text content.
 * Makes every text element editable without pre-defining content in a dictionary.
 */

import { generateUniqueSelector, generateContentKey } from '../utils/selector';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ContentItem {
  /** Unique key for this content item. */
  key: string;
  /** The text content of the element. */
  text: string;
  /** CSS selector to find the element. */
  selector: string;
  /** HTML tag name (lowercase). */
  tag: string;
  /** Whether this content is editable. */
  editable: boolean;
  /** Parent context for grouping (e.g., 'header', 'footer', 'main'). */
  context?: string;
  /** Semantic role or type of content. */
  role?: string;
  /** Element path in the DOM tree. */
  path?: string;
  /** Original element reference (not serializable). */
  element?: Element;
}

export type ContentMap = Map<string, ContentItem>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Tags that contain editable text content. */
const EDITABLE_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'span', 'a', 'button',
  'li', 'td', 'th', 'dt', 'dd',
  'label', 'legend', 'figcaption',
  'blockquote', 'q', 'cite',
  'strong', 'em', 'b', 'i', 'u', 's',
  'small', 'mark', 'abbr', 'time',
  'address', 'summary',
]);

/** Tags to skip entirely. */
const SKIP_TAGS = new Set([
  'script', 'style', 'noscript', 'template',
  'svg', 'canvas', 'video', 'audio', 'iframe',
  'object', 'embed', 'map', 'area',
  'head', 'meta', 'link', 'title',
  'input', 'textarea', 'select', 'option',
  'code', 'pre', 'kbd', 'samp', 'var',
]);

/** Landmark sections for context detection. */
const LANDMARKS: Record<string, string> = {
  header: 'header',
  nav: 'navigation',
  main: 'main',
  footer: 'footer',
  aside: 'sidebar',
  article: 'article',
  section: 'section',
  form: 'form',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Normalize whitespace and clean text content.
 */
function normalizeText(text: string): string {
  return text
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if text content is meaningful (not just whitespace or numbers).
 */
function isMeaningfulText(text: string): boolean {
  const normalized = normalizeText(text);
  if (!normalized || normalized.length < 2) return false;

  // Skip pure numbers, single characters, or symbolic content
  if (/^[\d\s\.\,\-\+\$\€\£\%]+$/.test(normalized)) return false;
  if (/^[^\p{L}]+$/u.test(normalized)) return false;

  return true;
}

/**
 * Check if an element should be skipped.
 */
function shouldSkip(el: Element): boolean {
  const tag = el.tagName.toLowerCase();

  if (SKIP_TAGS.has(tag)) return true;
  if (el.getAttribute('aria-hidden') === 'true') return true;
  if (el.getAttribute('data-vizion-skip') === 'true') return true;
  if (el.closest('[data-vizion-skip="true"]')) return true;

  // Skip invisible elements
  if (el instanceof HTMLElement) {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
  }

  return false;
}

/**
 * Detect the semantic role of an element.
 */
function detectRole(el: Element): string {
  const tag = el.tagName.toLowerCase();

  // Check explicit roles
  const role = el.getAttribute('role');
  if (role) return role;

  // Check data attributes
  const dataRole = el.getAttribute('data-role') || el.getAttribute('data-type');
  if (dataRole) return dataRole;

  // Detect by tag and context
  if (/^h[1-6]$/.test(tag)) return 'heading';
  if (tag === 'p') return 'paragraph';
  if (tag === 'a') return 'link';
  if (tag === 'button') return 'button';
  if (tag === 'li') return 'listitem';
  if (tag === 'label') return 'label';
  if (tag === 'span') return 'text';
  if (tag === 'blockquote') return 'quote';

  // Check parent context
  if (el.closest('nav')) return 'navlink';
  if (el.closest('header') && /^h[1-3]$/.test(tag)) return 'hero';

  return 'text';
}

/**
 * Detect the context/section of an element.
 */
function detectContext(el: Element): string | undefined {
  for (const [tag, name] of Object.entries(LANDMARKS)) {
    const landmark = el.closest(tag);
    if (landmark) return name;
  }

  // Check for class-based sections
  const section = el.closest('[class*="section"], [class*="container"], [class*="wrapper"]');
  if (section) {
    const classes = Array.from(section.classList);
    for (const cls of classes) {
      if (cls.includes('hero')) return 'hero';
      if (cls.includes('feature')) return 'features';
      if (cls.includes('testimonial')) return 'testimonials';
      if (cls.includes('contact')) return 'contact';
      if (cls.includes('about')) return 'about';
      if (cls.includes('service')) return 'services';
      if (cls.includes('team')) return 'team';
      if (cls.includes('pricing')) return 'pricing';
      if (cls.includes('faq')) return 'faq';
    }
  }

  return undefined;
}

/**
 * Build an element path for debugging/display.
 */
function buildPath(el: Element): string {
  const parts: string[] = [];
  let current: Element | null = el;

  while (current && parts.length < 5) {
    const tag = current.tagName.toLowerCase();
    const id = current.id ? `#${current.id}` : '';
    const cls = current.classList.length > 0 ? `.${current.classList[0]}` : '';
    parts.unshift(`${tag}${id}${cls}`);
    current = current.parentElement;
  }

  return parts.join(' > ');
}

/**
 * Check if an element has only direct text content (no meaningful children).
 */
function hasDirectTextOnly(el: Element): boolean {
  for (const child of el.childNodes) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const childEl = child as Element;
      const tag = childEl.tagName.toLowerCase();
      // Allow inline formatting tags
      if (!['strong', 'em', 'b', 'i', 'u', 's', 'span', 'a', 'br', 'wbr'].includes(tag)) {
        // Check if child has meaningful content
        const childText = normalizeText(childEl.textContent || '');
        if (childText.length > 0) return false;
      }
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Main Discovery Function
// ---------------------------------------------------------------------------

export interface DiscoverOptions {
  /** Minimum text length to consider. Default: 2 */
  minLength?: number;
  /** Maximum text length to include. Default: 1000 */
  maxLength?: number;
  /** Tags to include (overrides default). */
  includeTags?: string[];
  /** Tags to exclude (in addition to default). */
  excludeTags?: string[];
  /** Whether to include element references. Default: false */
  includeElements?: boolean;
  /** Custom filter function. */
  filter?: (el: Element, text: string) => boolean;
}

const DEFAULT_OPTIONS: Required<Omit<DiscoverOptions, 'filter'>> = {
  minLength: 2,
  maxLength: 1000,
  includeTags: Array.from(EDITABLE_TAGS),
  excludeTags: [],
  includeElements: false,
};

/**
 * Discover all editable text content in an iframe.
 *
 * @param iframe - The iframe to scan
 * @param options - Discovery options
 * @returns A map of content items keyed by their unique identifiers
 */
export function discoverContent(
  iframe: HTMLIFrameElement,
  options: DiscoverOptions = {},
): ContentMap {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const doc = iframe.contentDocument;

  if (!doc || !doc.body) {
    console.warn('[content-discovery] Cannot access iframe document');
    return new Map();
  }

  return discoverContentInDocument(doc, opts);
}

/**
 * Discover all editable text content in a document.
 *
 * @param doc - The document to scan
 * @param options - Discovery options
 * @returns A map of content items keyed by their unique identifiers
 */
export function discoverContentInDocument(
  doc: Document,
  options: DiscoverOptions = {},
): ContentMap {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const contentMap: ContentMap = new Map();
  const includeTags = new Set([...opts.includeTags]);
  const excludeTags = new Set([...Array.from(SKIP_TAGS), ...opts.excludeTags]);

  // Remove excluded tags from include set
  for (const tag of opts.excludeTags) {
    includeTags.delete(tag);
  }

  /**
   * Process a single element.
   */
  function processElement(el: Element): void {
    if (shouldSkip(el)) return;

    const tag = el.tagName.toLowerCase();
    if (excludeTags.has(tag)) return;

    // Only process elements with matching tags
    if (!includeTags.has(tag)) return;

    // Only process elements with direct text content
    if (!hasDirectTextOnly(el)) return;

    const rawText = el.textContent || '';
    const text = normalizeText(rawText);

    // Check length constraints
    if (text.length < opts.minLength || text.length > opts.maxLength) return;

    // Check if text is meaningful
    if (!isMeaningfulText(text)) return;

    // Apply custom filter if provided
    if (options.filter && !options.filter(el, text)) return;

    // Generate unique identifiers
    const selector = generateUniqueSelector(el, doc);
    const key = generateContentKey(el, doc);

    // Skip if we already have this key (duplicate)
    if (contentMap.has(key)) return;

    // Create content item
    const item: ContentItem = {
      key,
      text,
      selector,
      tag,
      editable: true,
      context: detectContext(el),
      role: detectRole(el),
      path: buildPath(el),
    };

    // Include element reference if requested
    if (opts.includeElements) {
      item.element = el;
    }

    contentMap.set(key, item);
  }

  // Walk the DOM tree
  const walker = doc.createTreeWalker(
    doc.body,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node: Node) => {
        const el = node as Element;
        if (shouldSkip(el)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    },
  );

  let node: Node | null = walker.currentNode;
  while (node) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      processElement(node as Element);
    }
    node = walker.nextNode();
  }

  return contentMap;
}

/**
 * Discover content for a specific element and its descendants.
 *
 * @param element - The root element to scan
 * @param options - Discovery options
 * @returns A map of content items
 */
export function discoverContentInElement(
  element: Element,
  options: DiscoverOptions = {},
): ContentMap {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const contentMap: ContentMap = new Map();
  const doc = element.ownerDocument;
  const includeTags = new Set([...opts.includeTags]);
  const excludeTags = new Set([...Array.from(SKIP_TAGS), ...opts.excludeTags]);

  for (const tag of opts.excludeTags) {
    includeTags.delete(tag);
  }

  function processElement(el: Element): void {
    if (shouldSkip(el)) return;

    const tag = el.tagName.toLowerCase();
    if (excludeTags.has(tag)) return;
    if (!includeTags.has(tag)) return;
    if (!hasDirectTextOnly(el)) return;

    const text = normalizeText(el.textContent || '');
    if (text.length < opts.minLength || text.length > opts.maxLength) return;
    if (!isMeaningfulText(text)) return;
    if (options.filter && !options.filter(el, text)) return;

    const selector = generateUniqueSelector(el, doc);
    const key = generateContentKey(el, doc);

    if (contentMap.has(key)) return;

    const item: ContentItem = {
      key,
      text,
      selector,
      tag,
      editable: true,
      context: detectContext(el),
      role: detectRole(el),
      path: buildPath(el),
    };

    if (opts.includeElements) {
      item.element = el;
    }

    contentMap.set(key, item);
  }

  // Process the root element itself
  processElement(element);

  // Process descendants
  const descendants = element.querySelectorAll('*');
  descendants.forEach(processElement);

  return contentMap;
}

// ---------------------------------------------------------------------------
// Conversion Utilities
// ---------------------------------------------------------------------------

/**
 * Convert ContentMap to a plain object for serialization.
 *
 * @param map - The ContentMap to convert
 * @returns A plain object with string keys and ContentItem values (without element refs)
 */
export function contentMapToObject(map: ContentMap): Record<string, Omit<ContentItem, 'element'>> {
  const obj: Record<string, Omit<ContentItem, 'element'>> = {};

  for (const [key, item] of map) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { element, ...rest } = item;
    obj[key] = rest;
  }

  return obj;
}

/**
 * Convert a plain object back to ContentMap.
 *
 * @param obj - The plain object to convert
 * @returns A ContentMap
 */
export function objectToContentMap(obj: Record<string, ContentItem>): ContentMap {
  return new Map(Object.entries(obj));
}

/**
 * Build a text-to-keys index from a ContentMap.
 * This is compatible with usePickInspector's index format.
 *
 * @param map - The ContentMap to index
 * @returns A Map of normalized text to content keys
 */
export function buildTextIndex(map: ContentMap): Map<string, string[]> {
  const index = new Map<string, string[]>();

  for (const [key, item] of map) {
    const text = normalizeText(item.text);
    if (!text) continue;

    const existing = index.get(text);
    if (existing) {
      if (!existing.includes(key)) existing.push(key);
    } else {
      index.set(text, [key]);
    }
  }

  return index;
}

/**
 * Merge discovered content with existing content dictionary.
 * Existing entries take precedence.
 *
 * @param discovered - Newly discovered content
 * @param existing - Existing content dictionary
 * @returns Merged ContentMap
 */
export function mergeContent(
  discovered: ContentMap,
  existing: ContentMap | Record<string, ContentItem>,
): ContentMap {
  const merged = new Map(discovered);

  const existingMap = existing instanceof Map ? existing : objectToContentMap(existing);

  for (const [key, item] of existingMap) {
    merged.set(key, item);
  }

  return merged;
}

/**
 * Find content items by role or context.
 *
 * @param map - The ContentMap to search
 * @param criteria - Search criteria
 * @returns Matching content items
 */
export function findContent(
  map: ContentMap,
  criteria: { role?: string; context?: string; tag?: string },
): ContentItem[] {
  const results: ContentItem[] = [];

  for (const item of map.values()) {
    if (criteria.role && item.role !== criteria.role) continue;
    if (criteria.context && item.context !== criteria.context) continue;
    if (criteria.tag && item.tag !== criteria.tag) continue;
    results.push(item);
  }

  return results;
}
