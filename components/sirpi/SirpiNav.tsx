'use client';
import { useEffect, useRef } from 'react';
import './sirpi-nav.css';

/**
 * The top navigation of the other pages (components/outcrowd/shared/SiteNav.tsx), on /studio.
 * Same markup and Webflow classes; the behaviour that the Webflow runtime and the inline nav scripts provide there
 * (public/outcrowd/js/inline/nav-*.js, burger-logo-*.js) is done here, because /studio doesn't load that runtime
 * (it has its own scroll film). Differences: the glass colour follows the brightness of what is behind the bar
 * (there are no [section-color] marks on this page), and Sirpi is the current page.
 */
const links = [
  { href: '/products', label: 'Products' },
  { href: '/services', label: 'Services' },
  { href: '/insights', label: 'Insights' },
  { href: '/about-us', label: 'About us' },
  { href: '/studio', label: 'Sirpi' },
];
const CURRENT = '/studio';

export default function SirpiNav() {
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const $ = <T extends HTMLElement = HTMLElement>(sel: string) => header.querySelector(sel) as T;
    const wrapper = $('.header-wrapper');
    const nav = $('.nav-new');
    const linkWrap = $('.nav-link-wrap');
    const btnWrap = $('.header-btn-wrap');
    const greyBtn = $('.nav_link-c.contact.grey');
    const greyTxt = $('.nav_link-c.contact.grey .btn-text');
    const hoverTxt = header.querySelectorAll<HTMLElement>('.nav-new .footer-nav-link.hover');
    const logoWhite = $('.logo-white');
    const logoBlack = $('.logo-black');
    const burger = $('.burger-wrap');
    const [line1, line2] = Array.from(header.querySelectorAll<HTMLElement>('.burger-line'));
    const offs: (() => void)[] = [];
    const on = (t: EventTarget, ev: string, fn: EventListener, opt?: AddEventListenerOptions) => {
      t.addEventListener(ev, fn, opt);
      offs.push(() => t.removeEventListener(ev, fn, opt));
    };
    // remembered (and updated on resize): reading the width on every scroll event forces the page to be re-measured
    let isPhone = window.innerWidth <= 767;
    const phone = () => isPhone;
    let open = false;

    /* logo: the Lottie "B" mark, played once on hover (Webflow's PLUGIN_LOTTIE_EFFECT on mouse over) */
    let alive = true;
    const anims: { destroy: () => void; goToAndPlay: (v: number, f?: boolean) => void }[] = [];
    import('lottie-web').then(({ default: lottie }) => {
      if (!alive) return;
      for (const el of [logoWhite, logoBlack]) {
        const a = lottie.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, path: '/brand/beyondlogik-logo.json' });
        anims.push(a);
        on(el.parentElement!, 'mouseenter', () => a.goToAndPlay(0, true));
      }
    });

    /* buttons: the orange "explode" circle follows the cursor (nav-button-explode-*.js) */
    header.querySelectorAll<HTMLElement>('.nav_link-c').forEach((btn) => {
      const explode = btn.querySelector<HTMLElement>('.explode');
      const txt = btn.querySelector<HTMLElement>('.btn-text');
      if (!explode || !txt) return;
      on(btn, 'mousemove', ((e: MouseEvent) => {
        const r = btn.getBoundingClientRect();
        explode.style.left = `${e.clientX - r.left}px`;
        explode.style.top = `${e.clientY - r.top}px`;
        explode.style.transform = 'scale(50)';
        txt.style.color = 'white';
      }) as EventListener);
      on(btn, 'mouseleave', () => {
        explode.style.transform = 'scale(.1)';
        txt.style.color = '';
      });
    });

    /* theme: dark glass over dark areas, light glass over light ones (nav-theme-*.js) */
    const lum = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const v = m[1].split(/[ ,/]+/).map(parseFloat);
      return { l: (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255, a: v.length > 3 ? v[3] : 1 };
    };
    const pixelLum = (el: HTMLCanvasElement | HTMLVideoElement | HTMLImageElement, x: number, y: number) => {
      try {
        const r = el.getBoundingClientRect();
        let src: CanvasImageSource = el, sx: number, sy: number;
        if (el instanceof HTMLCanvasElement) {
          sx = ((x - r.left) * el.width) / r.width;
          sy = ((y - r.top) * el.height) / r.height;
        } else {
          const w = el instanceof HTMLVideoElement ? el.videoWidth : el.naturalWidth;
          const h = el instanceof HTMLVideoElement ? el.videoHeight : el.naturalHeight;
          if (!w || !h) return null;
          const fit = getComputedStyle(el).objectFit;
          const sc = fit === 'contain' ? Math.min(r.width / w, r.height / h) : fit === 'fill' ? NaN : Math.max(r.width / w, r.height / h);
          sx = Number.isNaN(sc) ? ((x - r.left) * w) / r.width : (x - (r.left + (r.width - w * sc) / 2)) / sc;
          sy = Number.isNaN(sc) ? ((y - r.top) * h) / r.height : (y - (r.top + (r.height - h * sc) / 2)) / sc;
          src = el;
        }
        probeCtx.clearRect(0, 0, 1, 1);
        probeCtx.drawImage(src, Math.max(0, sx), Math.max(0, sy), 1, 1, 0, 0, 1, 1);
        const d = probeCtx.getImageData(0, 0, 1, 1).data;
        if (d[3] < 150) return null; // transparent here (an overlay canvas): look further down
        return (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
      } catch {
        return null;
      }
    };
    const probe = document.createElement('canvas');
    probe.width = probe.height = 1;
    const probeCtx = probe.getContext('2d', { willReadFrequently: true })!;
    const darkAt = (x: number, y: number) => {
      // over the Sirpi film, the film says how bright it is there (no hit-testing of the whole page)
      const filmAt = (window as unknown as { __spFilmAt?: (x: number, y: number) => number | null }).__spFilmAt;
      const f = filmAt ? filmAt(x, y) : null;
      if (f !== null) return f < 0.45;
      for (const el of document.elementsFromPoint(x, y)) {
        if (header.contains(el)) continue;
        if (el instanceof HTMLCanvasElement || el instanceof HTMLVideoElement || el instanceof HTMLImageElement) {
          const l = pixelLum(el, x, y);
          if (l !== null) return l < 0.45;
          continue;
        }
        const bg = lum(getComputedStyle(el).backgroundColor);
        if (bg && bg.a > 0.6) return bg.l < 0.4;
      }
      // the film canvas ignores the pointer (so elementsFromPoint skips it). The film reports its brightness from the
      // frame's own pixels (lib/sirpi/film.ts): reading pixels back from its canvas would stall every scroll on phones
      const film = document.getElementById('sp-filmCanvas') as HTMLCanvasElement | null;
      if (film && film.getBoundingClientRect().height) {
        const fromFilm = (window as unknown as { __spFilmLum?: (x: number, y: number) => number | null }).__spFilmLum;
        const l = fromFilm ? fromFilm(x, y) : pixelLum(film, x, y);
        if (l !== null) return l < 0.45;
      }
      return false;
    };
    let dark: boolean | null = null;
    const applyTheme = () => {
      if (open) return;
      const r = nav.getBoundingClientRect();
      const y = (phone() ? wrapper.getBoundingClientRect() : r).top + 20;
      const xs = phone() ? [window.innerWidth * 0.25, window.innerWidth * 0.75] : [r.left + r.width * 0.2, r.left + r.width * 0.5, r.left + r.width * 0.8];
      const d = xs.filter((x) => darkAt(x, y)).length * 2 > xs.length;
      if (d === dark) return;
      dark = d;
      if (!phone()) nav.style.backgroundColor = d ? 'rgba(25, 25, 25, 0.82)' : 'rgba(250, 250, 250, 0.88)'; // more solid than the other pages: the film behind can be dark and busy
      else nav.style.backgroundColor = '';
      logoWhite.style.opacity = d ? '1' : '0';
      logoWhite.style.zIndex = d ? '3' : '2';
      logoBlack.style.opacity = d ? '0' : '1';
      logoBlack.style.zIndex = d ? '2' : '3';
      wrapper.classList.toggle('bl-light', !d);
      header.dataset.tone = d ? 'dark' : 'light';
      greyBtn.style.backgroundColor = d ? '#404040' : '#E5E5E5';
      greyTxt.style.color = d ? '#fff' : '#080808';
      hoverTxt.forEach((el) => (el.style.color = d ? '#fff' : '#080808'));
    };

    /* collapse: scrolling down folds the links away and shows "Book a demo"; scrolling up brings them back (nav-collapse-*.js) */
    let lastY = window.scrollY;
    const collapse = () => {
      if (isPhone) return; // phones have no links to fold away
      const y = window.scrollY;
      if (!open && y !== lastY) {
        const down = y > lastY && y > 0;
        btnWrap.style.transition = 'width 0.7s ease';
        btnWrap.style.width = down ? '16rem' : '7rem';
        linkWrap.style.transition = 'transform 0.7s ease, width 0.7s ease, opacity 0.7s ease';
        linkWrap.style.transform = down ? 'scale(0.6)' : 'scale(1)';
        linkWrap.style.width = down ? '0rem' : '28rem';
        linkWrap.style.opacity = down ? '0' : '1';
        nav.style.transition = 'width 0.7s ease, background-color 0.3s ease';
        nav.style.width = down ? '24rem' : 'calc(41.25rem + var(--bl-nav-extra))';
        greyBtn.style.transition = 'transform 0.7s ease, opacity 0.7s ease, background-color 0.3s';
        greyBtn.style.transform = down ? 'scale(1)' : 'scale(0.6)';
        greyBtn.style.opacity = down ? '1' : '0';
      }
      lastY = Math.max(0, y);
    };

    /* burger (phones): the bar opens into a full-screen dark menu */
    const setOpen = (v: boolean) => {
      open = v;
      header.dataset.open = String(v);
      burger.setAttribute('aria-expanded', String(v));
      burger.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
      wrapper.style.transition = 'height 0.5s ease, background-color 0.5s ease';
      wrapper.style.height = v ? '100vh' : '';
      wrapper.style.width = v ? '100vw' : '';
      wrapper.style.backgroundColor = v ? '#080808' : '';
      const t = 'transform 0.4s ease';
      line1.style.transition = line2.style.transition = t;
      line1.style.transform = v ? 'translate3d(-0.5rem, 0.3rem, 0) rotate(45deg)' : '';
      line2.style.transform = v ? 'translate3d(-0.5rem, -0.3rem, 0) rotate(-45deg)' : '';
      if (v) {
        logoWhite.style.opacity = '1';
        logoWhite.style.zIndex = '3';
        logoBlack.style.opacity = '0';
        logoBlack.style.zIndex = '2';
      } else {
        dark = null; // re-apply the theme for what is behind the bar now
        applyTheme();
      }
    };
    on(burger, 'click', () => setOpen(!open));
    on(burger, 'keydown', ((e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(!open);
      }
    }) as EventListener);
    header.querySelectorAll('.mob-menu a').forEach((a) => on(a, 'click', () => setOpen(false)));
    on(document, 'keydown', ((e: KeyboardEvent) => e.key === 'Escape' && open && setOpen(false)) as EventListener);

    const onResize = () => {
      isPhone = window.innerWidth <= 767;
      if (!phone() && open) setOpen(false);
      if (phone()) {
        for (const el of [btnWrap, linkWrap, nav, greyBtn]) el.removeAttribute('style');
      }
      dark = null;
      applyTheme();
    };
    // the theme check (hit-testing what is behind the bar) runs at most every 120 ms while scrolling, plus once at the end
    let themeT = 0, themeAt = 0;
    const themeSoon = () => {
      const wait = 120 - (performance.now() - themeAt);
      if (themeT) return;
      themeT = window.setTimeout(() => { themeT = 0; themeAt = performance.now(); applyTheme(); }, Math.max(0, wait));
    };
    on(window, 'scroll', () => {
      collapse();
      themeSoon();
    }, { passive: true });
    on(window, 'resize', onResize);
    applyTheme();
    const iv = window.setInterval(applyTheme, 250); // the film keeps moving after the scroll stops

    return () => {
      alive = false;
      offs.forEach((f) => f());
      anims.forEach((a) => a.destroy());
      window.clearInterval(iv);
      window.clearTimeout(themeT);
    };
  }, []);

  return (
    <header ref={headerRef} className="header-new bl-ocnav" data-tone="light" data-open="false">
      <div className="header-wrapper">
        <nav className="nav-new" aria-label="Main">
          <a href="/" className="logo-nav w-inline-block" aria-label="Beyondlogik – home">
            <div className="logo-white" />
            <div className="logo-black" />
          </a>
          <div className="nav-link-wrap nav-menu">
            {links.map((l) => (
              <a key={l.href} href={l.href} className={`footer-link w-inline-block${l.href === CURRENT ? ' w--current' : ''}`} aria-current={l.href === CURRENT ? 'page' : undefined}>
                <div className="footer-flip-hover">
                  <div className="footer-nav-link nav">{l.label}</div>
                  <div className="footer-nav-link hover" aria-hidden="true">{l.label}</div>
                </div>
              </a>
            ))}
          </div>
          <div className="header-btn-wrap">
            <a href="/contact-us" className="nav_link-c contact grey" tabIndex={-1}>
              <div className="btn-text opacity-90">Book a demo</div>
              <div className="explode violet" />
            </a>
            <a href="/contact-us" className="nav_link-c contact w-inline-block">
              <div className="btn-text opacity-90">Contact</div>
              <div className="explode violet" />
            </a>
          </div>
          <div className="burger-wrap" role="button" tabIndex={0} aria-label="Open menu" aria-expanded="false">
            <div className="burger-line first" />
            <div className="burger-line second" />
          </div>
        </nav>
        <div className="mob-menu">
          <div className="zero-block" />
          <div className="mob-nav-block">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="mob-nav-link" aria-current={l.href === CURRENT ? 'page' : undefined}>{l.label}</a>
            ))}
          </div>
          <div className="mob-social-block">
            <a href="mailto:info@beyondlogik.com" className="mail-link">info@beyondlogik.com</a>
            <div className="social-link-list">
              <a href="https://www.instagram.com/beyond.logik/" target="_blank" rel="noopener noreferrer" aria-label="Beyondlogik on Instagram" className="social-footer-wrap w-inline-block">
                <div className="social-footer">
                  <img src="/outcrowd/svg/66a6043f_ph_instagram-logo-fill.svg" loading="lazy" alt="Instagram" className="icon-footer set-2" />
                  <div className="explode _400" />
                </div>
              </a>
              <a href="https://www.linkedin.com/company/beyondlogik/" target="_blank" rel="noopener noreferrer" aria-label="Beyondlogik on LinkedIn" className="social-footer-wrap w-inline-block">
                <div className="social-footer">
                  <img src="/outcrowd/svg/66a6043f_Vector-1.svg" loading="lazy" alt="LinkedIn" className="icon-footer set-3" />
                  <div className="explode _400" />
                </div>
              </a>
            </div>
            <a href="/contact-us" className="nav_link-c contact mob w-inline-block">
              <div className="btn-text opacity-90">Contact</div>
              <div className="explode violet" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
