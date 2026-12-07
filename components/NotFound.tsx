/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages */
// The site's 404 page. Used by app/global-not-found.tsx (any unknown address) and by the not-found files of the pages
// that can be asked for something missing (an Insights article, a Sirpi problem). Plain links: every page loads fresh.
import NotFoundPlay from './not-found/NotFoundPlay';
import './not-found.css';

const PLACES = [
  ['/products', 'Products', 'What we have built'],
  ['/services', 'Services', 'What we can build with you'],
  ['/insights', 'Insights', 'Our writing on technology'],
  ['/sirpi', 'Sirpi', 'Our studio and its prize'],
  ['/about-us', 'About us', 'Who and where we are'],
] as const;

type Props = { title?: string; text?: string; action?: { href: string; label: string } };

const FOUR = 'M70 146V16L16 104H102';

export default function NotFound({
  title = 'This page doesn’t exist.',
  text = 'The address may be mistyped, or the page has moved.',
  action = { href: '/', label: 'Go to the home page' },
}: Props) {
  return (
    <div className="bl-404">
      <header className="bl-404__bar">
        <a href="/" className="bl-404__brand">
          <img src="/img/logo-wordmark.webp" alt="Beyondlogik home" />
        </a>
        <a href="/contact-us" className="bl-404__btn bl-404__btn--accent">Contact</a>
      </header>
      <main className="bl-404__main">
        <div className="bl-404__stage">
          <div className="bl-404__intro">
            {/* 404, with a zero that watches the pointer */}
            <svg className="bl-404__code" viewBox="0 0 400 160" aria-hidden="true">
              <g className="bl-404__digit"><path d={FOUR} /></g>
              <g className="bl-404__digit">
                <g className="bl-404__eye">
                  <ellipse cx="200" cy="80" rx="52" ry="65" />
                  <g className="bl-404__pupil">
                    <g className="bl-404__blink">
                      <circle cx="200" cy="80" r="15" />
                      <circle className="bl-404__glint" cx="205" cy="74" r="4.5" />
                    </g>
                  </g>
                </g>
              </g>
              <g className="bl-404__digit"><path d={FOUR} transform="translate(290)" /></g>
            </svg>
            <h1 className="bl-404__title">{title}</h1>
            <p className="bl-404__text">{text}</p>
            <a href={action.href} className="bl-404__btn bl-404__btn--ink">{action.label}</a>
          </div>
          <NotFoundPlay action={action} />
        </div>
        <nav className="bl-404__places" aria-label="Main pages">
          <ul>
            {PLACES.map(([href, name, about]) => (
              <li key={href}>
                <a href={href}>
                  <span className="bl-404__name">{name}</span>
                  <span className="bl-404__about">{about}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
