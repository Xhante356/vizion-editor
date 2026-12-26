/**
 * Vizion Editor — Core Type Definitions
 *
 * These types define the registry-driven visual editing system.
 * Everything editable is declared once in the registry, which then
 * drives both the admin UI and the live CSS generation.
 */

// ---------------------------------------------------------------------------
// Field Types
// ---------------------------------------------------------------------------

export type FieldType = 'color' | 'size' | 'number' | 'select' | 'toggle' | 'text' | 'image';

export interface SelectOption {
  label: string;
  value: string;
}

export interface Field {
  /** Unique key. Also used as the key in theme values storage. */
  key: string;
  /** Human-readable label for the UI. */
  label: string;
  /** Control type to render. */
  type: FieldType;
  /** Default value (used when no override exists). */
  default: string;
  /** Maps to a `:root` CSS custom property (e.g., '--color-primary'). */
  cssVar?: string;
  /** Maps to a CSS rule: `:root <selector> { prop: value }`. */
  selector?: string;
  /** CSS property name when using selector (e.g., 'font-family'). */
  prop?: string;
  /** Auto-appended unit for numeric values (e.g., 'px', 'em', 's'). */
  unit?: string;
  /** Minimum value for size/number types. */
  min?: number;
  /** Maximum value for size/number types. */
  max?: number;
  /** Step increment for size/number types. */
  step?: number;
  /** Options for select type. */
  options?: SelectOption[];
  /** Help text shown below the control. */
  help?: string;
  /** For toggle fields: raw CSS emitted when value is truthy. */
  toggleCss?: string;
  /** For image fields: accepted file types (e.g., 'image/*', 'image/png,image/jpeg'). */
  accept?: string;
  /** For image fields: maximum file size in bytes. */
  maxSize?: number;
  /** For image fields: preferred aspect ratio (e.g., '16:9', '1:1'). */
  aspectRatio?: string;
  /** For image fields: placeholder image URL when no image is set. */
  placeholder?: string;
}

// ---------------------------------------------------------------------------
// Field Groups
// ---------------------------------------------------------------------------

export interface FieldGroup {
  /** Unique group identifier. */
  id: string;
  /** Display title. */
  title: string;
  /** Optional description. */
  description?: string;
  /** Optional icon (emoji or icon name). */
  icon?: string;
  /** Fields in this group. */
  fields: Field[];
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export interface Registry {
  /** All field groups. */
  groups: FieldGroup[];
  /** Flattened list of all fields (derived from groups). */
  allFields: Field[];
  /** Field lookup by key (derived from allFields). */
  fieldByKey: Record<string, Field>;
  /** Default theme values (derived from field defaults). */
  defaultTheme: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Theme & Content
// ---------------------------------------------------------------------------

/** field.key -> raw CSS value (e.g., "oklch(0.48 0.09 220)", "700", "16px"). */
export type ThemeValues = Record<string, string>;

/** Per-locale text content overrides keyed by i18n dot-path. */
export type ContentOverrides<L extends string = string> = Record<L, Record<string, string>>;

export interface SiteConfig<L extends string = string> {
  /** Theme token overrides — keyed by registry field key. */
  theme: ThemeValues;
  /** Text content overrides — keyed by locale then i18n dot-path. */
  content: ContentOverrides<L>;
  /** ISO timestamp of last save, or null if never edited. */
  updatedAt: string | null;
}

// ---------------------------------------------------------------------------
// Pick Inspector
// ---------------------------------------------------------------------------

export interface PickPayload {
  /** Matched i18n keys, best/longest first (may be empty). */
  keys: string[];
  /** Raw text content of the selected element. */
  rawText: string;
  /** HTML tag name (lowercase). */
  tag: string;
  /** Detected role ID (e.g., 'hero', 'heading', 'body'). */
  roleId: string;
  /** Human-readable role label. */
  roleLabel: string;
  /** The container element the matches were found within. */
  el: HTMLElement;
}

export interface RoleRule {
  id: string;
  label: string;
  test: (el: HTMLElement) => boolean;
}

// ---------------------------------------------------------------------------
// Content Discovery Types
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

/** Map of content keys to content items. */
export type ContentMap = Map<string, ContentItem>;

/** Extended pick payload with content info. */
export interface PickPayloadWithContent extends PickPayload {
  /** Discovered content for the picked element. */
  contentItem?: ContentItem;
  /** All discovered content in the element's context. */
  contextContent?: ContentItem[];
}

// ---------------------------------------------------------------------------
// Store Interface
// ---------------------------------------------------------------------------

export interface Store {
  readJson<T>(name: string, fallback: T): Promise<T>;
  writeJson<T>(name: string, data: T): Promise<void>;
}
