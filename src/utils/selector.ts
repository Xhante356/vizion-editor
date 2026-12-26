/**
 * Vizion Editor — Unique Selector Generation
 *
 * Generates a unique CSS selector for any element in the DOM tree.
 * Used to identify content elements for editing.
 */

/**
 * Configuration for selector generation.
 */
export interface SelectorOptions {
  /** Maximum depth to traverse up the DOM tree. Default: 5 */
  maxDepth?: number;
  /** Prefer ID selectors when available. Default: true */
  preferIds?: boolean;
  /** Include data attributes in selectors. Default: true */
  useDataAttributes?: boolean;
  /** Classes to exclude from selectors (e.g., utility classes). */
  excludeClasses?: string[];
}

const DEFAULT_OPTIONS: Required<SelectorOptions> = {
  maxDepth: 5,
  preferIds: true,
  useDataAttributes: true,
  excludeClasses: ['hover', 'active', 'focus', 'visited', 'disabled'],
};

/**
 * Check if a class name should be excluded from selectors.
 */
function isExcludedClass(className: string, excludeList: string[]): boolean {
  const lower = className.toLowerCase();
  return excludeList.some((ex) => lower.includes(ex.toLowerCase()));
}

/**
 * Get meaningful classes from an element (filtered and sorted).
 */
function getMeaningfulClasses(el: Element, excludeClasses: string[]): string[] {
  const classes = Array.from(el.classList)
    .filter((c) => c.length > 1 && !isExcludedClass(c, excludeClasses))
    .sort((a, b) => {
      // Prefer longer, more semantic class names
      const aScore = a.length + (a.includes('-') ? 2 : 0) + (a.includes('_') ? 1 : 0);
      const bScore = b.length + (b.includes('-') ? 2 : 0) + (b.includes('_') ? 1 : 0);
      return bScore - aScore;
    });
  return classes.slice(0, 2); // Use at most 2 classes
}

/**
 * Get relevant data attributes from an element.
 */
function getDataAttributes(el: Element): string[] {
  const attrs: string[] = [];
  const priorityAttrs = ['data-testid', 'data-id', 'data-key', 'data-role', 'data-section'];

  for (const attr of priorityAttrs) {
    const val = el.getAttribute(attr);
    if (val) {
      attrs.push(`[${attr}="${CSS.escape(val)}"]`);
    }
  }

  // If no priority attrs found, check for any data-* attributes
  if (attrs.length === 0) {
    for (const attr of el.getAttributeNames()) {
      if (attr.startsWith('data-') && !attr.startsWith('data-v-')) {
        const val = el.getAttribute(attr);
        if (val && val.length < 50) {
          attrs.push(`[${attr}="${CSS.escape(val)}"]`);
          break;
        }
      }
    }
  }

  return attrs;
}

/**
 * Calculate the nth-child or nth-of-type index for an element.
 */
function getNthIndex(el: Element): { nthChild: number; nthOfType: number; siblingsOfType: number } {
  const parent = el.parentElement;
  if (!parent) return { nthChild: 1, nthOfType: 1, siblingsOfType: 1 };

  let nthChild = 1;
  let nthOfType = 1;
  let siblingsOfType = 0;
  const tagName = el.tagName;

  for (const child of parent.children) {
    if (child === el) break;
    nthChild++;
    if (child.tagName === tagName) nthOfType++;
  }

  for (const child of parent.children) {
    if (child.tagName === tagName) siblingsOfType++;
  }

  return { nthChild, nthOfType, siblingsOfType };
}

/**
 * Build a simple selector part for a single element.
 */
function buildElementSelector(el: Element, options: Required<SelectorOptions>): string {
  const tag = el.tagName.toLowerCase();

  // Check for ID first
  if (options.preferIds && el.id && /^[a-zA-Z][\w-]*$/.test(el.id)) {
    return `#${CSS.escape(el.id)}`;
  }

  // Build selector components
  const parts: string[] = [tag];

  // Add data attributes if available
  if (options.useDataAttributes) {
    const dataAttrs = getDataAttributes(el);
    if (dataAttrs.length > 0) {
      parts.push(...dataAttrs);
      return parts.join('');
    }
  }

  // Add meaningful classes
  const classes = getMeaningfulClasses(el, options.excludeClasses);
  if (classes.length > 0) {
    parts.push(...classes.map((c) => `.${CSS.escape(c)}`));
    return parts.join('');
  }

  // Use nth-of-type as a fallback for uniqueness
  const { nthOfType, siblingsOfType } = getNthIndex(el);
  if (siblingsOfType > 1) {
    parts.push(`:nth-of-type(${nthOfType})`);
  }

  return parts.join('');
}

/**
 * Check if a selector uniquely identifies an element in the document.
 */
function isUnique(selector: string, el: Element, root: Element | Document): boolean {
  try {
    const matches = root.querySelectorAll(selector);
    return matches.length === 1 && matches[0] === el;
  } catch {
    return false;
  }
}

/**
 * Generate a unique CSS selector for an element.
 *
 * @param element - The target element
 * @param root - The root element or document to search within (default: element's document)
 * @param options - Selector generation options
 * @returns A unique CSS selector string
 */
export function generateUniqueSelector(
  element: Element,
  root?: Element | Document,
  options: SelectorOptions = {},
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const doc = root ?? element.ownerDocument;

  // If element has a unique ID, use it directly
  if (opts.preferIds && element.id && /^[a-zA-Z][\w-]*$/.test(element.id)) {
    const selector = `#${CSS.escape(element.id)}`;
    if (isUnique(selector, element, doc)) {
      return selector;
    }
  }

  // Build path from element up to root
  const path: string[] = [];
  let current: Element | null = element;
  let depth = 0;

  while (current && current !== doc && depth < opts.maxDepth) {
    if (current.nodeType !== Node.ELEMENT_NODE) break;

    const selector = buildElementSelector(current, opts);
    path.unshift(selector);

    // Check if current path is unique
    const fullSelector = path.join(' > ');
    if (isUnique(fullSelector, element, doc)) {
      return fullSelector;
    }

    // If we hit an ID, stop climbing
    if (selector.startsWith('#')) {
      break;
    }

    current = current.parentElement;
    depth++;
  }

  // If not unique yet, try with more specific nth-child
  const result = path.join(' > ');
  if (isUnique(result, element, doc)) {
    return result;
  }

  // Add nth-child fallback for the target element
  const { nthChild } = getNthIndex(element);
  const withNth = path.slice(0, -1).join(' > ') + (path.length > 1 ? ' > ' : '') +
    `${element.tagName.toLowerCase()}:nth-child(${nthChild})`;

  if (isUnique(withNth, element, doc)) {
    return withNth;
  }

  // Return best effort
  return result;
}

/**
 * Generate a stable content key from an element.
 * The key is designed to be stable across page loads.
 *
 * @param element - The target element
 * @param root - The root element or document
 * @returns A stable key string
 */
export function generateContentKey(element: Element, root?: Element | Document): string {
  const selector = generateUniqueSelector(element, root);

  // Simplify the selector for use as a key
  // Replace special characters and normalize
  return selector
    .replace(/\s*>\s*/g, '/')
    .replace(/\[([^\]]+)\]/g, '($1)')
    .replace(/[^\w\/\.\-\(\)#]/g, '_')
    .replace(/__+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Find an element using a selector, with fallback strategies.
 *
 * @param selector - The CSS selector
 * @param root - The root element or document to search within
 * @returns The matching element or null
 */
export function findBySelector(selector: string, root?: Element | Document): Element | null {
  const doc = root ?? document;

  try {
    return doc.querySelector(selector);
  } catch {
    // Selector may be invalid, try to recover
    const simplified = selector.replace(/:nth-\w+\(\d+\)/g, '');
    try {
      return doc.querySelector(simplified);
    } catch {
      return null;
    }
  }
}
