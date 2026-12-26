'use client';

import { useEffect, useState } from 'react';
import { cn } from '../utils/cn';

export interface ToastProps {
  /** The message to display */
  message: string;
  /** Toast type determines styling */
  type?: 'success' | 'error' | 'info';
  /** Callback when toast is dismissed */
  onClose: () => void;
  /** Auto-dismiss duration in ms. Set to 0 to disable auto-dismiss. Default: 3000 */
  duration?: number;
}

export function Toast({ message, type = 'info', onClose, duration = 3000 }: ToastProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Trigger enter animation
    requestAnimationFrame(() => setIsVisible(true));
  }, []);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        dismiss();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration]);

  function dismiss() {
    setIsExiting(true);
    // Wait for exit animation before calling onClose
    setTimeout(onClose, 200);
  }

  return (
    <div
      className={cn(
        've-toast',
        `ve-toast-${type}`,
        isVisible && !isExiting && 've-toast-visible',
        isExiting && 've-toast-exit',
      )}
      role="alert"
      aria-live="polite"
    >
      <div className="ve-toast-icon">
        {type === 'success' && (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M13.5 4.5L6.5 11.5L2.5 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
        {type === 'error' && (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2"/>
            <path d="M8 5V8.5M8 11V11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        )}
        {type === 'info' && (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2"/>
            <path d="M8 7V11M8 5V5.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        )}
      </div>
      <span className="ve-toast-message">{message}</span>
      <button onClick={dismiss} className="ve-toast-close" aria-label="Dismiss">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>
    </div>
  );
}

/** Container for stacking multiple toasts */
export interface ToastContainerProps {
  children: React.ReactNode;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

export function ToastContainer({ children, position = 'top-right' }: ToastContainerProps) {
  return (
    <div className={cn('ve-toast-container', `ve-toast-container-${position}`)}>
      {children}
    </div>
  );
}

/** Simple hook for managing toast state */
export interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
}

let toastIdCounter = 0;

export function useToast() {
  const [toasts, setToasts] = useState<ToastState[]>([]);

  function showToast(message: string, type: ToastState['type'] = 'info', duration = 3000) {
    const id = ++toastIdCounter;
    setToasts((prev) => [...prev, { id, message, type, duration }]);
    return id;
  }

  function dismissToast(id: number) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function success(message: string, duration?: number) {
    return showToast(message, 'success', duration);
  }

  function error(message: string, duration?: number) {
    return showToast(message, 'error', duration ?? 5000);
  }

  function info(message: string, duration?: number) {
    return showToast(message, 'info', duration);
  }

  return { toasts, showToast, dismissToast, success, error, info };
}
