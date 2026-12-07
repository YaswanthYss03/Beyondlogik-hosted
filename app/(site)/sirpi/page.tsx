import type { Metadata } from 'next';
import { pageMeta, SIRPI_ID } from '@/lib/seo';
import { PageLd } from '@/components/JsonLd';
import { Noto_Sans_Tamil, Noto_Sans_Devanagari, Noto_Sans_Telugu, Noto_Sans_Malayalam, Noto_Sans_Kannada, Noto_Sans_Bengali, Noto_Sans_Arabic } from 'next/font/google';
import { TAMIL_SIRPI_GLYPHS } from '@/lib/sirpi/tamil';
import { PROBLEM_MAX } from '@/lib/sirpi/limits';
import Footer from '@/components/Footer';
import SirpiMotion from '@/components/sirpi/SirpiMotion';
import SirpiNav from '@/components/sirpi/SirpiNav';
import ContestClock from '@/components/sirpi/ContestClock';
import PrizeCard from '@/components/sirpi/PrizeCard';
import { contact, sirpiFooter } from '@/lib/content';
import './studio.css';

export const metadata: Metadata = pageMeta({
  title: 'Sirpi Studio by Beyondlogik — the one who carves',
  description: 'Sirpi (சிற்பி, “the one who carves”) is the Beyondlogik studio: Yali, our own LLM; Muse; Saalai; small tools; and the monthly Stupid Problem Prize.',
  path: '/sirpi',
  image: '/brand/og-sirpi.png',
});

/* Scripts for the rotating "We are all Sirpi" word, the Tamil names and the Yali glyph field.
   next/font self-hosts them at build time, so visitors' browsers never contact Google. */
const tamil = Noto_Sans_Tamil({ subsets: ['tamil'], weight: 'variable', variable: '--sp-tamil', display: 'swap' });
const deva = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: 'variable', variable: '--sp-deva', display: 'swap', preload: false });
const telugu = Noto_Sans_Telugu({ subsets: ['telugu'], weight: 'variable', variable: '--sp-telugu', display: 'swap', preload: false });
const malayalam = Noto_Sans_Malayalam({ subsets: ['malayalam'], weight: 'variable', variable: '--sp-malayalam', display: 'swap', preload: false });
const kannada = Noto_Sans_Kannada({ subsets: ['kannada'], weight: 'variable', variable: '--sp-kannada', display: 'swap', preload: false });
const bengali = Noto_Sans_Bengali({ subsets: ['bengali'], weight: 'variable', variable: '--sp-bengali', display: 'swap', preload: false });
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--sp-arabic', display: 'swap', preload: false });
const fontVars = [tamil, deva, telugu, malayalam, kannada, bengali, arabic].map((f) => f.variable).join(' ');

/**
 * /sirpi — Sirpi, the Beyondlogik studio.
 * Layer 1: a 1185-frame film (parts 1–5) scrubbed by scroll, with story beats; it leaves faster than layer 2 arrives (parallax).
 * Layer 2: intro → products (image showcase) → signature pen → monthly contest → CTA.
 * Then the "We are all Sirpi" background layer is revealed, followed by the site footer.
 * Static markup lives here; all behaviour is in lib/sirpi (booted by SirpiMotion after hydration).
 */
export default function Page() {
  return (
    <>
    <PageLd meta={metadata} path="/sirpi" extra={{ about: { '@id': SIRPI_ID } }} />
    <SirpiNav />
    <div className={`bl-sirpi ${fontVars}`}>
      {/* the contest is far below the film: a way straight to it, until the form is reached (lib/sirpi/contest.ts) */}
      <a className="sp-fab" id="sp-fab" href="#sp-write">Post your problem <span aria-hidden="true">↓</span></a>
      {/* Loader */}
      <div className="sp-loader" id="sp-loader" aria-hidden="true">
        <div className="sp-loader__word">சிற்பி</div>
        <div className="sp-loader__bar"><span id="sp-loaderBar"></span></div>
        <div className="sp-loader__pct sp-mono"><span id="sp-loaderPct">0</span>% · carving</div>
      </div>

      {/* LAYER 1 — the film (scroll-scrubbed frames). Moves faster than layer 2. */}
      <div className="sp-film" id="sp-film" aria-hidden="true">
        <canvas id="sp-filmCanvas"></canvas>
        <div className="sp-film__vignette"></div>
      </div>

      {/* Hero scroll track: drives the frame sequence */}
      <section className="sp-hero" id="sp-top">
        <div className="sp-hero__sticky">
          <div className="sp-beat sp-beat--title" data-in="0" data-out="0.06">
            <p className="sp-eyebrow sp-mono">சிற்பி · (n.) the one who carves</p>
            <h1 className="sp-hero__word">Sirpi</h1>
            <p className="sp-hero__sub">A studio that carves solutions for the real world.</p>
          </div>

          {/* Story beats: data-in/out are fractions of the whole film.            Part boundaries: 1 → 0–.25 · 2 → .25–.49 · 3 → .49–.73 · 4 → .73–.97 · 5 → .97–1 */}
          <div className="sp-beat sp-beat--right" data-in="0.07" data-out="0.23">
            <p className="sp-eyebrow sp-mono">01 — stone</p>
            <h2>Every tool began with a <em>problem</em> someone refused to ignore.</h2>
          </div>

          <div className="sp-beat sp-beat--left" data-in="0.28" data-out="0.47">
            <p className="sp-eyebrow sp-mono">02 — wheel</p>
            <h2>The stone became an axe. The axe became a wheel. <em>The wheel moved the world.</em></h2>
          </div>

          <div className="sp-beat sp-beat--right" data-in="0.52" data-out="0.71">
            <p className="sp-eyebrow sp-mono">03 — machine</p>
            <h2>Gears, steam, the printing press — <em>and then, light.</em></h2>
          </div>

          <div className="sp-beat sp-beat--left" data-in="0.76" data-out="0.95">
            <p className="sp-eyebrow sp-mono">04 — silicon</p>
            <h2>Steel bridges. Silicon chips. <em>A ladder to the sky.</em></h2>
          </div>

          <div className="sp-beat sp-beat--center" data-in="0.985" data-out="1.06">
            <p className="sp-eyebrow sp-mono">05 — sky</p>
            <h2>Every era has its sculptors.<br /><em>This one is ours.</em></h2>
          </div>

        </div>
      </section>

      {/* LAYER 2 — content. Slides in beneath the film, slower. */}
      <main className="sp-layer2" id="sp-layer2">

        <section className="sp-intro">
          <p className="sp-eyebrow sp-mono">Studio · Est. in the real world</p>
          <h2 className="sp-intro__lead" data-speed="0.08">
            We don’t pick problems by industry.<br />
            We pick the ones that <em>keep people up at night</em> — then carve until they’re gone.
          </h2>
          <div className="sp-marquee" aria-hidden="true">
            <div className="sp-marquee__track">
              <span>Language</span><i>✦</i><span>Mobility</span><i>✦</i><span>Creativity</span><i>✦</i><span>Film</span><i>✦</i><span>Cities</span><i>✦</i><span>Learning</span><i>✦</i><span>Commerce</span><i>✦</i>
              <span>Language</span><i>✦</i><span>Mobility</span><i>✦</i><span>Creativity</span><i>✦</i><span>Film</span><i>✦</i><span>Cities</span><i>✦</i><span>Learning</span><i>✦</i><span>Commerce</span><i>✦</i>
            </div>
          </div>
        </section>

        {/* PRODUCTS — image-only showcase: hover, focus or tap a tile to open its detail tab */}
        <section className="sp-products" id="sp-work">
          <header className="sp-products__head">
            <p className="sp-eyebrow sp-mono">What we’re carving · 04 products · hover or tap a project</p>
            <h2>Things we’ve <em>carved.</em></h2>
          </header>

          <div className="sp-gallery">
            <article className="sp-show sp-show--a" data-speed="0.04">
              <button type="button" className="sp-show__hit" aria-expanded="false" aria-controls="sp-tab-yali" aria-label="Yali: show details" />
              <div className="sp-pvis sp-pvis--yali" aria-hidden="true">
                <div className="sp-glyphs" id="sp-glyphs"></div>
                <div className="sp-yali__mark">யாளி</div>
              </div>
              <span className="sp-show__n sp-mono" aria-hidden="true">01</span>
              <span className="sp-show__plus" aria-hidden="true" />
              <div className="sp-show__tab" id="sp-tab-yali" role="region" aria-label="Yali">
                <p className="sp-show__kind sp-mono">Our own LLM</p>
                <h3>Yali <span className="sp-native">யாளி</span></h3>
                <p className="sp-show__desc">Our own large language model, named after the guardian beast carved into every South Indian temple pillar. It thinks in the languages people actually speak, not only English.</p>
                <ul className="sp-tags sp-mono"><li>Multilingual</li><li>Built in-house</li><li>Private by default</li></ul>
              </div>
            </article>
            <article className="sp-show sp-show--b" data-speed="0.1">
              <button type="button" className="sp-show__hit" aria-expanded="false" aria-controls="sp-tab-muse" aria-label="Muse: show details" />
              <div className="sp-pvis sp-pvis--muse" aria-hidden="true">
                <span className="sp-orb sp-orb--a"></span><span className="sp-orb sp-orb--b"></span><span className="sp-orb sp-orb--c"></span>
                <p className="sp-muse__q" id="sp-museQ">“What if the moon<br />ran a bakery?”</p>
              </div>
              <span className="sp-show__n sp-mono" aria-hidden="true">02</span>
              <span className="sp-show__plus" aria-hidden="true" />
              <div className="sp-show__tab" id="sp-tab-muse" role="region" aria-label="Muse">
                <p className="sp-show__kind sp-mono">Creative companion</p>
                <h3>Muse</h3>
                <p className="sp-show__desc">Wonder on demand. Muse turns a half-formed spark into a story, a sketch or a song, and asks the questions that get you unstuck.</p>
                <ul className="sp-tags sp-mono"><li>Stories</li><li>Sketches</li><li>Sound</li></ul>
              </div>
            </article>
            <article className="sp-show sp-show--c" data-speed="0.07">
              <button type="button" className="sp-show__hit" aria-expanded="false" aria-controls="sp-tab-saalai" aria-label="Saalai: show details" />
              <div className="sp-pvis sp-pvis--saalai" aria-hidden="true">
                <svg className="sp-road" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice">
                <defs><linearGradient id="sp-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eef0f3"/><stop offset=".35" stopColor="#eef0f3" stopOpacity="0"/></linearGradient></defs>
                <path d="M170 0 L230 0 L400 500 L0 500 Z" className="sp-road__tar"/>
                <path d="M200 0 L200 500" className="sp-road__dash"/>
                <path d="M172 0 L4 500 M228 0 L396 500" className="sp-road__edge"/>
                <rect width="400" height="500" fill="url(#sp-fade)"/>
                </svg>
                <ul className="sp-stops sp-mono">
                <li><i className="sp-ic sp-ic--toll"></i><span>Toll plazas</span><b>with charges</b></li>
                <li><i className="sp-ic sp-ic--food"></i><span>Food stops</span><b>veg &amp; non-veg</b></li>
                <li><i className="sp-ic sp-ic--fuel"></i><span>Fuel &amp; EV chargers</span><b>on your route</b></li>
                <li><i className="sp-ic sp-ic--wc"></i><span>Clean restrooms</span><b>on your route</b></li>
                <li><i className="sp-ic sp-ic--med"></i><span>Hospitals</span><b>nearest first</b></li>
                </ul>
              </div>
              <span className="sp-show__n sp-mono" aria-hidden="true">03</span>
              <span className="sp-show__plus" aria-hidden="true" />
              <div className="sp-show__tab" id="sp-tab-saalai" role="region" aria-label="Saalai">
                <p className="sp-show__kind sp-mono">Highway companion</p>
                <h3>Saalai <span className="sp-native">சாலை</span></h3>
                <p className="sp-show__desc">See everything on the highway before you reach it: toll plazas and their charges, food stops worth stopping for, fuel and EV chargers, clean restrooms and hospitals, all along your route.</p>
                <ul className="sp-tags sp-mono"><li>Tolls</li><li>Food stops</li><li>Fuel · EV</li><li>Restrooms</li></ul>
              </div>
            </article>
            <article className="sp-show sp-show--d" data-speed="0.02">
              <button type="button" className="sp-show__hit" aria-expanded="false" aria-controls="sp-tab-tools" aria-label="The toolbox: show details" />
              <div className="sp-pvis sp-pvis--tools" aria-hidden="true">
                <div className="sp-tool sp-tool--unmark">
                <div className="sp-unmark__img">
                <svg className="sp-unmark__scene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice"><circle cx="290" cy="70" r="26" fill="#fe4a23" opacity=".9"/><path d="M0 200 L0 140 L70 90 L120 130 L190 70 L260 140 L320 105 L400 150 L400 200 Z" fill="#b8c0cc"/><path d="M0 200 L0 170 L90 135 L170 165 L250 140 L330 170 L400 160 L400 200 Z" fill="#8e98a6"/></svg>
                <span className="sp-unmark__spark">✦</span><span className="sp-unmark__scan"></span>
                <span className="sp-unmark__tag sp-mono">before / after</span>
                </div>
                <p className="sp-mono">Unmark · image &amp; video</p>
                </div>
                <div className="sp-tool sp-tool--hush">
                <div className="sp-hush__wave" id="sp-hushWave"></div>
                <p className="sp-mono">Hush · phone noise-cancel</p>
                </div>
              </div>
              <span className="sp-show__n sp-mono" aria-hidden="true">04</span>
              <span className="sp-show__plus" aria-hidden="true" />
              <div className="sp-show__tab" id="sp-tab-tools" role="region" aria-label="The toolbox">
                <p className="sp-show__kind sp-mono">Small tools</p>
                <h3>The toolbox</h3>
                <p className="sp-show__desc">Small, sharp tools for annoying everyday problems.</p>
                <ul className="sp-tools">
                <li><b>Unmark</b><span>Removes the Gemini logo from images and video, cleanly and without blurry patches.</span></li>
                <li><b>Hush</b><span>Turns your phone into a noise-cancelling shield for loud places.</span></li>
                <li><b>More soon</b><span>A new small tool whenever a small problem annoys us enough.</span></li>
                </ul>
              </div>
            </article>
          </div>
        </section>

        {/* SIGNATURE — the pen signs first, then it's yours */}
        <section className="sp-sign" id="sp-sign">
          <h2 className="sp-sign__title">Every fix we ship carries our
            <span className="sp-circled">signature.<svg viewBox="0 0 300 110" preserveAspectRatio="none"><path pathLength="1" d="M152 8 C 60 4, 6 26, 8 58 C 10 92, 96 104, 170 100 C 248 96, 296 76, 292 46 C 288 16, 210 2, 120 12"/></svg></span>
          </h2>
          <div className="sp-desk" id="sp-desk">
            <svg className="sp-desk__sig" id="sp-sig" viewBox="0 0 400 200"></svg>
            <div className="sp-cap" id="sp-cap">
              <svg viewBox="0 0 230 64"><rect x="8" y="10" width="20" height="30" rx="3" className="sp-pen__blue"/><rect x="18" y="47" width="150" height="9" rx="3" className="sp-pen__blue"/><rect x="28" y="2" width="200" height="46" rx="5" className="sp-pen__blue"/><path d="M218 9 V 41" className="sp-pen__rim"/><text x="88" y="20" className="sp-cap__txt" transform="rotate(-8 88 24)">SIGN</text><text x="88" y="31" className="sp-cap__txt" transform="rotate(-8 88 24)">YOUR</text><text x="88" y="42" className="sp-cap__txt" transform="rotate(-8 88 24)">WORK</text></svg>
            </div>
            <button className="sp-pen" id="sp-pen" type="button" aria-label="Pick up the pen and draw">
              <svg viewBox="0 0 520 64"><rect x="0" y="27" width="16" height="10" rx="2" className="sp-pen__nib"/><path d="M16 22 L64 16 L64 48 L16 42 Z" className="sp-pen__blue"/><rect x="64" y="10" width="20" height="44" rx="3" className="sp-pen__blue"/><rect x="84" y="5" width="400" height="54" rx="5" className="sp-pen__blue"/><rect x="484" y="10" width="26" height="44" rx="4" className="sp-pen__blue"/><path d="M96 16 H 470" className="sp-pen__hi"/></svg>
            </button>
            <p className="sp-desk__hint sp-mono" id="sp-deskHint">Click the pen. Sign it yourself.</p>
          </div>
        </section>

        {/* CONTEST — the monthly Stupid Problem Prize, set as a register: the month's masthead and countdown, the four
            rules, then the prize and the form (left) beside the latest winner, your ballot and the leaderboard (right).
            Phones: one column (prize, winner, leaderboard, form). Data and votes: /api/sirpi (MongoDB); sign-in: the
            site-wide Google sign-in; filled in by lib/sirpi/contest.ts. Full rules: /sirpi/terms. */}
        <section className="sp-reg sp-paper" id="sp-contest" aria-labelledby="sp-regTitle">
          <div className="sp-reg__wrap">
            <header className="sp-reg__mast">
              <p className="sp-reg__dateline sp-mono">
                <span>Sirpi Open</span>
                <span id="sp-contestMonth">This month</span>
                <span>A new contest every month</span>
              </p>
              <div className="sp-reg__head">
                <div>
                  <h2 id="sp-regTitle">The Stupid Problem <em>Prize.</em></h2>
                  <p className="sp-reg__lede">Every month we ask for the silliest problem the crowd keeps creating: the honking that fixes nothing, the queue nobody needed. You post it, everyone votes, and we build a fix for the winner, free.</p>
                </div>
                <ContestClock />
              </div>
            </header>

            {/* what a participant needs to know; numbers follow the admin settings (lib/sirpi/contest.ts) */}
            <ol className="sp-reg__steps" aria-label="How it works">
              <li><span className="sp-reg__n">01</span><h3>Post</h3><p>Sign in with Google and post up to <b id="sp-ruPost">20</b> problems a month, until 12:00 noon on the last day. Keep it clean and respectful.</p></li>
              <li><span className="sp-reg__n">02</span><h3>Vote</h3><p>Vote for up to <b id="sp-ruVote">5</b> problems you didn’t post. <span id="sp-ruShare">Share the contest with a friend for one more.</span></p></li>
              <li><span className="sp-reg__n">03</span><h3>Win</h3><p>At midnight on the last day the problem with the most votes wins, and we email the winner about the prize.</p></li>
              <li><span className="sp-reg__n">04</span><h3>Build</h3><p>Build a fix for any problem and send it in. The best ones are staged here, with your name.</p></li>
            </ol>
            <p className="sp-reg__terms"><a href="/sirpi/terms">Contest terms &amp; conditions</a></p>

            <div className="sp-reg__grid">
              <div className="sp-reg__col sp-reg__col--side">
                <PrizeCard />

                <div className="sp-reg__write" id="sp-write">
                  <h3 className="sp-reg__h sp-mono">Write it down</h3>
                  <div className="sp-account" id="sp-account" aria-live="polite"></div>
                  <form className="sp-entry" id="sp-entryForm">
                    <div className="sp-entry__head">
                      <label className="sp-mono" htmlFor="sp-entryText">What’s the stupid problem?</label>
                      <span className="sp-entry__count sp-mono" id="sp-entryCount">0 / {PROBLEM_MAX}</span>
                    </div>
                    <textarea id="sp-entryText" maxLength={PROBLEM_MAX} rows={4} required aria-describedby="sp-entryCount sp-entryNote" placeholder="e.g. Everyone stops right at the top of the escalator to check their phone."></textarea>
                    <div className="sp-entry__row">
                      <label className="sp-entry__where">
                        <span className="sp-mono">Where</span>
                        <input id="sp-entryWhere" maxLength={40} placeholder="City or place (optional)" />
                      </label>
                      <button className="sp-entry__post" type="submit">Post it</button>
                    </div>
                    <p className="sp-entry__note sp-mono" id="sp-entryNote">Sign in with Google to post · up to 20 problems a month</p>
                    <p className="sp-entry__agree">By posting you agree to the <a href="/sirpi/terms">contest terms</a>.</p>
                  </form>
                </div>
              </div>

              <div className="sp-reg__col sp-reg__col--main">
                {/* the latest winner (announced at midnight on the last day) */}
                <a className="sp-winner" id="sp-lastWinner" hidden href="/sirpi/problems">
                  <span className="sp-winner__stamp sp-mono" id="sp-lastWinnerTag">Winner</span>
                  <span className="sp-winner__text" id="sp-lastWinnerText"></span>
                  <span className="sp-winner__by sp-mono" id="sp-lastWinnerBy"></span>
                </a>

                <div className="sp-reg__boardbox">
                  <div className="sp-reg__boardhead">
                    <h3 className="sp-mono">The register · top 5</h3>
                    <span className="sp-mono" id="sp-boardNote"></span>
                  </div>
                  {/* the signed-in person's votes this month, and the extra vote for sharing */}
                  <div className="sp-votesbar" id="sp-votesBar" hidden></div>
                  <ol className="sp-board" id="sp-board"></ol>
                  <a className="sp-reg__all" id="sp-allBtn" href="/sirpi/problems"><span>See all problems and vote <span id="sp-allCount"></span></span><span aria-hidden="true">→</span></a>
                </div>
              </div>
            </div>

            {/* solutions people built for posted problems, staged by the team (filled by lib/sirpi/contest.ts) */}
            <div className="sp-built" id="sp-built" hidden>
              <div className="sp-built__head">
                <p className="sp-eyebrow sp-mono">Built by the crowd</p>
                <h3>Fixes people carved <em>for these problems.</em></h3>
                <p className="sp-built__lede">Pick any problem, build a fix and send it in from the problem’s page. The best ones are staged here.</p>
              </div>
              <ul className="sp-built__list" id="sp-builtList"></ul>
            </div>
          </div>

          <dialog className="sp-dialog sp-login" id="sp-login" aria-labelledby="sp-loginTitle">
            <button type="button" className="sp-dialog__x" data-close aria-label="Close">×</button>
            <h3 id="sp-loginTitle">Sign in to <span id="sp-loginWhy">vote</span></h3>
            <p className="sp-login__lede">One Google account per person. Only your first name, last initial and your photo (or the avatar you make) appear next to what you post. <a href="/sirpi/terms">Contest terms</a></p>
            <label className="sp-login__news"><input type="checkbox" id="sp-loginNews" /><span>Also email me reminders: new contests, the last day, and news.</span></label>
            <div className="sp-login__google" id="sp-gbtn"></div>
            <p className="sp-login__fine">We email you when your own problems get votes or win. Change any email in <a href="/sirpi/email">Email settings</a>.</p>
            <p className="sp-login__msg sp-mono" id="sp-loginMsg" role="status"></p>
          </dialog>
          <div className="sp-toast" id="sp-toast" role="status" aria-live="polite"></div>
        </section>


        <section className="sp-cta" id="sp-contact">
          <p className="sp-eyebrow sp-mono">Got a stone?</p>
          <h2>Bring us a problem.<br /><em>We’ll find what’s inside it.</em></h2>
          <a className="sp-btn" href={`mailto:${contact.email}`}>{contact.email}</a>
        </section>
      </main>

      {/* Footer — background layer revealed as layer 2 scrolls away */}
      <footer className="sp-footer" id="sp-footer">
        <div className="sp-footer__bg" id="sp-footerBg">
          <span className="sp-footer__we">We are all</span>
          <span className="sp-footer__word sp-ta" id="sp-sirpiWord" aria-live="off" aria-label="சிற்பி" lang="ta">{TAMIL_SIRPI_GLYPHS}</span>
          <span className="sp-footer__lang sp-mono" id="sp-sirpiLang">Tamil</span>
        </div>
      </footer>

      {/* Pen mode: ink layer + pen cursor + toolbar */}
      <canvas className="sp-ink" id="sp-ink" aria-hidden="true"></canvas>
      <div className="sp-pen-cursor" id="sp-penCursor" aria-hidden="true"></div>
      <div className="sp-penbar" id="sp-penBar" role="toolbar" aria-label="Pen tools">
        <button type="button" id="sp-clearInk">Clear ink</button>
        <button type="button" id="sp-setPen" className="sp-is-primary">Set the pen down</button>
      </div>

      

      <div className="sp-grain" aria-hidden="true" />

      <div className="sp-site-footer">
        <Footer base="/" {...sirpiFooter} />
      </div>
      <SirpiMotion />
    </div>
    </>
  );
}
