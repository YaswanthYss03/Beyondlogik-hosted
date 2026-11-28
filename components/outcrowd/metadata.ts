import type { Metadata } from 'next';
import type { OcPageData } from './types';

/** Per-page <title>/<meta> exactly as on the original page. */
export function pageMetadata(m: OcPageData['meta']): Metadata {
  const images = m.ogImage ? [m.ogImage] : undefined;
  return {
    title: m.title,
    description: m.description,
    openGraph: { title: m.ogTitle || m.title, description: m.ogDescription || m.description, images, type: 'website' },
    twitter: { card: 'summary_large_image', title: m.ogTitle || m.title, description: m.ogDescription || m.description, images },
  };
}
