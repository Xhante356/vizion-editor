# Vizion Editor

Visual site editor with registry-driven theming, click-to-edit preview, and live CSS injection. Build admin panels that let you edit everything — colors, typography, content — without touching code.

![License](https://img.shields.io/badge/license-MIT-blue.svg)

## Demo

<!-- Replace with your video/GIF -->
![Demo](./assets/demo.gif)

<!-- Or use a video link:
https://github.com/user-attachments/assets/YOUR-VIDEO-ID
-->

<!-- Or YouTube thumbnail:
[![Watch Demo](https://img.youtube.com/vi/YOUR_VIDEO_ID/maxresdefault.jpg)](https://www.youtube.com/watch?v=YOUR_VIDEO_ID)
-->

## Features

- **Registry-driven**: Define editable properties once, get admin UI and live CSS automatically
- **Click-to-edit**: Right-click any element in the preview to edit its text and style
- **Live preview**: Changes appear instantly in the preview iframe
- **Typography control**: Full control over font families, sizes, weights, colors, and more for each text role
- **Content editing**: Edit i18n content with optional auto-translation
- **Pluggable storage**: JSON files for dev, swap to KV/database for production
- **Framework agnostic**: Works with Next.js, Remix, Astro, or any React app
- **Dark mode ready**: Beautiful dark admin UI out of the box
- **TypeScript first**: Full type safety and autocompletion

## Installation

```bash
npm install vizion-editor
```

## Quick Start

### 1. Create your registry

```typescript
// lib/admin/registry.ts
import { createRegistry, colorField, sizeField, roleGroup } from 'vizion-editor';

export const registry = createRegistry([
  {
    id: 'colors',
    title: 'Colors',
    icon: '🎨',
    fields: [
      colorField('primary', 'Primary', '--color-primary', '#3b82f6'),
      colorField('secondary', 'Secondary', '--color-secondary', '#6366f1'),
    ],
  },
  roleGroup({ id: 'heading', label: 'Heading', selector: 'h1, h2, h3' }),
  roleGroup({ id: 'body', label: 'Body Text', selector: 'body' }),
]);
```

### 2. Create the admin page

```tsx
// app/admin/appearance/page.tsx
'use client';

import { ThemeCustomizer } from 'vizion-editor/components';
import { registry } from '@/lib/admin/registry';
import 'vizion-editor/styles.css';

export default function AppearancePage() {
  return (
    <ThemeCustomizer
      registry={registry}
      initialTheme={{}}
      baseContent={{ en: {} }}
      initialContent={{ en: {} }}
      onSaveTheme={async (theme) => {
        await fetch('/api/admin/theme', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme }),
        });
      }}
    />
  );
}
```

### 3. Create the theme API endpoint

```typescript
// app/api/admin/theme/route.ts
import { NextResponse } from 'next/server';
import { createJsonFileStore } from 'vizion-editor/store';

const store = createJsonFileStore();

export async function GET() {
  const theme = await store.readJson('theme', {});
  return NextResponse.json(theme);
}

export async function PUT(request: Request) {
  const { theme } = await request.json();
  await store.writeJson('theme', theme);
  return NextResponse.json({ success: true });
}
```

### 4. Serve the generated CSS

```typescript
// app/api/theme/route.ts
import { NextResponse } from 'next/server';
import { generateThemeCss } from 'vizion-editor';
import { createJsonFileStore } from 'vizion-editor/store';
import { registry } from '@/lib/admin/registry';

const store = createJsonFileStore();

export async function GET() {
  const theme = await store.readJson('theme', {});
  const css = generateThemeCss(registry, theme);
  
  return new NextResponse(css, {
    headers: {
      'Content-Type': 'text/css',
      'Cache-Control': 'public, max-age=60',
    },
  });
}
```

### 5. Include the CSS in your layout

```tsx
// app/layout.tsx
export default function RootLayout({ children }) {
  return (
    <html>
      <head>
        <link rel="stylesheet" href="/api/theme" />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

## Registry API

### Field Builders

```typescript
import {
  colorField,    // Color picker + text input
  sizeField,     // Slider + number input with unit
  numberField,   // Slider + number input (no unit)
  selectField,   // Dropdown select
  toggleField,   // On/off switch
  textField,     // Text input
  roleFields,    // Generate typography fields for a text role
  roleGroup,     // Generate a complete field group for a text role
} from 'vizion-editor';
```

### Creating Fields

```typescript
// Color field → CSS custom property
colorField('brand.primary', 'Primary Color', '--color-primary', '#3b82f6')

// Size field → CSS property via selector
sizeField('heading.size', 'Heading Size', {
  selector: 'h1',
  prop: 'font-size',
  unit: 'px',
  min: 24,
  max: 72,
  default: '48',
})

// Toggle field → inject raw CSS when on
toggleField(
  'motion.disable',
  'Disable Animations',
  '* { animation: none !important; }',
)
```

### Text Roles

Text roles let you make typography fully editable:

```typescript
const roles = [
  { id: 'hero', label: 'Hero Title', selector: '.hero-title' },
  { id: 'body', label: 'Body Text', selector: 'body' },
];

const registry = createRegistry([
  ...roles.map(role => roleGroup(role)),
]);
```

Each role automatically gets fields for:
- Font family
- Font size
- Font weight
- Color
- Letter spacing
- Line height
- Text transform
- Text alignment

## Components

### ThemeCustomizer

Full-featured theme editor with live preview.

```tsx
<ThemeCustomizer
  registry={registry}
  initialTheme={{}}
  baseContent={{ en: messages }}
  initialContent={{ en: {} }}
  locales={['en', 'es']}
  onSaveTheme={async (theme) => { /* ... */ }}
  onSaveContent={async (content) => { /* ... */ }}
  previewUrl="/"
  labels={{
    title: 'Visual Studio',
    save: 'Save & Publish',
    // ...
  }}
/>
```

### ContentEditor

Dedicated content/i18n editor with optional auto-translation.

```tsx
<ContentEditor
  baseContent={{ en: messages.en, es: messages.es }}
  initialOverrides={{ en: {}, es: {} }}
  locales={['en', 'es']}
  localeLabels={{ en: 'English', es: 'Español' }}
  onSave={async (content) => { /* ... */ }}
  onTranslate={async (text, from, to) => {
    // Call your translation API
    return translatedText;
  }}
  previewUrls={{ en: '/', es: '/es' }}
/>
```

### FieldRenderer

Render a single field control (useful for custom UIs).

```tsx
<FieldRenderer
  field={registry.fieldByKey['brand.primary']}
  value={theme['brand.primary'] ?? ''}
  onChange={(value) => setTheme({ ...theme, 'brand.primary': value })}
/>
```

## Hooks

### usePickInspector

Enable click-to-edit in an iframe preview.

```typescript
const { reinstall, disable } = usePickInspector({
  iframeRef,
  enabled: true,
  index: textIndex, // Map<normalizedText, keys[]>
  onPick: (payload) => {
    console.log(payload.keys, payload.roleId);
  },
  overlayColor: '#f59e0b',
});
```

## Storage Adapters

### JSON File Store (Development)

```typescript
import { createJsonFileStore } from 'vizion-editor/store';

const store = createJsonFileStore({
  dataDir: '.data',      // Directory for JSON files
  basePath: process.cwd(), // Base path
});

await store.writeJson('theme', { 'brand.primary': '#3b82f6' });
const theme = await store.readJson('theme', {});
```

### Memory Store (Testing)

```typescript
import { createMemoryStore } from 'vizion-editor/store';

const store = createMemoryStore();
```

### Custom Store

Implement the `Store` interface for any backend:

```typescript
interface Store {
  readJson<T>(name: string, fallback: T): Promise<T>;
  writeJson<T>(name: string, data: T): Promise<void>;
}
```

## CSS Generation

```typescript
import { generateThemeCss } from 'vizion-editor';

const css = generateThemeCss(registry, themeValues, {
  headerComment: '/* Custom theme */',
});
```

Output example:
```css
/* Custom theme */
:root:root {
  --color-primary: #3b82f6;
  --color-secondary: #6366f1;
}
:root h1 {
  font-size: 48px;
  font-weight: 700;
}
```

## Utilities

```typescript
import { cn, deepMerge, flattenDotMap, expandDotMap } from 'vizion-editor';

// Class name helper
cn('base', isActive && 'active', className)

// Deep merge objects
deepMerge(base, overrides)

// Flatten nested object to dot paths
flattenDotMap({ a: { b: 'value' } }) // { 'a.b': 'value' }

// Expand dot paths to nested object
expandDotMap({ 'a.b': 'value' }) // { a: { b: 'value' } }
```

## Example Preset

For a complete starting point:

```typescript
import { exampleRegistry, EXAMPLE_TEXT_ROLES } from 'vizion-editor/presets/example';
```

## Browser Support

- Chrome/Edge 88+
- Firefox 78+
- Safari 14+

## License

MIT © FutureMe

---

Made with ❤️ for the open source community.
