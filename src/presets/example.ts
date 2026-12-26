/**
 * Example Preset — A starting point for your own registry.
 *
 * This preset demonstrates how to create a complete theme registry
 * with colors, typography, and text roles.
 */

import {
  createRegistry,
  colorField,
  sizeField,
  toggleField,
  selectField,
  roleGroup,
  FONT_OPTIONS,
  type FieldGroup,
  type TextRole,
} from '../core';

// ---------------------------------------------------------------------------
// Color Palette
// ---------------------------------------------------------------------------

const brandColors: FieldGroup = {
  id: 'brand',
  title: 'Brand Colors',
  icon: '🎨',
  description: 'Primary and secondary brand colors.',
  fields: [
    colorField('color.primary.500', 'Primary', '--color-primary-500', '#3b82f6'),
    colorField('color.primary.600', 'Primary Dark', '--color-primary-600', '#2563eb'),
    colorField('color.primary.400', 'Primary Light', '--color-primary-400', '#60a5fa'),
    colorField('color.secondary.500', 'Secondary', '--color-secondary-500', '#6366f1'),
    colorField('color.secondary.600', 'Secondary Dark', '--color-secondary-600', '#4f46e5'),
  ],
};

const semanticColors: FieldGroup = {
  id: 'semantic',
  title: 'Semantic Colors',
  icon: '🚦',
  fields: [
    colorField('color.success', 'Success', '--color-success', '#22c55e'),
    colorField('color.warning', 'Warning', '--color-warning', '#f59e0b'),
    colorField('color.error', 'Error', '--color-error', '#ef4444'),
    colorField('color.info', 'Info', '--color-info', '#3b82f6'),
  ],
};

const surfaces: FieldGroup = {
  id: 'surfaces',
  title: 'Surfaces & Backgrounds',
  icon: '📄',
  fields: [
    colorField('surface.bg', 'Background', '--bg-primary', '#ffffff'),
    colorField('surface.bgSecondary', 'Secondary Background', '--bg-secondary', '#f8fafc'),
    colorField('surface.card', 'Card Background', '--bg-card', '#ffffff'),
    colorField('surface.border', 'Border Color', '--border-color', '#e2e8f0'),
  ],
};

const textColors: FieldGroup = {
  id: 'text-colors',
  title: 'Text Colors',
  icon: '🔤',
  fields: [
    colorField('text.primary', 'Primary Text', '--text-primary', '#0f172a'),
    colorField('text.secondary', 'Secondary Text', '--text-secondary', '#475569'),
    colorField('text.muted', 'Muted Text', '--text-muted', '#94a3b8'),
    colorField('text.inverse', 'Inverse Text', '--text-inverse', '#ffffff'),
  ],
};

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------

const typography: FieldGroup = {
  id: 'typography',
  title: 'Typography',
  icon: '✍️',
  description: 'Global font families and base size.',
  fields: [
    selectField('font.display', 'Display Font', FONT_OPTIONS, {
      cssVar: '--font-display',
      default: 'system-ui, -apple-system, sans-serif',
    }),
    selectField('font.body', 'Body Font', FONT_OPTIONS, {
      cssVar: '--font-body',
      default: 'system-ui, -apple-system, sans-serif',
    }),
    sizeField('font.baseSize', 'Base Font Size', {
      cssVar: '--font-size-base',
      unit: 'px',
      min: 12,
      max: 20,
      default: '16',
    }),
  ],
};

// ---------------------------------------------------------------------------
// Text Roles
// ---------------------------------------------------------------------------

const TEXT_ROLES: TextRole[] = [
  { id: 'hero', label: 'Hero Title', selector: '.hero-title, [data-role="hero"]' },
  { id: 'section', label: 'Section Title', selector: '.section-title, [data-role="section"]' },
  { id: 'heading', label: 'Heading', selector: 'h1, h2, [data-role="heading"]' },
  { id: 'subheading', label: 'Subheading', selector: 'h3, h4, [data-role="subheading"]' },
  { id: 'body', label: 'Body Text', selector: 'body' },
  { id: 'paragraph', label: 'Paragraph', selector: 'p' },
  { id: 'navlink', label: 'Nav Link', selector: 'nav a' },
  { id: 'button', label: 'Button Text', selector: 'button, .btn' },
];

const roleGroups = TEXT_ROLES.map((role) => roleGroup(role));

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

const effects: FieldGroup = {
  id: 'effects',
  title: 'Effects & Animation',
  icon: '✨',
  fields: [
    sizeField('effect.borderRadius', 'Border Radius', {
      cssVar: '--border-radius',
      unit: 'px',
      min: 0,
      max: 24,
      default: '8',
    }),
    sizeField('effect.shadowBlur', 'Shadow Blur', {
      cssVar: '--shadow-blur',
      unit: 'px',
      min: 0,
      max: 48,
      default: '16',
    }),
    toggleField(
      'motion.reduceMotion',
      'Reduce Motion',
      '*, *::before, *::after { animation: none !important; transition: none !important; }',
    ),
  ],
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const exampleRegistry = createRegistry([
  brandColors,
  semanticColors,
  surfaces,
  textColors,
  typography,
  ...roleGroups,
  effects,
]);

export const EXAMPLE_TEXT_ROLES = TEXT_ROLES;
