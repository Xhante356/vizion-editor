'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export interface InlineTextEditorProps {
  /** The HTML tag of the element (e.g., 'h1', 'p', 'span'). */
  tag: string;
  /** The original/current text content of the element. */
  currentText: string;
  /** A unique selector or identifier for this element. */
  selector: string;
  /** Role label for display (e.g., 'Heading', 'Button'). */
  roleLabel: string;
  /** Called when user edits the text (live preview). */
  onPreview?: (text: string) => void;
  /** Called when user applies the change. */
  onApply: (text: string) => void;
  /** Called when user wants to add this text to dictionary. */
  onAddToDictionary?: (text: string, suggestedKey: string) => void;
  /** UI labels. */
  labels?: {
    editLabel?: string;
    currentLabel?: string;
    applyButton?: string;
    resetButton?: string;
    addToDictionaryButton?: string;
    addToDictionaryHint?: string;
    placeholder?: string;
    originalLabel?: string;
    selectorLabel?: string;
  };
}

/**
 * InlineTextEditor provides a text editing interface for elements
 * that aren't found in the content dictionary. This allows users to
 * edit ANY text element on the page, even if it wasn't originally
 * set up for i18n.
 */
export function InlineTextEditor({
  tag,
  currentText,
  selector,
  roleLabel,
  onPreview,
  onApply,
  onAddToDictionary,
  labels = {},
}: InlineTextEditorProps) {
  const [text, setText] = useState(currentText);
  const [isModified, setIsModified] = useState(false);
  const [showAddToDictionary, setShowAddToDictionary] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Labels with defaults
  const L = {
    editLabel: labels.editLabel ?? 'Edit Text',
    currentLabel: labels.currentLabel ?? 'Current text',
    applyButton: labels.applyButton ?? 'Apply',
    resetButton: labels.resetButton ?? 'Reset',
    addToDictionaryButton: labels.addToDictionaryButton ?? 'Add to Dictionary',
    addToDictionaryHint: labels.addToDictionaryHint ?? 'Add this text to the content dictionary for easier editing in the future.',
    placeholder: labels.placeholder ?? 'Enter text...',
    originalLabel: labels.originalLabel ?? 'Original',
    selectorLabel: labels.selectorLabel ?? 'Selector',
  };

  // Reset state when currentText changes (new element selected)
  useEffect(() => {
    setText(currentText);
    setIsModified(false);
    setShowAddToDictionary(false);
  }, [currentText, selector]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [text]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);
    setIsModified(newText !== currentText);
    onPreview?.(newText);
  }, [currentText, onPreview]);

  const handleApply = useCallback(() => {
    onApply(text);
    setIsModified(false);
  }, [text, onApply]);

  const handleReset = useCallback(() => {
    setText(currentText);
    setIsModified(false);
    onPreview?.(currentText);
  }, [currentText, onPreview]);

  const handleAddToDictionary = useCallback(() => {
    if (onAddToDictionary) {
      // Generate a suggested key based on the tag and text
      const cleanText = text.trim().toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 30);
      const suggestedKey = `custom.${tag}.${cleanText || 'text'}`;
      onAddToDictionary(text, suggestedKey);
      setShowAddToDictionary(false);
    }
  }, [text, tag, onAddToDictionary]);

  // Calculate rows based on text length
  const rows = Math.max(2, Math.min(6, Math.ceil(text.length / 50)));

  return (
    <div className="ve-inline-editor">
      <div className="ve-inline-editor-header">
        <span className="ve-inline-editor-title">{L.editLabel}</span>
        <span className="ve-inline-editor-role">{roleLabel}</span>
      </div>

      <div className="ve-inline-editor-body">
        {/* Show original text if different from current */}
        {isModified && (
          <div className="ve-inline-editor-original">
            <span className="ve-inline-editor-original-label">{L.originalLabel}:</span>
            <span className="ve-inline-editor-original-text">
              {currentText.length > 100 ? `${currentText.slice(0, 100)}...` : currentText}
            </span>
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          placeholder={L.placeholder}
          rows={rows}
          className="ve-textarea ve-inline-editor-textarea"
        />

        {/* Selector info (collapsed by default) */}
        <details className="ve-inline-editor-details">
          <summary className="ve-inline-editor-summary">{L.selectorLabel}</summary>
          <code className="ve-inline-editor-selector">{selector}</code>
        </details>

        {/* Action buttons */}
        <div className="ve-inline-editor-actions">
          <button
            onClick={handleApply}
            disabled={!isModified}
            className={`ve-btn ve-btn-primary${!isModified ? ' ve-btn-disabled' : ''}`}
          >
            {L.applyButton}
          </button>
          {isModified && (
            <button
              onClick={handleReset}
              className="ve-btn ve-btn-secondary"
            >
              {L.resetButton}
            </button>
          )}
          {onAddToDictionary && (
            <button
              onClick={() => setShowAddToDictionary(!showAddToDictionary)}
              className="ve-btn ve-btn-secondary"
              title={L.addToDictionaryHint}
            >
              {L.addToDictionaryButton}
            </button>
          )}
        </div>

        {/* Add to dictionary panel */}
        {showAddToDictionary && onAddToDictionary && (
          <div className="ve-inline-editor-add-dict">
            <p className="ve-inline-editor-hint">{L.addToDictionaryHint}</p>
            <button
              onClick={handleAddToDictionary}
              className="ve-btn ve-btn-primary"
            >
              Confirm Add
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Generates a unique selector for an element that can be used
 * to identify it for custom content storage.
 */
export function generateElementSelector(el: HTMLElement): string {
  // Try to build a unique path
  const parts: string[] = [];
  let current: HTMLElement | null = el;

  while (current && current !== document.body && parts.length < 5) {
    let part = current.tagName.toLowerCase();

    // Add ID if present
    if (current.id) {
      part += `#${current.id}`;
      parts.unshift(part);
      break; // ID is unique, no need to go further
    }

    // Add classes (first 2 meaningful ones)
    const classes = Array.from(current.classList)
      .filter(c => !c.startsWith('__') && !c.includes('hover') && !c.includes('active'))
      .slice(0, 2);
    if (classes.length) {
      part += `.${classes.join('.')}`;
    }

    // Add nth-child if needed for disambiguation
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(c => c.tagName === current!.tagName);
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        part += `:nth-of-type(${index})`;
      }
    }

    parts.unshift(part);
    current = current.parentElement;
  }

  return parts.join(' > ');
}

/**
 * Generates a storage key for custom text overrides.
 * This is used when the element's text isn't in the i18n dictionary.
 */
export function generateCustomKey(selector: string, tag: string): string {
  // Create a simple hash of the selector for a shorter key
  let hash = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  const hashStr = Math.abs(hash).toString(36);
  return `_custom.${tag}.${hashStr}`;
}
