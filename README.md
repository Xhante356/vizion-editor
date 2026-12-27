# Vizion Editor

**The visual site editor that lets anyone customize your site — no code required.**

Right-click any element. Edit anything. Save & publish. Done.

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![npm version](https://img.shields.io/npm/v/vizion-editor.svg)](https://www.npmjs.com/package/vizion-editor)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)

---

## Demo

<video src="https://github.com/Xhante356/vizion-editor/raw/main/assets/demo.mp4" controls width="100%"></video>

> Right-click any element → Edit text, colors, images → Save & publish. That's it.

---

## Why Vizion Editor?

| Problem | Solution |
|---------|----------|
| Clients ask for "just a small color change" | They change it themselves |
| Designers need to wait for devs | They edit directly in the browser |
| Content updates require deployments | Save & publish instantly |
| Building admin panels takes weeks | Drop-in React component |

---

## Features

### Right-Click to Edit
Click any element in the preview. Its settings appear instantly. No hunting through menus.

### Live Preview
Every change shows immediately. No save, no refresh, no waiting.

### Everything is Editable
- Colors & gradients
- Typography (fonts, sizes, weights)
- Images (upload, URL, or search Unsplash/Pexels)
- Spacing & effects
- Text content

### Works Everywhere
- Next.js, Remix, Astro, any React app
- Localhost, Vercel, any hosting
- Light or dark admin theme

### Developer Friendly
- TypeScript first
- Registry-driven (define once, edit everywhere)
- Pluggable storage (JSON, KV, database)
- Zero runtime dependencies

---

## Quick Start

```bash
npm install vizion-editor
```

```tsx
// app/admin/page.tsx
import { ThemeCustomizer } from 'vizion-editor/components';
import { registry } from './registry';
import 'vizion-editor/styles.css';

export default function AdminPage() {
  return (
    <ThemeCustomizer
      registry={registry}
      initialTheme={{}}
      onSaveTheme={async (theme) => {
        await fetch('/api/theme', {
          method: 'PUT',
          body: JSON.stringify(theme),
        });
      }}
    />
  );
}
```

**That's it.** Full visual editor in 15 lines.

See [QUICKSTART.md](QUICKSTART.md) for the complete setup guide.

---

## How It Works

```
1. Define your registry     →  Which properties are editable
2. Mount ThemeCustomizer    →  Users see the visual editor
3. Serve generated CSS      →  Site reflects their changes
4. Save to your backend     →  Changes persist
```

The registry is the single source of truth:

```typescript
const registry = createRegistry([
  {
    id: 'colors',
    title: 'Colors',
    fields: [
      colorField('primary', 'Primary', '--color-primary', '#3b82f6'),
      colorField('accent', 'Accent', '--color-accent', '#f59e0b'),
    ],
  },
  roleGroup({ id: 'heading', label: 'Headings', selector: 'h1,h2,h3' }),
]);
```

---

## Example App

Check out the [examples/nextjs](examples/nextjs) folder for a complete working example.

```bash
cd examples/nextjs
npm install
npm run dev
# Open http://localhost:3000
```

---

## Documentation

| Topic | Link |
|-------|------|
| Quick Start | [QUICKSTART.md](QUICKSTART.md) |
| Registry API | Coming soon |
| Components | Coming soon |
| Storage Adapters | Coming soon |

---

## Contributing

PRs welcome! Please open an issue first to discuss what you'd like to change.

---

## License

MIT

---

**Built for developers who want to give their users power — without giving up control.**
