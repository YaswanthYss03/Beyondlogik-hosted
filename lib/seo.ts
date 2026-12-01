/**
 * Search engine basics shared by every page: the site's address, per-page metadata (canonical URL, Open Graph, Twitter
 * card), and structured data (JSON-LD) that tells search engines who Beyondlogik is: the organisation behind the
 * website, its logo, offices and official profiles. Brand searches ("beyondlogik", "beyond logik") are answered from these.
 */
import type { Metadata } from 'next';
import { contact, social, sirpiContact } from '@/lib/content';

/** the public address. Production must set SITE_URL=https://www.beyondlogik.com (render.yaml); this is the default too */
export const SITE_URL = (process.env.SITE_URL || 'https://www.beyondlogik.com').replace(/\/$/, '');
export const SITE_NAME = 'Beyondlogik';
export const DEFAULT_OG = '/brand/og-beyondlogik.png';
export const abs = (path: string) => (/^https?:\/\//.test(path) ? path : SITE_URL + (path.startsWith('/') ? path : '/' + path));

/** search engine ownership checks (Google Search Console, Bing Webmaster Tools), set in the hosting environment */
export const verification: Metadata['verification'] = {
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
  ...(process.env.BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } } : {}),
};

/** a page's metadata: title, description, its one canonical address, and how it looks when shared */
export function pageMeta({ title, description, path, image = DEFAULT_OG, type = 'website', noindex = false }: {
  title: string; description: string; path: string; image?: string; type?: 'website' | 'article'; noindex?: boolean;
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: 'en_IN', type, images },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

// ── structured data ──
const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;

/** Beyondlogik: name (and how people may type it), logo, offices, contact and official profiles */
export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    alternateName: ['BeyondLogik', 'Beyond Logik'],
    url: SITE_URL + '/',
    logo: { '@type': 'ImageObject', url: abs('/img/logo-mark-168.webp'), width: 168, height: 168 },
    image: abs(DEFAULT_OG),
    description: 'Beyondlogik is an IT and AI company in Coimbatore and Madurai, India, building intelligent software for enterprises, campuses and growing teams, including the Beyondlogik Enterprise Intelligence System (EIS).',
    foundingDate: '2024',
    email: contact.email,
    telephone: contact.phone.replace(/\s+/g, ''),
    address: { '@type': 'PostalAddress', addressLocality: 'Coimbatore', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
    location: [
      { '@type': 'Place', name: 'Beyondlogik Coimbatore', address: { '@type': 'PostalAddress', addressLocality: 'Coimbatore', addressRegion: 'Tamil Nadu', addressCountry: 'IN' } },
      { '@type': 'Place', name: 'Beyondlogik Madurai', address: { '@type': 'PostalAddress', addressLocality: 'Madurai', addressRegion: 'Tamil Nadu', addressCountry: 'IN' } },
    ],
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'customer service', name: 'Coimbatore office', email: contact.email, telephone: '+919159441887' },
      { '@type': 'ContactPoint', contactType: 'customer service', name: 'Madurai office', email: contact.email, telephone: '+918608084220' },
    ],
    sameAs: [social.instagram, social.linkedin].filter(Boolean),
    subOrganization: {
      '@type': 'Organization',
      name: 'Sirpi',
      alternateName: 'Sirpi Studio',
      url: abs('/studio'),
      description: 'Sirpi is the Beyondlogik studio, and runs the monthly Stupid Problem Prize.',
      sameAs: [sirpiContact.social.instagram.split('?')[0], sirpiContact.social.youtube],
    },
  };
}

/** the website, with a search box for search engines (it searches Insights) */
export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE_ID,
    url: SITE_URL + '/',
    name: SITE_NAME,
    alternateName: ['BeyondLogik', 'Beyond Logik'],
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/insights?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function articleLd(a: { title: string; description: string; path: string; image?: string; datePublished: string; dateModified?: string; author: string; topic?: string; tags?: string[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.title.slice(0, 110),
    description: a.description,
    mainEntityOfPage: { '@type': 'WebPage', '@id': abs(a.path) },
    url: abs(a.path),
    ...(a.image ? { image: [abs(a.image)] } : {}),
    datePublished: a.datePublished,
    dateModified: a.dateModified || a.datePublished,
    author: a.author && a.author !== SITE_NAME && !/team/i.test(a.author) ? { '@type': 'Person', name: a.author } : { '@id': ORG_ID, '@type': 'Organization', name: SITE_NAME },
    publisher: { '@id': ORG_ID, '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: abs('/img/logo-mark-168.webp') } },
    ...(a.topic ? { articleSection: a.topic } : {}),
    ...(a.tags?.length ? { keywords: a.tags.join(', ') } : {}),
    inLanguage: 'en-IN',
  };
}

/** <script type="application/ld+json"> content, safe to inline (no "</script>" can close it early) */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
