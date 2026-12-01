import { brand, nav, legal, contact, social, cta } from '@/lib/content';

function FLink({ href, children, main, external }: { href: string; children: React.ReactNode; main?: boolean; external?: boolean }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`footer-link ${main ? 'main ' : ''}w-inline-block`}>
      <div className="footer-flip-hover">
        <div className={`footer-nav-link${main ? ' white' : ''}`}>{children}</div>
        <div className="footer-nav-link hover">{children}</div>
      </div>
    </a>
  );
}

type Social = { instagram?: string; x?: string; linkedin?: string; youtube?: string };

/**
 * The site footer. Pages with their own contact details (Sirpi: lib/content.ts sirpiContact) pass `phone` and/or
 * `socials`; everything else shows Beyondlogik's.
 */
export default function Footer({ base = '', phone, socials, extraLegal = [] }: { base?: string; phone?: { label: string; href: string }; socials?: Social; extraLegal?: { label: string; href: string }[] }) {
  const h = (x: string) => (x.startsWith('#') ? base + x : x); // in-page links get a '/' base on other pages
  const links: Social = socials || social;
  const tel = phone || { label: contact.phone, href: contact.phoneHref };
  const icons = [
    { href: links.instagram, src: '/svg/social-instagram.svg', set: 'set-2', label: 'Instagram' },
    { href: links.youtube, src: '/svg/social-youtube.svg', set: 'set-2', label: 'YouTube' },
    { href: links.x, src: '/svg/social-x.svg', set: 'set-1', label: 'X' },
    { href: links.linkedin, src: '/svg/social-linkedin.svg', set: 'set-3', label: 'LinkedIn' },
  ].filter((i) => i.href); // accounts without a link are not shown
  return (
    <footer section-color="white" className="footer">
      <div className="container is-footer">
        <div className="footer-main">
          <div className="nav-block">
            <div className="footer-col">
              <div className="footer-secondary-link-list">
                <FLink href="/" main>Navigate</FLink>
                {nav.map((l) => <FLink key={l.href} href={h(l.href)}>{l.label}</FLink>)}
                <FLink href={h(cta.href)}>{cta.primary}</FLink>
              </div>
            </div>
            <div className="footer-col">
              <div className="footer-secondary-link-list">
                <FLink href="/terms" main>Legal</FLink>
                {[...legal, ...extraLegal].map((l) => <FLink key={l.label} href={l.href}>{l.label}</FLink>)}
              </div>
            </div>
            <div id="contact" className="footer-col">
              <div className="footer-secondary-link-list">
                <FLink href="/contact-us" main>Contact</FLink>
                <FLink href={tel.href}>{tel.label}</FLink>
              </div>
            </div>
          </div>
          <div className="links-block">
            <a href={`mailto:${contact.email}`} className="email-link">{contact.email}</a>
            <div className="social-link-list is-footer">
              {icons.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="social-footer-wrap w-inline-block">
                  <div className="social-footer">
                    <img src={s.src} loading="lazy" alt="" className={`icon-footer ${s.set}`} />
                    <div className="explode _400" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="footer-bot">
          <div className="copy max-w-14">{`© ${brand.year} ${brand.name}. All rights reserved.`}</div>
        </div>
      </div>
    </footer>
  );
}
