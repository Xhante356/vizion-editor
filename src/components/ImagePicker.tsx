'use client';

import { useCallback, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import type { Field } from '../core/types';
import type { ImageAttribution, SearchResponse } from '../core/image-search';
import { ImageSearch } from './ImageSearch';

export interface ImagePickerProps {
  /** Current image URL value */
  value: string;
  /** Called when the image URL changes */
  onChange: (value: string) => void;
  /** Field definition with image-specific options */
  field: Field;
  /** Optional upload handler - receives File, returns URL */
  onUpload?: (file: File) => Promise<string>;
  /** Additional CSS classes */
  className?: string;
  /** Enable image search tab */
  enableSearch?: boolean;
  /** Image search API key (for direct API calls - not recommended) */
  searchApiKey?: string;
  /** Custom search handler (recommended - proxy through your backend) */
  onSearch?: (
    query: string,
    page: number,
    provider: 'unsplash' | 'pexels'
  ) => Promise<SearchResponse>;
  /** Which image providers to show in search */
  searchProvider?: 'unsplash' | 'pexels' | 'both';
  /** Called when an image with attribution is selected */
  onSelectWithAttribution?: (url: string, attribution: ImageAttribution) => void;
}

type TabType = 'upload' | 'url' | 'search';

/**
 * Image picker component with preview, URL input, file upload, and optional image search.
 * Supports drag & drop for file uploads.
 */
export function ImagePicker({
  value,
  onChange,
  field,
  onUpload,
  className,
  enableSearch = false,
  searchApiKey,
  onSearch,
  searchProvider = 'both',
  onSelectWithAttribution,
}: ImagePickerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Show search tab if enabled and either API key or search handler provided
  const showSearchTab = enableSearch && (searchApiKey || onSearch);

  const displayUrl = value.trim() || field.placeholder || '';
  const hasValue = value.trim() !== '';

  const validateFile = useCallback(
    (file: File): string | null => {
      // Check file type
      if (field.accept && field.accept !== '*') {
        const acceptedTypes = field.accept.split(',').map((t) => t.trim());
        const isAccepted = acceptedTypes.some((type) => {
          if (type === 'image/*') return file.type.startsWith('image/');
          return file.type === type || file.name.toLowerCase().endsWith(type.replace('*', ''));
        });
        if (!isAccepted) {
          return `File type not accepted. Expected: ${field.accept}`;
        }
      }

      // Check file size
      if (field.maxSize && file.size > field.maxSize) {
        const maxSizeMB = (field.maxSize / (1024 * 1024)).toFixed(1);
        return `File too large. Maximum size: ${maxSizeMB} MB`;
      }

      return null;
    },
    [field.accept, field.maxSize],
  );

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      if (onUpload) {
        // Use the provided upload handler
        setIsUploading(true);
        try {
          const url = await onUpload(file);
          onChange(url);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
          setIsUploading(false);
        }
      } else {
        // Fall back to data URL for local preview
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            onChange(e.target.result as string);
          }
        };
        reader.onerror = () => {
          setError('Failed to read file');
        };
        reader.readAsDataURL(file);
      }
    },
    [onUpload, onChange, validateFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile],
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
      // Reset input so the same file can be selected again
      e.target.value = '';
    },
    [handleFile],
  );

  const handleUrlChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      onChange(e.target.value);
    },
    [onChange],
  );

  const handleClear = useCallback(() => {
    setError(null);
    onChange('');
  }, [onChange]);

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleSearchSelect = useCallback(
    (url: string, attribution?: ImageAttribution) => {
      onChange(url);
      if (attribution && onSelectWithAttribution) {
        onSelectWithAttribution(url, attribution);
      }
      // Switch back to upload tab to show the preview
      setActiveTab('upload');
    },
    [onChange, onSelectWithAttribution],
  );

  return (
    <div className={cn('ve-image-picker', className)}>
      {/* Tab navigation (only show if search is enabled) */}
      {showSearchTab && (
        <div className="ve-image-picker-tabs">
          <button
            type="button"
            className={cn(
              've-image-picker-tab',
              activeTab === 'upload' && 've-image-picker-tab-active',
            )}
            onClick={() => setActiveTab('upload')}
          >
            Upload
          </button>
          <button
            type="button"
            className={cn(
              've-image-picker-tab',
              activeTab === 'url' && 've-image-picker-tab-active',
            )}
            onClick={() => setActiveTab('url')}
          >
            URL
          </button>
          <button
            type="button"
            className={cn(
              've-image-picker-tab',
              activeTab === 'search' && 've-image-picker-tab-active',
            )}
            onClick={() => setActiveTab('search')}
          >
            Search
          </button>
        </div>
      )}

      {/* Upload / Preview Tab */}
      {(activeTab === 'upload' || !showSearchTab) && (
        <>
          {/* Preview area with drag & drop */}
          <div
            className={cn(
              've-image-preview',
              isDragging && 've-image-preview-dragging',
              isUploading && 've-image-preview-uploading',
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {displayUrl ? (
              <img
                src={displayUrl}
                alt="Preview"
                className="ve-image-preview-img"
                style={field.aspectRatio ? { aspectRatio: field.aspectRatio } : undefined}
              />
            ) : (
              <div className="ve-image-placeholder">
                <span className="ve-image-placeholder-icon">+</span>
                <span className="ve-image-placeholder-text">
                  {isDragging ? 'Drop image here' : 'Drop file or click Upload'}
                </span>
              </div>
            )}
            {isUploading && (
              <div className="ve-image-uploading-overlay">
                <span className="ve-image-uploading-text">Uploading...</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="ve-image-actions">
            <button
              type="button"
              onClick={handleUploadClick}
              className="ve-btn ve-btn-secondary"
              disabled={isUploading}
            >
              Upload File
            </button>
            {hasValue && (
              <button
                type="button"
                onClick={handleClear}
                className="ve-btn"
                disabled={isUploading}
              >
                Clear
              </button>
            )}
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept={field.accept || 'image/*'}
            onChange={handleFileInputChange}
            className="ve-image-file-input"
          />
        </>
      )}

      {/* URL Input Tab */}
      {activeTab === 'url' && showSearchTab && (
        <div className="ve-image-url-tab">
          <input
            type="text"
            value={value}
            onChange={handleUrlChange}
            placeholder="Paste image URL here..."
            className="ve-input ve-image-url-input"
            disabled={isUploading}
          />
          {displayUrl && (
            <div className="ve-image-preview ve-image-preview-small">
              <img src={displayUrl} alt="Preview" className="ve-image-preview-img" />
            </div>
          )}
          {hasValue && (
            <button
              type="button"
              onClick={handleClear}
              className="ve-btn"
              disabled={isUploading}
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Search Tab */}
      {activeTab === 'search' && showSearchTab && (
        <ImageSearch
          onSelect={handleSearchSelect}
          provider={searchProvider}
          apiKey={searchApiKey}
          onSearch={onSearch}
          placeholder="Search free images..."
        />
      )}

      {/* Error message */}
      {error && <p className="ve-image-error">{error}</p>}

      {/* Aspect ratio hint */}
      {field.aspectRatio && (
        <p className="ve-image-hint">Recommended aspect ratio: {field.aspectRatio}</p>
      )}
    </div>
  );
}
