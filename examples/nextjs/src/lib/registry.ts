import {
  createRegistry,
  colorField,
  sizeField,
  toggleField,
  imageField,
  textField,
  roleGroup,
  type FieldGroup,
} from 'vizion-editor/core';

const colors: FieldGroup = {
  id: 'colors',
  title: 'Colors',
  icon: '🎨',
  description: 'Site color palette.',
  fields: [
    colorField('color.primary', 'Primary', '--color-primary', '#3b82f6'),
    colorField('color.secondary', 'Secondary', '--color-secondary', '#6366f1'),
    colorField('color.accent', 'Accent', '--color-accent', '#f59e0b'),
    colorField('color.bg', 'Background', '--bg-color', '#ffffff'),
    colorField('color.text', 'Text', '--text-color', '#1e293b'),
  ],
};

const typography: FieldGroup = {
  id: 'typography',
  title: 'Typography',
  icon: '✍️',
  fields: [
    sizeField('font.baseSize', 'Base Font Size', {
      cssVar: '--font-size-base',
      unit: 'px',
      min: 12,
      max: 20,
      default: '16',
    }),
    sizeField('spacing.base', 'Base Spacing', {
      cssVar: '--spacing-base',
      unit: 'rem',
      min: 0.5,
      max: 2,
      step: 0.125,
      default: '1',
    }),
  ],
};

const effects: FieldGroup = {
  id: 'effects',
  title: 'Effects',
  icon: '✨',
  fields: [
    sizeField('border.radius', 'Border Radius', {
      cssVar: '--border-radius',
      unit: 'px',
      min: 0,
      max: 24,
      default: '8',
    }),
    toggleField(
      'motion.reduce',
      'Reduce Motion',
      '*, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; }',
    ),
  ],
};

const images: FieldGroup = {
  id: 'images',
  title: 'Images',
  icon: '🖼️',
  description: 'Site images and media.',
  fields: [
    imageField('logo', 'Site Logo', {
      cssVar: '--logo-url',
      aspectRatio: '1:1',
      placeholder: 'https://picsum.photos/seed/logo/200/200',
      help: 'Square logo for header and branding',
    }),
    imageField('hero.background', 'Hero Background', {
      cssVar: '--hero-bg-url',
      selector: '.hero',
      prop: 'background-image',
      aspectRatio: '16:9',
      placeholder: 'https://picsum.photos/seed/hero/1920/1080',
      help: 'Large background image for the hero section',
    }),
    imageField('hero.image', 'Hero Image', {
      cssVar: '--hero-img-url',
      aspectRatio: '4:3',
      placeholder: 'https://picsum.photos/seed/heroimg/800/600',
      help: 'Featured image in the hero section',
    }),
    imageField('card.1.image', 'Card 1 Image', {
      cssVar: '--card-1-img-url',
      aspectRatio: '16:9',
      placeholder: 'https://picsum.photos/seed/card1/640/360',
    }),
    imageField('card.2.image', 'Card 2 Image', {
      cssVar: '--card-2-img-url',
      aspectRatio: '16:9',
      placeholder: 'https://picsum.photos/seed/card2/640/360',
    }),
    imageField('card.3.image', 'Card 3 Image', {
      cssVar: '--card-3-img-url',
      aspectRatio: '16:9',
      placeholder: 'https://picsum.photos/seed/card3/640/360',
    }),
  ],
};

// Content text fields - organized by section
const siteContent: FieldGroup = {
  id: 'content.site',
  title: 'Site Info',
  icon: '🏠',
  description: 'Site name and branding text.',
  fields: [
    textField('site.name', 'Site Name', {
      default: 'Vizion Editor',
      help: 'Displayed in header and footer',
    }),
    textField('site.tagline', 'Site Tagline', {
      default: 'Visual Site Theming',
      help: 'Short description shown in header',
    }),
  ],
};

const headerContent: FieldGroup = {
  id: 'content.header',
  title: 'Header',
  icon: '🔝',
  description: 'Navigation and header content.',
  fields: [
    textField('header.nav.home', 'Home Link', { default: 'Home' }),
    textField('header.nav.features', 'Features Link', { default: 'Features' }),
    textField('header.nav.editor', 'Editor Link', { default: 'Editor' }),
  ],
};

const heroContent: FieldGroup = {
  id: 'content.hero',
  title: 'Hero Section',
  icon: '🦸',
  description: 'Main hero banner text.',
  fields: [
    textField('hero.title', 'Hero Title', {
      default: 'Design Your Perfect Site',
      help: 'Main headline',
    }),
    textField('hero.subtitle', 'Hero Subtitle', {
      default:
        'A visual site editor that makes customization easy. Edit colors, typography, images, and content — all without touching code.',
      help: 'Tagline below the headline',
    }),
    textField('hero.cta.primary', 'Primary Button', {
      default: 'Open Editor',
    }),
    textField('hero.cta.secondary', 'Secondary Button', {
      default: 'Learn More',
    }),
  ],
};

const featuresContent: FieldGroup = {
  id: 'content.features',
  title: 'Features Section',
  icon: '⭐',
  description: 'Features section titles and descriptions.',
  fields: [
    textField('features.title', 'Section Title', { default: 'Features' }),
    textField('features.subtitle', 'Section Subtitle', {
      default:
        'Everything you need to customize and personalize your site visually.',
    }),
  ],
};

const featureCard1: FieldGroup = {
  id: 'content.card1',
  title: 'Feature Card 1',
  icon: '1️⃣',
  fields: [
    textField('features.card1.title', 'Title', {
      default: 'Visual Theme Customization',
    }),
    textField('features.card1.description', 'Description', {
      default:
        'Customize colors, typography, spacing, and more through a friendly visual interface. No coding required.',
    }),
  ],
};

const featureCard2: FieldGroup = {
  id: 'content.card2',
  title: 'Feature Card 2',
  icon: '2️⃣',
  fields: [
    textField('features.card2.title', 'Title', { default: 'Live Preview' }),
    textField('features.card2.description', 'Description', {
      default:
        'See your changes instantly as you make them. Click any element to edit its styles directly in the preview.',
    }),
  ],
};

const featureCard3: FieldGroup = {
  id: 'content.card3',
  title: 'Feature Card 3',
  icon: '3️⃣',
  fields: [
    textField('features.card3.title', 'Title', { default: 'Content Editing' }),
    textField('features.card3.description', 'Description', {
      default:
        'Edit text and images with ease. Supports multiple languages with auto-translation.',
    }),
  ],
};

const howItWorksContent: FieldGroup = {
  id: 'content.howItWorks',
  title: 'How It Works',
  icon: '🔧',
  description: 'Step-by-step section.',
  fields: [
    textField('howItWorks.title', 'Section Title', {
      default: 'How It Works',
    }),
    textField('howItWorks.step1.title', 'Step 1 Title', {
      default: 'Set Up Your Options',
    }),
    textField('howItWorks.step1.description', 'Step 1 Description', {
      default:
        'Choose what you want to be editable — colors, fonts, images, and more.',
    }),
    textField('howItWorks.step2.title', 'Step 2 Title', {
      default: 'Open the Editor',
    }),
    textField('howItWorks.step2.description', 'Step 2 Description', {
      default: "Use the visual editor to customize your site's look and feel.",
    }),
    textField('howItWorks.step3.title', 'Step 3 Title', {
      default: 'Make Your Changes',
    }),
    textField('howItWorks.step3.description', 'Step 3 Description', {
      default: 'Adjust colors, upload images, and edit text with live preview.',
    }),
    textField('howItWorks.step4.title', 'Step 4 Title', {
      default: 'Publish Instantly',
    }),
    textField('howItWorks.step4.description', 'Step 4 Description', {
      default: 'Your changes go live immediately. No waiting, no extra steps.',
    }),
  ],
};

const ctaContent: FieldGroup = {
  id: 'content.cta',
  title: 'CTA Section',
  icon: '📢',
  description: 'Call-to-action section.',
  fields: [
    textField('cta.title', 'CTA Title', { default: 'Ready to Get Started?' }),
    textField('cta.subtitle', 'CTA Subtitle', {
      default: 'Open the editor and start customizing your site.',
    }),
    textField('cta.button', 'CTA Button', { default: 'Start Editing' }),
  ],
};

const footerContent: FieldGroup = {
  id: 'content.footer',
  title: 'Footer',
  icon: '🔻',
  description: 'Footer text.',
  fields: [
    textField('footer.text', 'Footer Text', { default: 'Powered by' }),
    textField('footer.brand', 'Brand Name', { default: 'Vizion Editor' }),
    textField('footer.link', 'Footer Link', { default: 'Open Editor' }),
  ],
};

const textRoles = [
  { id: 'heading', label: 'Heading', selector: 'h1, h2, h3' },
  { id: 'body', label: 'Body Text', selector: 'body, p' },
];

export const registry = createRegistry([
  colors,
  typography,
  effects,
  images,
  // Content groups
  siteContent,
  headerContent,
  heroContent,
  featuresContent,
  featureCard1,
  featureCard2,
  featureCard3,
  howItWorksContent,
  ctaContent,
  footerContent,
  // Text roles
  ...textRoles.map((role) => roleGroup(role)),
]);
