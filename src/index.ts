/**
 * Vizion Editor
 *
 * Visual site editor with registry-driven theming, click-to-edit preview,
 * and live CSS injection. Build admin panels that let you edit everything
 * — colors, typography, content — without touching code.
 *
 * @example
 * ```tsx
 * import { createRegistry, colorField, ThemeCustomizer } from 'vizion-editor';
 * import 'vizion-editor/styles.css';
 *
 * const registry = createRegistry([
 *   {
 *     id: 'colors',
 *     title: 'Colors',
 *     icon: '🎨',
 *     fields: [
 *       colorField('primary', 'Primary', '--color-primary', '#3b82f6'),
 *       colorField('secondary', 'Secondary', '--color-secondary', '#6366f1'),
 *     ],
 *   },
 * ]);
 *
 * export function AdminPanel() {
 *   return (
 *     <ThemeCustomizer
 *       registry={registry}
 *       initialTheme={{}}
 *       baseContent={{ en: {} }}
 *       initialContent={{ en: {} }}
 *       onSaveTheme={async (theme) => {
 *         await fetch('/api/admin/theme', {
 *           method: 'PUT',
 *           body: JSON.stringify(theme),
 *         });
 *       }}
 *     />
 *   );
 * }
 * ```
 */

// Core
export {
  // Types
  type FieldType,
  type SelectOption,
  type Field,
  type FieldGroup,
  type Registry,
  type ThemeValues,
  type ContentOverrides,
  type SiteConfig,
  type PickPayload,
  type RoleRule,
  type Store,
  // Registry builders
  colorField,
  sizeField,
  numberField,
  selectField,
  toggleField,
  textField,
  imageField,
  roleFields,
  roleGroup,
  createRegistry,
  // Shared options
  FONT_OPTIONS,
  WEIGHT_OPTIONS,
  TRANSFORM_OPTIONS,
  ALIGN_OPTIONS,
  type TextRole,
  // CSS generation
  generateThemeCss,
  generateEditorBaseCss,
  type GenerateCssOptions,
} from './core';

// Components
export {
  ThemeCustomizer,
  type ThemeCustomizerProps,
  type PublishResult,
  ContentEditor,
  type ContentEditorProps,
  FieldRenderer,
  type FieldRendererProps,
  ImagePicker,
  type ImagePickerProps,
  InlineTextEditor,
  generateElementSelector,
  generateCustomKey,
  type InlineTextEditorProps,
  usePickInspector,
  normalizeWS,
  findBestEl,
  type UsePickInspectorOptions,
  type UsePickInspectorReturn,
  // Toast notifications
  Toast,
  ToastContainer,
  useToast,
  type ToastProps,
  type ToastContainerProps,
  type ToastState,
  // Save button
  SaveButton,
  type SaveButtonProps,
  type SaveStatus,
} from './components';

// Utilities
export { cn, deepMerge, setByPath, expandDotMap, flattenDotMap, diffMap } from './utils';

// Storage System
export {
  // Adapters
  type StorageAdapter,
  type BatchStorageAdapter,
  MemoryAdapter,
  FileAdapter,
  FetchAdapter,
  VercelKVAdapter,
  detectAdapter,
  createAdapter,
  getDefaultAdapter,
  // Stores
  type ThemeStore,
  type ContentStore,
  type SiteStore,
  type SiteState,
  createThemeStore,
  createContentStore,
  createSiteStore,
  createDefaultStore,
  getDefaultSiteStore,
} from './store';

// Publishing
export {
  type PublishedState,
  type PublishHistory,
  type PublishOptions,
  type DraftState,
  type DraftOptions,
  publishChanges,
  getPublishedState,
  getPublishHistory,
  rollbackToVersion,
  saveDraft,
  getDraft,
  discardDraft,
  publishDraft,
  getEffectiveState,
  hasUnpublishedChanges,
  compareStates,
} from './core';
