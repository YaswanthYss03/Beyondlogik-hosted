/**
 * Search engine basics shared by every page: the site's address, per-page metadata (canonical URL, Open Graph, Twitter
 * card), and structured data (JSON-LD) that tells search engines who Beyondlogik is: the organisation behind the
 * website, its logo, offices and official profiles. Brand searches ("beyondlogik", "beyond logik") are answered from these.
 */
import type { Metadata } from 'next';
import { contact, social, sirpiContact } from '@/lib/content';
import { hasMarkdown, mdPath } from './agent-paths';

/** the public address. Production must set SITE_URL=https://www.beyondlogik.com (render.yaml); this is the default too */
export const SITE_URL = (process.env.SITE_URL || 'https://www.beyondlogik.com').replace(/\/$/, '');
export const SITE_NAME = 'Beyondlogik';
export const DEFAULT_OG = '/brand/og-beyondlogik.png';
/** the tab and search-result icon: the B mark, square, in formats Google accepts (it ignores WebP) */
export const ICONS: Metadata['icons'] = {
  icon: [
    { url: '/favicon.ico', sizes: '48x48' },
    { url: '/brand/icon-96.png', type: 'image/png', sizes: '96x96' },
    { url: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
  ],
  apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
};
const LOGO = { '@type': 'ImageObject', url: '/brand/icon-192.png', width: 192, height: 192 };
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
    // the page's Markdown version for AI agents (lib/agent-paths.ts, served by app/md)
    alternates: { canonical: path, ...(!noindex && hasMarkdown(path) ? { types: { 'text/markdown': mdPath(path) } } : {}) },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: 'en_IN', type, images },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

// ── structured data ──
export const ORG_ID = `${SITE_URL}/#organization`;
export const SITE_ID = `${SITE_URL}/#website`;
export const SIRPI_ID = `${SITE_URL}/sirpi#sirpi`;

/** Beyondlogik: name (and how people may type it), logo, offices, contact and official profiles */
export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    alternateName: ['BeyondLogik', 'Beyond Logik'],
    url: SITE_URL + '/',
    logo: { ...LOGO, url: abs(LOGO.url) },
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
      '@id': SIRPI_ID,
      name: 'Sirpi',
      alternateName: 'Sirpi Studio',
      url: abs('/sirpi'),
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
    alternateName: ['BeyondLogik', 'Beyond Logik', 'beyondlogik.com'],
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
    publisher: { '@id': ORG_ID, '@type': 'Organization', name: SITE_NAME, logo: { ...LOGO, url: abs(LOGO.url) } },
    ...(a.topic ? { articleSection: a.topic } : {}),
    ...(a.tags?.length ? { keywords: a.tags.join(', ') } : {}),
    inLanguage: 'en-IN',
  };
}

// ── page types: what each page is, and what it is about ──
type PageType = 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage' | 'FAQPage';
/** the page itself, linked to the website and the organisation; `extra` adds mainEntity, about, breadcrumb … */
export function webPageLd(p: { type?: PageType | PageType[]; name: string; description: string; path: string; extra?: Record<string, unknown> }) {
  return {
    '@context': 'https://schema.org',
    '@type': p.type || 'WebPage',
    '@id': abs(p.path) + '#webpage',
    url: abs(p.path),
    name: p.name,
    description: p.description,
    isPartOf: { '@id': SITE_ID },
    about: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    ...p.extra,
  };
}

/** questions and answers shown on the page (mark them up on one page only: the home page) */
export function faqLd(faq: readonly { q: string; a: string }[], path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': abs(path) + '#faq',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

/** the products, as software applications made by Beyondlogik (no prices or ratings: sold on request) */
export function productsLd(products: readonly { name: string; text: string; tags: readonly string[]; img: string }[]) {
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': abs('/products') + '#products',
    name: 'Beyondlogik products',
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'SoftwareApplication',
        '@id': abs('/products#' + slug(p.name)),
        name: p.name,
        description: p.text,
        url: abs('/products#' + slug(p.name)),
        image: abs(p.img),
        applicationCategory: 'BusinessApplication',
        keywords: p.tags.join(', '),
        creator: { '@id': ORG_ID },
        publisher: { '@id': ORG_ID },
      },
    })),
  };
}

/** the services, each with what it covers */
export function servicesLd(services: readonly { name: string; path: string; serviceType: string; description: string; groups: readonly { name: string; items: readonly string[] }[] }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': abs('/services') + '#services',
    name: 'Beyondlogik services',
    numberOfItems: services.length,
    itemListElement: services.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Service',
        name: s.name,
        serviceType: s.serviceType,
        description: s.description,
        url: abs(s.path),
        provider: { '@id': ORG_ID },
        areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: s.name,
          itemListElement: s.groups.map((g) => ({
            '@type': 'OfferCatalog',
            name: g.name,
            itemListElement: g.items.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x } })),
          })),
        },
      },
    })),
  };
}

/** <script type="application/ld+json"> content, safe to inline (no "</script>" can close it early) */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
