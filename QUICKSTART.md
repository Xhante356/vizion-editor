# Vizion Editor - 5 Dakikada Başlangıç

Hiç kod bilmesen bile bu rehberi takip ederek kendi sitenin admin panelini kurabilirsin.

## 1. Kurulum

```bash
npm install vizion-editor
```

## 2. En Basit Kullanım (Sadece Renkler)

```tsx
// app/admin/page.tsx
'use client';

import { createRegistry, colorField, ThemeCustomizer } from 'vizion-editor';
import 'vizion-editor/styles.css';

// Düzenlenebilir alanları tanımla
const registry = createRegistry([
  {
    id: 'renkler',
    title: 'Site Renkleri',
    icon: '🎨',
    fields: [
      // colorField(anahtar, etiket, css-değişkeni, varsayılan-renk)
      colorField('ana-renk', 'Ana Renk', '--color-primary', '#3b82f6'),
      colorField('arka-plan', 'Arka Plan', '--color-bg', '#ffffff'),
      colorField('yazi-rengi', 'Yazı Rengi', '--color-text', '#1e293b'),
    ],
  },
]);

export default function AdminPage() {
  return (
    <ThemeCustomizer
      registry={registry}
      initialTheme={{}}
      baseContent={{ tr: {} }}
      initialContent={{ tr: {} }}
      onSaveTheme={async (theme) => {
        // Kaydet - localStorage'a en basit yol
        localStorage.setItem('site-theme', JSON.stringify(theme));
        alert('Kaydedildi!');
      }}
      labels={{
        title: 'Site Editörü',
        save: 'Kaydet',
        reset: 'Sıfırla',
        search: 'Ara...',
      }}
    />
  );
}
```

## 3. CSS'inde Bu Değişkenleri Kullan

```css
/* globals.css */
:root {
  --color-primary: #3b82f6;
  --color-bg: #ffffff;
  --color-text: #1e293b;
}

body {
  background: var(--color-bg);
  color: var(--color-text);
}

.button {
  background: var(--color-primary);
}
```

## 4. Kayıtlı Temayı Uygula

```tsx
// app/layout.tsx
'use client';

import { useEffect } from 'react';

export default function Layout({ children }) {
  useEffect(() => {
    const saved = localStorage.getItem('site-theme');
    if (saved) {
      const theme = JSON.parse(saved);
      Object.entries(theme).forEach(([key, value]) => {
        // key: 'ana-renk', value: '#ff0000'
        // CSS değişkenini bul ve uygula
        const field = registry.fieldByKey[key];
        if (field?.cssVar) {
          document.documentElement.style.setProperty(field.cssVar, value);
        }
      });
    }
  }, []);

  return <html><body>{children}</body></html>;
}
```

---

## Örnek Senaryolar

### A) Sadece Renk Paleti

```typescript
const registry = createRegistry([
  {
    id: 'palette',
    title: 'Renk Paleti',
    fields: [
      colorField('primary', 'Ana', '--primary', '#3b82f6'),
      colorField('secondary', 'İkincil', '--secondary', '#6366f1'),
      colorField('accent', 'Vurgu', '--accent', '#f59e0b'),
    ],
  },
]);
```

### B) Renk + Yazı Boyutu

```typescript
import { createRegistry, colorField, sizeField } from 'vizion-editor';

const registry = createRegistry([
  {
    id: 'colors',
    title: 'Renkler',
    fields: [
      colorField('bg', 'Arka Plan', '--bg', '#fff'),
    ],
  },
  {
    id: 'typography',
    title: 'Yazı',
    fields: [
      sizeField('fontSize', 'Temel Boyut', {
        cssVar: '--font-size',
        unit: 'px',
        min: 12,
        max: 24,
        default: '16',
      }),
    ],
  },
]);
```

### C) Tam Tipografi Kontrolü

```typescript
import { createRegistry, roleGroup } from 'vizion-editor';

const registry = createRegistry([
  // Her yazı tipi için otomatik alanlar oluştur
  roleGroup({ id: 'heading', label: 'Başlıklar', selector: 'h1, h2, h3' }),
  roleGroup({ id: 'body', label: 'Gövde', selector: 'body, p' }),
  roleGroup({ id: 'button', label: 'Butonlar', selector: 'button, .btn' }),
]);
```

Bu, her rol için şunları otomatik ekler:
- Yazı tipi
- Boyut
- Kalınlık
- Renk
- Harf aralığı
- Satır yüksekliği
- Dönüşüm (uppercase, capitalize...)
- Hizalama

---

## SSS

**S: Veriler nereye kaydediliyor?**
En basit: `localStorage`. Prodüksiyonda: JSON dosya, Vercel KV, veya veritabanı.

**S: Türkçe kullanabilir miyim?**
Evet! `labels` prop ile tüm UI metinlerini değiştir.

**S: Click-to-edit nasıl çalışıyor?**
Önizleme iframe'inde sağ tık = o elementi düzenle.

**S: Herhangi bir framework ile çalışır mı?**
Evet - Next.js, Remix, Astro, Vite + React...

---

## Yardım

Sorularınız için: https://github.com/futureme/vizion-editor/issues
