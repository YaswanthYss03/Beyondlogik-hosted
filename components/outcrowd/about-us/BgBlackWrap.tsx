/* eslint-disable */
// /about-us
// Generated from the original outcrowd.io markup (tools/outcrowd-replica/generate.mjs): classes, data-w-id anchors used by the
// Webflow interaction engine and initial inline styles are kept exactly.
import fs from 'fs';
import path from 'path';

/** "Our studio is a place for curious minds": a 3 × 3 block of nine cards, every card a different size. Three columns of
 *  different widths; in each, three cards of different heights that add up to the same total, so the block is a clean
 *  rectangle. Sizes are in rem (1rem = 1vw on desktop). The posters are square: each sits in a card within ~5 % of square,
 *  and trimmed only on a side where it has no text. The film is the centre card (5). Reading order: 1 2 3 / 4 5 6 / 7 8 9. */
const ninth = fs.existsSync(path.join(process.cwd(), 'public/img/aboutus9.jpg')) ? '/img/aboutus9.jpg' : '/video/hero-graph-poster.webp';
type Card = { h: number; src?: string; video?: string; alt: string };
const OFFICE_COLS: { w: number; cards: Card[] }[] = [
  { w: 24.5, cards: [
    { h: 26.5, src: '/img/aboutus1.jpg', alt: 'Time to escape the old way of working' }, //            1  (sides trimmed)
    { h: 22.5, src: '/img/aboutus7.jpg', alt: 'Faster = Better: fix your website speed' }, //            4
    { h: 26, src: '/img/aboutus6.jpg', alt: 'We make it easy: a payments app on a phone' }, //          7  (sides trimmed)
  ] },
  { w: 30, cards: [
    { h: 27, src: '/img/aboutus2.jpg', alt: 'Let us speed up your business' }, //                        2
    { h: 20.5, video: '/img/aboutus5.mp4', alt: 'Beyondlogik studio film' }, //                          5
    { h: 27.5, src: '/img/aboutus8.jpg', alt: 'Where clarity meets creativity' }, //                     8
  ] },
  { w: 26.5, cards: [
    { h: 23.5, src: '/img/aboutus4.jpg', alt: 'A hand reaching for a glowing light' }, //                3
    { h: 27, src: '/img/aboutus3.jpg', alt: 'A calculator reading: a serious website upgrade' }, //      6  (~square)
    { h: 24.5, src: ninth, alt: '' }, //                                                                 9
  ] },
];
const ALT = Object.fromEntries(OFFICE_COLS.flatMap((c) => c.cards).map((c) => [c.src || c.video, c.alt]));
/** phones: four photos in a 2 × 2 grid, the film across the full width, then the other four photos (2 × 2) */
const MOBILE: { src?: string; video?: string; alt: string }[] = [
  ...['/img/aboutus1.jpg', '/img/aboutus2.jpg', '/img/aboutus6.jpg', '/img/aboutus8.jpg'].map((src) => ({ src, alt: ALT[src] })),
  { video: '/img/aboutus5.mp4', alt: ALT['/img/aboutus5.mp4'] },
  ...['/img/aboutus7.jpg', '/img/aboutus4.jpg', '/img/aboutus3.jpg', ninth].map((src) => ({ src, alt: ALT[src] })),
];

export default function BgBlackWrap() {
  return (
    <>
    <div section-color="black" className="bg-black-wrap">
      <section id="mission" data-w-id="5c847b91-7380-fef8-2822-e0566817e79b" className="section is-mission">
        <div className="container">
          <div className="section-tag">Our mission</div>
          <div animate-3="" className="mission-text">We create technology that makes a meaningful difference, turning ambitious ideas into practical innovations that people use every day.</div>
        </div>
        <div className="shadow vertical small-2" />
      </section>
      <section id="values" className="section bg-dark">
        <div className="container-2 is-full">
          <div id="aboutHeightSection" data-w-id="68aca963-cbdb-f57e-95d9-d192b9868ab2" className="about-height-2">
            <div className="about-height-2-sticky">
              <div className="about-sticky-wrap">
                <div className="section-tag">Our values</div>
                <div className="text-vawes">
                  <div className="values-cards">
                    <div className="value-card set-1">
                      <div className="value-card-text">{"Curious & bold"}</div>
                    </div>
                    <div className="value-card set-2">
                      <div className="value-card-text">{"Learn by doing"}</div>
                    </div>
                    <div className="value-card set-3">
                      <div className="value-card-text">{"Real problems first"}</div>
                    </div>
                    <div className="value-card set-4">
                      <div className="value-card-text">{"Better together"}</div>
                    </div>
                  </div>
                </div>
                <div className="bot-text-wrap">
                  <div className="bot-text-wrapper">
                    <div className="bot-text set-1">We ask why, question the obvious and try what has not been tried yet.</div>
                    <div className="bot-text set-2">Practical knowledge over theory: we build, test, learn and improve.</div>
                    <div className="bot-text set-3">Every product starts with real people and the problem they live with.</div>
                    <div className="bot-text set4">With clients, institutions and students, our best work is built in collaboration.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="section is-office">
        <div className="container">
          <div className="heading-block-office">
            <h3 className="heading-office">
              Our studio is a place for
              <span className="heading-bg-orange">curious</span>
              {" "}
              <span className="heading-bg-violet">minds.</span>
            </h3>
          </div>
          <div className="office-img-wrap bl-office">
            {OFFICE_COLS.map((col, ci) => (
              <div className="bl-office-col" key={ci} style={{ width: `${col.w}rem` }}>
                {col.cards.map((c, i) =>
                  c.video ? (
                    <div className="bl-card bl-video" key={i} style={{ height: `${c.h}rem` }}>
                      <video src={c.video} autoPlay muted loop playsInline preload="metadata" aria-label={c.alt} />
                    </div>
                  ) : (
                    <div className="bl-card" key={i} role="img" aria-label={c.alt} style={{ height: `${c.h}rem`, backgroundImage: `url(${c.src})` }} />
                  ),
                )}
              </div>
            ))}
          </div>
          <div className="office-img-wrap-mob">
            {MOBILE.map((c, i) =>
              c.video ? (
                <video key={i} src={c.video} autoPlay muted loop playsInline preload="metadata" aria-label={c.alt} className="third-img bl-video" />
              ) : (
                <img key={i} src={c.src} loading="lazy" alt={c.alt} className="bl-mob-photo" />
              ),
            )}
          </div>
          <div className="custom-cursor-4" />
        </div>
      </section>
      <section className="section black pointer">
        <div className="container is-about-2">
          <div data-w-id="72de45cf-e4d9-e5e2-2d5f-cf6a3744e38b" className="heaight-about-3">
            <div className="about-3-sticky">
              <div className="the-story">The story of Beyondlogik</div>
              <div className="text--img-sticky-wrap">
                <div id="imageContainer" className="text--img-sticky-block">
                  <div className="text-sticky-block _1">
                    <div className="year-desc">We started in mid-2024 as a service company, designing and building software for clients across several nations.</div>
                    <div className="year">2024</div>
                  </div>
                  <div data-aspect-ratio="1.25" className="canvas-wrapper img1">
                    <img src="/img/about-2024.webp" loading="lazy" alt="Websites Beyondlogik built for clients in 2024: a clothing store, a tea brand, herbal cosmetics and a training campus" className="img-sticky-block _1" width="2000" height="1600" data-sized="" />
                  </div>
                  <div className="text-sticky-block _2">
                    <div className="year-desc">We began our product journey with Craveo, a seamless pre-ordering app for college canteens. Other products followed, one real problem at a time.</div>
                    <div className="year">2025</div>
                  </div>
                  <div data-aspect-ratio="1.5" className="canvas-wrapper img1-2">
                    <img src="/img/craveo.webp" loading="lazy" alt="Craveo: pre-order food at college and pick it up without waiting" className="img-sticky-block _2" width="1536" height="1024" data-sized="" />
                  </div>
                  <div className="text-sticky-block _4">
                    <div className="year">2026</div>
                    <div className="year-desc">We started building the Enterprise Intelligence System for colleges and collaborated with institutions on on-campus internships, bringing students into real product work.</div>
                  </div>
                  <div data-aspect-ratio="1.5" className="canvas-wrapper img1-3">
                    <img src="/img/beyondlogikeis.webp" loading="lazy" alt="The Beyondlogik EIS dashboard" className="img-sticky-block _3" width="1536" height="1024" data-sized="" />
                  </div>
                  <div className="text-sticky-block _3">
                    <div className="year">2027</div>
                    <div className="year-desc _2">Our next product is in the ideation stage right now. We are shaping it today, and it is planned to launch in 2027.</div>
                  </div>
                  <div data-aspect-ratio="1.5" className="canvas-wrapper img1-4">
                    <img src="/img/highway-hub.webp" loading="lazy" alt="Highway Hub: pre-order food from restaurants on your route" className="img-sticky-block _4" width="1536" height="1024" data-sized="" />
                  </div>
                </div>
                <div className="shadow-history-right" />
                <div className="shadow-history-left" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
    </>
  );
}
