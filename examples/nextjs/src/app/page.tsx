'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useContent, Text } from '@/lib/ContentProvider';

export default function Home() {
  const { get } = useContent();

  return (
    <div className="page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-text">
            <Text contentKey="hero.title" as="h1" />
            <p className="hero-tagline" data-content-key="hero.subtitle">
              {get('hero.subtitle')}
            </p>
            <div className="hero-actions">
              <Link
                href="/admin/appearance"
                className="btn btn-primary"
                data-content-key="hero.cta.primary"
              >
                {get('hero.cta.primary')}
              </Link>
              <a
                href="#features"
                className="btn btn-secondary"
                data-content-key="hero.cta.secondary"
              >
                {get('hero.cta.secondary')}
              </a>
            </div>
          </div>
          <div className="hero-image-wrapper">
            <Image
              src="https://picsum.photos/seed/heroimg/800/600"
              alt={get('hero.image.alt')}
              width={800}
              height={600}
              className="hero-image"
              priority
              style={{ objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features container">
        <Text contentKey="features.title" as="h2" className="section-title" />
        <p className="section-subtitle" data-content-key="features.subtitle">
          {get('features.subtitle')}
        </p>

        <div className="card-grid">
          <article className="feature-card">
            <div className="card-image-wrapper">
              <Image
                src="https://picsum.photos/seed/card1/640/360"
                alt={get('features.card1.image.alt')}
                width={640}
                height={360}
                className="card-image"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div className="card-content">
              <Text contentKey="features.card1.title" as="h3" />
              <p data-content-key="features.card1.description">
                {get('features.card1.description')}
              </p>
            </div>
          </article>

          <article className="feature-card">
            <div className="card-image-wrapper">
              <Image
                src="https://picsum.photos/seed/card2/640/360"
                alt={get('features.card2.image.alt')}
                width={640}
                height={360}
                className="card-image"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div className="card-content">
              <Text contentKey="features.card2.title" as="h3" />
              <p data-content-key="features.card2.description">
                {get('features.card2.description')}
              </p>
            </div>
          </article>

          <article className="feature-card">
            <div className="card-image-wrapper">
              <Image
                src="https://picsum.photos/seed/card3/640/360"
                alt={get('features.card3.image.alt')}
                width={640}
                height={360}
                className="card-image"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div className="card-content">
              <Text contentKey="features.card3.title" as="h3" />
              <p data-content-key="features.card3.description">
                {get('features.card3.description')}
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works">
        <div className="container">
          <Text
            contentKey="howItWorks.title"
            as="h2"
            className="section-title"
          />
          <div className="steps">
            <div className="step">
              <span className="step-number">1</span>
              <h4 data-content-key="howItWorks.step1.title">
                {get('howItWorks.step1.title')}
              </h4>
              <p data-content-key="howItWorks.step1.description">
                {get('howItWorks.step1.description')}
              </p>
            </div>
            <div className="step">
              <span className="step-number">2</span>
              <h4 data-content-key="howItWorks.step2.title">
                {get('howItWorks.step2.title')}
              </h4>
              <p data-content-key="howItWorks.step2.description">
                {get('howItWorks.step2.description')}
              </p>
            </div>
            <div className="step">
              <span className="step-number">3</span>
              <h4 data-content-key="howItWorks.step3.title">
                {get('howItWorks.step3.title')}
              </h4>
              <p data-content-key="howItWorks.step3.description">
                {get('howItWorks.step3.description')}
              </p>
            </div>
            <div className="step">
              <span className="step-number">4</span>
              <h4 data-content-key="howItWorks.step4.title">
                {get('howItWorks.step4.title')}
              </h4>
              <p data-content-key="howItWorks.step4.description">
                {get('howItWorks.step4.description')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <Text contentKey="cta.title" as="h2" />
          <p data-content-key="cta.subtitle">{get('cta.subtitle')}</p>
          <Link
            href="/admin/appearance"
            className="btn btn-primary btn-large"
            data-content-key="cta.button"
          >
            {get('cta.button')}
          </Link>
        </div>
      </section>
    </div>
  );
}
