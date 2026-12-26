'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { baseContent, ContentKey } from './content';

interface ContentContextValue {
  content: Record<string, string>;
  get: (key: ContentKey) => string;
  loading: boolean;
}

const ContentContext = createContext<ContentContextValue>({
  content: baseContent,
  get: (key) => baseContent[key],
  loading: true,
});

export function useContent() {
  return useContext(ContentContext);
}

interface ContentProviderProps {
  children: React.ReactNode;
}

export function ContentProvider({ children }: ContentProviderProps) {
  const [content, setContent] = useState<Record<string, string>>(baseContent);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/content')
      .then((res) => res.json())
      .then((data) => {
        // Merge saved content with base content
        const savedContent = data?.en || {};
        setContent({ ...baseContent, ...savedContent });
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  const get = (key: ContentKey): string => {
    return content[key] ?? baseContent[key];
  };

  return (
    <ContentContext.Provider value={{ content, get, loading }}>
      {children}
    </ContentContext.Provider>
  );
}

/**
 * Text component that renders content with data-content-key for editing
 */
interface TextProps {
  contentKey: ContentKey;
  as?: React.ElementType;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export function Text({
  contentKey,
  as: Component = 'span',
  className,
  style,
}: TextProps) {
  const { get } = useContent();
  const text = get(contentKey);

  return (
    <Component
      data-content-key={contentKey}
      className={className}
      style={style}
    >
      {text}
    </Component>
  );
}
