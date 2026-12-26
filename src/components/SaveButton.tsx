'use client';

import { useEffect, useState } from 'react';
import { cn } from '../utils/cn';

export type SaveStatus = 'idle' | 'saving' | 'success' | 'error';

export interface SaveButtonProps {
  /** Click handler */
  onClick: () => void;
  /** Whether the button is currently saving */
  isSaving?: boolean;
  /** Label when idle */
  label?: string;
  /** Label while saving */
  savingLabel?: string;
  /** Label after success */
  successLabel?: string;
  /** Label after error */
  errorLabel?: string;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Current save status (alternative to isSaving) */
  status?: SaveStatus;
  /** Additional class names */
  className?: string;
}

export function SaveButton({
  onClick,
  isSaving = false,
  label = 'Save & Publish',
  savingLabel = 'Saving...',
  successLabel = 'Saved',
  errorLabel = 'Error',
  disabled = false,
  status: externalStatus,
  className,
}: SaveButtonProps) {
  // Use external status if provided, otherwise derive from isSaving
  const status: SaveStatus = externalStatus ?? (isSaving ? 'saving' : 'idle');
  const [showCheckmark, setShowCheckmark] = useState(false);

  useEffect(() => {
    if (status === 'success') {
      setShowCheckmark(true);
      const timer = setTimeout(() => setShowCheckmark(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [status]);

  const isDisabled = disabled || status === 'saving';

  function getLabel() {
    switch (status) {
      case 'saving':
        return savingLabel;
      case 'success':
        return successLabel;
      case 'error':
        return errorLabel;
      default:
        return label;
    }
  }

  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={cn(
        've-save-button',
        status === 'saving' && 've-save-button-saving',
        status === 'success' && 've-save-button-success',
        status === 'error' && 've-save-button-error',
        isDisabled && 've-save-button-disabled',
        className,
      )}
    >
      {status === 'saving' && (
        <span className="ve-save-button-spinner" aria-hidden="true" />
      )}
      {status === 'success' && showCheckmark && (
        <svg
          className="ve-save-button-checkmark"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M11.5 4L5.5 10L2.5 7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {status === 'error' && (
        <svg
          className="ve-save-button-error-icon"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
      <span className="ve-save-button-label">{getLabel()}</span>
    </button>
  );
}
