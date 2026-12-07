// /cookie-policy — the cookie and browser storage beyondlogik.com uses. Keep the table in step with the code:
// bl_session (lib/server/session.ts), bl-note-dismissed (components/outcrowd/shared/Cookies.tsx),
// preloaderClicked (public/outcrowd/js/inline/preloader-session-*.js), bl_avatar_skip:<id> (lib/sirpi/contest.ts).
import LegalPage, { legalMetadata } from '@/components/outcrowd/legal/LegalPage';
import { contact } from '@/lib/content';
import AnalyticsChoice from '@/components/outcrowd/legal/AnalyticsChoice';

export const metadata = legalMetadata('Cookie Policy', 'The one cookie beyondlogik.com uses, the small things it remembers in your browser, and how to control them. No tracking or advertising cookies.', '/cookie-policy');

export default function Page() {
  return (
    <LegalPage path="/cookie-policy" title="Cookie Policy" updated="7 December 2026"
      lead={<p>We keep this short: beyondlogik.com uses <b>one cookie of its own</b>, only when you sign in, and remembers a few small preferences in your browser. <b>Analytics runs only if you allow it</b>, and we use <b>no advertising cookies</b>.</p>}
      sections={[
        { id: 'what', title: 'What cookies are', body: <p>Cookies are small text files a website stores in your browser. Websites can also keep small pieces of information in your browser’s storage (“local storage” and “session storage”). Both stay on your device and are sent back only to the site that set them.</p> },
        { id: 'cookie', title: 'The cookie we use', body: <>
          <div className="bl-legal-tablewrap"><table className="bl-legal-table">
            <thead><tr><th>Name</th><th>Purpose</th><th>Set when</th><th>Lasts</th></tr></thead>
            <tbody>
              <tr><td><code>bl_session</code></td><td>Keeps you signed in, so you can comment and react on Insights and take part in the Sirpi contest. It cannot be read by scripts on the page.</td><td>Only when you sign in with Google</td><td>30 days, or until you sign out</td></tr>
            </tbody>
          </table></div>
          <p>This cookie is strictly necessary for signing in, so it does not need your consent. If you never sign in, it is never set.</p>
        </> },
        { id: 'storage', title: 'What we remember in your browser', body: <>
          <div className="bl-legal-tablewrap"><table className="bl-legal-table">
            <thead><tr><th>Name</th><th>Purpose</th><th>Kept</th></tr></thead>
            <tbody>
              <tr><td><code>bl-note-dismissed</code></td><td>You closed the privacy note, so we don’t show it again.</td><td>Until you clear your browser’s data</td></tr>
              <tr><td><code>preloaderClicked</code></td><td>The opening animation has already played in this visit, so it is skipped on the next page.</td><td>Until you close the tab</td></tr>
              <tr><td><code>bl-sirpi-promo</code>, <code>bl-sirpi-seen</code></td><td>The month you saw the Sirpi contest popup or visited the contest, so we don’t show the popup again that month.</td><td>Until you clear your browser’s data</td></tr>
              <tr><td><code>bl-sirpi-draft</code></td><td>A problem you typed in the contest popup, carried to the contest form.</td><td>Until you post it or close the tab</td></tr>
              <tr><td><code>bl_avatar_skip:…</code></td><td>You chose “Skip for now” on the avatar maker in the Sirpi contest, so we don’t ask again.</td><td>Until you clear your browser’s data</td></tr>
            </tbody>
          </table></div>
          <p>None of these identify you or are shared with anyone.</p>
        </> },
        { id: 'analytics', title: 'Analytics, only if you allow it', body: <>
          <p>To understand how people use the website and make it better, we use <b>Microsoft Clarity</b>, but only after you choose “Allow” in the privacy note or below. Clarity shows us anonymised clicks, taps and scrolling, the pages visited, the type of device and browser, and the approximate country, as heatmaps and session replays. What you type into forms is hidden from it. It is never used for advertising, and never runs on our admin pages.</p>
          <p>If you allow it, Clarity sets these cookies:</p>
          <div className="bl-legal-tablewrap"><table className="bl-legal-table">
            <thead><tr><th>Name</th><th>Purpose</th><th>Lasts</th></tr></thead>
            <tbody>
              <tr><td><code>_clck</code></td><td>Recognises the same browser across visits (a random ID), and remembers Clarity’s settings.</td><td>1 year</td></tr>
              <tr><td><code>_clsk</code></td><td>Joins the pages of one visit into a single session.</td><td>1 day</td></tr>
              <tr><td>Microsoft cookies on <code>clarity.ms</code> (such as <code>CLID</code> and <code>MUID</code>)</td><td>Set by Microsoft for the Clarity service, as described in Microsoft’s privacy statement.</td><td>Up to 1 year</td></tr>
            </tbody>
          </table></div>
          <div id="choice"><AnalyticsChoice /></div>
          <p>If you stop allowing analytics, Clarity stops and its cookies are removed. Your choice itself is kept in your browser (<code>bl-analytics</code>).</p>
        </> },
        { id: 'counting', title: 'Counting visitors without cookies', body: <p>To know how many people visit the Sirpi page, we use an anonymous code that changes every day, made on our server from the day and your connection. Nothing is stored in your browser for this. See the <a href="/privacy-policy#collect">Privacy Policy</a>.</p> },
        { id: 'third-party', title: 'Other companies’ cookies', body: <ul>
          <li><b>Sign in with Google:</b> the sign-in window is Google’s own page, and Google may use its cookies there, as described in Google’s privacy policy. Once you are signed in, we end the Google sign-in session on our site and use only our own cookie.</li>
          <li><b>Videos in articles:</b> some Insights articles embed YouTube videos in privacy-enhanced mode (youtube-nocookie.com). YouTube stores nothing until you play a video; once you do, its own policies apply.</li>
          <li><b>Links</b> to other websites (such as our Instagram, LinkedIn or YouTube pages) are covered by those websites’ own policies.</li>
        </ul> },
        { id: 'control', title: 'How to control them', body: <>
          <p>You can see and delete cookies and stored data in your browser’s settings, and block them for this site. If you block cookies, you can still read everything, but you won’t be able to sign in. Clearing stored data simply means the privacy note and the avatar prompt may appear again.</p>
          <p>Signing out removes the <code>bl_session</code> cookie at once.</p>
        </> },
        { id: 'changes', title: 'Changes', body: <p>If we ever add a cookie, or change how we use analytics, we will update this page first, and ask for your consent where the law requires it. We do not use advertising cookies.</p> },
        { id: 'contact', title: 'Contact', body: <p>Questions about cookies: <a href={`mailto:${contact.email}?subject=Cookies`}>{contact.email}</a>.</p> },
      ]} />
  );
}
