'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import { usePickInspector, normalizeWS, findBestEl, type UsePickInspectorOptions } from './usePickInspector';
import type { PickPayload, RoleRule } from '../core/types';

type FlatMap = Record<string, string>;

interface Selected {
  keys: string[];
  rawText: string;
  tag: string;
}

function diffMap(map: FlatMap, baseMap: FlatMap): FlatMap {
  const out: FlatMap = {};
  for (const k of Object.keys(map).sort()) {
    const v = map[k] ?? '';
    if (v.trim() !== '' && v !== (baseMap[k] ?? '')) out[k] = v;
  }
  return out;
}

export interface ContentEditorProps {
  /** Base content (original i18n messages) per locale. */
  baseContent: { [locale: string]: FlatMap };
  /** Initial content overrides per locale. */
  initialOverrides: { [locale: string]: FlatMap };
  /** Locales to support. */
  locales: string[];
  /** Display names for locales (optional). */
  localeLabels?: { [locale: string]: string };
  /** Save handler. */
  onSave?: (content: { [locale: string]: FlatMap }) => Promise<void>;
  /** Auto-translate handler (optional). */
  onTranslate?: (text: string, fromLocale: string, toLocale: string) => Promise<string>;
  /** Preview URLs per locale. Default: { 'en': '/' } */
  previewUrls?: { [locale: string]: string };
  /** Custom role detection rules for the picker. */
  roleRules?: RoleRule[];
  /** Labels for UI text. */
  labels?: {
    save?: string;
    saving?: string;
    saved?: string;
    error?: string;
    search?: string;
    pickHint?: string;
    selectedText?: string;
    close?: string;
    reset?: string;
    translateButton?: string;
    translating?: string;
    translateAll?: string;
    autoTranslate?: string;
    autoTranslateOn?: string;
    autoTranslateOff?: string;
    activeOverrides?: string;
    unsaved?: string;
    livePreview?: string;
    pickModeOn?: string;
    pickModeOff?: string;
    refresh?: string;
    textNotFound?: string;
  };
  /** Accent color for the UI. */
  accentColor?: string;
}

export function ContentEditor({
  baseContent,
  initialOverrides,
  locales,
  localeLabels = {},
  onSave,
  onTranslate,
  previewUrls = {},
  roleRules,
  labels = {},
  accentColor = 'oklch(0.74 0.10 66)',
}: ContentEditorProps) {
  const [previewLocale, setPreviewLocale] = useState(locales[0]);
  const [overrides, setOverrides] = useState<{ [locale: string]: FlatMap }>(() => {
    const o: { [locale: string]: FlatMap } = {};
    for (const l of locales) o[l] = { ...initialOverrides[l] };
    return o;
  });
  const [savedJson, setSavedJson] = useState(() => {
    const diffs: { [locale: string]: FlatMap } = {};
    for (const l of locales) diffs[l] = diffMap(initialOverrides[l] ?? {}, baseContent[l] ?? {});
    return JSON.stringify(diffs);
  });
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [pickMode, setPickMode] = useState(true);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const elByKeyRef = useRef<Map<string, HTMLElement>>(new Map());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const curDiff = useMemo(() => {
    const diffs: { [locale: string]: FlatMap } = {};
    for (const l of locales) diffs[l] = diffMap(overrides[l] ?? {}, baseContent[l] ?? {});
    return diffs;
  }, [overrides, baseContent, locales]);

  const dirty = JSON.stringify(curDiff) !== savedJson;
  const activeCount = Object.values(curDiff).reduce((sum, m) => sum + Object.keys(m).length, 0);

  // Build text index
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
        add(k, overrides[l]?.[k] ?? baseContent[l]?.[k]);
      }
    }
    // Then base values
    for (const l of locales) {
      for (const [k, v] of Object.entries(baseContent[l] ?? {})) add(k, v);
    }
    return m;
  }, [baseContent, overrides, locales]);

  const valueOf = (l: string, k: string) => overrides[l]?.[k] ?? baseContent[l]?.[k] ?? '';
  const isChanged = (l: string, k: string) =>
    overrides[l]?.[k] !== undefined && overrides[l]?.[k] !== (baseContent[l]?.[k] ?? '');

  function setOverride(locale: string, key: string, v: string) {
    setOverrides((prev) => ({ ...prev, [locale]: { ...prev[locale], [key]: v } }));
    if (locale === previewLocale) {
      const el = elByKeyRef.current.get(key);
      if (el && el.children.length === 0) {
        el.textContent = v || baseContent[locale]?.[key] || '';
      }
    }
    // Auto-translate if enabled
    if (autoTranslate && locale === locales[0] && onTranslate) {
      scheduleTranslate(key);
    }
  }

  function scheduleTranslate(key: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => translateKey(key), 650);
  }

  function resetField(locale: string, key: string) {
    setOverrides((prev) => {
      const m = { ...prev[locale] };
      delete m[key];
      return { ...prev, [locale]: m };
    });
    if (locale === previewLocale) {
      const el = elByKeyRef.current.get(key);
      if (el && el.children.length === 0) {
        el.textContent = baseContent[locale]?.[key] || '';
      }
    }
  }

  async function translateKey(key: string) {
    if (!onTranslate || locales.length < 2) return;
    const srcLocale = locales[0];
    const targetLocale = locales[1];
    const src = valueOf(srcLocale, key);
    if (!src.trim()) return;

    setBusyKey(key);
    setNote('');
    try {
      const translation = await onTranslate(src, srcLocale, targetLocale);
      if (translation) setOverride(targetLocale, key, translation);
    } catch (err) {
      setNote(`Translation failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setBusyKey(null);
    }
  }

  async function bulkTranslate() {
    if (!onTranslate || locales.length < 2) return;
    const srcLocale = locales[0];
    const targetLocale = locales[1];

    const keys = Object.keys(curDiff[srcLocale] ?? {}).filter(
      (k) => overrides[targetLocale]?.[k] === undefined,
    );

    if (keys.length === 0) {
      setNote('No texts to translate (source changed, target empty).');
      return;
    }

    let done = 0;
    setNote(`0/${keys.length} translating...`);
    for (const k of keys) {
      await translateKey(k);
      done++;
      setNote(`${done}/${keys.length} translating...`);
    }
    setNote(`Done: ${keys.length} texts translated.`);
  }

  const onPick = useCallback(
    (p: PickPayload) => {
      const map = new Map<string, HTMLElement>();
      for (const key of p.keys) {
        const shown = overrides[previewLocale]?.[key] ?? baseContent[previewLocale]?.[key] ?? '';
        const el = findBestEl(p.el, shown);
        if (el) map.set(key, el);
      }
      elByKeyRef.current = map;
      setSelected({ keys: p.keys, rawText: p.rawText, tag: p.tag });
    },
    [baseContent, overrides, previewLocale],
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

  const onIframeLoad = useCallback(() => {
    elByKeyRef.current = new Map();
    setSelected(null);
    reinstall();
  }, [reinstall]);

  async function save() {
    setStatus('saving');
    try {
      if (onSave) await onSave(curDiff);
      setSavedJson(JSON.stringify(curDiff));
      setStatus('saved');
      setTimeout(() => iframeRef.current?.contentWindow?.location.reload(), 350);
      setTimeout(() => setStatus('idle'), 1800);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2500);
    }
  }

  const groups = useMemo(() => {
    const all = Object.keys(baseContent[previewLocale] ?? {});
    const q = query.trim().toLowerCase();
    const filtered = q
      ? all.filter(
          (k) =>
            k.toLowerCase().includes(q) ||
            (baseContent[previewLocale]?.[k] ?? '').toLowerCase().includes(q) ||
            (overrides[previewLocale]?.[k] ?? '').toLowerCase().includes(q),
        )
      : all;

    const byNs: Record<string, string[]> = {};
    for (const k of filtered) {
      const ns = k.split('.')[0];
      (byNs[ns] ??= []).push(k);
    }
    return byNs;
  }, [baseContent, overrides, previewLocale, query]);

  const switchLocale = (l: string) => {
    setPreviewLocale(l);
    setSelected(null);
    elByKeyRef.current = new Map();
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Labels with defaults
  const L = {
    save: labels.save ?? 'Save & Publish',
    saving: labels.saving ?? 'Saving...',
    saved: labels.saved ?? 'Saved',
    error: labels.error ?? 'Error!',
    search: labels.search ?? 'Search text or key...',
    pickHint: labels.pickHint ?? 'Left click = browse normally. Right click = edit that text here.',
    selectedText: labels.selectedText ?? 'Selected text',
    close: labels.close ?? 'close',
    reset: labels.reset ?? 'reset',
    translateButton: labels.translateButton ?? 'translate',
    translating: labels.translating ?? 'translating...',
    translateAll: labels.translateAll ?? 'Translate all',
    autoTranslate: labels.autoTranslate ?? 'Auto translate',
    autoTranslateOn: labels.autoTranslateOn ?? 'On',
    autoTranslateOff: labels.autoTranslateOff ?? 'Off',
    activeOverrides: labels.activeOverrides ?? 'custom',
    unsaved: labels.unsaved ?? 'unsaved',
    livePreview: labels.livePreview ?? 'Live Preview',
    pickModeOn: labels.pickModeOn ?? 'Right-click Edit: ON',
    pickModeOff: labels.pickModeOff ?? 'Right-click Edit: OFF',
    refresh: labels.refresh ?? 'Refresh',
    textNotFound: labels.textNotFound ?? "This element's text wasn't found in the dictionary.",
  };

  const renderField = (locale: string, k: string, rows: number) => (
    <textarea
      value={valueOf(locale, k)}
      onChange={(e) => setOverride(locale, k, e.target.value)}
      onBlur={() => {
        if (autoTranslate && locale === locales[0] && onTranslate) {
          if (debounceRef.current) clearTimeout(debounceRef.current);
          translateKey(k);
        }
      }}
      rows={rows}
      className={cn('ve-textarea', isChanged(locale, k) && 've-textarea-changed')}
    />
  );

  const keyBlock = (k: string) => (
    <div key={k} className="ve-key-block">
      <div className="ve-key-header">
        <span className="ve-key-name">{k}</span>
        {(isChanged(locales[0], k) || (locales[1] && isChanged(locales[1], k))) && (
          <button
            onClick={() => {
              for (const l of locales) resetField(l, k);
            }}
            className="ve-key-reset"
          >
            {L.reset}
          </button>
        )}
      </div>
      <div className="ve-locale-label">{localeLabels[locales[0]] ?? locales[0].toUpperCase()}</div>
      {renderField(locales[0], k, 2)}
      {locales[1] && (
        <>
          <div className="ve-locale-row">
            <span className="ve-locale-label">
              {localeLabels[locales[1]] ?? locales[1].toUpperCase()}
              {busyKey === k && <span className="ve-translating"> · {L.translating}</span>}
            </span>
            {onTranslate && (
              <button onClick={() => translateKey(k)} disabled={busyKey === k} className="ve-translate-btn">
                ↻ {L.translateButton}
              </button>
            )}
          </div>
          {renderField(locales[1], k, 2)}
        </>
      )}
    </div>
  );

  return (
    <div className="vizion-editor ve-grid">
      {/* Controls column */}
      <div className="ve-panel">
        <div className="ve-panel-header">
          <div className="ve-header-row">
            <div className="ve-locale-tabs">
              {locales.map((l) => (
                <button
                  key={l}
                  onClick={() => switchLocale(l)}
                  className={cn('ve-locale-tab', previewLocale === l && 've-locale-tab-active')}
                >
                  {localeLabels[l] ?? l.toUpperCase()}
                </button>
              ))}
            </div>
            <span className="ve-status-text">
              {activeCount} {L.activeOverrides} {dirty ? `· ${L.unsaved}` : ''}
            </span>
            <button
              onClick={save}
              disabled={status === 'saving' || !dirty}
              className={cn(
                've-btn ve-btn-primary',
                status === 'saved' && 've-btn-success',
                (status === 'saving' || !dirty) && 've-btn-disabled',
              )}
            >
              {status === 'saving' ? L.saving : status === 'saved' ? L.saved : status === 'error' ? L.error : L.save}
            </button>
          </div>
          <div className="ve-toolbar">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L.search}
              className="ve-search"
            />
            {onTranslate && (
              <>
                <button
                  onClick={() => setAutoTranslate((a) => !a)}
                  className={cn('ve-btn ve-btn-toggle', autoTranslate && 've-btn-toggle-on')}
                  title="When on: typing in source language auto-translates to target"
                >
                  {L.autoTranslate}: {autoTranslate ? L.autoTranslateOn : L.autoTranslateOff}
                </button>
                <button onClick={bulkTranslate} className="ve-btn ve-btn-secondary">
                  {L.translateAll}
                </button>
              </>
            )}
          </div>
          {note && <p className="ve-note">{note}</p>}
        </div>

        <div className="ve-panel-body">
          {/* Selected context card */}
          {selected ? (
            <div className="ve-selected-card">
              <div className="ve-selected-header">
                <span className="ve-selected-title">
                  {L.selectedText}
                  <span className="ve-tag">&lt;{selected.tag}&gt;</span>
                  {selected.keys.length > 1 && (
                    <span className="ve-count">{selected.keys.length} texts</span>
                  )}
                </span>
                <button
                  onClick={() => {
                    setSelected(null);
                    elByKeyRef.current = new Map();
                  }}
                  className="ve-close"
                >
                  × {L.close}
                </button>
              </div>
              {selected.keys.length ? (
                <div className="ve-keys-list">{selected.keys.map((k) => keyBlock(k))}</div>
              ) : (
                <p className="ve-text-notfound">
                  {L.textNotFound}
                  {selected.rawText && ` ("${selected.rawText.slice(0, 60)}...")`}
                </p>
              )}
            </div>
          ) : pickMode ? (
            <p className="ve-hint">{L.pickHint}</p>
          ) : null}

          {/* Grouped list */}
          {Object.entries(groups).map(([ns, list]) => {
            const isOpen = query.trim() !== '' || openGroups[ns];
            const nsActive = list.filter((k) => isChanged(previewLocale, k)).length;

            return (
              <div key={ns} className="ve-group">
                <button
                  onClick={() => setOpenGroups((o) => ({ ...o, [ns]: !o[ns] }))}
                  className="ve-group-header"
                >
                  <span className="ve-group-title">
                    {ns}
                    {nsActive > 0 && <span className="ve-group-badge">{nsActive}</span>}
                    <span className="ve-count">({list.length})</span>
                  </span>
                  <span className="ve-group-chevron">{isOpen ? '▾' : '▸'}</span>
                </button>
                {isOpen && (
                  <div className="ve-group-fields">
                    {list.map((k) => (
                      <div key={k} className="ve-inline-field">
                        <div className="ve-inline-header">
                          <span className="ve-key-name">{k}</span>
                          {isChanged(previewLocale, k) && (
                            <button onClick={() => resetField(previewLocale, k)} className="ve-key-reset">
                              {L.reset}
                            </button>
                          )}
                        </div>
                        {renderField(previewLocale, k, 1)}
                      </div>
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
          <span className="ve-preview-title">
            {L.livePreview} — {localeLabels[previewLocale] ?? previewLocale.toUpperCase()}
          </span>
          <div className="ve-preview-actions">
            <button
              onClick={() => setPickMode((p) => !p)}
              className={cn('ve-btn ve-btn-toggle', pickMode && 've-btn-toggle-on')}
            >
              {pickMode ? L.pickModeOn : L.pickModeOff}
            </button>
            <button
              onClick={() => iframeRef.current?.contentWindow?.location.reload()}
              className="ve-btn ve-btn-icon"
            >
              ⟳ {L.refresh}
            </button>
          </div>
        </div>
        <iframe
          key={previewLocale}
          ref={iframeRef}
          src={previewUrls[previewLocale] ?? '/'}
          title="Content preview"
          onLoad={onIframeLoad}
          className="ve-iframe"
        />
      </div>
    </div>
  );
}
