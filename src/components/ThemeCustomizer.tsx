'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import { generateThemeCss } from '../core/css';
import { FieldRenderer } from './FieldRenderer';
import { InlineTextEditor, generateElementSelector, generateCustomKey } from './InlineTextEditor';
import { usePickInspector, normalizeWS, findBestEl, type UsePickInspectorOptions } from './usePickInspector';
import { Toast, ToastContainer, useToast } from './Toast';
import { SaveButton, type SaveStatus } from './SaveButton';
import type { Registry, ThemeValues, PickPayload, RoleRule } from '../core/types';

const LIVE_STYLE_ID = 'vizion-live-theme';

type FlatMap = Record<string, string>;

interface Selected {
  key: string | null;
  baseText: string;
  rawText: string;
  roleId: string;
  roleLabel: string;
  tag: string;
  /** Unique selector for elements not in dictionary */
  selector: string;
  /** Custom key for storing overrides of elements not in dictionary */
  customKey: string;
}

function pruneNonEmpty(m: FlatMap): FlatMap {
  const out: FlatMap = {};
  for (const k of Object.keys(m).sort()) {
    if ((m[k] ?? '').trim() !== '') out[k] = m[k];
  }
  return out;
}

const canon = (m: FlatMap) => JSON.stringify(pruneNonEmpty(m));

function diffMap(map: FlatMap, baseMap: FlatMap): FlatMap {
  const out: FlatMap = {};
  for (const k of Object.keys(map).sort()) {
    const v = map[k] ?? '';
    if (v.trim() !== '' && v !== (baseMap[k] ?? '')) out[k] = v;
  }
  return out;
}

/** Result from onPublish callback */
export interface PublishResult {
  success: boolean;
  error?: string;
}

export interface ThemeCustomizerProps {
  /** The field registry defining all editable properties. */
  registry: Registry;
  /** Initial theme values (from storage). */
  initialTheme: ThemeValues;
  /** Base content (original i18n messages). */
  baseContent: { [locale: string]: FlatMap };
  /** Initial content overrides (from storage). */
  initialContent: { [locale: string]: FlatMap };
  /** Locales to support. Default: ['en'] */
  locales?: string[];
  /** Save handler for theme values. */
  onSaveTheme?: (theme: ThemeValues) => Promise<void>;
  /** Save handler for content overrides. */
  onSaveContent?: (content: { [locale: string]: FlatMap }) => Promise<void>;
  /**
   * Atomic publish handler (alternative to onSaveTheme + onSaveContent).
   * When provided, this is used instead of separate handlers.
   */
  onPublish?: (theme: ThemeValues, content: { [locale: string]: FlatMap }) => Promise<PublishResult>;
  /** Preview URL. Default: '/' */
  previewUrl?: string;
  /** Custom role detection rules for the picker. */
  roleRules?: RoleRule[];
  /** Labels for UI text. */
  labels?: {
    title?: string;
    activeCustomizations?: string;
    unsaved?: string;
    reset?: string;
    save?: string;
    saving?: string;
    saved?: string;
    error?: string;
    search?: string;
    pickHint?: string;
    selectedLabel?: string;
    textLabel?: string;
    styleLabel?: string;
    textNotFound?: string;
    livePreview?: string;
    pickModeOn?: string;
    pickModeOff?: string;
    refresh?: string;
    // Inline text editor labels
    editTextLabel?: string;
    applyButton?: string;
    resetButton?: string;
    addToDictionaryButton?: string;
    addToDictionaryHint?: string;
    originalLabel?: string;
    selectorLabel?: string;
    // Toast messages
    saveSuccess?: string;
    saveError?: string;
    publishSuccess?: string;
    publishError?: string;
  };
  /** Accent color for the UI. */
  accentColor?: string;
  /** Toast position. Default: 'top-right' */
  toastPosition?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

export function ThemeCustomizer({
  registry,
  initialTheme,
  baseContent,
  initialContent,
  locales = ['en'],
  onSaveTheme,
  onSaveContent,
  onPublish,
  previewUrl = '/',
  roleRules,
  labels = {},
  accentColor = 'oklch(0.74 0.10 66)',
  toastPosition = 'top-right',
}: ThemeCustomizerProps) {
  const defaultLocale = locales[0];
  const [values, setValues] = useState<ThemeValues>({ ...initialTheme });
  const [content, setContent] = useState<{ [locale: string]: FlatMap }>(() => {
    const c: { [locale: string]: FlatMap } = {};
    for (const l of locales) c[l] = { ...initialContent[l] };
    return c;
  });
  const [themeSaved, setThemeSaved] = useState(() => canon(initialTheme));
  const [contentSaved, setContentSaved] = useState(() => {
    const diffs: { [locale: string]: FlatMap } = {};
    for (const l of locales) diffs[l] = diffMap(initialContent[l] ?? {}, baseContent[l] ?? {});
    return JSON.stringify(diffs);
  });
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ [registry.groups[0]?.id ?? '']: true });
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [pickMode, setPickMode] = useState(true);
  const [lastError, setLastError] = useState<string | null>(null);
  const toast = useToast();
  const [selected, setSelected] = useState<Selected | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const selectedElRef = useRef<HTMLElement | null>(null);

  const contentDiff = useMemo(() => {
    const diffs: { [locale: string]: FlatMap } = {};
    for (const l of locales) {
      diffs[l] = diffMap(content[l] ?? {}, baseContent[l] ?? {});
    }
    return diffs;
  }, [content, baseContent, locales]);

  const themeDirty = canon(values) !== themeSaved;
  const contentDirty = JSON.stringify(contentDiff) !== contentSaved;
  const dirty = themeDirty || contentDirty;

  const liveCss = useMemo(() => generateThemeCss(registry, values), [registry, values]);

  const activeCount = useMemo(() => {
    let count = Object.values(values).filter((v) => v.trim() !== '').length;
    for (const l of locales) {
      count += Object.values(content[l] ?? {}).filter((v) => v.trim() !== '').length;
    }
    return count;
  }, [values, content, locales]);

  // Build text index for picker
  const index = useMemo(() => {
    const m = new Map<string, string[]>();
    const add = (k: string, v: string | undefined) => {
      const n = normalizeWS(v ?? '');
      if (!n) return;
      const arr = m.get(n);
      if (arr) {
        if (!arr.includes(k)) arr.push(k);
      } else {
        m.set(n, [k]);
      }
    };
    // Index effective values first
    for (const l of locales) {
      for (const k of Object.keys(baseContent[l] ?? {})) {
        add(k, content[l]?.[k] ?? baseContent[l]?.[k]);
      }
    }
    // Then base values as fallback
    for (const l of locales) {
      for (const [k, v] of Object.entries(baseContent[l] ?? {})) {
        add(k, v);
      }
    }
    return m;
  }, [baseContent, content, locales]);

  const setField = (key: string, v: string) => setValues((prev) => ({ ...prev, [key]: v }));

  const injectLive = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    let style = doc.getElementById(LIVE_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = doc.createElement('style');
      style.id = LIVE_STYLE_ID;
      doc.head?.appendChild(style);
    }
    style.textContent = liveCss;
  }, [liveCss]);

  useEffect(() => {
    injectLive();
  }, [injectLive]);

  const onPick = useCallback(
    (p: PickPayload) => {
      const key = p.keys[0] ?? null;
      const shown = key ? content[defaultLocale]?.[key] ?? baseContent[defaultLocale]?.[key] ?? '' : '';
      selectedElRef.current = key ? findBestEl(p.el, shown) ?? p.el : p.el;

      // Generate selector and custom key for elements not in dictionary
      const selector = generateElementSelector(p.el);
      const customKey = generateCustomKey(selector, p.tag);

      setSelected({
        key,
        baseText: key ? baseContent[defaultLocale]?.[key] ?? '' : '',
        rawText: p.rawText,
        roleId: p.roleId,
        roleLabel: p.roleLabel,
        tag: p.tag,
        selector,
        customKey,
      });
    },
    [baseContent, content, defaultLocale],
  );

  const pickOpts: UsePickInspectorOptions = useMemo(
    () => ({
      iframeRef,
      enabled: pickMode,
      index,
      onPick,
      roleRules,
      overlayColor: accentColor,
    }),
    [pickMode, index, onPick, roleRules, accentColor],
  );

  const { reinstall } = usePickInspector(pickOpts);

  useEffect(() => {
    if (!pickMode) setSelected(null);
  }, [pickMode]);

  const onIframeLoad = useCallback(() => {
    injectLive();
    selectedElRef.current = null;
    setSelected(null);
    reinstall();
  }, [injectLive, reinstall]);

  function setSelectedText(v: string) {
    if (!selected?.key) return;
    setContent((prev) => ({
      ...prev,
      [defaultLocale]: { ...prev[defaultLocale], [selected.key as string]: v },
    }));
    const el = selectedElRef.current;
    if (el && el.children.length === 0) {
      el.textContent = v || selected.baseText;
    }
  }

  // Handle custom text changes for elements not in dictionary
  function setCustomText(v: string) {
    if (!selected?.customKey) return;
    setContent((prev) => ({
      ...prev,
      [defaultLocale]: { ...prev[defaultLocale], [selected.customKey]: v },
    }));
    const el = selectedElRef.current;
    if (el && el.children.length === 0) {
      el.textContent = v;
    }
  }

  // Live preview for inline editor
  function previewCustomText(v: string) {
    const el = selectedElRef.current;
    if (el && el.children.length === 0) {
      el.textContent = v;
    }
  }

  // Get current custom text value
  function getCustomText(): string {
    if (!selected?.customKey) return selected?.rawText ?? '';
    return content[defaultLocale]?.[selected.customKey] ?? selected.rawText;
  }

  async function save() {
    setStatus('saving');
    setLastError(null);

    try {
      // Use atomic onPublish if provided, otherwise fall back to separate handlers
      if (onPublish) {
        const result = await onPublish(pruneNonEmpty(values), contentDiff);
        if (!result.success) {
          throw new Error(result.error || L.publishError);
        }
      } else {
        const promises: Promise<void>[] = [];
        if (themeDirty && onSaveTheme) {
          promises.push(onSaveTheme(pruneNonEmpty(values)));
        }
        if (contentDirty && onSaveContent) {
          promises.push(onSaveContent(contentDiff));
        }
        await Promise.all(promises);
      }

      // Update saved state
      setThemeSaved(canon(values));
      setContentSaved(JSON.stringify(contentDiff));
      setStatus('success');

      // Show success toast
      toast.success(onPublish ? L.publishSuccess : L.saveSuccess);

      // Reload preview
      iframeRef.current?.contentWindow?.location.reload();

      // Reset status after animation
      setTimeout(() => setStatus('idle'), 1800);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : (onPublish ? L.publishError : L.saveError);
      setLastError(errorMessage);
      setStatus('error');

      // Show error toast
      toast.error(errorMessage);

      // Reset status after showing error
      setTimeout(() => setStatus('idle'), 2500);
    }
  }

  function resetAll() {
    if (!confirm('Reset all customizations? (Not saved until you publish)')) return;
    setValues({});
    const emptyContent: { [locale: string]: FlatMap } = {};
    for (const l of locales) emptyContent[l] = {};
    setContent(emptyContent);
    iframeRef.current?.contentWindow?.location.reload();
  }

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return registry.groups;
    return registry.groups
      .map((g) => ({
        ...g,
        fields: g.fields.filter(
          (f) => f.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.fields.length > 0);
  }, [registry.groups, query]);

  const selectedRoleGroup = selected
    ? registry.groups.find((g) => g.id === `role-${selected.roleId}`)
    : null;

  // Labels with defaults
  const L = {
    title: labels.title ?? 'Visual Studio',
    activeCustomizations: labels.activeCustomizations ?? 'active customizations',
    unsaved: labels.unsaved ?? 'unsaved',
    reset: labels.reset ?? 'Reset',
    save: labels.save ?? 'Save & Publish',
    saving: labels.saving ?? 'Saving...',
    saved: labels.saved ?? 'Saved',
    error: labels.error ?? 'Error!',
    search: labels.search ?? 'Search settings...',
    pickHint: labels.pickHint ?? 'Left click = browse normally. Right click = edit that element here.',
    selectedLabel: labels.selectedLabel ?? 'Selected',
    textLabel: labels.textLabel ?? 'Text',
    styleLabel: labels.styleLabel ?? 'Style',
    textNotFound: labels.textNotFound ?? "This element's text wasn't found in the dictionary. Use Content Editor for unlisted text.",
    livePreview: labels.livePreview ?? 'Live Preview',
    pickModeOn: labels.pickModeOn ?? 'Right-click Edit: ON',
    pickModeOff: labels.pickModeOff ?? 'Right-click Edit: OFF',
    refresh: labels.refresh ?? 'Refresh',
    // Inline editor labels
    editTextLabel: labels.editTextLabel ?? 'Edit Text',
    applyButton: labels.applyButton ?? 'Apply',
    resetButton: labels.resetButton ?? 'Reset',
    addToDictionaryButton: labels.addToDictionaryButton ?? 'Add to Dictionary',
    addToDictionaryHint: labels.addToDictionaryHint ?? 'Add this text to the content dictionary for easier editing in the future.',
    originalLabel: labels.originalLabel ?? 'Original',
    selectorLabel: labels.selectorLabel ?? 'Selector',
    // Toast messages
    saveSuccess: labels.saveSuccess ?? 'Changes saved successfully!',
    saveError: labels.saveError ?? 'Failed to save changes. Please try again.',
    publishSuccess: labels.publishSuccess ?? 'Changes published successfully!',
    publishError: labels.publishError ?? 'Failed to publish changes. Please try again.',
  };

  return (
    <div className="vizion-editor ve-grid">
      {/* Toast notifications */}
      <ToastContainer position={toastPosition}>
        {toast.toasts.map((t) => (
          <Toast
            key={t.id}
            message={t.message}
            type={t.type}
            duration={t.duration}
            onClose={() => toast.dismissToast(t.id)}
          />
        ))}
      </ToastContainer>
      {/* Controls column */}
      <div className="ve-panel">
        <div className="ve-panel-header">
          <div className="ve-header-row">
            <div>
              <div className="ve-title">{L.title}</div>
              <div className="ve-subtitle">
                {activeCount} {L.activeCustomizations} {dirty ? `· ${L.unsaved}` : ''}
              </div>
            </div>
            <div className="ve-actions">
              <button onClick={resetAll} className="ve-btn ve-btn-secondary">
                {L.reset}
              </button>
              <SaveButton
                onClick={save}
                status={status}
                disabled={!dirty}
                label={L.save}
                savingLabel={L.saving}
                successLabel={L.saved}
                errorLabel={L.error}
              />
            </div>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L.search}
            className="ve-search"
          />
        </div>

        <div className="ve-panel-body">
          {selected ? (
            <div className="ve-selected-card">
              <div className="ve-selected-header">
                <span className="ve-selected-title">
                  {L.selectedLabel}: {selected.roleLabel}
                  <span className="ve-tag">&lt;{selected.tag}&gt;</span>
                </span>
                <button
                  onClick={() => {
                    setSelected(null);
                    selectedElRef.current = null;
                  }}
                  className="ve-close"
                >
                  ×
                </button>
              </div>

              {selected.key ? (
                <div className="ve-text-editor">
                  <div className="ve-text-header">
                    <span className="ve-text-label">{L.textLabel}</span>
                    <span className="ve-text-key">{selected.key}</span>
                  </div>
                  <textarea
                    value={content[defaultLocale]?.[selected.key] ?? selected.baseText}
                    onChange={(e) => setSelectedText(e.target.value)}
                    placeholder={selected.baseText}
                    rows={Math.min(5, Math.max(1, Math.ceil((content[defaultLocale]?.[selected.key] || selected.baseText).length / 46)))}
                    className="ve-textarea"
                  />
                </div>
              ) : (
                <InlineTextEditor
                  tag={selected.tag}
                  currentText={getCustomText()}
                  selector={selected.selector}
                  roleLabel={selected.roleLabel}
                  onPreview={previewCustomText}
                  onApply={setCustomText}
                  labels={{
                    editLabel: L.editTextLabel,
                    applyButton: L.applyButton,
                    resetButton: L.resetButton,
                    addToDictionaryButton: L.addToDictionaryButton,
                    addToDictionaryHint: L.addToDictionaryHint,
                    originalLabel: L.originalLabel,
                    selectorLabel: L.selectorLabel,
                  }}
                />
              )}

              {selectedRoleGroup && (
                <div className="ve-style-editor">
                  <div className="ve-style-label">{L.styleLabel} — {selected.roleLabel}</div>
                  <div className="ve-style-fields">
                    {selectedRoleGroup.fields.map((field) => (
                      <FieldRenderer
                        key={field.key}
                        field={field}
                        value={values[field.key] ?? ''}
                        onChange={(v) => setField(field.key, v)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : pickMode ? (
            <p className="ve-hint">{L.pickHint}</p>
          ) : null}

          {groups.map((group) => {
            const isOpen = query.trim() !== '' || openGroups[group.id];
            const groupActive = group.fields.filter((f) => (values[f.key] ?? '').trim() !== '').length;

            return (
              <div key={group.id} className="ve-group">
                <button
                  onClick={() => setOpenGroups((o) => ({ ...o, [group.id]: !o[group.id] }))}
                  className="ve-group-header"
                >
                  <span className="ve-group-title">
                    {group.icon && <span className="ve-group-icon">{group.icon}</span>}
                    {group.title}
                    {groupActive > 0 && <span className="ve-group-badge">{groupActive}</span>}
                  </span>
                  <span className="ve-group-chevron">{isOpen ? '▾' : '▸'}</span>
                </button>
                {isOpen && (
                  <div className="ve-group-fields">
                    {group.description && <p className="ve-group-desc">{group.description}</p>}
                    {group.fields.map((field) => (
                      <FieldRenderer
                        key={field.key}
                        field={field}
                        value={values[field.key] ?? ''}
                        onChange={(v) => setField(field.key, v)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live preview column */}
      <div className="ve-preview-panel">
        <div className="ve-preview-header">
          <span className="ve-preview-title">{L.livePreview}</span>
          <div className="ve-preview-actions">
            <button
              onClick={() => setPickMode((p) => !p)}
              className={cn('ve-btn ve-btn-toggle', pickMode && 've-btn-toggle-on')}
              title={pickMode ? L.pickModeOn : L.pickModeOff}
            >
              {pickMode ? L.pickModeOn : L.pickModeOff}
            </button>
            <button
              onClick={() => iframeRef.current?.contentWindow?.location.reload()}
              className="ve-btn ve-btn-icon"
            >
              {L.refresh}
            </button>
          </div>
        </div>
        <iframe
          ref={iframeRef}
          src={previewUrl}
          title="Live preview"
          onLoad={onIframeLoad}
          className="ve-iframe"
        />
      </div>
    </div>
  );
}
