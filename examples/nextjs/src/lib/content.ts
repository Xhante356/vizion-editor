/**
 * Base content dictionary for all editable text on the site.
 * Keys are used as data-content-key attributes for right-click editing.
 */
export const baseContent = {
  // Site
  'site.name': 'Vizion Editor',
  'site.tagline': 'Visual Site Theming',

  // Header
  'header.nav.home': 'Home',
  'header.nav.features': 'Features',
  'header.nav.editor': 'Editor',

  // Hero Section
  'hero.title': 'Design Your Perfect Site',
  'hero.subtitle':
    'A visual site editor that makes customization easy. Edit colors, typography, images, and content — all without touching code.',
  'hero.cta.primary': 'Open Editor',
  'hero.cta.secondary': 'Learn More',
  'hero.image.alt': 'Visual Editor Preview',

  // Features Section
  'features.title': 'Features',
  'features.subtitle':
    'Everything you need to customize and personalize your site visually.',

  // Feature Card 1
  'features.card1.title': 'Visual Theme Customization',
  'features.card1.description':
    'Customize colors, typography, spacing, and more through a friendly visual interface. No coding required.',
  'features.card1.image.alt': 'Visual Theme Customization',

  // Feature Card 2
  'features.card2.title': 'Live Preview',
  'features.card2.description':
    'See your changes instantly as you make them. Click any element to edit its styles directly in the preview.',
  'features.card2.image.alt': 'Live Preview',

  // Feature Card 3
  'features.card3.title': 'Content Editing',
  'features.card3.description':
    'Edit text and images with ease. Supports multiple languages with auto-translation.',
  'features.card3.image.alt': 'Content Editing',

  // How It Works Section
  'howItWorks.title': 'How It Works',

  // Steps
  'howItWorks.step1.title': 'Set Up Your Options',
  'howItWorks.step1.description':
    'Choose what you want to be editable — colors, fonts, images, and more.',

  'howItWorks.step2.title': 'Open the Editor',
  'howItWorks.step2.description':
    "Use the visual editor to customize your site's look and feel.",

  'howItWorks.step3.title': 'Make Your Changes',
  'howItWorks.step3.description':
    'Adjust colors, upload images, and edit text with live preview.',

  'howItWorks.step4.title': 'Publish Instantly',
  'howItWorks.step4.description':
    'Your changes go live immediately. No waiting, no extra steps.',

  // CTA Section
  'cta.title': 'Ready to Get Started?',
  'cta.subtitle': 'Open the editor and start customizing your site.',
  'cta.button': 'Start Editing',

  // Footer
  'footer.text': 'Powered by',
  'footer.brand': 'Vizion Editor',
  'footer.link': 'Open Editor',
};

export type ContentKey = keyof typeof baseContent;

/**
 * Get content value by key, with fallback to base content
 */
export function getContent(
  key: ContentKey,
  overrides?: Record<string, string>,
): string {
  return overrides?.[key] ?? baseContent[key];
}

/**
 * All content keys for iteration
 */
export const contentKeys = Object.keys(baseContent) as ContentKey[];
