'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { PickPayload, RoleRule, ContentItem, PickPayloadWithContent } from '../core/types';
import { discoverContentInElement } from '../core/content-discovery';
import { generateUniqueSelector, generateContentKey } from '../utils/selector';

/**
 * Click-to-edit inspector for an admin preview iframe (same-origin).
 *
 * LEFT click is untouched (the preview behaves like the real site).
 * RIGHT click (contextmenu) selects what's under the cursor and calls
 * `onPick` with the i18n keys it matched.
 */

const OVERLAY_ID = 'vizion-pick-overlay';

/** Normalize for matching: NFC, unify quotes, collapse whitespace, trim. */
export const normalizeWS = (s: string): string =>
  s
    .normalize('NFC')
    .replace(/['']/g, "'")
    .replace(/[""]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

/** Find the most specific descendant (or the container) whose text equals `text`. */
export function findBestEl(container: HTMLElement, text: string): HTMLElement | null {
  const norm = normalizeWS(text);
  if (!norm) return null;

  let best: HTMLElement | null = null;
  let bestCount = Infinity;

  const consider = (el: HTMLElement) => {
    if (normalizeWS(el.textContent || '') === norm) {
      const c = el.querySelectorAll('*').length;
      if (c < bestCount) {
        bestCount = c;
        best = el;
      }
    }
  };

  consider(container);
  container.querySelectorAll<HTMLElement>('*').forEach(consider);
  return best;
}

/** Default role detection rules. */
const DEFAULT_ROLE_RULES: RoleRule[] = [
  { id: 'hero', label: 'Hero Title', test: (el) => !!el.closest('.text-fluid-hero, .hero-title, [data-role="hero"]') },
  { id: 'section', label: 'Section Title', test: (el) => !!el.closest('.text-fluid-section, .section-title, [data-role="section"]') },
  { id: 'heading', label: 'Heading', test: (el) => !!el.closest('.text-fluid-heading, [data-role="heading"]') || ['H1', 'H2'].includes(el.tagName) },
  { id: 'subheading', label: 'Subheading', test: (el) => !!el.closest('.text-fluid-subheading, [data-role="subheading"]') || ['H3', 'H4'].includes(el.tagName) },
  { id: 'navlink', label: 'Nav Link', test: (el) => !!el.closest('header, nav') && !!el.closest('a') },
  { id: 'button', label: 'Button Text', test: (el) => !!el.closest('button') || (el.tagName === 'A' && /\b(btn|button)\b/i.test(el.className)) },
  { id: 'paragraph', label: 'Paragraph', test: (el) => el.tagName === 'P' },
];

function roleOf(el: HTMLElement, rules: RoleRule[]): { id: string; label: string } {
  for (const r of rules) {
    try {
      if (r.test(el)) return { id: r.id, label: r.label };
    } catch {
      /* closest() on a detached node */
    }
  }
  return { id: 'body', label: 'Body Text' };
}

/**
 * Is `val` present in `ctext` as a standalone run?
 */
function matchesIn(val: string, ctext: string): boolean {
  if (val.length < 4) return false;
  const idx = ctext.indexOf(val);
  if (idx === -1) return false;
  if (val.length >= 12) return true;

  const isLetter = (ch: string | undefined) => ch !== undefined && /\p{L}/u.test(ch);
  const isDigit = (ch: string | undefined) => ch !== undefined && /\p{N}/u.test(ch);
  const before = ctext[idx - 1];
  const after = ctext[idx + val.length];

  const gluedBefore = (isLetter(before) && isLetter(val[0])) || (isDigit(before) && isDigit(val[0]));
  const gluedAfter = (isLetter(after) && isLetter(val[val.length - 1])) || (isDigit(after) && isDigit(val[val.length - 1]));

  return !gluedBefore && !gluedAfter;
}

export interface UsePickInspectorOptions {
  /** Ref to the preview iframe. */
  iframeRef: RefObject<HTMLIFrameElement | null>;
  /** Whether picking is enabled. */
  enabled: boolean;
  /** Normalized i18n value -> key(s) mapping. */
  index: Map<string, string[]>;
  /** Callback when an element is picked. */
  onPick: (p: PickPayload) => void;
  /** Callback with extended content info (optional). */
  onPickWithContent?: (p: PickPayloadWithContent) => void;
  /** Custom role detection rules (optional). */
  roleRules?: RoleRule[];
  /** Overlay border color (optional). */
  overlayColor?: string;
  /** Enable automatic content discovery for unindexed elements. Default: false */
  autoDiscover?: boolean;
}

export interface UsePickInspectorReturn {
  /** Reinstall the inspector (call after iframe navigation). */
  reinstall: () => void;
  /** Disable the inspector. */
  disable: () => void;
}

export function usePickInspector({
  iframeRef,
  enabled,
  index,
  onPick,
  onPickWithContent,
  roleRules = DEFAULT_ROLE_RULES,
  overlayColor = 'oklch(0.74 0.10 66)',
  autoDiscover = false,
}: UsePickInspectorOptions): UsePickInspectorReturn {
  const pickRef = useRef<{
    doc?: Document;
    move?: (e: Event) => void;
    ctx?: (e: Event) => void;
    scroll?: (e: Event) => void;
  }>({});

  const handlePick = useCallback(
    (target: HTMLElement | null) => {
      if (!target) return;

      // 1) Exact match walking up the tree
      let el: HTMLElement | null = target;
      let exactKeys: string[] | null = null;
      let exactEl: HTMLElement = target;

      for (let i = 0; i < 6 && el; i++) {
        const n = normalizeWS(el.textContent || '');
        if (n && index.has(n)) {
          exactKeys = index.get(n)!;
          exactEl = el;
          break;
        }
        el = el.parentElement;
      }

      let keys: string[] = [];
      let container: HTMLElement = target;
      let roleSource: HTMLElement = target;

      if (!exactKeys) {
        // 2) Climb to find indexed value
        let c: HTMLElement = target;
        for (let i = 0; i < 4 && c.parentElement; i++) {
          const cn = normalizeWS(c.textContent || '');
          if (cn && index.has(cn)) {
            exactKeys = index.get(cn)!;
            exactEl = c;
            break;
          }
          if (cn.length >= 8) break;
          c = c.parentElement;
        }
        container = c;
      }

      if (exactKeys) {
        keys = [...exactKeys];
        container = exactEl;
        roleSource = exactEl;
      } else {
        // 3) Substring fallback
        const ctext = normalizeWS(container.textContent || '');
        if (ctext && ctext.length <= 1200) {
          const found: [string, string[]][] = [];
          for (const [val, ks] of index) {
            if (matchesIn(val, ctext)) found.push([val, ks]);
          }
          found.sort((a, b) => b[0].length - a[0].length);

          const acceptedVals: string[] = [];
          const seen = new Set<string>();
          for (const [val, ks] of found) {
            if (acceptedVals.some((a) => a.includes(val))) continue;
            acceptedVals.push(val);
            for (const key of ks) {
              if (!seen.has(key)) {
                seen.add(key);
                keys.push(key);
              }
            }
            if (keys.length >= 12) break;
          }
        }
      }

      const role = roleOf(roleSource, roleRules);
      const basePayload: PickPayload = {
        keys,
        rawText: normalizeWS(container.textContent || '').slice(0, 200),
        tag: roleSource.tagName.toLowerCase(),
        roleId: role.id,
        roleLabel: role.label,
        el: container,
      };

      onPick(basePayload);

      // Auto-discover content if enabled and onPickWithContent is provided
      if (autoDiscover && onPickWithContent) {
        const doc = container.ownerDocument;

        // Create content item for the picked element
        let contentItem: ContentItem | undefined;
        const text = normalizeWS(container.textContent || '');
        if (text.length >= 2 && text.length <= 1000) {
          const selector = generateUniqueSelector(container, doc);
          const key = generateContentKey(container, doc);
          contentItem = {
            key,
            text,
            selector,
            tag: container.tagName.toLowerCase(),
            editable: true,
            role: role.id,
            element: container,
          };
        }

        // Discover content in the element's context (parent section)
        const contextSection = container.closest('section, article, main, header, footer, aside, div[class*="section"]');
        const contextContent: ContentItem[] = [];
        if (contextSection) {
          const discovered = discoverContentInElement(contextSection, { includeElements: true });
          for (const item of discovered.values()) {
            contextContent.push(item);
          }
        }

        onPickWithContent({
          ...basePayload,
          contentItem,
          contextContent,
        });
      }
    },
    [index, onPick, onPickWithContent, roleRules, autoDiscover],
  );

  const disable = useCallback(() => {
    const { doc, move, ctx, scroll } = pickRef.current;
    if (doc) {
      if (move) doc.removeEventListener('mousemove', move, true);
      if (ctx) doc.removeEventListener('contextmenu', ctx, true);
      if (scroll) doc.removeEventListener('scroll', scroll, true);
      doc.getElementById(OVERLAY_ID)?.remove();
    }
    pickRef.current = {};
  }, []);

  const enable = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !doc.body) return;
    disable();

    let overlay = doc.getElementById(OVERLAY_ID) as HTMLElement | null;
    if (!overlay) {
      overlay = doc.createElement('div');
      overlay.id = OVERLAY_ID;
      Object.assign(overlay.style, {
        position: 'fixed',
        zIndex: '2147483647',
        pointerEvents: 'none',
        border: `2px solid ${overlayColor}`,
        background: `${overlayColor.replace(')', ' / 0.14)')}`,
        borderRadius: '4px',
        display: 'none',
        transition: 'all .04s linear',
      });
      doc.body.appendChild(overlay);
    }

    const move = (e: Event) => {
      const el = (e.target as HTMLElement) || null;
      if (!el || el.id === OVERLAY_ID) return;
      const r = el.getBoundingClientRect();
      Object.assign(overlay!.style, {
        display: 'block',
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
      });
    };

    const ctx = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      handlePick(e.target as HTMLElement);
    };

    const scroll = () => {
      if (overlay) overlay.style.display = 'none';
    };

    doc.addEventListener('mousemove', move, true);
    doc.addEventListener('contextmenu', ctx, true);
    doc.addEventListener('scroll', scroll, true);
    pickRef.current = { doc, move, ctx, scroll };
  }, [iframeRef, disable, handlePick, overlayColor]);

  useEffect(() => {
    if (enabled) enable();
    else disable();
    return disable;
  }, [enabled, enable, disable]);

  const reinstall = useCallback(() => {
    disable();
    if (enabled) enable();
  }, [enabled, enable, disable]);

  return { reinstall, disable };
}
