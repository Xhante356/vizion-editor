'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ContentProvider, Text, useContent } from '@/lib/ContentProvider';

function Header() {
  const { get } = useContent();

  return (
    <header className="site-header">
      <Link href="/" className="logo">
        <Image
          src="https://picsum.photos/seed/logo/200/200"
          alt={get('site.name')}
          width={40}
          height={40}
          className="logo-image"
        />
        <Text contentKey="site.name" as="span" />
      </Link>
      <nav className="nav-links">
        <Link href="/" data-content-key="header.nav.home">
          {get('header.nav.home')}
        </Link>
        <Link href="#features" data-content-key="header.nav.features">
          {get('header.nav.features')}
        </Link>
        <Link
          href="/admin/appearance"
          className="btn btn-primary"
          data-content-key="header.nav.editor"
        >
          {get('header.nav.editor')}
        </Link>
      </nav>
    </header>
  );
}

function Footer() {
  const { get } = useContent();

  return (
    <footer className="site-footer">
      <p>
        <Text contentKey="footer.text" as="span" />{' '}
        <strong data-content-key="footer.brand">{get('footer.brand')}</strong>{' '}
        &mdash;{' '}
        <Link href="/admin/appearance" data-content-key="footer.link">
          {get('footer.link')}
        </Link>
      </p>
    </footer>
  );
}

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ContentProvider>
      <Header />
      {children}
      <Footer />
    </ContentProvider>
  );
}
