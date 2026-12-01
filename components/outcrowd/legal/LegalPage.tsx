// The frame of the main site's legal pages (/terms, /privacy-policy, /cookie-policy, /accessibility): the site's nav,
// footer and privacy note around a readable document with a table of contents. Content: each page in app/(outcrowd).
import type { ReactNode } from 'react';
import OutcrowdRuntime from '@/components/outcrowd/Runtime';
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { data } from '@/components/outcrowd/blog/data';
import GlobalStyles from '@/components/outcrowd/shared/GlobalStyles';
import SiteNav from '@/components/outcrowd/shared/SiteNav';
import Footer from '@/components/outcrowd/shared/Footer';
import Cookies from '@/components/outcrowd/shared/Cookies';
import { pageMetadata } from '@/components/outcrowd/metadata';
import JsonLd from '@/components/JsonLd';
import { webPageLd } from '@/lib/seo';
import TocLinks from './TocLinks';
import './legal.css';

export const LEGAL_PAGES = [
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/privacy-policy', label: 'Privacy Policy' },
  { href: '/cookie-policy', label: 'Cookie Policy' },
  { href: '/accessibility', label: 'Accessibility Statement' },
] as const;

export const legalMetadata = (title: string, description: string, path: string) =>
  pageMetadata({ ...data.meta, path, title: `${title} — Beyondlogik`, description, ogTitle: `${title} — Beyondlogik`, ogDescription: description });

export type Section = { id: string; title: string; body: ReactNode };

export default function LegalPage({ path, title, lead, updated, sections }: { path: string; title: string; lead: ReactNode; updated: string; sections: Section[] }) {
  return (
    <>
      <HeadStyles styles={data.headStyles} />
      <JsonLd data={webPageLd({ name: `${title} — Beyondlogik`, description: `The ${title} of beyondlogik.com.`, path })} />
      <div className="page-wrapper">
        <GlobalStyles />
        <SiteNav />
        <main className="main">
          <section section-color="white" className="section bl-legal">
            <div className="container is-big">
              <header className="bl-legal-head">
                <p className="bl-legal-kicker">Legal</p>
                <h1>{title}</h1>
                <div className="bl-legal-lead">{lead}</div>
                <p className="bl-legal-date">Last updated {updated}</p>
              </header>
              <div className="bl-legal-grid">
                <nav className="bl-legal-toc" aria-label="On this page">
                  <p>On this page</p>
                  <ol>{sections.map((s, i) => <li key={s.id}><a href={`#${s.id}`}><span>{i + 1}.</span>{s.title}</a></li>)}</ol>
                </nav>
                <article className="bl-legal-body">
                  {sections.map((s, i) => (
                    <section key={s.id} id={s.id}>
                      <h2 tabIndex={-1}><span>{i + 1}.</span> {s.title}</h2>
                      {s.body}
                    </section>
                  ))}
                </article>
              </div>
              <nav className="bl-legal-more" aria-label="Legal pages">
                {LEGAL_PAGES.map((p) => <a key={p.href} href={p.href} aria-current={p.href === path ? 'page' : undefined}>{p.label}</a>)}
                <a href="/studio/terms">Sirpi contest terms</a>
              </nav>
            </div>
          </section>
        </main>
        <Footer />
        <Cookies />
        <TocLinks />
      </div>
      <OutcrowdRuntime {...data.runtime} />
    </>
  );
}
