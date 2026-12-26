/**
 * Vizion Editor — Registry System
 *
 * The registry is the single source of truth for "everything editable".
 * It drives both the admin UI (controls are rendered per field) and the
 * live CSS (values are compiled into an override stylesheet).
 *
 * Usage:
 *   1. Define your field groups with createRegistry()
 *   2. Pass the registry to ThemeCustomizer component
 *   3. Use generateThemeCss() to compile values to CSS
 */

import type { Field, FieldGroup, Registry, SelectOption } from './types';

// ---------------------------------------------------------------------------
// Builder Functions
// ---------------------------------------------------------------------------

/**
 * Create a color field that maps to a CSS custom property.
 */
export function colorField(
  key: string,
  label: string,
  cssVar: string,
  defaultValue: string,
): Field {
  return {
    key,
    label,
    type: 'color',
    cssVar,
    default: defaultValue,
  };
}

/**
 * Create a size field with slider and unit.
 */
export function sizeField(
  key: string,
  label: string,
  options: {
    cssVar?: string;
    selector?: string;
    prop?: string;
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
    default?: string;
    help?: string;
  } = {},
): Field {
  return {
    key,
    label,
    type: 'size',
    default: options.default ?? '',
    cssVar: options.cssVar,
    selector: options.selector,
    prop: options.prop,
    unit: options.unit ?? 'px',
    min: options.min ?? 0,
    max: options.max ?? 100,
    step: options.step ?? 1,
    help: options.help,
  };
}

/**
 * Create a number field (no unit).
 */
export function numberField(
  key: string,
  label: string,
  options: {
    selector?: string;
    prop?: string;
    min?: number;
    max?: number;
    step?: number;
    default?: string;
    help?: string;
  } = {},
): Field {
  return {
    key,
    label,
    type: 'number',
    default: options.default ?? '',
    selector: options.selector,
    prop: options.prop,
    min: options.min ?? 0,
    max: options.max ?? 100,
    step: options.step ?? 1,
    help: options.help,
  };
}

/**
 * Create a select field with predefined options.
 */
export function selectField(
  key: string,
  label: string,
  fieldOptions: SelectOption[],
  options: {
    cssVar?: string;
    selector?: string;
    prop?: string;
    default?: string;
    help?: string;
  } = {},
): Field {
  return {
    key,
    label,
    type: 'select',
    options: fieldOptions,
    default: options.default ?? '',
    cssVar: options.cssVar,
    selector: options.selector,
    prop: options.prop,
    help: options.help,
  };
}

/**
 * Create a toggle field.
 */
export function toggleField(
  key: string,
  label: string,
  toggleCss: string,
  options: { default?: string; help?: string } = {},
): Field {
  return {
    key,
    label,
    type: 'toggle',
    default: options.default ?? '',
    toggleCss,
    help: options.help,
  };
}

/**
 * Create a text field.
 */
export function textField(
  key: string,
  label: string,
  options: {
    cssVar?: string;
    selector?: string;
    prop?: string;
    default?: string;
    help?: string;
  } = {},
): Field {
  return {
    key,
    label,
    type: 'text',
    default: options.default ?? '',
    cssVar: options.cssVar,
    selector: options.selector,
    prop: options.prop,
    help: options.help,
  };
}

/**
 * Create an image field for image/logo editing.
 */
export function imageField(
  key: string,
  label: string,
  options: {
    cssVar?: string;
    selector?: string;
    prop?: string;
    accept?: string;
    maxSize?: number;
    aspectRatio?: string;
    placeholder?: string;
    default?: string;
    help?: string;
  } = {},
): Field {
  return {
    key,
    label,
    type: 'image',
    default: options.default ?? '',
    cssVar: options.cssVar,
    selector: options.selector,
    prop: options.prop ?? 'background-image',
    accept: options.accept ?? 'image/*',
    maxSize: options.maxSize,
    aspectRatio: options.aspectRatio,
    placeholder: options.placeholder,
    help: options.help,
  };
}

// ---------------------------------------------------------------------------
// Text Role Builder
// ---------------------------------------------------------------------------

export interface TextRole {
  id: string;
  label: string;
  selector: string;
}

/** Common select options for font families. */
export const FONT_OPTIONS: SelectOption[] = [
  { label: 'Default (unchanged)', value: '' },
  { label: 'System Sans', value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { label: 'Georgia (serif)', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Inter', value: '"Inter", system-ui, sans-serif' },
  { label: 'Monospace', value: 'ui-monospace, "Cascadia Code", Menlo, monospace' },
];

/** Common select options for font weights. */
export const WEIGHT_OPTIONS: SelectOption[] = [
  { label: 'Default', value: '' },
  { label: '300 - Light', value: '300' },
  { label: '400 - Regular', value: '400' },
  { label: '500 - Medium', value: '500' },
  { label: '600 - Semibold', value: '600' },
  { label: '700 - Bold', value: '700' },
  { label: '800 - Extrabold', value: '800' },
];

/** Common select options for text transform. */
export const TRANSFORM_OPTIONS: SelectOption[] = [
  { label: 'Default', value: '' },
  { label: 'none', value: 'none' },
  { label: 'UPPERCASE', value: 'uppercase' },
  { label: 'lowercase', value: 'lowercase' },
  { label: 'Capitalize', value: 'capitalize' },
];

/** Common select options for text alignment. */
export const ALIGN_OPTIONS: SelectOption[] = [
  { label: 'Default', value: '' },
  { label: 'Left', value: 'left' },
  { label: 'Center', value: 'center' },
  { label: 'Right', value: 'right' },
  { label: 'Justify', value: 'justify' },
];

/**
 * Generate typography fields for a text role.
 */
export function roleFields(
  role: TextRole,
  options: {
    fontOptions?: SelectOption[];
    weightOptions?: SelectOption[];
    transformOptions?: SelectOption[];
    alignOptions?: SelectOption[];
  } = {},
): Field[] {
  const s = role.selector;
  const p = `role.${role.id}`;
  const fonts = options.fontOptions ?? FONT_OPTIONS;
  const weights = options.weightOptions ?? WEIGHT_OPTIONS;
  const transforms = options.transformOptions ?? TRANSFORM_OPTIONS;
  const aligns = options.alignOptions ?? ALIGN_OPTIONS;

  return [
    selectField(`${p}.fontFamily`, 'Font Family', fonts, { selector: s, prop: 'font-family' }),
    sizeField(`${p}.fontSize`, 'Font Size', {
      selector: s,
      prop: 'font-size',
      unit: 'px',
      min: 10,
      max: 120,
      help: 'Empty = design default',
    }),
    selectField(`${p}.fontWeight`, 'Font Weight', weights, { selector: s, prop: 'font-weight' }),
    colorField(`${p}.color`, 'Color', '', ''),
    sizeField(`${p}.letterSpacing`, 'Letter Spacing', {
      selector: s,
      prop: 'letter-spacing',
      unit: 'em',
      min: -0.1,
      max: 0.4,
      step: 0.005,
    }),
    numberField(`${p}.lineHeight`, 'Line Height', {
      selector: s,
      prop: 'line-height',
      min: 0.8,
      max: 3,
      step: 0.05,
    }),
    selectField(`${p}.textTransform`, 'Transform', transforms, { selector: s, prop: 'text-transform' }),
    selectField(`${p}.textAlign`, 'Alignment', aligns, { selector: s, prop: 'text-align' }),
  ].map((f) => {
    // For color field without cssVar, use selector/prop
    if (f.key === `${p}.color`) {
      return { ...f, cssVar: undefined, selector: s, prop: 'color' };
    }
    return f;
  });
}

/**
 * Generate a field group for a text role.
 */
export function roleGroup(
  role: TextRole,
  options?: Parameters<typeof roleFields>[1],
): FieldGroup {
  return {
    id: `role-${role.id}`,
    title: `Text Style - ${role.label}`,
    icon: 'A',
    description: `Typography settings for "${role.label}" elements. Empty fields keep the design default.`,
    fields: roleFields(role, options),
  };
}

// ---------------------------------------------------------------------------
// Registry Creation
// ---------------------------------------------------------------------------

/**
 * Create a registry from field groups.
 * Derives allFields, fieldByKey, and defaultTheme automatically.
 */
export function createRegistry(groups: FieldGroup[]): Registry {
  const allFields = groups.flatMap((g) => g.fields);
  const fieldByKey = Object.fromEntries(allFields.map((f) => [f.key, f]));
  const defaultTheme = Object.fromEntries(allFields.map((f) => [f.key, f.default]));

  return {
    groups,
    allFields,
    fieldByKey,
    defaultTheme,
  };
}
