import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'components/index': 'src/components/index.ts',
    'store/index': 'src/store/index.ts',
    'presets/example': 'src/presets/example.ts',
    'core/index': 'src/core/index.ts',
  },
  format: ['esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom'],
  treeshake: true,
  minify: false,
  esbuildOptions(options) {
    options.jsx = 'automatic';
  },
  // Use esbuild's banner option per-file via plugin
  esbuildPlugins: [
    {
      name: 'use-client-banner',
      setup(build) {
        build.onEnd((result) => {
          // The core bundle shouldn't have "use client"
          // This is handled by outputFiles, but tsup may not expose them
        });
      },
    },
  ],
  banner: {
    js: `"use client";`,
  },
  async onSuccess() {
    const fs = await import('fs/promises');
    const path = await import('path');
    const distDir = path.join(process.cwd(), 'dist');

    // Add "use client" to client bundles (components, index)
    const clientFiles = ['index.js', 'components/index.js'];
    for (const file of clientFiles) {
      const filePath = path.join(distDir, file);
      try {
        let content = await fs.readFile(filePath, 'utf-8');
        if (!content.startsWith('"use client"')) {
          content = '"use client";\n' + content;
          await fs.writeFile(filePath, content);
        }
      } catch {}
    }

    // Remove "use client" from server-safe bundles (core, store)
    const serverFiles = ['core/index.js', 'store/index.js', 'presets/example.js'];
    for (const file of serverFiles) {
      const filePath = path.join(distDir, file);
      try {
        let content = await fs.readFile(filePath, 'utf-8');
        if (content.startsWith('"use client"')) {
          content = content.replace(/^"use client";\s*/, '');
          await fs.writeFile(filePath, content);
        }
      } catch {}
    }

    // Copy styles.css
    await fs.copyFile(
      path.join(process.cwd(), 'src', 'styles.css'),
      path.join(distDir, 'styles.css')
    );
  },
});
