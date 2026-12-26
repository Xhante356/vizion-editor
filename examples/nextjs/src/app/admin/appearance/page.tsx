'use client';

import { ThemeCustomizer } from 'vizion-editor/components';
import { registry } from '@/lib/registry';
import { baseContent } from '@/lib/content';
import 'vizion-editor/styles.css';
import { useEffect, useState, useCallback, useRef } from 'react';

// Toast notification component
function Toast({ message, type, onClose }: {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        background: bgColor,
        color: 'white',
        padding: '12px 20px',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        zIndex: 10000,
        animation: 'slideIn 0.3s ease-out',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        maxWidth: '400px',
      }}
    >
      <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{icon}</span>
      <span>{message}</span>
      <button
        onClick={onClose}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'white',
          cursor: 'pointer',
          marginLeft: '8px',
          opacity: 0.8,
          fontSize: '16px',
        }}
      >
        ×
      </button>
    </div>
  );
}

// Saving overlay component
function SavingOverlay({ message }: { message: string }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
    >
      <div
        style={{
          background: '#1e293b',
          color: 'white',
          padding: '24px 40px',
          borderRadius: '12px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div
          style={{
            width: '24px',
            height: '24px',
            border: '3px solid rgba(255,255,255,0.3)',
            borderTopColor: '#3b82f6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <span>{message}</span>
      </div>
    </div>
  );
}

// Global styles for animations
const globalStyles = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

export default function AppearancePage() {
  const [initialTheme, setInitialTheme] = useState<Record<string, string>>({});
  const [initialContent, setInitialContent] = useState<Record<string, Record<string, string>>>({ en: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Track last saved state to show accurate messages
  const lastSaveRef = useRef<{ theme?: boolean; content?: boolean }>({});

  // Show toast notification
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  }, []);

  // Clear toast
  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  // Load initial data
  useEffect(() => {
    Promise.all([
      fetch('/api/admin/theme').then((res) => {
        if (!res.ok) throw new Error('Theme API error');
        return res.json();
      }),
      fetch('/api/admin/content').then((res) => {
        if (!res.ok) throw new Error('Content API error');
        return res.json();
      }),
    ])
      .then(([themeData, contentData]) => {
        setInitialTheme(themeData || {});
        setInitialContent(contentData || { en: {} });
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load data:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // Save theme handler
  const handleSaveTheme = useCallback(async (theme: Record<string, string>) => {
    setSaving(true);
    lastSaveRef.current = { theme: true };

    try {
      const response = await fetch('/api/admin/theme', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save theme');
      }

      // Update local state so preview refreshes
      setInitialTheme(theme);

      // Only show success if content wasn't also being saved
      if (!lastSaveRef.current.content) {
        showToast('Theme saved and published successfully!', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save theme', 'error');
      throw err; // Re-throw so the customizer knows it failed
    } finally {
      setSaving(false);
    }
  }, [showToast]);

  // Save content handler
  const handleSaveContent = useCallback(async (content: Record<string, Record<string, string>>) => {
    setSaving(true);
    const wasThemeSaved = lastSaveRef.current.theme;
    lastSaveRef.current.content = true;

    try {
      const response = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save content');
      }

      // Update local state
      setInitialContent(content);

      // Show combined success message if both were saved
      if (wasThemeSaved) {
        showToast('Theme and content saved and published!', 'success');
      } else {
        showToast('Content saved and published successfully!', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save content', 'error');
      throw err;
    } finally {
      setSaving(false);
      lastSaveRef.current = {};
    }
  }, [showToast]);

  if (loading) {
    return (
      <>
        <style>{globalStyles}</style>
        <div
          style={{
            padding: '2rem',
            textAlign: 'center',
            background: '#0f172a',
            color: 'white',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              border: '4px solid rgba(255,255,255,0.2)',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
          <span>Loading editor...</span>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: '2rem',
          textAlign: 'center',
          background: '#0f172a',
          color: '#ef4444',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: '48px', marginBottom: '16px' }}>⚠</span>
        <h2 style={{ color: 'white', marginBottom: '8px' }}>Error Loading Editor</h2>
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: '16px',
            padding: '10px 24px',
            background: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <style>{globalStyles}</style>
      {saving && <SavingOverlay message="Saving and publishing changes..." />}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}
      <div style={{ padding: '1rem', background: '#0f172a', minHeight: '100vh' }}>
        <ThemeCustomizer
          registry={registry}
          initialTheme={initialTheme}
          baseContent={{ en: baseContent }}
          initialContent={initialContent}
          onSaveTheme={handleSaveTheme}
          onSaveContent={handleSaveContent}
          labels={{
            title: 'Site Editor',
            save: 'Save & Publish',
            reset: 'Reset All',
            search: 'Search options...',
            livePreview: 'Preview',
          }}
        />
      </div>
    </>
  );
}
