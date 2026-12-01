import type { Metadata } from 'next';
import type { OcPageData } from './types';
import { pageMeta } from '@/lib/seo';

/** A main-site page's <title>/<meta>: its own canonical address (`path`), social previews and, where given, a title and
 *  description that replace the template's (`override`). See lib/seo.ts. */
export function pageMetadata(m: OcPageData['meta'] & { path?: string }, override: { title?: string; description?: string } = {}): Metadata {
  const title = override.title || m.title, description = override.description || m.description || '';
  const base = pageMeta({ title, description, path: m.path || '/', image: m.ogImage || undefined });
  return {
    ...base,
    openGraph: { ...base.openGraph, title: override.title || m.ogTitle || title, description: override.description || m.ogDescription || description },
    twitter: { ...base.twitter, title: override.title || m.ogTitle || title, description: override.description || m.ogDescription || description },
  };
}
